import os
import sys
import json
import secrets
import asyncio
from datetime import datetime
from typing import Optional
from urllib.parse import urlencode

import httpx
import anthropic
from fastapi import FastAPI, Request, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse, StreamingResponse
from dotenv import load_dotenv

# Support custom .env path from Electron (packaged app stores keys in userData)
_dotenv_path = os.environ.get('DOTENV_PATH')
load_dotenv(_dotenv_path) if _dotenv_path else load_dotenv()

app = FastAPI(title="Enterprise AI Copilot")

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
GOOGLE_REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/auth/callback")
MODEL = "claude-sonnet-4-20250514"

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:8000"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["Content-Type", "X-Session-ID"],
)

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"

GOOGLE_SCOPES = " ".join([
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/drive.readonly",
    "https://www.googleapis.com/auth/calendar.readonly",
    "openid",
    "email",
    "profile",
])

MCP_SERVERS = [
    {"type": "url", "name": "gmail",    "url": "https://gmailmcp.googleapis.com/mcp/v1"},
    {"type": "url", "name": "drive",    "url": "https://drivemcp.googleapis.com/mcp/v1"},
    {"type": "url", "name": "calendar", "url": "https://calendarmcp.googleapis.com/mcp/v1"},
]

TOOL_LABELS = {
    "gmail":    "Searching Gmail",
    "drive":    "Searching Drive",
    "calendar": "Checking Calendar",
}

sessions: dict = {}

# Lazy-initialised so the server starts even when keys aren't configured yet
_ai_client: Optional[anthropic.AsyncAnthropic] = None

def get_ai_client() -> anthropic.AsyncAnthropic:
    global _ai_client
    if _ai_client is None:
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            raise HTTPException(status_code=503, detail="ANTHROPIC_API_KEY not configured")
        _ai_client = anthropic.AsyncAnthropic(api_key=api_key)
    return _ai_client


@app.get("/health")
async def health():
    configured = bool(
        os.getenv("ANTHROPIC_API_KEY")
        and os.getenv("GOOGLE_CLIENT_ID")
        and os.getenv("GOOGLE_CLIENT_SECRET")
    )
    return {"ok": True, "configured": configured}


@app.get("/auth/login")
async def auth_login():
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=503, detail="Google credentials not configured")
    state = secrets.token_urlsafe(16)
    params = {
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": GOOGLE_SCOPES,
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
    }
    return RedirectResponse(GOOGLE_AUTH_URL + "?" + urlencode(params))


@app.get("/auth/callback")
async def auth_callback(code: str, state: str):
    async with httpx.AsyncClient() as http_client:
        token_res = await http_client.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": GOOGLE_CLIENT_ID,
                "client_secret": GOOGLE_CLIENT_SECRET,
                "code": code,
                "grant_type": "authorization_code",
                "redirect_uri": GOOGLE_REDIRECT_URI,
            },
        )

    if token_res.status_code != 200:
        raise HTTPException(status_code=400, detail="Failed to exchange OAuth code")

    token_data = token_res.json()
    session_id = secrets.token_urlsafe(32)
    sessions[session_id] = {
        "access_token": token_data.get("access_token"),
        "refresh_token": token_data.get("refresh_token"),
        "created_at": datetime.now().isoformat(),
    }
    return RedirectResponse(f"{FRONTEND_URL}/?session={session_id}")


@app.get("/auth/status")
async def auth_status(x_session_id: Optional[str] = Header(None)):
    if not x_session_id or x_session_id not in sessions:
        return {"connected": False}
    return {"connected": True, "services": {"gmail": True, "drive": True, "calendar": True}}


@app.post("/auth/logout")
async def auth_logout(x_session_id: Optional[str] = Header(None)):
    if x_session_id and x_session_id in sessions:
        del sessions[x_session_id]
    return {"success": True}


@app.post("/chat")
async def chat(request: Request, x_session_id: Optional[str] = Header(None)):
    body = await request.json()
    messages = body.get("messages", [])
    if not messages:
        raise HTTPException(status_code=400, detail="No messages provided")

    client = get_ai_client()

    access_token = None
    if x_session_id and x_session_id in sessions:
        access_token = sessions[x_session_id]["access_token"]

    mcp_servers = None
    if access_token:
        mcp_servers = [{**srv, "authorization_token": access_token} for srv in MCP_SERVERS]

    async def generate():
        try:
            if mcp_servers:
                stream = await client.beta.messages.create(
                    model=MODEL,
                    max_tokens=4096,
                    messages=messages,
                    mcp_servers=mcp_servers,
                    betas=["mcp-client-2025-11-20"],
                    stream=True,
                )
            else:
                stream = await client.messages.create(
                    model=MODEL,
                    max_tokens=4096,
                    messages=messages,
                    stream=True,
                )

            async for event in stream:
                event_type = getattr(event, "type", None)

                if event_type == "content_block_start":
                    block = getattr(event, "content_block", None)
                    if block is None:
                        continue
                    block_type = getattr(block, "type", None)
                    if block_type == "mcp_tool_use":
                        server_name = getattr(block, "server_name", "unknown")
                        tool_id = getattr(block, "id", f"tool_{id(block)}")
                        label = TOOL_LABELS.get(server_name, f"Using {server_name}")
                        yield f"event: tool\ndata: {json.dumps({'id': tool_id, 'name': server_name, 'label': label})}\n\n"
                    elif block_type == "mcp_tool_result":
                        tool_use_id = getattr(block, "tool_use_id", None)
                        yield f"event: tool_done\ndata: {json.dumps({'id': tool_use_id})}\n\n"

                elif event_type == "content_block_delta":
                    delta = getattr(event, "delta", None)
                    if delta and getattr(delta, "type", None) == "text_delta":
                        yield f"event: text\ndata: {json.dumps({'content': getattr(delta, 'text', '')})}\n\n"

                elif event_type == "message_stop":
                    yield f"event: done\ndata: {{}}\n\n"

        except asyncio.CancelledError:
            pass
        except Exception as e:
            yield f"event: error\ndata: {json.dumps({'message': str(e)})}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


# Serve built React app — must be last so API routes take precedence
def _get_static_dir() -> Optional[str]:
    # PyInstaller bundle: files are in sys._MEIPASS
    if getattr(sys, 'frozen', False):
        candidate = os.path.join(sys._MEIPASS, 'static')
    else:
        candidate = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'static')
    return candidate if os.path.exists(candidate) else None

_static_dir = _get_static_dir()
if _static_dir:
    from fastapi.staticfiles import StaticFiles
    app.mount('/', StaticFiles(directory=_static_dir, html=True), name='static')

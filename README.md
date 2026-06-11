# Enterprise AI Copilot

A full-stack AI chat app that connects to your Gmail, Google Drive, and Google Calendar via Claude's MCP (Model Context Protocol) integration.

## Stack

- **Frontend**: React + Tailwind CSS (Vite)
- **Backend**: FastAPI (Python)
- **AI**: Claude `claude-sonnet-4-20250514` via Anthropic SDK
- **Tools**: Google MCP servers (Gmail, Drive, Calendar) via `mcp-client-2025-11-20` beta

---

## Prerequisites

- Python 3.11+
- Node.js 18+
- An [Anthropic API key](https://console.anthropic.com/)
- A Google Cloud project with OAuth 2.0 credentials

---

## Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **Credentials**.
2. Create an **OAuth 2.0 Client ID** (Web application).
3. Add `http://localhost:8000/auth/callback` as an **Authorized redirect URI**.
4. Enable the following APIs:
   - Gmail API
   - Google Drive API
   - Google Calendar API
5. Note your **Client ID** and **Client Secret**.

---

## Backend Setup

```bash
cd backend

# Create and activate a virtualenv
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and fill in all four values:
#   ANTHROPIC_API_KEY
#   GOOGLE_CLIENT_ID
#   GOOGLE_CLIENT_SECRET
#   GOOGLE_REDIRECT_URI   (leave as default for local dev)

# Start the server
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.

---

## Frontend Setup (Web)

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The UI will be available at `http://localhost:5173`.

---

## Desktop App Setup (Electron)

Run the full app as a native Mac/Windows desktop app — no browser needed. Electron starts the Python backend automatically.

```bash
cd frontend

# Install dependencies (includes Electron)
npm install

# Launch the desktop app
npm run electron:dev
```

This starts Vite + the Python backend + opens a native app window. Close the window to stop everything.

**To build a distributable `.dmg` / `.exe`:**
```bash
npm run electron:build
# Output: frontend/dist_electron/
```

---

## Usage

1. Open `http://localhost:5173`.
2. Click **Connect Google Services** in the sidebar.
3. Authorize all requested Google scopes.
4. You'll be redirected back and see green status dots for Gmail, Drive, and Calendar.
5. Start chatting — Claude will automatically search your Google data when relevant.

Example prompts:
- "Summarize my unread emails from today"
- "Find the Q4 budget file in my Drive"
- "What meetings do I have next week?"

---

## Architecture

```
Browser (React)
    │  POST /chat  (SSE stream)
    │  GET  /auth/status
    ▼
FastAPI (port 8000)
    │  Anthropic beta messages API
    │  mcp_servers=[gmail, drive, calendar]
    ▼
Claude claude-sonnet-4-20250514
    │  MCP tool calls (with Google OAuth token)
    ▼
Google MCP Servers
  - https://gmailmcp.googleapis.com/mcp/v1
  - https://drivemcp.googleapis.com/mcp/v1
  - https://calendarmcp.googleapis.com/mcp/v1
```

### SSE Event Protocol

The `/chat` endpoint streams Server-Sent Events to the frontend:

| Event | Payload | Description |
|-------|---------|-------------|
| `tool` | `{id, name, label}` | Claude started an MCP tool call |
| `tool_done` | `{id}` | MCP tool call completed |
| `text` | `{content}` | Incremental text chunk |
| `done` | `{}` | Stream finished |
| `error` | `{message}` | Error occurred |

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `ANTHROPIC_API_KEY` | Anthropic API key |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `GOOGLE_REDIRECT_URI` | OAuth callback URL (default: `http://localhost:8000/auth/callback`) |
| `FRONTEND_URL` | Frontend origin for CORS (default: `http://localhost:5173`) |

---

## Notes

- Google OAuth tokens expire after ~1 hour. Click **Disconnect** then **Connect Google Services** to refresh.
- The session store is in-memory. Restarting the backend will log out all users. For production, replace with Redis.
- The Google MCP server URLs are the official Google-hosted endpoints. Your access token is passed as the `authorization_token` and never stored by Anthropic.

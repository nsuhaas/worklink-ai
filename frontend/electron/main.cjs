'use strict';

const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

let pythonProcess = null;
let mainWindow = null;

// ─── Backend ─────────────────────────────────────────────────────────────────

async function waitForBackend(timeoutMs = 30000) {
  const { net } = require('electron');
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const req = net.request('http://localhost:8000/health');
      const ok = await new Promise((resolve) => {
        req.on('response', (res) => resolve(res.statusCode === 200));
        req.on('error', () => resolve(false));
        req.end();
      });
      if (ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

function startBackend(userDataDir) {
  return new Promise((resolve) => {
    let cmd, args, cwd, env;

    if (app.isPackaged) {
      // Production: launch the PyInstaller-bundled executable
      const serverName = process.platform === 'win32' ? 'copilot_server.exe' : 'copilot_server';
      cmd = path.join(process.resourcesPath, serverName);
      args = [];
      cwd = process.resourcesPath;
      env = {
        ...process.env,
        DOTENV_PATH: path.join(userDataDir, '.env'),
        FRONTEND_URL: 'http://localhost:8000',
      };
    } else {
      // Dev: use uvicorn from the activated venv / system PATH
      cmd = process.platform === 'win32' ? 'uvicorn.exe' : 'uvicorn';
      args = ['main:app', '--port', '8000'];
      cwd = path.join(__dirname, '..', '..', 'backend');
      env = { ...process.env };
    }

    pythonProcess = spawn(cmd, args, { cwd, shell: !app.isPackaged, env });

    pythonProcess.stderr?.on('data', (data) => process.stdout.write(`[backend] ${data}`));
    pythonProcess.stdout?.on('data', (data) => process.stdout.write(`[backend] ${data}`));
    pythonProcess.on('error', (err) => {
      console.error('[backend] spawn error:', err.message);
      resolve();
    });

    // Poll /health instead of using a fixed timeout
    waitForBackend(30000).then(resolve);
  });
}

function killBackend() {
  if (pythonProcess) {
    pythonProcess.kill('SIGTERM');
    pythonProcess = null;
  }
}

// ─── Window ──────────────────────────────────────────────────────────────────

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 16, y: 16 },
    backgroundColor: '#f8fafc',
    title: 'Enterprise AI Copilot',
    show: false,
  });

  // Production loads React from the FastAPI server; dev loads from Vite
  const url = app.isPackaged ? 'http://localhost:8000' : 'http://localhost:5173';
  mainWindow.loadURL(url);

  mainWindow.once('ready-to-show', () => mainWindow.show());

  // Allow Google OAuth pages within the window; open all other external URLs in system browser
  mainWindow.webContents.on('will-navigate', (_event, navUrl) => {
    const isLocal = navUrl.startsWith('http://localhost');
    const isGoogleAuth = navUrl.includes('accounts.google.com') || navUrl.includes('googleapis.com');
    if (!isLocal && !isGoogleAuth) {
      _event.preventDefault();
      shell.openExternal(navUrl);
    }
  });
}

// ─── IPC ─────────────────────────────────────────────────────────────────────

function registerIpc(userDataDir) {
  // Synchronous: renderer reads this during preload
  ipcMain.on('check-setup', (event) => {
    const envPath = path.join(userDataDir, '.env');
    event.returnValue = app.isPackaged && !fs.existsSync(envPath);
  });

  // Async: save settings, restart backend, notify renderer
  ipcMain.handle('save-settings', async (_event, settings) => {
    fs.mkdirSync(userDataDir, { recursive: true });

    const lines = Object.entries(settings)
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');
    fs.writeFileSync(path.join(userDataDir, '.env'), lines, 'utf8');

    killBackend();
    await startBackend(userDataDir);

    mainWindow?.webContents.send('backend-ready');
    return { ok: true };
  });
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────

app.whenReady().then(async () => {
  const userDataDir = app.getPath('userData');
  registerIpc(userDataDir);

  // Always start the backend — it handles missing API keys gracefully (lazy init).
  // The React app will show the setup screen if keys aren't configured yet.
  await startBackend(userDataDir);

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  killBackend();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', killBackend);

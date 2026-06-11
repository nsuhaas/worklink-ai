import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar.jsx';
import ChatArea from './components/ChatArea.jsx';
import InputBar from './components/InputBar.jsx';
import SetupScreen from './components/SetupScreen.jsx';
import { useChat } from './hooks/useChat.js';

const API_BASE = 'http://localhost:8000';

export default function App() {
  const [sessionId, setSessionId] = useState(() => localStorage.getItem('session_id'));
  const [authStatus, setAuthStatus] = useState({ connected: false });

  // Show setup screen on first launch (Electron only, when keys aren't configured)
  const [needsSetup, setNeedsSetup] = useState(
    () => window.electronApp?.isElectron && window.electronApp?.needsSetup
  );

  const { messages, isLoading, sendMessage } = useChat();

  // After setup completes, the backend starts — listen for the ready signal
  useEffect(() => {
    window.electronApp?.onBackendReady(() => {
      setNeedsSetup(false);
    });
  }, []);

  // Read session from URL after Google OAuth redirect
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const session = params.get('session');
    if (session) {
      localStorage.setItem('session_id', session);
      setSessionId(session);
      window.history.replaceState({}, '', '/');
    }
  }, []);

  // Check auth status whenever session changes
  useEffect(() => {
    const checkAuth = async () => {
      if (!sessionId) { setAuthStatus({ connected: false }); return; }
      try {
        const res = await fetch(`${API_BASE}/auth/status`, {
          headers: { 'X-Session-ID': sessionId },
        });
        setAuthStatus(await res.json());
      } catch {
        setAuthStatus({ connected: false });
      }
    };
    if (!needsSetup) checkAuth();
  }, [sessionId, needsSetup]);

  const handleLogout = async () => {
    if (sessionId) {
      try {
        await fetch(`${API_BASE}/auth/logout`, {
          method: 'POST',
          headers: { 'X-Session-ID': sessionId },
        });
      } catch { /* best-effort */ }
    }
    localStorage.removeItem('session_id');
    setSessionId(null);
    setAuthStatus({ connected: false });
  };

  if (needsSetup) {
    return <SetupScreen onComplete={() => setNeedsSetup(false)} />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar authStatus={authStatus} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center gap-3 flex-shrink-0">
          <div>
            <h1 className="text-base font-semibold text-slate-900">AI Copilot</h1>
            <p className="text-xs text-slate-500">
              {authStatus.connected
                ? 'Connected to Gmail, Drive & Calendar'
                : 'Connect Google services for full AI access'}
            </p>
          </div>
          {authStatus.connected && (
            <span className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          )}
        </header>

        <ChatArea messages={messages} />
        <InputBar onSend={sendMessage} disabled={isLoading} />
      </div>
    </div>
  );
}

const API_BASE = 'http://localhost:8000';

const SERVICES = [
  {
    id: 'gmail',
    label: 'Gmail',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
      </svg>
    ),
  },
  {
    id: 'drive',
    label: 'Drive',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M7.71 3.5L1.15 15l3.43 6h14.84l3.43-6L16.29 3.5H7.71zm.57 1h7.44L21 14h-7.9l-3.07-5.35L8.28 4.5zM4 15h16l-2.57 4H6.57L4 15z" />
      </svg>
    ),
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20 3h-1V1h-2v2H7V1H5v2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 18H4V8h16v13z" />
      </svg>
    ),
  },
];

export default function Sidebar({ authStatus, onLogout }) {
  const connected = authStatus?.connected;
  const services = authStatus?.services || {};

  const handleLogin = () => {
    window.location.href = `${API_BASE}/auth/login`;
  };

  return (
    <div className="w-64 bg-slate-900 text-white flex flex-col h-full border-r border-slate-800 flex-shrink-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15v-4H7l5-8v4h4l-5 8z" />
            </svg>
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">Enterprise AI</div>
            <div className="text-xs text-slate-400 leading-tight">Copilot</div>
          </div>
        </div>
      </div>

      {/* Services */}
      <div className="px-4 py-4 flex-1">
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3 px-1">
          Google Services
        </p>

        <div className="space-y-1">
          {SERVICES.map((svc) => {
            const isConnected = connected && services[svc.id];
            return (
              <div
                key={svc.id}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <span className={`flex-shrink-0 ${isConnected ? 'text-slate-300' : 'text-slate-600'}`}>
                  {svc.icon}
                </span>
                <span className={`text-sm font-medium flex-1 ${isConnected ? 'text-slate-200' : 'text-slate-500'}`}>
                  {svc.label}
                </span>
                <span
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    isConnected ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]' : 'bg-slate-600'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {connected && (
          <p className="mt-3 px-3 text-xs text-emerald-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            All services live
          </p>
        )}
      </div>

      {/* Auth */}
      <div className="px-4 pb-5 border-t border-slate-800 pt-4">
        {connected ? (
          <button
            onClick={onLogout}
            className="w-full text-sm py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors font-medium"
          >
            Disconnect
          </button>
        ) : (
          <button
            onClick={handleLogin}
            className="w-full text-sm py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white transition-all font-medium shadow-lg shadow-blue-900/30"
          >
            Connect Google Services
          </button>
        )}
        {!connected && (
          <p className="mt-2.5 text-center text-xs text-slate-600 leading-snug">
            Connects Gmail, Drive & Calendar
          </p>
        )}
      </div>
    </div>
  );
}

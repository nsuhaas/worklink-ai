import { useState } from 'react';

const FIELDS = [
  {
    key: 'ANTHROPIC_API_KEY',
    label: 'Anthropic API Key',
    placeholder: 'sk-ant-…',
    hint: 'Get yours at console.anthropic.com',
    type: 'password',
  },
  {
    key: 'GOOGLE_CLIENT_ID',
    label: 'Google Client ID',
    placeholder: '…apps.googleusercontent.com',
    hint: 'Google Cloud Console → APIs & Services → Credentials',
    type: 'text',
  },
  {
    key: 'GOOGLE_CLIENT_SECRET',
    label: 'Google Client Secret',
    placeholder: 'GOCSPX-…',
    hint: 'Same OAuth 2.0 client as above',
    type: 'password',
  },
];

export default function SetupScreen({ onComplete }) {
  const [values, setValues] = useState({
    ANTHROPIC_API_KEY: '',
    GOOGLE_CLIENT_ID: '',
    GOOGLE_CLIENT_SECRET: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const allFilled = FIELDS.every((f) => values[f.key].trim());

  const handleSave = async () => {
    if (!allFilled) return;
    setSaving(true);
    setError('');
    try {
      const result = await window.electronApp.saveSettings({
        ...values,
        GOOGLE_REDIRECT_URI: 'http://localhost:8000/auth/callback',
        FRONTEND_URL: 'http://localhost:8000',
      });
      if (result?.ok) {
        onComplete();
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Check your keys and try again.');
      setSaving(false);
    }
  };

  if (saving) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-50">
        <div className="w-12 h-12 rounded-full border-4 border-blue-600 border-t-transparent animate-spin mb-4" />
        <p className="text-slate-600 font-medium">Starting your app…</p>
        <p className="text-slate-400 text-sm mt-1">This takes a few seconds</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50 p-6">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center mb-4 shadow-lg">
            <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15v-4H7l5-8v4h4l-5 8z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome to Enterprise AI Copilot</h1>
          <p className="text-slate-500 text-sm mt-2">
            Enter your API keys to get started. They're stored securely on your Mac.
          </p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
          {FIELDS.map((field) => (
            <div key={field.key}>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {field.label}
              </label>
              <input
                type={field.type}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder={field.placeholder}
                value={values[field.key]}
                onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                autoComplete="off"
                spellCheck={false}
              />
              <p className="mt-1 text-xs text-slate-400">{field.hint}</p>
            </div>
          ))}

          <div className="rounded-xl bg-blue-50 border border-blue-100 px-4 py-3">
            <p className="text-xs text-blue-700 font-medium">Google OAuth redirect URI</p>
            <p className="text-xs text-blue-600 font-mono mt-0.5 select-all">
              http://localhost:8000/auth/callback
            </p>
            <p className="text-xs text-blue-500 mt-1">
              Add this to your OAuth client's authorised redirect URIs in Google Cloud Console.
            </p>
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              {error}
            </p>
          )}

          <button
            onClick={handleSave}
            disabled={!allFilled}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 disabled:from-slate-300 disabled:to-slate-300 text-white font-semibold text-sm transition-all shadow-lg shadow-blue-900/20 disabled:shadow-none"
          >
            Save & Launch
          </button>
        </div>

        <p className="text-center text-xs text-slate-400 mt-4">
          Keys are stored in ~/Library/Application Support/Enterprise AI Copilot/.env
        </p>
      </div>
    </div>
  );
}

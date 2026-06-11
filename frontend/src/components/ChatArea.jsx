import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-8">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center mb-5 shadow-lg">
        <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15v-4H7l5-8v4h4l-5 8z" />
        </svg>
      </div>
      <h2 className="text-xl font-semibold text-slate-800 mb-2">Enterprise AI Copilot</h2>
      <p className="text-slate-500 text-sm max-w-sm leading-relaxed">
        Connect your Google services to let the AI search your Gmail, Drive files, and Calendar events.
      </p>
      <div className="mt-6 grid grid-cols-3 gap-3 text-xs text-slate-500">
        {[
          { icon: '📧', label: 'Summarize emails', desc: '"What emails need my attention today?"' },
          { icon: '📁', label: 'Find documents', desc: '"Find the Q4 budget spreadsheet"' },
          { icon: '📅', label: 'Check calendar', desc: '"What meetings do I have this week?"' },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-3 text-center">
            <div className="text-2xl mb-1">{item.icon}</div>
            <div className="font-medium text-slate-700 mb-1">{item.label}</div>
            <div className="text-slate-400 text-xs leading-snug">{item.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ChatArea({ messages }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!messages.length) {
    return (
      <div className="flex-1 overflow-y-auto">
        <EmptyState />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6">
      <div className="max-w-3xl mx-auto">
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
}

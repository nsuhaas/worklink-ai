import ToolPill from './ToolPill.jsx';

function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-1 px-1">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  );
}

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  const hasTools = message.tools && message.tools.length > 0;
  const isEmpty = !message.text && !hasTools;

  if (isUser) {
    return (
      <div className="flex justify-end mb-4">
        <div className="bg-blue-600 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[72%] shadow-sm">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.text}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start mb-4">
      <div className="flex items-start gap-2.5 max-w-[80%]">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
          <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15v-4H7l5-8v4h4l-5 8z" />
          </svg>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm min-w-[60px]">
          {hasTools && (
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {message.tools.map((tool) => (
                <ToolPill key={tool.id} tool={tool} />
              ))}
            </div>
          )}

          {message.text ? (
            <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
              {message.text}
            </p>
          ) : message.loading ? (
            isEmpty ? <TypingDots /> : null
          ) : null}

          {message.loading && message.text && (
            <span className="inline-block w-0.5 h-4 bg-slate-400 animate-pulse ml-0.5 align-text-bottom" />
          )}
        </div>
      </div>
    </div>
  );
}

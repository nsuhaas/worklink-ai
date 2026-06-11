const SERVICE_ICONS = {
  gmail: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
    </svg>
  ),
  drive: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M7.71 3.5L1.15 15l3.43 6h14.84l3.43-6L16.29 3.5H7.71zm.57 1h7.44L21 14h-7.9l-3.07-5.35L8.28 4.5zM4 15h16l-2.57 4H6.57L4 15z" />
    </svg>
  ),
  calendar: (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20 3h-1V1h-2v2H7V1H5v2H4c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 18H4V8h16v13z" />
    </svg>
  ),
};

export default function ToolPill({ tool }) {
  const icon = SERVICE_ICONS[tool.name];

  if (tool.done) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
        {icon}
        {tool.label}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-violet-50 text-violet-700 border border-violet-200 animate-pulse">
      <svg
        className="w-3 h-3 animate-spin"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3v3m6.36 1.64l-2.12 2.12M21 12h-3m-1.64 6.36l-2.12-2.12M12 21v-3m-6.36-1.64l2.12-2.12M3 12h3m1.64-6.36l2.12 2.12"
        />
      </svg>
      {icon}
      {tool.label}...
    </span>
  );
}

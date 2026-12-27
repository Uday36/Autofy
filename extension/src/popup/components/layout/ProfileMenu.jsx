import { useEffect, useRef, useState } from 'react';

export default function ProfileMenu({
  userEmail = '',
  onNavigate,
  onOpenHistory,
  onShowHelp,
  onLogout,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const initial = String(userEmail || 'A').trim().charAt(0).toUpperCase() || 'A';

  const runAction = (fn) => {
    setOpen(false);
    if (fn) fn();
  };

  const items = [
    { label: 'My Profile', action: () => onNavigate('profile', { profileTab: 'profile' }) },
    { label: 'Saved Answers', action: () => onNavigate('profile', { profileTab: 'answers' }) },
    { label: 'Resume', action: () => onNavigate('profile', { profileTab: 'resume' }) },
    { label: 'Application History', action: () => (onOpenHistory ? onOpenHistory() : onNavigate('fill')) },
    { label: 'Docs & Cover Letters', action: () => onNavigate('docs') },
    { label: 'Settings', action: () => onNavigate('settings') },
    { label: 'Help', action: () => onShowHelp && onShowHelp() },
  ];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open account menu"
        title="Account & navigation"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-8 min-w-[46px] items-center justify-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <span>{initial}</span>
        <span aria-hidden="true" className="text-[10px] leading-none text-indigo-500">▾</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account menu"
          className="absolute right-0 top-9 z-40 w-44 rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
        >
          {userEmail && (
            <div className="border-b border-slate-100 px-3 py-1.5">
              <p className="truncate text-[10px] font-medium text-slate-600">{userEmail}</p>
            </div>
          )}
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => runAction(item.action)}
              className="flex w-full items-center px-3 py-1.5 text-left text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 hover:text-indigo-700 focus-visible:bg-slate-50 focus-visible:outline-none"
            >
              {item.label}
            </button>
          ))}
          <div className="mt-1 border-t border-slate-100 pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => runAction(onLogout)}
              className="flex w-full items-center px-3 py-1.5 text-left text-[11px] font-medium text-rose-700 transition hover:bg-rose-50 focus-visible:bg-rose-50 focus-visible:outline-none"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

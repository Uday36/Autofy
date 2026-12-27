import { APP_NAME } from '../../../../../shared/constants.js';
import { IconArrowLeft, IconLogo } from '../ui/Icons.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';

export default function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  badgeLabel,
  badgeTone = 'slate',
  rightSlot = null,
  inSidePanel = false,
  onOpenSidePanel = null,
  onCloseAssistant = null,
}) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2">
        {showBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <IconArrowLeft className="h-3.5 w-3.5" />
          </button>
        ) : (
          <div className="flex h-7 w-7 shrink-0 items-center justify-center text-indigo-600">
            <IconLogo className="h-6 w-6" />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold leading-tight text-slate-900">
            {title || APP_NAME}
          </h1>
          {subtitle && (
            <p className="truncate text-[10px] leading-tight text-slate-500">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {rightSlot || (badgeLabel && <StatusBadge label={badgeLabel} tone={badgeTone} />)}
        {!inSidePanel && onOpenSidePanel && (
          <button
            type="button"
            onClick={onOpenSidePanel}
            title="Open persistent side panel"
            aria-label="Open persistent side panel"
            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-[11px] text-slate-600 transition hover:bg-slate-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            ◫
          </button>
        )}
        {inSidePanel && onCloseAssistant && (
          <button
            type="button"
            onClick={onCloseAssistant}
            title="Close side panel"
            aria-label="Close side panel"
            className="flex h-6 w-6 items-center justify-center rounded-md text-xs text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            ×
          </button>
        )}
      </div>
    </header>
  );
}

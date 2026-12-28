import { APP_NAME } from '../../../../../shared/constants.js';
import { IconArrowLeft, IconHome, IconLogo } from '../ui/Icons.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';

export default function AppHeader({
  title,
  subtitle,
  showBack = false,
  showHomeButton = false,
  onBack,
  onHome,
  variant = 'default', // 'default' | 'brand'
  badgeLabel,
  badgeTone = 'slate',
  rightSlot = null,
  inSidePanel = false,
  onOpenSidePanel = null,
}) {
  if (variant === 'brand') {
    return (
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#e5dfd3] bg-[#f6f2e9] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center text-[#114239]">
            <IconLogo className="h-6 w-6" />
          </div>
          <span className="truncate text-[17px] font-bold leading-none tracking-[-0.02em] text-[#114239]">
            {APP_NAME}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {showHomeButton && onHome && (
            <button
              type="button"
              onClick={onHome}
              className="flex h-8 items-center gap-1.5 rounded-[4px] border border-[#ddd6c8] bg-white px-2.5 text-[12px] font-medium text-[#114239] transition hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
            >
              <IconHome className="h-3.5 w-3.5" />
              <span>Home</span>
            </button>
          )}
          {rightSlot || (badgeLabel && <StatusBadge label={badgeLabel} tone={badgeTone} />)}
          {!inSidePanel && onOpenSidePanel && (
            <button
              type="button"
              onClick={onOpenSidePanel}
              title="Open persistent side panel"
              aria-label="Open persistent side panel"
              className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#ddd6c8] bg-white text-xs text-[#4c5652] transition hover:bg-[#faf8f4] hover:text-[#114239] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
            >
              ◫
            </button>
          )}
        </div>
      </header>
    );
  }

  return (
    <header className="flex shrink-0 items-center justify-between gap-2.5 border-b border-[#e5dfd3] bg-[#f6f2e9] px-3.5 py-2.5">
      <div className="flex min-w-0 items-center gap-2">
        {showBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#d8d1c4] bg-white text-[#4c5652] transition hover:bg-[#faf8f4] hover:text-[#114239] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
          >
            <IconArrowLeft className="h-3.5 w-3.5" />
          </button>
        ) : (
          <div className="flex h-7 w-7 shrink-0 items-center justify-center text-[#114239]">
            <IconLogo className="h-6 w-6" />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold leading-tight text-[#114239]">
            {title || APP_NAME}
          </h1>
          {subtitle && (
            <p className="truncate text-[10px] leading-tight text-[#636c69]">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {rightSlot || (badgeLabel && <StatusBadge label={badgeLabel} tone={badgeTone} />)}
        {!inSidePanel && onOpenSidePanel && (
          <button
            type="button"
            onClick={onOpenSidePanel}
            title="Open persistent side panel"
            aria-label="Open persistent side panel"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#d8d1c4] bg-white text-xs text-[#4c5652] transition hover:bg-[#faf8f4] hover:text-[#114239] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
          >
            ◫
          </button>
        )}
      </div>
    </header>
  );
}

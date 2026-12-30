import { APP_NAME } from '../../../../../shared/constants.js';
import { IconArrowLeft, IconLogo } from '../ui/Icons.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';

/**
 * Permanent, unified top navigation bar rendered across every signed-in screen.
 * - Left: optional icon-only Back arrow (hidden on Home root) + clickable Autofy logo/name (always goes Home).
 * - Right: user profile/avatar dropdown (plus side-panel popout icon in popup mode only).
 */
export default function AppHeader({
  showBack = false,
  onBack,
  onHome,
  badgeLabel,
  badgeTone = 'slate',
  rightSlot = null,
  inSidePanel = false,
  onOpenSidePanel = null,
}) {
  const brandContent = (
    <>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center text-[#114239]">
        <IconLogo className="h-6 w-6" />
      </span>
      <span className="truncate text-[17px] font-bold leading-none tracking-[-0.02em] text-[#114239]">
        {APP_NAME}
      </span>
    </>
  );

  return (
    <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#e5dfd3] bg-[#f6f2e9] px-3.5 py-2.5">
      <div className="flex min-w-0 items-center gap-1.5">
        {showBack && onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            title="Go back"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#114239] transition hover:bg-[#e8e2d6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
          >
            <IconArrowLeft className="h-4 w-4" />
          </button>
        )}

        {onHome ? (
          <button
            type="button"
            onClick={onHome}
            aria-label={`${APP_NAME} home`}
            title="Go to Home"
            className="flex min-w-0 items-center gap-2 rounded-[6px] px-0.5 py-0.5 text-left transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
          >
            {brandContent}
          </button>
        ) : (
          <div className="flex min-w-0 items-center gap-2 px-0.5 py-0.5">
            {brandContent}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {rightSlot || (badgeLabel && <StatusBadge label={badgeLabel} tone={badgeTone} />)}
        {!inSidePanel && onOpenSidePanel && (
          <button
            type="button"
            onClick={onOpenSidePanel}
            title="Open persistent side panel"
            aria-label="Open persistent side panel"
            className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#ddd6c8] bg-white text-xs text-[#4c5652] transition hover:bg-[#faf8f4] hover:text-[#114239] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
          >
            ◫
          </button>
        )}
      </div>
    </header>
  );
}

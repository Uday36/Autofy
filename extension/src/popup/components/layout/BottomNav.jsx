import { IconMail, IconSearch } from '../ui/Icons.jsx';

/**
 * Single shared permanent global bottom navigation for Autofy.
 *
 * Strictly contains ONLY TWO equal-width actions:
 * 1. Auto Email
 * 2. Auto Apply
 *
 * Fill Application is the default Home screen (accessed via Home/Header, never a 3rd tab).
 * Rendered outside the scrollable `<main>` region so it stays permanently fixed on every screen.
 */
export default function BottomNav({ activeTab = null, onOpenAutoEmail, onOpenAutoApply }) {
  const isEmail = activeTab === 'email';
  const isApply = activeTab === 'apply';

  return (
    <nav
      aria-label="Primary feature navigation"
      data-testid="global-bottom-nav"
      className="grid shrink-0 grid-cols-2 gap-2 border-t border-[#e5dfd3] bg-[#f6f2e9] px-3.5 py-2.5"
    >
      <button
        type="button"
        onClick={onOpenAutoEmail}
        aria-current={isEmail ? 'page' : undefined}
        className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-[4px] border px-3 text-[12px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/35 ${
          isEmail
            ? 'border-[#114239] bg-[#114239] text-white shadow-[0_1px_2px_rgba(16,55,48,0.12)]'
            : 'border-[#d8d1c4] bg-white text-[#114239] hover:border-[#bfb6a5] hover:bg-[#faf8f4]'
        }`}
      >
        <IconMail className="h-3.5 w-3.5 shrink-0" />
        <span>Auto Email</span>
      </button>

      <button
        type="button"
        onClick={onOpenAutoApply}
        aria-current={isApply ? 'page' : undefined}
        className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-[4px] border px-3 text-[12px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/35 ${
          isApply
            ? 'border-[#114239] bg-[#114239] text-white shadow-[0_1px_2px_rgba(16,55,48,0.12)]'
            : 'border-[#d8d1c4] bg-white text-[#114239] hover:border-[#bfb6a5] hover:bg-[#faf8f4]'
        }`}
      >
        <IconSearch className="h-3.5 w-3.5 shrink-0" />
        <span>Auto Apply</span>
      </button>
    </nav>
  );
}

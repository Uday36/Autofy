import { useEffect } from 'react';
import { getBannerAutoDismissMs } from '../../utils/uiHelpers.js';

const STYLES = {
  error: 'border-rose-200 bg-rose-50 text-rose-700',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  info: 'border-slate-200 bg-slate-50 text-slate-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
};

export default function Banner({
  tone = 'info',
  message,
  onDismiss,
  autoDismissMs,
}) {
  const dismissDelay = getBannerAutoDismissMs(tone, autoDismissMs);

  useEffect(() => {
    if (!message || !onDismiss || dismissDelay <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => {
      onDismiss();
    }, dismissDelay);
    return () => clearTimeout(timer);
  }, [message, onDismiss, dismissDelay]);

  if (!message) {
    return null;
  }

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={`flex items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-[11px] leading-snug ${STYLES[tone] || STYLES.info}`}
    >
      <span className="min-w-0 flex-1">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="shrink-0 rounded px-1 text-current opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          ×
        </button>
      )}
    </div>
  );
}

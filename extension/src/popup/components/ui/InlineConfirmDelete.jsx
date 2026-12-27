import { useState } from 'react';

export default function InlineConfirmDelete({
  label = 'Delete',
  confirmLabel = 'Confirm',
  busyLabel = '...',
  itemName = 'item',
  disabled = false,
  busy = false,
  onConfirm,
  className = '',
}) {
  const [confirming, setConfirming] = useState(false);

  const handleConfirm = async () => {
    setConfirming(false);
    if (onConfirm) {
      await onConfirm();
    }
  };

  if (confirming) {
    return (
      <span className={`inline-flex items-center gap-1.5 ${className}`}>
        <button
          type="button"
          disabled={disabled || busy}
          aria-label={`Confirm delete ${itemName}`}
          onClick={handleConfirm}
          className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-medium text-white transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
        >
          {busy ? busyLabel : confirmLabel}
        </button>
        <button
          type="button"
          disabled={disabled || busy}
          aria-label={`Cancel delete ${itemName}`}
          onClick={() => setConfirming(false)}
          className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled || busy}
      aria-label={`${label} ${itemName}`}
      onClick={() => setConfirming(true)}
      className={`rounded text-[10px] font-medium text-rose-600 transition hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 ${className}`}
    >
      {busy ? busyLabel : label}
    </button>
  );
}

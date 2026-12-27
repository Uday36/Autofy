import { useMemo, useState } from 'react';
import StatusBadge from '../ui/StatusBadge.jsx';

export default function LastApplicationReuseCard({
  preview,
  busy = false,
  onApplySelected,
}) {
  const [open, setOpen] = useState(false);
  const [checkedMap, setCheckedMap] = useState({});

  const safeItems = useMemo(() => preview?.safeItems || [], [preview]);
  const protectedItems = useMemo(() => preview?.protectedItems || [], [preview]);
  const contextWarnings = useMemo(() => preview?.contextWarnings || [], [preview]);
  const meta = preview?.lastAppMeta;

  if (!meta || (safeItems.length === 0 && contextWarnings.length === 0)) {
    return null;
  }

  const isChecked = (item) =>
    Object.prototype.hasOwnProperty.call(checkedMap, item.fieldId)
      ? Boolean(checkedMap[item.fieldId])
      : !item.outdated;

  const selectedItems = safeItems.filter(isChecked);
  const sourceLabel = [meta.companyName, meta.jobTitle].filter(Boolean).join(' · ') || meta.domain || 'Previous application';

  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-900">
            Use My Last Application
          </p>
          <p className="truncate text-[10px] text-slate-500">
            From {sourceLabel} · {safeItems.length} reusable field{safeItems.length === 1 ? '' : 's'}
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => setOpen((prev) => !prev)}
          className="shrink-0 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-[10px] font-semibold text-indigo-700 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
        >
          {open ? 'Hide' : 'Preview'}
        </button>
      </div>

      {open && (
        <div className="space-y-2 border-t border-slate-100 px-3 py-2.5 text-[10px]">
          {safeItems.length > 0 ? (
            <div className="space-y-1.5">
              <p className="font-semibold text-slate-700">
                Reusable personal fields (confirm before applying)
              </p>
              <ul className="max-h-36 space-y-1 overflow-y-auto">
                {safeItems.map((item) => (
                  <li
                    key={item.fieldId}
                    className="flex items-start gap-2 rounded-md border border-slate-100 bg-slate-50 px-2 py-1.5"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked(item)}
                      onChange={(e) =>
                        setCheckedMap((prev) => ({
                          ...prev,
                          [item.fieldId]: e.target.checked,
                        }))
                      }
                      aria-label={`Reuse ${item.label}`}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-indigo-600"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium text-slate-800">{item.label}</span>
                        {item.outdated && (
                          <StatusBadge label=">30d old" tone="amber" dot={false} />
                        )}
                      </div>
                      <p className="truncate text-slate-600">{item.value}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-slate-500">
              No empty reusable personal fields match this page.
            </p>
          )}

          {protectedItems.length > 0 && (
            <div className="rounded-md bg-slate-50 px-2 py-1.5 text-slate-600">
              <p className="font-medium text-slate-700">
                Protected ({protectedItems.length})
              </p>
              <p className="mt-0.5">
                Existing page values and differing profile edits are never overwritten automatically.
              </p>
            </div>
          )}

          {contextWarnings.length > 0 && (
            <div className="rounded-md border border-amber-200 bg-amber-50/70 px-2 py-1.5 text-amber-800">
              <p className="font-medium">
                Not reused ({contextWarnings.length} job-specific / sensitive)
              </p>
              <p className="mt-0.5">
                Salary, notice period, legal declarations, and company-specific answers always require fresh confirmation.
              </p>
            </div>
          )}

          {safeItems.length > 0 && (
            <div className="flex gap-1.5 pt-1">
              <button
                type="button"
                disabled={busy || selectedItems.length === 0}
                onClick={async () => {
                  await onApplySelected(selectedItems);
                  setOpen(false);
                }}
                className="flex-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
              >
                {busy ? 'Applying...' : `Apply selected (${selectedItems.length})`}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

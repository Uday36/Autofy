import { useState } from 'react';
import StatusBadge from '../ui/StatusBadge.jsx';

export default function FilledFieldsDrawer({
  filled = [],
  skipped = [],
  detection = null,
  displayDomain = null,
  observing = false,
  onRescan,
  onOpenFullPreview,
  onStopDetection,
  onSaveFilledToMemory,
  busy = false,
}) {
  const [showFilled, setShowFilled] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [savedIds, setSavedIds] = useState({});

  return (
    <div className="space-y-1.5">
      {filled.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <button
            type="button"
            aria-expanded={showFilled}
            onClick={() => setShowFilled((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span>Filled fields ({filled.length})</span>
            <span aria-hidden="true" className="text-[10px] text-slate-500">{showFilled ? '▲' : '▼'}</span>
          </button>

          {showFilled && (
            <ul className="max-h-44 space-y-1 overflow-y-auto border-t border-slate-100 px-2.5 py-2">
              {filled.map((item) => (
                <li
                  key={item.fieldId}
                  className="flex items-start justify-between gap-2 rounded-md bg-slate-50 px-2 py-1.5 text-[10px]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-800">{item.label}</p>
                    {item.value && (
                      <p className="truncate text-[10px] text-slate-600">{item.value}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {item.allowSaveToMemory && onSaveFilledToMemory && !savedIds[item.fieldId] && (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await onSaveFilledToMemory(item);
                          if (ok) {
                            setSavedIds((prev) => ({ ...prev, [item.fieldId]: true }));
                          }
                        }}
                        className="rounded px-1.5 py-0.5 text-[10px] font-medium text-indigo-600 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        Save
                      </button>
                    )}
                    {savedIds[item.fieldId] && (
                      <span className="text-[10px] font-medium text-emerald-700">Saved</span>
                    )}
                    <StatusBadge label="Verified" tone="emerald" dot={false} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white">
        <button
          type="button"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <span>
            Form details &amp; skipped{skipped.length > 0 ? ` (${skipped.length})` : ''}
          </span>
          <span aria-hidden="true" className="text-[10px] text-slate-500">{showDetails ? '▲' : '▼'}</span>
        </button>

        {showDetails && (
          <div className="space-y-2 border-t border-slate-100 px-3 py-2.5 text-[10px] text-slate-600">
            <dl className="space-y-1">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Website</dt>
                <dd className="truncate font-medium text-slate-800">{displayDomain || '—'}</dd>
              </div>
              {detection && (
                <>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Detection confidence</dt>
                    <dd className="font-medium text-slate-800">
                      {Math.round((detection.confidence || 0) * 100)}%
                      {observing ? ' · Watching' : ''}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Detected / Sensitive skipped</dt>
                    <dd className="font-medium text-slate-800">
                      {detection.summary?.total || 0} / {detection.summary?.ignoredSensitive || 0}
                    </dd>
                  </div>
                </>
              )}
            </dl>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {onRescan && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onRescan}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                >
                  Rescan page
                </button>
              )}
              {onOpenFullPreview && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onOpenFullPreview}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                >
                  Review all fields
                </button>
              )}
              {observing && onStopDetection && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onStopDetection}
                  className="rounded-md border border-rose-200 bg-white px-2 py-1 text-[10px] font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
                >
                  Stop watching
                </button>
              )}
            </div>

            {skipped.length > 0 && (
              <ul className="max-h-32 space-y-1 overflow-y-auto border-t border-slate-100 pt-2">
                {skipped.map((item) => (
                  <li key={item.fieldId} className="rounded bg-slate-50 px-2 py-1 text-[10px]">
                    <span className="font-medium text-slate-800">{item.label}</span>
                    <span className="text-slate-600"> — {item.reason}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

import {
  CONFIDENCE_THRESHOLDS,
  MATCH_STATUS,
} from '../../../content/autofill/autofillConstants.js';
import StatusBadge from '../ui/StatusBadge.jsx';

const STATUS_META = {
  [MATCH_STATUS.READY]: { label: 'High match', tone: 'emerald' },
  [MATCH_STATUS.NEEDS_REVIEW]: { label: 'Review', tone: 'amber' },
  [MATCH_STATUS.ALREADY_POPULATED]: { label: 'Already set', tone: 'slate' },
  [MATCH_STATUS.CONFLICT_EXISTING]: { label: 'Has value', tone: 'amber' },
  [MATCH_STATUS.MANUAL_ACTION_REQUIRED]: { label: 'Manual', tone: 'indigo' },
  [MATCH_STATUS.SKIPPED]: { label: 'Unmatched', tone: 'slate' },
};

export default function AutofillPreview({
  plan,
  filling,
  hasUploadedResume,
  onChangeItem,
  onApproveHighConfidence,
  onExecute,
  onStop,
  onHighlightField,
  onCancel,
}) {
  const approvedCount = plan.filter((item) => item.approved).length;
  const fillableCount = plan.filter(
    (item) =>
      item.status === MATCH_STATUS.READY ||
      item.status === MATCH_STATUS.NEEDS_REVIEW ||
      item.status === MATCH_STATUS.CONFLICT_EXISTING
  ).length;
  const manualCount = plan.filter(
    (item) => item.status === MATCH_STATUS.MANUAL_ACTION_REQUIRED
  ).length;

  return (
    <section className="space-y-3 rounded-xl border border-indigo-200 bg-white p-3.5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Review Autofill</h3>
          <p className="text-[10px] text-slate-500">
            {fillableCount} match{fillableCount === 1 ? '' : 'es'} · {manualCount} manual ·{' '}
            {approvedCount} selected
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          disabled={filling}
          className="rounded-md border border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] text-slate-600">
        <span>Edits here apply only to this form (saved profile stays unchanged).</span>
        <button
          type="button"
          disabled={filling}
          onClick={onApproveHighConfidence}
          className="shrink-0 font-medium text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
        >
          Select high
        </button>
      </div>

      <ul className="max-h-72 space-y-2 overflow-y-auto pr-0.5">
        {plan.map((item) => {
          const meta = STATUS_META[item.status] || { label: item.status, tone: 'slate' };
          const canToggle =
            item.status === MATCH_STATUS.READY ||
            item.status === MATCH_STATUS.NEEDS_REVIEW ||
            item.status === MATCH_STATUS.CONFLICT_EXISTING;
          const isResumeField = item.matchSource === 'resume_upload';

          return (
            <li
              key={item.fieldId}
              className={`rounded-lg border p-2.5 text-[11px] ${
                item.approved
                  ? 'border-indigo-200 bg-indigo-50/20'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <label className="flex min-w-0 flex-1 items-start gap-1.5">
                  {canToggle && (
                    <input
                      type="checkbox"
                      checked={Boolean(item.approved)}
                      disabled={filling}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        onChangeItem(item.fieldId, {
                          approved: checked,
                          allowOverwrite:
                            item.status === MATCH_STATUS.CONFLICT_EXISTING ? checked : false,
                        });
                      }}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-indigo-600"
                    />
                  )}
                  <span className="min-w-0 truncate font-medium text-slate-900">
                    {item.label}
                  </span>
                </label>
                <StatusBadge label={meta.label} tone={meta.tone} dot={false} />
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600">
                <span className="font-mono">{item.type}</span>
                {item.matchSource && <span>· {item.matchSource}</span>}
                {item.confidence > 0 && (
                  <span>
                    · {Math.round(item.confidence * 100)}%
                    {item.confidence >= CONFIDENCE_THRESHOLDS.HIGH ? ' (high)' : ''}
                  </span>
                )}
              </div>

              {item.status === MATCH_STATUS.CONFLICT_EXISTING && (
                <p className="mt-1 text-[10px] text-amber-700">
                  Existing: <span className="font-medium">{item.currentValue}</span> — checking approves overwrite.
                </p>
              )}

              {canToggle && (
                <input
                  type="text"
                  disabled={filling}
                  value={item.proposedValue}
                  onChange={(e) =>
                    onChangeItem(item.fieldId, {
                      proposedValue: e.target.value,
                    })
                  }
                  aria-label={`Proposed value for ${item.label}`}
                  className="mt-1.5 w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
                />
              )}

              {!canToggle && item.reason && (
                <p className="mt-1 text-[10px] text-slate-500">
                  {item.alreadyCompletedInSession && (
                    <span className="mr-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                      Session verified
                    </span>
                  )}
                  {item.reason}
                </p>
              )}

              {isResumeField && (
                <div className="mt-1.5 flex items-center justify-between gap-2 rounded bg-indigo-50/70 px-2 py-1 text-[10px] text-indigo-800">
                  <span>
                    {hasUploadedResume
                      ? 'Resume ready in Autofy (select file manually)'
                      : 'No resume uploaded in Autofy yet'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onHighlightField(item.fieldId)}
                    className="shrink-0 font-medium underline hover:text-indigo-900"
                  >
                    Highlight
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="flex gap-2 border-t border-slate-100 pt-2.5">
        {!filling ? (
          <button
            type="button"
            disabled={approvedCount === 0}
            onClick={onExecute}
            className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Fill approved fields ({approvedCount})
          </button>
        ) : (
          <button
            type="button"
            onClick={onStop}
            className="flex-1 rounded-lg bg-rose-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-rose-700"
          >
            Stop filling
          </button>
        )}
      </div>

      <p className="text-center text-[10px] text-slate-400">
        Autofy will never submit or click Next/Apply automatically.
      </p>
    </section>
  );
}

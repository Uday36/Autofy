import { useEffect, useState } from 'react';
import OriginBadge from './OriginBadge.jsx';

export default function ResumeSyncModal({
  comparison,
  applying,
  onApply,
  onCancel,
}) {
  const [decisions, setDecisions] = useState({});

  useEffect(() => {
    const initial = {};
    for (const change of comparison?.changes || []) {
      initial[change.changeId] = change.recommendedAction || (change.protectsManual ? 'reject' : 'accept');
    }
    setDecisions(initial);
  }, [comparison]);

  const changes = comparison?.changes || [];
  const acceptedCount = Object.values(decisions).filter((v) => v === 'accept').length;

  const setAction = (changeId, action) => {
    setDecisions((prev) => ({ ...prev, [changeId]: action }));
  };

  const acceptSafeOnly = () => {
    const next = {};
    for (const change of changes) {
      next[change.changeId] = change.protectsManual ? 'reject' : 'accept';
    }
    setDecisions(next);
  };

  const rejectAll = () => {
    const next = {};
    for (const change of changes) {
      next[change.changeId] = 'reject';
    }
    setDecisions(next);
  };

  const handleApply = () => {
    const payload = changes.map((change) => ({
      changeId: change.changeId,
      action: decisions[change.changeId] === 'accept' ? 'accept' : 'reject',
    }));
    onApply(payload);
  };

  return (
    <div className="space-y-3 rounded-xl border border-indigo-200 bg-white p-3.5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Review Resume Changes
          </h3>
          <p className="text-[11px] text-slate-500">
            Source: {comparison?.resume?.originalFileName || 'Uploaded resume'}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          disabled={applying}
          className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          Close
        </button>
      </div>

      {changes.length === 0 ? (
        <div className="rounded-lg bg-emerald-50 p-3 text-center text-xs text-emerald-700">
          Your profile is already up to date with this resume. No new or conflicting changes were found.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[10px] text-slate-600">
            <span>
              {comparison.summary.missingCount} missing · {comparison.summary.newCount} new ·{' '}
              {comparison.summary.changedCount} changed
              {comparison.summary.protectedManualCount > 0
                ? ` · ${comparison.summary.protectedManualCount} manual protected`
                : ''}
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={acceptSafeOnly}
                className="font-medium text-indigo-600 hover:text-indigo-700"
              >
                Accept safe
              </button>
              <button
                type="button"
                onClick={rejectAll}
                className="font-medium text-slate-500 hover:text-slate-700"
              >
                Reject all
              </button>
            </div>
          </div>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-0.5">
            {changes.map((change) => {
              const selected = decisions[change.changeId] || 'reject';
              return (
                <div
                  key={change.changeId}
                  className={`rounded-lg border p-2.5 text-[11px] ${
                    change.protectsManual
                      ? 'border-amber-200 bg-amber-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-slate-800">{change.field}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase ${
                          change.kind === 'changed'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        {change.kind}
                      </span>
                      {change.currentOrigin && <OriginBadge origin={change.currentOrigin} />}
                    </div>

                    <div className="flex shrink-0 overflow-hidden rounded-md border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setAction(change.changeId, 'accept')}
                        className={`px-2 py-0.5 text-[10px] font-medium transition ${
                          selected === 'accept'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => setAction(change.changeId, 'reject')}
                        className={`border-l border-slate-200 px-2 py-0.5 text-[10px] font-medium transition ${
                          selected === 'reject'
                            ? 'bg-slate-700 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Reject
                      </button>
                    </div>
                  </div>

                  {change.currentValue && (
                    <p className="mb-1 text-[10px] text-slate-500">
                      <span className="font-medium text-slate-600">Current:</span>{' '}
                      {change.currentValue}
                    </p>
                  )}
                  <p className="text-[10px] text-slate-800">
                    <span className="font-medium text-emerald-700">From resume:</span>{' '}
                    {change.proposedValue}
                  </p>
                  {change.protectsManual && (
                    <p className="mt-1 text-[10px] text-amber-700">
                      Protected manual value — defaulted to Reject.
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex gap-2 border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={handleApply}
              disabled={applying}
              className="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {applying ? 'Applying...' : `Apply selected (${acceptedCount})`}
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={applying}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </>
      )}
    </div>
  );
}

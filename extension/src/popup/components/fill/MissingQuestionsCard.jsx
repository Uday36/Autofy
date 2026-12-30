import { useEffect, useState } from 'react';
import { isBlockedFromLocalMemory } from '../../../services/userAnswersStore.js';
import { validateManualInlineValue } from '../../utils/fillWorkflow.js';

const BADGE_STYLES = {
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

/**
 * Compact prompt for ONLY genuinely missing, ambiguous, personal-decision,
 * legal, upload, or failed fields. Submitting fills the actual webpage field,
 * verifies acceptance via the content script, and saves confirmed answers to
 * Answer Memory when safe so Autofy does not ask again on future applications.
 */
export default function MissingQuestionsCard({
  items = [],
  busy = false,
  hasResume = false,
  onFillAndRemember,
  onHighlightField,
  onDownloadResume,
}) {
  const [drafts, setDrafts] = useState({});
  const [saveFlags, setSaveFlags] = useState({});
  const [rowErrors, setRowErrors] = useState({});
  const [submittingId, setSubmittingId] = useState(null);
  const [dismissedIds, setDismissedIds] = useState({});

  // Seed default drafts & memory checkboxes whenever the item list updates.
  useEffect(() => {
    setDrafts((prev) => {
      const next = { ...prev };
      for (const item of items) {
        if (next[item.fieldId] === undefined) {
          next[item.fieldId] = item.initialDraft || '';
        }
      }
      return next;
    });
    setSaveFlags((prev) => {
      const next = { ...prev };
      for (const item of items) {
        if (next[item.fieldId] === undefined) {
          const safeToRemember =
            Boolean(item.allowSaveToMemory) &&
            !isBlockedFromLocalMemory(item.label || '');
          next[item.fieldId] = safeToRemember;
        }
      }
      return next;
    });
  }, [items]);

  const visibleItems = items.filter((item) => !dismissedIds[item.fieldId]);
  if (visibleItems.length === 0) {
    return null;
  }

  const handleSubmit = async (item) => {
    const rawVal = drafts[item.fieldId] ?? '';
    const check = validateManualInlineValue(item, rawVal);
    if (!check.ok) {
      setRowErrors((prev) => ({ ...prev, [item.fieldId]: check.error }));
      return;
    }

    setRowErrors((prev) => ({ ...prev, [item.fieldId]: '' }));
    setSubmittingId(item.fieldId);
    try {
      const shouldSave = Boolean(saveFlags[item.fieldId]) && !isBlockedFromLocalMemory(item.label || '');
      const result = await onFillAndRemember(item, check.value, { saveToMemory: shouldSave });
      if (!result?.ok) {
        setRowErrors((prev) => ({
          ...prev,
          [item.fieldId]: result?.error || 'Could not verify this value on the page.',
        }));
      } else if (shouldSave && result?.memorySaved === false && result?.memoryError) {
        setRowErrors((prev) => ({
          ...prev,
          [item.fieldId]: `Filled on page, but Answer Memory save failed: ${result.memoryError}`,
        }));
      }
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <section className="space-y-2 rounded-[4px] border border-[#d8d1c4] bg-white p-3 shadow-[0_1px_2px_rgba(16,55,48,0.04)]">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[12px] font-bold text-[#114239]">
          Questions to confirm ({visibleItems.length})
        </h3>
        <span className="text-[10px] text-[#5c6562]">Saved for reuse</span>
      </div>

      <ul className="space-y-2">
        {visibleItems.map((item) => {
          const badgeCls = BADGE_STYLES[item.badgeTone] || BADGE_STYLES.slate;
          const draft = drafts[item.fieldId] ?? '';
          const isRowBusy = busy || submittingId === item.fieldId;
          const canSave =
            Boolean(item.allowSaveToMemory) &&
            !isBlockedFromLocalMemory(item.label || '');
          const options = Array.isArray(item.options) ? item.options : [];
          const hasOptions = options.length > 0;
          const errorText = rowErrors[item.fieldId] || '';

          return (
            <li
              key={item.fieldId}
              className="space-y-1.5 rounded-[4px] border border-[#ece6da] bg-[#faf8f4] p-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold leading-snug text-[#18221f]">
                    {item.label}
                    {item.required ? <span className="ml-0.5 text-rose-600">*</span> : null}
                  </p>
                  {item.sectionHeading && (
                    <p className="truncate text-[10px] text-[#6a726f]">{item.sectionHeading}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${badgeCls}`}
                  >
                    {item.badgeLabel || 'Action'}
                  </span>
                  {!item.isUnsupportedWidget && (
                    <button
                      type="button"
                      onClick={() => onHighlightField(item.fieldId)}
                      className="text-[10px] font-semibold text-[#114239] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
                    >
                      Find
                    </button>
                  )}
                </div>
              </div>

              {item.reason && (
                <p className="text-[10px] leading-snug text-[#5c6562]">{item.reason}</p>
              )}

              {item.attentionKind === 'resume_upload' && hasResume && (
                <button
                  type="button"
                  onClick={onDownloadResume}
                  className="rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#114239] hover:bg-[#f6f2e9]"
                >
                  Download saved resume
                </button>
              )}

              {item.allowInlineFill && (
                <div className="space-y-1.5">
                  {hasOptions && (item.type === 'select' || item.type === 'custom-select' || item.type === 'radio-group') ? (
                    <select
                      value={draft}
                      aria-label={item.label}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [item.fieldId]: e.target.value }))
                      }
                      className="w-full rounded-[4px] border border-[#d8d1c4] bg-white px-2 py-1.5 text-[11px] text-[#18221f] outline-none focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
                    >
                      <option value="">Select an option...</option>
                      {options.map((opt, idx) => {
                        const val = String(opt?.label || opt?.value || '');
                        return (
                          <option key={`${item.fieldId}:opt:${idx}`} value={val}>
                            {val}
                          </option>
                        );
                      })}
                    </select>
                  ) : item.type === 'textarea' || item.attentionKind === 'open_ended' || item.attentionKind === 'ai_draft' ? (
                    <textarea
                      rows={2}
                      value={draft}
                      aria-label={item.label}
                      placeholder="Enter your verified answer..."
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [item.fieldId]: e.target.value }))
                      }
                      className="w-full resize-none rounded-[4px] border border-[#d8d1c4] bg-white px-2 py-1.5 text-[11px] text-[#18221f] outline-none focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
                    />
                  ) : (
                    <input
                      type={item.type === 'number' ? 'number' : 'text'}
                      value={draft}
                      aria-label={item.label}
                      placeholder="Enter your answer..."
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [item.fieldId]: e.target.value }))
                      }
                      className="w-full rounded-[4px] border border-[#d8d1c4] bg-white px-2 py-1.5 text-[11px] text-[#18221f] outline-none focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
                    />
                  )}

                  <div className="flex items-center justify-between gap-2">
                    {canSave ? (
                      <label className="flex min-w-0 items-center gap-1.5 text-[10px] text-[#4c5652]">
                        <input
                          type="checkbox"
                          checked={Boolean(saveFlags[item.fieldId])}
                          onChange={(e) =>
                            setSaveFlags((prev) => ({
                              ...prev,
                              [item.fieldId]: e.target.checked,
                            }))
                          }
                          className="h-3.5 w-3.5 rounded border-[#c9c1b2] accent-[#114239]"
                        />
                        <span className="truncate">Save to Answer Memory</span>
                      </label>
                    ) : (
                      <span className="text-[10px] text-[#6a726f]">Not saved automatically</span>
                    )}

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() =>
                          setDismissedIds((prev) => ({ ...prev, [item.fieldId]: true }))
                        }
                        className="rounded-[4px] border border-[#d8d1c4] bg-white px-2 py-1 text-[10px] font-medium text-[#5c6562] hover:bg-slate-50"
                      >
                        Later
                      </button>
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => handleSubmit(item)}
                        className="rounded-[4px] bg-[#114239] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#0d332c] disabled:opacity-60"
                      >
                        {submittingId === item.fieldId ? 'Filling...' : canSave && saveFlags[item.fieldId] ? 'Fill & Save' : 'Fill'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {errorText && (
                <p role="alert" className="text-[10px] font-medium text-rose-700">
                  {errorText}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

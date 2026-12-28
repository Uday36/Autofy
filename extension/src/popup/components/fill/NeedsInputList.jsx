import { useState } from 'react';
import { validateManualInlineValue } from '../../utils/fillWorkflow.js';
import StatusBadge from '../ui/StatusBadge.jsx';

export default function NeedsInputList({
  items = [],
  hasUploadedResume = false,
  busyFieldId = null,
  onInlineFill,
  onHighlightField,
  onDownloadResume,
}) {
  const [drafts, setDrafts] = useState({});
  const [saveFlags, setSaveFlags] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});

  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  const getValue = (item) =>
    Object.prototype.hasOwnProperty.call(drafts, item.fieldId)
      ? drafts[item.fieldId]
      : item.initialDraft || '';

  const isSaveEnabled = (item) =>
    Object.prototype.hasOwnProperty.call(saveFlags, item.fieldId)
      ? Boolean(saveFlags[item.fieldId])
      : Boolean(item.allowSaveToMemory);

  const handleSubmit = async (item) => {
    const check = validateManualInlineValue(item, getValue(item));
    if (!check.ok) {
      setFieldErrors((prev) => ({ ...prev, [item.fieldId]: check.error }));
      return;
    }

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[item.fieldId];
      return next;
    });

    if (onInlineFill) {
      const shouldSave = Boolean(item.allowSaveToMemory && isSaveEnabled(item));
      await onInlineFill(item, check.value, { saveToMemory: shouldSave });
    }
  };

  return (
    <section className="space-y-2" aria-label="Fields needing your input">
      <h3 className="px-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
        Needs Your Input ({items.length})
      </h3>

      <ul className="space-y-1.5">
        {items.map((item) => {
          const isBusy = busyFieldId === item.fieldId;
          const isLong =
            item.type === 'textarea' ||
            item.attentionKind === 'open_ended' ||
            item.attentionKind === 'ai_draft';
          const errorMsg = fieldErrors[item.fieldId];
          const warnings = Array.isArray(item.aiWarnings) ? item.aiWarnings : [];
          const safeId = String(item.fieldId || '').replace(/[^a-zA-Z0-9_-]/g, '_');
          const reasonId = item.attentionKind !== 'resume_upload' && item.reason ? `autofy-reason-${safeId}` : null;
          const warningId = warnings.length > 0 ? `autofy-warn-${safeId}` : null;
          const conflictId = item.attentionKind === 'conflict' && item.currentValue ? `autofy-conflict-${safeId}` : null;
          const errorId = errorMsg ? `autofy-err-${safeId}` : null;
          const describedBy = [reasonId, warningId, conflictId, errorId].filter(Boolean).join(' ') || undefined;

          return (
            <li
              key={item.fieldId}
              className="rounded-xl border border-slate-200 bg-white p-2.5 text-[11px]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="min-w-0 flex-1 font-medium text-slate-900">
                  {item.label}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <StatusBadge
                    label={item.badgeLabel || 'Manual'}
                    tone={item.badgeTone || 'slate'}
                    dot={false}
                  />
                  {!item.isUnsupportedWidget && onHighlightField && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onHighlightField(item.fieldId)}
                      className="rounded px-1.5 py-0.5 text-[10px] font-medium text-indigo-600 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                    >
                      Find
                    </button>
                  )}
                </div>
              </div>

              {item.attentionKind === 'resume_upload' && (
                <div className="mt-1 space-y-1.5">
                  <p className="text-[10px] text-slate-600">
                    {hasUploadedResume
                      ? 'Resume saved in Autofy — select the local file manually on the page.'
                      : 'Upload a resume in Profile, then select the file manually on the page.'}
                  </p>
                  {hasUploadedResume && onDownloadResume && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={onDownloadResume}
                      className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[10px] font-medium text-indigo-700 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                    >
                      Download saved resume
                    </button>
                  )}
                </div>
              )}

              {reasonId && (
                <p id={reasonId} className="mt-0.5 text-[10px] leading-snug text-slate-600">
                  {item.reason}
                </p>
              )}

              {warningId && (
                <p id={warningId} className="mt-1 rounded bg-amber-50 px-2 py-1 text-[10px] text-amber-800">
                  {warnings[0]}
                </p>
              )}

              {conflictId && (
                <p id={conflictId} className="mt-1 text-[10px] text-amber-800">
                  Current on page: <span className="font-medium">{item.currentValue}</span>
                </p>
              )}

              {item.allowInlineFill && (
                <div className="mt-2 space-y-1.5">
                  {(item.type === 'radio-group' ||
                    item.type === 'select' ||
                    item.type === 'custom-select') &&
                  Array.isArray(item.options) &&
                  item.options.length > 0 ? (
                    <select
                      disabled={isBusy}
                      value={getValue(item)}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [item.fieldId]: e.target.value }))
                      }
                      aria-label={`Select option for ${item.label}`}
                      aria-invalid={Boolean(errorMsg)}
                      aria-describedby={describedBy}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
                    >
                      <option value="">Choose an option...</option>
                      {item.options.map((opt) => {
                        const optLabel = String(opt?.label || opt?.value || '').trim();
                        return (
                          <option key={optLabel} value={optLabel}>
                            {optLabel}
                          </option>
                        );
                      })}
                    </select>
                  ) : item.type === 'checkbox-group' &&
                    Array.isArray(item.options) &&
                    item.options.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Options for ${item.label}`}>
                      {item.options.map((opt) => {
                        const optLabel = String(opt?.label || opt?.value || '').trim();
                        const selectedList = String(getValue(item) || '')
                          .split(/[\n,;]+/)
                          .map((s) => s.trim())
                          .filter(Boolean);
                        const isPicked = selectedList.some(
                          (s) => s.toLowerCase() === optLabel.toLowerCase()
                        );
                        return (
                          <button
                            key={optLabel}
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              const next = isPicked
                                ? selectedList.filter((s) => s.toLowerCase() !== optLabel.toLowerCase())
                                : [...selectedList, optLabel];
                              setDrafts((prev) => ({
                                ...prev,
                                [item.fieldId]: next.join(', '),
                              }));
                            }}
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                              isPicked
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {isPicked ? '✓ ' : ''}
                            {optLabel}
                          </button>
                        );
                      })}
                    </div>
                  ) : isLong ? (
                    <textarea
                      rows={3}
                      disabled={isBusy}
                      value={getValue(item)}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [item.fieldId]: e.target.value }))
                      }
                      placeholder="Type or edit your answer..."
                      aria-label={`Answer for ${item.label}`}
                      aria-invalid={Boolean(errorMsg)}
                      aria-describedby={describedBy}
                      className="w-full resize-none rounded-lg border border-slate-300 px-2 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
                    />
                  ) : (
                    <input
                      type="text"
                      disabled={isBusy}
                      value={getValue(item)}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [item.fieldId]: e.target.value }))
                      }
                      placeholder={
                        item.attentionKind === 'sensitive'
                          ? 'Enter your answer (not guessed)...'
                          : 'Enter value...'
                      }
                      aria-label={`Value for ${item.label}`}
                      aria-invalid={Boolean(errorMsg)}
                      aria-describedby={describedBy}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
                    />
                  )}

                  {errorId && (
                    <p id={errorId} role="alert" className="text-[10px] text-rose-700">
                      {errorMsg}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    {item.allowSaveToMemory ? (
                      <label className="flex cursor-pointer items-center gap-1.5 text-[10px] text-slate-600">
                        <input
                          type="checkbox"
                          disabled={isBusy}
                          checked={isSaveEnabled(item)}
                          onChange={(e) =>
                            setSaveFlags((prev) => ({
                              ...prev,
                              [item.fieldId]: e.target.checked,
                            }))
                          }
                          className="h-3.5 w-3.5 rounded accent-indigo-600 focus-visible:ring-2 focus-visible:ring-indigo-500"
                        />
                        Save to memory
                      </label>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSubmit(item)}
                      className="rounded-md bg-indigo-600 px-2.5 py-1 text-[10px] font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                    >
                      {isBusy ? 'Filling...' : 'Fill field'}
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

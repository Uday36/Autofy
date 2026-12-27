import { useState } from 'react';
import { DATA_ORIGINS } from '../../../../../shared/constants.js';
import OriginBadge from './OriginBadge.jsx';

const INPUT_CLASSES =
  'w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';

function createTempId() {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Reusable editor for repeatable profile sections (education, experience,
 * internships, projects, certifications, achievements, languages).
 */
export default function RepeatableEntriesSection({
  title,
  addLabel = 'Add item',
  entries = [],
  fields = [],
  emptyText = 'No entries added yet.',
  getTitle,
  getSubtitle,
  onChange,
}) {
  const [editingIndex, setEditingIndex] = useState(null);

  const handleAdd = () => {
    const newEntry = {
      id: createTempId(),
      source: DATA_ORIGINS.MANUAL,
    };
    for (const field of fields) {
      if (field.type === 'checkbox') newEntry[field.key] = false;
      else if (field.type === 'list' || field.type === 'lines') newEntry[field.key] = [];
      else newEntry[field.key] = '';
    }
    const next = [...entries, newEntry];
    onChange(next);
    setEditingIndex(next.length - 1);
  };

  const handleFieldChange = (index, key, value) => {
    const next = entries.map((entry, i) =>
      i === index ? { ...entry, [key]: value, source: DATA_ORIGINS.MANUAL } : entry
    );
    onChange(next);
  };

  const handleRemove = (index) => {
    onChange(entries.filter((_, i) => i !== index));
    setEditingIndex(null);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          {title} ({entries.length})
        </h3>
        <button
          type="button"
          onClick={handleAdd}
          className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700 hover:bg-indigo-100"
        >
          + {addLabel}
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="rounded-md bg-slate-50 py-2.5 text-center text-[11px] text-slate-400">
          {emptyText}
        </p>
      ) : (
        <div className="space-y-1.5">
          {entries.map((entry, index) => {
            const isEditing = editingIndex === index;
            const heading = getTitle(entry) || `${title} item`;
            const subtitle = getSubtitle ? getSubtitle(entry) : '';

            return (
              <div
                key={entry.id || index}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-[11px] font-medium text-slate-800">{heading}</p>
                      <OriginBadge origin={entry.source} />
                    </div>
                    {subtitle && (
                      <p className="truncate text-[10px] text-slate-500">{subtitle}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingIndex(isEditing ? null : index)}
                      className="text-[10px] font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      {isEditing ? 'Done' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(index)}
                      className="text-[10px] font-medium text-rose-600 hover:text-rose-700"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-2 space-y-1.5 border-t border-slate-200 pt-2">
                    {fields.map((field) => {
                      const val = entry[field.key];
                      if (field.type === 'checkbox') {
                        return (
                          <label
                            key={field.key}
                            className="flex items-center gap-1.5 text-[11px] text-slate-700"
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(val)}
                              onChange={(e) =>
                                handleFieldChange(index, field.key, e.target.checked)
                              }
                            />
                            {field.label}
                          </label>
                        );
                      }

                      if (field.type === 'textarea') {
                        return (
                          <div key={field.key}>
                            <label className="mb-0.5 block text-[10px] font-medium text-slate-600">
                              {field.label}
                            </label>
                            <textarea
                              rows={2}
                              value={val || ''}
                              placeholder={field.placeholder || ''}
                              onChange={(e) => handleFieldChange(index, field.key, e.target.value)}
                              className={INPUT_CLASSES}
                            />
                          </div>
                        );
                      }

                      if (field.type === 'lines') {
                        return (
                          <div key={field.key}>
                            <label className="mb-0.5 block text-[10px] font-medium text-slate-600">
                              {field.label} (one per line)
                            </label>
                            <textarea
                              rows={2}
                              value={Array.isArray(val) ? val.join('\n') : ''}
                              placeholder={field.placeholder || ''}
                              onChange={(e) =>
                                handleFieldChange(
                                  index,
                                  field.key,
                                  e.target.value
                                    .split('\n')
                                    .map((line) => line.trim())
                                    .filter(Boolean)
                                )
                              }
                              className={INPUT_CLASSES}
                            />
                          </div>
                        );
                      }

                      if (field.type === 'list') {
                        return (
                          <div key={field.key}>
                            <label className="mb-0.5 block text-[10px] font-medium text-slate-600">
                              {field.label} (comma-separated)
                            </label>
                            <input
                              type="text"
                              value={Array.isArray(val) ? val.join(', ') : ''}
                              placeholder={field.placeholder || ''}
                              onChange={(e) =>
                                handleFieldChange(
                                  index,
                                  field.key,
                                  e.target.value
                                    .split(',')
                                    .map((item) => item.trim())
                                    .filter(Boolean)
                                )
                              }
                              className={INPUT_CLASSES}
                            />
                          </div>
                        );
                      }

                      return (
                        <div key={field.key}>
                          <label className="mb-0.5 block text-[10px] font-medium text-slate-600">
                            {field.label}
                          </label>
                          <input
                            type={field.type || 'text'}
                            value={val || ''}
                            placeholder={field.placeholder || ''}
                            onChange={(e) => handleFieldChange(index, field.key, e.target.value)}
                            className={INPUT_CLASSES}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

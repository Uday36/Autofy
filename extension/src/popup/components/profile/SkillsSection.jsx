import { useState } from 'react';
import { SKILL_CATEGORIES } from '../../../../../shared/constants.js';

const CATEGORY_LABELS = {
  technical: 'Technical',
  programming: 'Programming',
  frameworks: 'Frameworks',
  tools: 'Tools',
  databases: 'Databases',
};

export default function SkillsSection({ skills, onChangeSkills }) {
  const [activeCategory, setActiveCategory] = useState('technical');
  const [draft, setDraft] = useState('');

  const currentItems = skills?.[activeCategory] || [];

  const handleAdd = (event) => {
    if (event) {
      event.preventDefault();
    }
    const cleaned = draft.trim();
    if (!cleaned) {
      return;
    }

    const exists = currentItems.some(
      (item) => item.toLowerCase() === cleaned.toLowerCase()
    );
    if (exists) {
      setDraft('');
      return;
    }

    onChangeSkills(activeCategory, [...currentItems, cleaned]);
    setDraft('');
  };

  const handleRemove = (category, valueToRemove) => {
    const next = (skills?.[category] || []).filter((item) => item !== valueToRemove);
    onChangeSkills(category, next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {SKILL_CATEGORIES.map((category) => {
          const count = (skills?.[category] || []).length;
          const isActive = activeCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`rounded-md px-2 py-1 text-[10px] font-medium transition ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {CATEGORY_LABELS[category]} {count > 0 ? `(${count})` : ''}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleAdd} className="flex gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Add ${CATEGORY_LABELS[activeCategory].toLowerCase()} skill...`}
          className="min-w-0 flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
        <button
          type="submit"
          className="shrink-0 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
        >
          Add
        </button>
      </form>

      {currentItems.length === 0 ? (
        <p className="rounded-md bg-slate-50 py-3 text-center text-[11px] text-slate-400">
          No {CATEGORY_LABELS[activeCategory].toLowerCase()} skills added yet.
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {currentItems.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-800"
            >
              {skill}
              <button
                type="button"
                aria-label={`Remove ${skill}`}
                onClick={() => handleRemove(activeCategory, skill)}
                className="text-slate-400 hover:text-rose-600"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import {
  createAnswerMemory,
  deleteAnswerMemory,
  fetchAnswerMemories,
  updateAnswerMemory,
} from '../../../services/api.js';
import {
  deleteLocalSavedAnswer,
  getLocalSavedAnswers,
  updateLocalSavedAnswer,
} from '../../../services/userAnswersStore.js';
import Banner from '../ui/Banner.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import LoadingState from '../ui/LoadingState.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';

const SOURCE_LABELS = {
  user_approved: 'Approved AI',
  user_edited: 'Edited',
  user_custom: 'Custom',
};

export default function AnswerMemorySection({
  user = null,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const userId = user?.id || user?._id || '';
  const [items, setItems] = useState([]);
  const [localItems, setLocalItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [newHint, setNewHint] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editQuestion, setEditQuestion] = useState('');
  const [editAnswer, setEditAnswer] = useState('');
  const [editHint, setEditHint] = useState('');

  const loadMemories = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const res = await fetchAnswerMemories(50);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to load saved answers.');
        return;
      }
      setItems(res.data?.items || []);
      if (userId) {
        const local = await getLocalSavedAnswers(userId);
        setLocalItems(local);
      } else {
        setLocalItems([]);
      }
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized, userId]);

  useEffect(() => {
    loadMemories();
  }, [loadMemories]);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setBusyId('create');
    try {
      const res = await createAnswerMemory({
        questionText: newQuestion.trim(),
        answerText: newAnswer.trim(),
        jobContextHint: newHint.trim(),
        source: 'user_custom',
      });
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Could not save answer.');
        return;
      }
      setItems((prev) => [res.data.item, ...prev]);
      setNewQuestion('');
      setNewAnswer('');
      setNewHint('');
      setShowAddForm(false);
      setSuccessMessage('Saved to answer memory.');
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditQuestion(item.questionText || '');
    setEditAnswer(item.answerText || '');
    setEditHint(item.jobContextHint || '');
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleSaveEdit = async (id) => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setBusyId(id);
    try {
      const res = await updateAnswerMemory(id, {
        questionText: editQuestion.trim(),
        answerText: editAnswer.trim(),
        jobContextHint: editHint.trim(),
      });
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Could not update saved answer.');
        return;
      }
      setItems((prev) => prev.map((it) => (it.id === id ? res.data.item : it)));
      setEditingId(null);
      setSuccessMessage('Saved answer updated.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveLocalEdit = async (id) => {
    if (!userId) return;
    setErrorMessage('');
    setSuccessMessage('');
    setBusyId(id);
    try {
      const res = await updateLocalSavedAnswer(userId, id, {
        questionText: editQuestion.trim(),
        answerText: editAnswer.trim(),
      });
      if (!res.ok) {
        setErrorMessage(res.error || 'Could not update local answer.');
        return;
      }
      setLocalItems((prev) => prev.map((it) => (it.id === id ? res.entry : it)));
      setEditingId(null);
      setSuccessMessage('Saved answer updated.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteLocal = async (id) => {
    if (!userId) return;
    setErrorMessage('');
    setSuccessMessage('');
    setBusyId(id);
    try {
      await deleteLocalSavedAnswer(userId, id);
      setLocalItems((prev) => prev.filter((it) => it.id !== id));
      if (editingId === id) setEditingId(null);
      setSuccessMessage('Saved answer deleted.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setBusyId(id);
    try {
      const res = await deleteAnswerMemory(id);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Could not delete saved answer.');
        return;
      }
      setItems((prev) => prev.filter((it) => it.id !== id));
      if (editingId === id) setEditingId(null);
      setSuccessMessage('Saved answer deleted.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-2.5">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={successMessage} onDismiss={() => setSuccessMessage('')} />
      )}

      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-slate-900">Saved Answers</h3>
            <p className="text-[10px] text-slate-500">
              Re-evaluated against each new job before reuse.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setErrorMessage('');
            }}
            className="shrink-0 rounded-md bg-indigo-600 px-2.5 py-1 text-[10px] font-medium text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {showAddForm ? 'Close' : '+ Add'}
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleCreate} className="space-y-2 border-t border-slate-100 pt-2.5">
            <input
              type="text"
              required
              minLength={3}
              maxLength={400}
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="Question (e.g., What are your strengths?)"
              aria-label="Question text"
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            <textarea
              rows={3}
              required
              maxLength={2500}
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              placeholder="Your verified answer..."
              aria-label="Answer text"
              className="w-full resize-none rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            <input
              type="text"
              maxLength={200}
              value={newHint}
              onChange={(e) => setNewHint(e.target.value)}
              placeholder="Optional context (e.g., Backend Engineer @ Acme)"
              aria-label="Optional job context hint"
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] text-slate-700 outline-none focus:border-indigo-500"
            />
            <p className="text-[10px] text-slate-500">
              Sensitive answers (salary, notice period, work authorization, demographics) are blocked from memory.
            </p>
            <button
              type="submit"
              disabled={busyId === 'create'}
              className="w-full rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
            >
              {busyId === 'create' ? 'Saving...' : 'Save answer'}
            </button>
          </form>
        )}
      </section>

      {loading ? (
        <LoadingState message="Loading saved answers..." />
      ) : items.length === 0 && localItems.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-xs font-medium text-slate-700">No saved answers yet</p>
          <p className="mt-1 text-[10px] text-slate-500">
            Check &quot;Save to Answer Memory&quot; when answering a question on Fill, or click + Add above.
          </p>
        </section>
      ) : (
        <div className="space-y-3">
        {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            const isBusy = busyId === item.id;
            return (
              <li
                key={item.id}
                className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3 text-[11px]"
              >
                {isEditing ? (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={editQuestion}
                      aria-label="Edit saved question"
                      onChange={(e) => setEditQuestion(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                    <textarea
                      rows={3}
                      value={editAnswer}
                      aria-label="Edit saved answer"
                      onChange={(e) => setEditAnswer(e.target.value)}
                      className="w-full resize-none rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                    <input
                      type="text"
                      value={editHint}
                      aria-label="Edit optional context hint"
                      onChange={(e) => setEditHint(e.target.value)}
                      placeholder="Optional context hint"
                      className="w-full rounded-md border border-slate-200 px-2 py-1 text-[10px] text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSaveEdit(item.id)}
                        className="flex-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[10px] font-medium text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                      >
                        {isBusy ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setEditingId(null)}
                        className="rounded-md border border-slate-200 px-2.5 py-1 text-[10px] font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 flex-1 font-medium text-slate-900">
                        {item.questionText}
                      </p>
                      <StatusBadge
                        label={SOURCE_LABELS[item.source] || 'Saved'}
                        tone="indigo"
                        dot={false}
                      />
                    </div>
                    <p className="whitespace-pre-wrap text-[10px] leading-relaxed text-slate-600">
                      {item.answerText}
                    </p>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-1.5 text-[10px] text-slate-500">
                      <span className="truncate">
                        {item.jobContextHint ||
                          [item.category, item.contextKey]
                            .filter(Boolean)
                            .join(' · ')
                            .replace(/_/g, ' ') ||
                          item.normalizedTopic.replace(/_/g, ' ')}
                        {item.usageCount > 0 ? ` · used ${item.usageCount}x` : ''}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => startEdit(item)}
                          className="rounded font-medium text-indigo-600 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                          Edit
                        </button>
                        <InlineConfirmDelete
                          itemName={item.questionText || 'saved answer'}
                          disabled={isBusy}
                          busy={isBusy}
                          onConfirm={() => handleDelete(item.id)}
                        />
                      </div>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        )}

        {localItems.length > 0 && (
          <section className="space-y-2">
            <p className="px-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Confirmed form answers ({localItems.length})
            </p>
            <ul className="space-y-2">
              {localItems.map((item) => {
                const isEditing = editingId === item.id;
                const isBusy = busyId === item.id;
                return (
                  <li
                    key={item.id}
                    className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3 text-[11px]"
                  >
                    {isEditing ? (
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={editQuestion}
                          aria-label="Edit local saved question"
                          onChange={(e) => setEditQuestion(e.target.value)}
                          className="w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                        <textarea
                          rows={2}
                          value={editAnswer}
                          aria-label="Edit local saved answer"
                          onChange={(e) => setEditAnswer(e.target.value)}
                          className="w-full resize-none rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSaveLocalEdit(item.id)}
                            className="flex-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[10px] font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                          >
                            {isBusy ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setEditingId(null)}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-[10px] font-medium text-slate-600 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 flex-1 font-medium text-slate-900">
                            {item.questionText}
                          </p>
                          <StatusBadge label="Confirmed" tone="emerald" dot={false} />
                        </div>
                        <p className="whitespace-pre-wrap text-[10px] leading-relaxed text-slate-600">
                          {item.answerText}
                        </p>
                        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-1.5 text-[10px] text-slate-500">
                          <span className="truncate">
                            {[item.category, item.contextKey]
                              .filter(Boolean)
                              .join(' · ')
                              .replace(/_/g, ' ') || 'Confirmed locally'}
                          </span>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => startEdit(item)}
                              className="rounded font-medium text-indigo-600 hover:text-indigo-700"
                            >
                              Edit
                            </button>
                            <InlineConfirmDelete
                              itemName={item.questionText || 'saved answer'}
                              disabled={isBusy}
                              busy={isBusy}
                              onConfirm={() => handleDeleteLocal(item.id)}
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        </div>
      )}
    </div>
  );
}

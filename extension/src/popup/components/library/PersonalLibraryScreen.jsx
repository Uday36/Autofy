import { useCallback, useEffect, useState } from 'react';
import {
  createLibraryEntry,
  deleteLibraryEntry,
  fetchLibraryEntries,
  seedInitialPersonalLibrary,
  updateLibraryEntry,
} from '../../../services/api.js';
import { invalidatePersonalLibraryCache } from '../../../services/personalLibraryClient.js';
import Banner from '../ui/Banner.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import LoadingState from '../ui/LoadingState.jsx';

const OWNER_SEED_EMAIL = 'usahu4996@gmail.com';

/**
 * Simple two-field Personal Answer Library screen.
 * Every visible record contains ONLY:
 * 1. Question
 * 2. Answer
 *
 * Provides Search, Add Question, Edit, and Delete.
 * Internal persistence, ownership, and linking remain handled by the backend.
 */
export default function PersonalLibraryScreen({
  user = null,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const userEmail = String(user?.email || '').trim().toLowerCase();
  const canSeedOwner = userEmail === OWNER_SEED_EMAIL;

  const [entries, setEntries] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Add / Edit form (strictly two fields: Question + Answer)
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [questionInput, setQuestionInput] = useState('');
  const [answerInput, setAnswerInput] = useState('');

  const handleAuthOrError = useCallback(
    (res, fallback) => {
      if (res?.status === 401 && onUnauthorized) {
        onUnauthorized(res.error);
        return true;
      }
      setErrorMessage(res?.error || fallback);
      return false;
    },
    [onUnauthorized]
  );

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetchLibraryEntries({ q: search.trim(), limit: 1000 });
      if (!res.ok) {
        const msg = res.error || 'Could not load Personal Answer Library.';
        setLoadError(msg);
        handleAuthOrError(res, msg);
        return;
      }
      const list = Array.isArray(res.data?.items) ? res.data.items : [];
      setEntries(list);
      setTotal(Number(res.data?.total ?? list.length));
    } catch {
      const msg = 'Could not load Personal Answer Library. Check your connection and retry.';
      setLoadError(msg);
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  }, [search, handleAuthOrError]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setQuestionInput('');
    setAnswerInput('');
  };

  const openAddForm = () => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setEditingId(null);
    setQuestionInput('');
    setAnswerInput('');
    setShowForm(true);
  };

  const openEditForm = (entry) => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setEditingId(entry.id);
    setQuestionInput(entry.question || '');
    setAnswerInput(entry.answer || '');
    setShowForm(true);
  };

  const afterMutation = async (message) => {
    invalidatePersonalLibraryCache(user?.id || user?._id || '');
    setSuccessMessage(message);
    await loadEntries();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanQ = questionInput.trim();
    const cleanA = answerInput.trim();
    if (!cleanQ) {
      setErrorMessage('Enter a question.');
      return;
    }
    if (!cleanA) {
      setErrorMessage('Enter an answer.');
      return;
    }

    setBusy(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const res = editingId
        ? await updateLibraryEntry(editingId, { question: cleanQ, answer: cleanA })
        : await createLibraryEntry({ question: cleanQ, answer: cleanA });
      if (!res.ok) {
        handleAuthOrError(res, 'Could not save question.');
        return;
      }
      const wasEdit = Boolean(editingId);
      resetForm();
      await afterMutation(wasEdit ? 'Question updated.' : 'Question added.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    setBusy(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const res = await deleteLibraryEntry(id);
      if (!res.ok) {
        handleAuthOrError(res, 'Could not delete question.');
        return;
      }
      if (editingId === id) resetForm();
      await afterMutation('Question deleted.');
    } finally {
      setBusy(false);
    }
  };

  const handleImportInitial = async () => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setBusy(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const res = await seedInitialPersonalLibrary();
      if (!res.ok) {
        handleAuthOrError(res, 'Could not load saved dataset.');
        return;
      }
      await afterMutation('Personal Answer Library updated.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[14px] font-bold text-[#114239]">Personal Answer Library</h2>
          <p className="text-[11px] text-[#5c6562]">
            {total} {total === 1 ? 'question' : 'questions'} saved
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {canSeedOwner && entries.length === 0 && !loading && !loadError && (
            <button
              type="button"
              disabled={busy}
              onClick={handleImportInitial}
              className="rounded-[4px] border border-[#114239] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#114239] hover:bg-[#edf6ef] disabled:opacity-60"
            >
              Load My Answers
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={openAddForm}
            className="rounded-[4px] bg-[#114239] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0d332c] disabled:opacity-60"
          >
            Add Question
          </button>
        </div>
      </div>

      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={successMessage} onDismiss={() => setSuccessMessage('')} />
      )}

      {/* Search */}
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search questions or answers..."
        aria-label="Search Personal Answer Library"
        className="h-8 w-full rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 text-[11px] outline-none focus:border-[#114239]"
      />

      {/* Add / Edit Question Form — strictly two fields */}
      {showForm && (
        <form onSubmit={handleSave} className="space-y-2 rounded-[4px] border border-[#d8d1c4] bg-white p-3">
          <p className="text-[11px] font-bold text-[#114239]">
            {editingId ? 'Edit Question' : 'Add Question'}
          </p>
          <div className="space-y-1">
            <label htmlFor="pal-question-input" className="block text-[10.5px] font-semibold text-[#3b4441]">
              Question
            </label>
            <input
              id="pal-question-input"
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="Enter question"
              aria-label="Question"
              className="h-8 w-full rounded-[4px] border border-[#d8d1c4] px-2 text-[11px] outline-none focus:border-[#114239]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pal-answer-input" className="block text-[10.5px] font-semibold text-[#3b4441]">
              Answer
            </label>
            <textarea
              id="pal-answer-input"
              rows={3}
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              placeholder="Enter answer"
              aria-label="Answer"
              className="w-full rounded-[4px] border border-[#d8d1c4] p-2 text-[11px] outline-none focus:border-[#114239]"
            />
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={resetForm}
              className="rounded px-2.5 py-1 text-[11px] text-[#5c6562] hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded bg-[#114239] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0d332c] disabled:opacity-60"
            >
              {editingId ? 'Save Changes' : 'Save'}
            </button>
          </div>
        </form>
      )}

      {/* Main List — strictly Question + Answer */}
      {loading ? (
        <LoadingState message="Loading Personal Answer Library..." />
      ) : loadError ? (
        <div
          role="alert"
          className="space-y-2 rounded-[4px] border border-rose-200 bg-rose-50 p-4 text-center text-[11px] text-rose-800"
        >
          <p className="font-semibold">Could not load Personal Answer Library.</p>
          <p className="text-[10.5px]">{loadError}</p>
          <button
            type="button"
            onClick={loadEntries}
            className="rounded-[4px] border border-rose-300 bg-white px-3 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-[4px] border border-[#dcd5c8] bg-white p-5 text-center text-[12px] text-[#5c6562]">
          {search.trim() ? 'No matching questions found.' : 'No questions saved yet.'}
        </div>
      ) : (
        <ul className="space-y-1.5" aria-label="Saved questions and answers">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-[4px] border border-[#dcd5c8] bg-white p-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                  <div>
                    <p className="text-[10px] font-semibold text-[#6a726f]">Question</p>
                    <p className="text-[12px] font-semibold text-[#18221f]">{entry.question}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-[#6a726f]">Answer</p>
                    <p className="whitespace-pre-wrap break-words text-[11px] text-[#2f3936]">
                      {entry.answer}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openEditForm(entry)}
                    className="text-[10px] font-semibold text-[#114239] hover:underline"
                  >
                    Edit
                  </button>
                  <InlineConfirmDelete
                    label="Delete"
                    confirmLabel="Confirm"
                    disabled={busy}
                    onConfirm={() => handleDelete(entry.id)}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

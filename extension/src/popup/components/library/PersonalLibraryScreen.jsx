import { useCallback, useEffect, useState } from 'react';
import {
  createLibraryAnswer,
  createLibraryQuestion,
  deleteLibraryAnswer,
  deleteLibraryQuestion,
  fetchLibraryAnswerDetail,
  fetchLibraryAnswers,
  fetchLibraryQuestionDetail,
  fetchLibraryQuestions,
  linkLibraryAnswer,
  seedInitialPersonalLibrary,
  unlinkLibraryAnswer,
  updateLibraryAnswer,
  updateLibraryQuestion,
} from '../../../services/api.js';
import { invalidatePersonalLibraryCache } from '../../../services/personalLibraryClient.js';
import Banner from '../ui/Banner.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import LoadingState from '../ui/LoadingState.jsx';

const CATEGORIES = [
  'all', 'personal', 'links', 'education', 'internship', 'employment',
  'projects', 'skills', 'certifications', 'achievements', 'activities',
  'summary', 'common', 'general',
];

const ANSWER_TYPES = [
  'text', 'short', 'medium', 'detailed', 'phone', 'date', 'url',
  'select', 'radio', 'checkbox', 'skills', 'education', 'project', 'boolean',
];

const OWNER_SEED_EMAIL = 'usahu4996@gmail.com';

/**
 * Independent Personal Answer Library management screen.
 * Strictly separate from Resume Profile, Answer Memory, and Fill Application.
 * Allows creating/editing/deleting questions and answers, linking/unlinking
 * reusable M:N relationships, and confirming destructive actions clearly.
 */
export default function PersonalLibraryScreen({
  user = null,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const userEmail = String(user?.email || '').trim().toLowerCase();
  const canSeedOwner = userEmail === OWNER_SEED_EMAIL;

  const [tab, setTab] = useState('questions'); // 'questions' | 'answers'
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Selected detail panels for M:N link management
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);

  // Add / edit question form
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [qForm, setQForm] = useState({ questionText: '', category: 'general', description: '' });

  // Add / edit answer form
  const [editingAnswerId, setEditingAnswerId] = useState(null);
  const [showAnswerForm, setShowAnswerForm] = useState(false);
  const [linkAfterCreateQId, setLinkAfterCreateQId] = useState(null);
  const [aForm, setAForm] = useState({
    answerText: '',
    category: 'general',
    answerType: 'text',
    context: '',
    applicableRoles: '',
    priority: 5,
    approved: true,
    notes: '',
  });

  // Link picker state
  const [linkTargetId, setLinkTargetId] = useState('');
  const [linkPriority, setLinkPriority] = useState(5);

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

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setErrorMessage('');
    try {
      const [qRes, aRes] = await Promise.all([
        fetchLibraryQuestions({ q: search.trim(), category, limit: 250 }),
        fetchLibraryAnswers({ q: search.trim(), category, limit: 250 }),
      ]);
      if (!qRes.ok) {
        const msg = qRes.error || 'Could not load Personal Answer Library questions.';
        setLoadError(msg);
        handleAuthOrError(qRes, msg);
        return;
      }
      if (!aRes.ok) {
        const msg = aRes.error || 'Could not load Personal Answer Library answers.';
        setLoadError(msg);
        handleAuthOrError(aRes, msg);
        return;
      }
      setQuestions(Array.isArray(qRes.data?.items) ? qRes.data.items : []);
      setAnswers(Array.isArray(aRes.data?.items) ? aRes.data.items : []);
    } catch {
      const msg = 'Could not load Personal Answer Library. Check your connection and retry.';
      setLoadError(msg);
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  }, [search, category, handleAuthOrError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const afterMutation = async (msg) => {
    invalidatePersonalLibraryCache();
    setSuccessMessage(msg);
    await loadData();
    if (selectedQuestion?.id) {
      const d = await fetchLibraryQuestionDetail(selectedQuestion.id);
      if (d.ok) setSelectedQuestion(d.data.question);
    }
    if (selectedAnswer?.id) {
      const d = await fetchLibraryAnswerDetail(selectedAnswer.id);
      if (d.ok) setSelectedAnswer(d.data.answer);
    }
  };

  const openQuestionDetail = async (id) => {
    setErrorMessage('');
    setBusy(true);
    try {
      const res = await fetchLibraryQuestionDetail(id);
      if (!res.ok) {
        handleAuthOrError(res, 'Could not load question details.');
        return;
      }
      setSelectedQuestion(res.data.question);
      setLinkTargetId('');
    } finally {
      setBusy(false);
    }
  };

  const openAnswerDetail = async (id) => {
    setErrorMessage('');
    setBusy(true);
    try {
      const res = await fetchLibraryAnswerDetail(id);
      if (!res.ok) {
        handleAuthOrError(res, 'Could not load answer details.');
        return;
      }
      setSelectedAnswer(res.data.answer);
      setLinkTargetId('');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (!qForm.questionText.trim()) {
      setErrorMessage('Enter a question.');
      return;
    }
    setBusy(true);
    setErrorMessage('');
    try {
      const res = editingQuestionId
        ? await updateLibraryQuestion(editingQuestionId, {
            questionText: qForm.questionText.trim(),
            category: qForm.category,
            description: qForm.description.trim(),
          })
        : await createLibraryQuestion({
            questionText: qForm.questionText.trim(),
            category: qForm.category,
            description: qForm.description.trim(),
          });
      if (!res.ok) {
        handleAuthOrError(res, 'Could not save question.');
        return;
      }
      setShowQuestionForm(false);
      setEditingQuestionId(null);
      setQForm({ questionText: '', category: 'general', description: '' });
      await afterMutation(editingQuestionId ? 'Question updated.' : 'Question added.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteQuestion = async (id) => {
    setBusy(true);
    setErrorMessage('');
    try {
      const res = await deleteLibraryQuestion(id);
      if (!res.ok) {
        handleAuthOrError(res, 'Could not delete question.');
        return;
      }
      if (selectedQuestion?.id === id) setSelectedQuestion(null);
      await afterMutation('Question deleted. Linked answers were kept.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAnswer = async (e) => {
    e.preventDefault();
    if (!aForm.answerText.trim()) {
      setErrorMessage('Enter an answer.');
      return;
    }
    setBusy(true);
    setErrorMessage('');
    try {
      const roles = String(aForm.applicableRoles || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        answerText: aForm.answerText.trim(),
        category: aForm.category,
        answerType: aForm.answerType,
        context: aForm.context.trim(),
        applicableRoles: roles,
        priority: Math.max(1, Math.min(100, Number(aForm.priority) || 5)),
        approved: Boolean(aForm.approved),
        notes: aForm.notes.trim(),
      };
      const res = editingAnswerId
        ? await updateLibraryAnswer(editingAnswerId, payload)
        : await createLibraryAnswer(payload);
      if (!res.ok) {
        handleAuthOrError(res, 'Could not save answer.');
        return;
      }
      if (!editingAnswerId && linkAfterCreateQId && res.data?.answer?.id) {
        await linkLibraryAnswer({
          questionId: linkAfterCreateQId,
          answerId: res.data.answer.id,
          priority: payload.priority,
        });
      }
      setShowAnswerForm(false);
      setEditingAnswerId(null);
      setLinkAfterCreateQId(null);
      setAForm({
        answerText: '',
        category: 'general',
        answerType: 'text',
        context: '',
        applicableRoles: '',
        priority: 5,
        approved: true,
        notes: '',
      });
      await afterMutation(editingAnswerId ? 'Answer updated.' : 'Answer saved.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAnswer = async (id) => {
    setBusy(true);
    setErrorMessage('');
    try {
      const res = await deleteLibraryAnswer(id);
      if (!res.ok) {
        handleAuthOrError(res, 'Could not delete answer.');
        return;
      }
      if (selectedAnswer?.id === id) setSelectedAnswer(null);
      await afterMutation('Answer deleted and removed from linked questions.');
    } finally {
      setBusy(false);
    }
  };

  const handleLinkExisting = async (questionId, answerId) => {
    if (!questionId || !answerId) return;
    setBusy(true);
    setErrorMessage('');
    try {
      const res = await linkLibraryAnswer({
        questionId,
        answerId,
        priority: Math.max(1, Math.min(100, Number(linkPriority) || 5)),
      });
      if (!res.ok) {
        handleAuthOrError(res, 'Could not link answer.');
        return;
      }
      setLinkTargetId('');
      await afterMutation('Linked successfully.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnlink = async (questionId, answerId) => {
    setBusy(true);
    setErrorMessage('');
    try {
      const res = await unlinkLibraryAnswer(questionId, answerId);
      if (!res.ok) {
        handleAuthOrError(res, 'Could not unlink.');
        return;
      }
      await afterMutation('Unlinked. Both question and answer were kept.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedInitial = async () => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setBusy(true);
    setErrorMessage('');
    try {
      const res = await seedInitialPersonalLibrary();
      if (!res.ok) {
        handleAuthOrError(res, 'Could not import initial dataset.');
        return;
      }
      await afterMutation(
        `Imported ${res.data?.questionsCreated || 0} questions, ${res.data?.answersCreated || 0} answers, ${res.data?.linksCreated || 0} links.`
      );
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
            Reusable questions, approved answers, and links shared across Fill, Auto Apply, and Tailor.
          </p>
        </div>
        {canSeedOwner && questions.length === 0 && !loading && !loadError && (
          <button
            type="button"
            disabled={busy}
            onClick={handleSeedInitial}
            className="shrink-0 rounded-[4px] bg-[#114239] px-2.5 py-1.5 text-[10px] font-semibold text-white hover:bg-[#0d332c] disabled:opacity-60"
          >
            Import My Data
          </button>
        )}
      </div>

      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={successMessage} onDismiss={() => setSuccessMessage('')} />
      )}

      {/* Tabs + Add action */}
      <div className="flex items-center justify-between gap-2">
        <div role="tablist" aria-label="Library sections" className="inline-flex rounded-full bg-[#efebe2] p-[3px]">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'questions'}
            onClick={() => { setTab('questions'); setSelectedAnswer(null); }}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
              tab === 'questions' ? 'bg-white text-[#18221f] shadow-xs' : 'text-[#525b58]'
            }`}
          >
            Questions ({questions.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'answers'}
            onClick={() => { setTab('answers'); setSelectedQuestion(null); }}
            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
              tab === 'answers' ? 'bg-white text-[#18221f] shadow-xs' : 'text-[#525b58]'
            }`}
          >
            Answers ({answers.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (tab === 'questions') {
              setEditingQuestionId(null);
              setQForm({ questionText: '', category: category === 'all' ? 'general' : category, description: '' });
              setShowQuestionForm((prev) => !prev);
              setShowAnswerForm(false);
            } else {
              setEditingAnswerId(null);
              setLinkAfterCreateQId(null);
              setAForm({
                answerText: '',
                category: category === 'all' ? 'general' : category,
                answerType: 'text',
                context: '',
                applicableRoles: '',
                priority: 5,
                approved: true,
                notes: '',
              });
              setShowAnswerForm((prev) => !prev);
              setShowQuestionForm(false);
            }
          }}
          className="rounded-[4px] border border-[#114239] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#114239] hover:bg-[#edf6ef]"
        >
          + Add {tab === 'questions' ? 'Question' : 'Answer'}
        </button>
      </div>

      {/* Search & Category filter */}
      <div className="flex gap-1.5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${tab}...`}
          aria-label={`Search ${tab}`}
          className="h-8 min-w-0 flex-1 rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 text-[11px] outline-none focus:border-[#114239]"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className="h-8 rounded-[4px] border border-[#d8d1c4] bg-white px-2 text-[11px] outline-none focus:border-[#114239]"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c === 'all' ? 'All categories' : c}</option>
          ))}
        </select>
      </div>

      {/* Add / Edit Question Form */}
      {showQuestionForm && (
        <form onSubmit={handleSaveQuestion} className="space-y-2 rounded-[4px] border border-[#d8d1c4] bg-white p-3">
          <p className="text-[11px] font-bold text-[#114239]">
            {editingQuestionId ? 'Edit Question' : 'New Question'}
          </p>
          <input
            type="text"
            value={qForm.questionText}
            onChange={(e) => setQForm((p) => ({ ...p, questionText: e.target.value }))}
            placeholder="Question wording (e.g., What is your portfolio URL?)"
            aria-label="Question text"
            className="h-8 w-full rounded-[4px] border border-[#d8d1c4] px-2 text-[11px] outline-none focus:border-[#114239]"
          />
          <div className="flex gap-1.5">
            <select
              value={qForm.category}
              onChange={(e) => setQForm((p) => ({ ...p, category: e.target.value }))}
              aria-label="Question category"
              className="h-8 flex-1 rounded-[4px] border border-[#d8d1c4] bg-white px-2 text-[11px]"
            >
              {CATEGORIES.filter((c) => c !== 'all').map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={qForm.description}
            onChange={(e) => setQForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Optional description or notes"
            aria-label="Question description"
            className="h-8 w-full rounded-[4px] border border-[#d8d1c4] px-2 text-[11px] outline-none focus:border-[#114239]"
          />
          <div className="flex justify-end gap-1.5">
            <button type="button" onClick={() => setShowQuestionForm(false)} className="rounded px-2.5 py-1 text-[11px] text-[#5c6562] hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={busy} className="rounded bg-[#114239] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0d332c] disabled:opacity-60">
              {editingQuestionId ? 'Update' : 'Save'}
            </button>
          </div>
        </form>
      )}

      {/* Add / Edit Answer Form */}
      {showAnswerForm && (
        <form onSubmit={handleSaveAnswer} className="space-y-2 rounded-[4px] border border-[#d8d1c4] bg-white p-3">
          <p className="text-[11px] font-bold text-[#114239]">
            {editingAnswerId ? 'Edit Answer' : linkAfterCreateQId ? 'New Answer (will link automatically)' : 'New Answer'}
          </p>
          <textarea
            rows={3}
            value={aForm.answerText}
            onChange={(e) => setAForm((p) => ({ ...p, answerText: e.target.value }))}
            placeholder="Approved answer text..."
            aria-label="Answer text"
            className="w-full rounded-[4px] border border-[#d8d1c4] p-2 text-[11px] outline-none focus:border-[#114239]"
          />
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={aForm.category}
              onChange={(e) => setAForm((p) => ({ ...p, category: e.target.value }))}
              aria-label="Answer category"
              className="h-8 rounded-[4px] border border-[#d8d1c4] bg-white px-2 text-[11px]"
            >
              {CATEGORIES.filter((c) => c !== 'all').map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={aForm.answerType}
              onChange={(e) => setAForm((p) => ({ ...p, answerType: e.target.value }))}
              aria-label="Answer type"
              className="h-8 rounded-[4px] border border-[#d8d1c4] bg-white px-2 text-[11px]"
            >
              {ANSWER_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              value={aForm.context}
              onChange={(e) => setAForm((p) => ({ ...p, context: e.target.value }))}
              placeholder="Context (optional)"
              aria-label="Answer context"
              className="h-8 rounded-[4px] border border-[#d8d1c4] px-2 text-[11px]"
            />
            <input
              type="number"
              min={1}
              max={100}
              value={aForm.priority}
              onChange={(e) => setAForm((p) => ({ ...p, priority: e.target.value }))}
              placeholder="Priority (1-100)"
              aria-label="Answer priority"
              className="h-8 rounded-[4px] border border-[#d8d1c4] px-2 text-[11px]"
            />
          </div>
          <input
            type="text"
            value={aForm.applicableRoles}
            onChange={(e) => setAForm((p) => ({ ...p, applicableRoles: e.target.value }))}
            placeholder="Applicable roles (comma-separated, optional)"
            aria-label="Applicable job roles"
            className="h-8 w-full rounded-[4px] border border-[#d8d1c4] px-2 text-[11px]"
          />
          <input
            type="text"
            value={aForm.notes}
            onChange={(e) => setAForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Optional notes"
            aria-label="Optional notes"
            className="h-8 w-full rounded-[4px] border border-[#d8d1c4] px-2 text-[11px]"
          />
          <label className="flex items-center gap-1.5 text-[11px] text-[#3b4441]">
            <input
              type="checkbox"
              checked={Boolean(aForm.approved)}
              onChange={(e) => setAForm((p) => ({ ...p, approved: e.target.checked }))}
              className="accent-[#114239]"
            />
            <span>Approved for autofill</span>
          </label>
          <div className="flex justify-end gap-1.5">
            <button type="button" onClick={() => { setShowAnswerForm(false); setLinkAfterCreateQId(null); }} className="rounded px-2.5 py-1 text-[11px] text-[#5c6562] hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={busy} className="rounded bg-[#114239] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0d332c] disabled:opacity-60">
              {editingAnswerId ? 'Update' : 'Save'}
            </button>
          </div>
        </form>
      )}

      {/* Question Detail & Linking Panel */}
      {selectedQuestion && (
        <section className="space-y-2 rounded-[4px] border border-[#114239]/30 bg-white p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-[#114239]">{selectedQuestion.questionText}</p>
              <p className="text-[10px] text-[#6a726f]">
                {selectedQuestion.category} · {selectedQuestion.linkedAnswers?.length || 0} linked answer(s)
              </p>
            </div>
            <button type="button" onClick={() => setSelectedQuestion(null)} className="text-[11px] text-[#5c6562] hover:text-[#18221f]">Close</button>
          </div>
          {selectedQuestion.description && (
            <p className="text-[10px] text-[#5c6562]">{selectedQuestion.description}</p>
          )}
          <div className="space-y-1.5">
            {(selectedQuestion.linkedAnswers || []).map((ans) => (
              <div key={ans.id} className="rounded-[4px] border border-[#ece6da] bg-[#faf8f4] p-2">
                <p className="text-[11px] text-[#18221f]">{ans.answerText}</p>
                <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-[#6a726f]">
                  <span>{ans.answerType} · {ans.approved ? 'Approved' : 'Pending'}</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleUnlink(selectedQuestion.id, ans.id)}
                    className="font-semibold text-amber-800 hover:underline"
                  >
                    Unlink (keeps answer)
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-1.5 pt-1">
            <select
              value={linkTargetId}
              onChange={(e) => setLinkTargetId(e.target.value)}
              aria-label="Select existing answer to link"
              className="h-8 min-w-0 flex-1 rounded-[4px] border border-[#d8d1c4] bg-white px-2 text-[10px]"
            >
              <option value="">Link existing answer...</option>
              {answers
                .filter((a) => !(selectedQuestion.linkedAnswers || []).some((la) => la.id === a.id))
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.answerText.slice(0, 60)}
                  </option>
                ))}
            </select>
            <button
              type="button"
              disabled={!linkTargetId || busy}
              onClick={() => handleLinkExisting(selectedQuestion.id, linkTargetId)}
              className="rounded-[4px] bg-[#114239] px-2.5 text-[10px] font-semibold text-white disabled:opacity-50"
            >
              Link
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingAnswerId(null);
              setLinkAfterCreateQId(selectedQuestion.id);
              setAForm({
                answerText: '',
                category: selectedQuestion.category || 'general',
                answerType: 'text',
                context: '',
                applicableRoles: '',
                priority: 5,
                approved: true,
                notes: '',
              });
              setShowAnswerForm(true);
            }}
            className="text-[10px] font-semibold text-[#114239] underline"
          >
            + Create & link a new answer
          </button>
        </section>
      )}

      {/* Answer Detail & Linked Questions Panel */}
      {selectedAnswer && (
        <section className="space-y-2 rounded-[4px] border border-[#114239]/30 bg-white p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#114239]">Answer Details</p>
              <p className="mt-0.5 text-[11px] text-[#18221f]">{selectedAnswer.answerText}</p>
            </div>
            <button type="button" onClick={() => setSelectedAnswer(null)} className="text-[11px] text-[#5c6562] hover:text-[#18221f]">Close</button>
          </div>
          <p className="text-[10px] text-[#6a726f]">
            Linked to {selectedAnswer.linkedQuestions?.length || 0} question(s)
          </p>
          <div className="space-y-1">
            {(selectedAnswer.linkedQuestions || []).map((q) => (
              <div key={q.id} className="flex items-center justify-between gap-2 rounded-[4px] border border-[#ece6da] bg-[#faf8f4] px-2 py-1.5 text-[11px]">
                <span className="truncate text-[#18221f]">{q.questionText}</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleUnlink(q.id, selectedAnswer.id)}
                  className="shrink-0 text-[10px] font-semibold text-amber-800 hover:underline"
                >
                  Unlink
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-1.5 pt-1">
            <select
              value={linkTargetId}
              onChange={(e) => setLinkTargetId(e.target.value)}
              aria-label="Link answer to another question"
              className="h-8 min-w-0 flex-1 rounded-[4px] border border-[#d8d1c4] bg-white px-2 text-[10px]"
            >
              <option value="">Link to question...</option>
              {questions
                .filter((q) => !(selectedAnswer.linkedQuestions || []).some((lq) => lq.id === q.id))
                .map((q) => (
                  <option key={q.id} value={q.id}>{q.questionText}</option>
                ))}
            </select>
            <input
              type="number"
              min={1}
              max={100}
              value={linkPriority}
              onChange={(e) => setLinkPriority(e.target.value)}
              aria-label="Link priority"
              className="h-8 w-14 rounded-[4px] border border-[#d8d1c4] px-1.5 text-[10px]"
            />
            <button
              type="button"
              disabled={!linkTargetId || busy}
              onClick={() => handleLinkExisting(linkTargetId, selectedAnswer.id)}
              className="rounded-[4px] bg-[#114239] px-2.5 text-[10px] font-semibold text-white disabled:opacity-50"
            >
              Link
            </button>
          </div>
        </section>
      )}

      {/* Main Lists */}
      {loading ? (
        <LoadingState message="Loading Personal Answer Library..." />
      ) : loadError ? (
        <div
          role="alert"
          className="space-y-2 rounded-[4px] border border-rose-200 bg-rose-50 p-4 text-center text-[11px] text-rose-800"
        >
          <p className="font-semibold">Failed to load Personal Answer Library.</p>
          <p className="text-[10.5px]">{loadError}</p>
          <button
            type="button"
            onClick={loadData}
            className="rounded-[4px] border border-rose-300 bg-white px-3 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      ) : tab === 'questions' ? (
        questions.length === 0 ? (
          <div className="rounded-[4px] border border-[#dcd5c8] bg-white p-5 text-center text-[12px] text-[#5c6562]">
            {search.trim() || category !== 'all'
              ? 'No matching questions found.'
              : 'No questions saved yet.'}
          </div>
        ) : (
          <ul className="space-y-1.5">
            {questions.map((q) => (
              <li key={q.id} className="rounded-[4px] border border-[#dcd5c8] bg-white p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openQuestionDetail(q.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="text-[12px] font-semibold text-[#18221f] hover:text-[#114239]">
                      {q.questionText}
                    </p>
                    <p className="text-[10px] text-[#6a726f]">
                      {q.category} · {q.linkedAnswerCount ?? 0} linked answer(s)
                    </p>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQuestionId(q.id);
                        setQForm({
                          questionText: q.questionText,
                          category: q.category || 'general',
                          description: q.description || '',
                        });
                        setShowQuestionForm(true);
                      }}
                      className="text-[10px] font-semibold text-[#114239] hover:underline"
                    >
                      Edit
                    </button>
                    <InlineConfirmDelete
                      label="Delete"
                      confirmLabel="Delete Q"
                      disabled={busy}
                      onConfirm={() => handleDeleteQuestion(q.id)}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : answers.length === 0 ? (
        <div className="rounded-[4px] border border-[#dcd5c8] bg-white p-5 text-center text-[12px] text-[#5c6562]">
          {search.trim() || category !== 'all'
            ? 'No matching answers found.'
            : 'No answers saved yet.'}
        </div>
      ) : (
        <ul className="space-y-1.5">
          {answers.map((a) => (
            <li key={a.id} className="rounded-[4px] border border-[#dcd5c8] bg-white p-2.5">
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => openAnswerDetail(a.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="line-clamp-2 text-[11px] font-medium text-[#18221f]">
                    {a.answerText}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#6a726f]">
                    {a.category} · {a.answerType} · {a.linkedQuestionCount ?? 0} linked Q
                    {!a.approved && <span className="ml-1 font-semibold text-amber-700">· Pending</span>}
                  </p>
                </button>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAnswerId(a.id);
                      setLinkAfterCreateQId(null);
                      setAForm({
                        answerText: a.answerText,
                        category: a.category || 'general',
                        answerType: a.answerType || 'text',
                        context: a.context || '',
                        applicableRoles: (a.applicableRoles || []).join(', '),
                        priority: a.priority ?? 5,
                        approved: a.approved !== false,
                        notes: a.notes || '',
                      });
                      setShowAnswerForm(true);
                    }}
                    className="text-[10px] font-semibold text-[#114239] hover:underline"
                  >
                    Edit
                  </button>
                  <InlineConfirmDelete
                    label="Delete"
                    confirmLabel="Delete A"
                    disabled={busy}
                    onConfirm={() => handleDeleteAnswer(a.id)}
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

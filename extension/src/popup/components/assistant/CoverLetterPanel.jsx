import { useCallback, useEffect, useState } from 'react';
import {
  deleteCoverLetter,
  downloadCoverLetterPdf,
  fetchCoverLetterById,
  fetchCoverLetters,
  fetchJobAnalyses,
  fetchOptimizedResumes,
  generateCoverLetter,
  regenerateCoverLetter,
  updateCoverLetter,
} from '../../../services/api.js';
import Banner from '../ui/Banner.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import LoadingState from '../ui/LoadingState.jsx';

const TONE_OPTIONS = [
  { value: 'professional', label: 'Professional' },
  { value: 'concise', label: 'Concise' },
  { value: 'enthusiastic', label: 'Enthusiastic' },
];

function triggerBrowserDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName || 'Autofy_Cover_Letter.pdf';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function CoverLetterPanel({
  initialJobAnalysisId = '',
  initialOptimizedResumeId = '',
  initialMode = 'setup', // 'setup' | 'history'
  embedded = false,
  onBack,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const [view, setView] = useState(initialMode === 'history' ? 'history' : 'setup');
  const [editorTab, setEditorTab] = useState('edit'); // 'edit' | 'preview'

  const [analyses, setAnalyses] = useState([]);
  const [optimizedList, setOptimizedList] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(initialJobAnalysisId || '');
  const [selectedOptId, setSelectedOptId] = useState(initialOptimizedResumeId || '');
  const [tone, setTone] = useState('professional');

  const [activeDoc, setActiveDoc] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState(null);
  const [bodyText, setBodyText] = useState('');
  const [dirty, setDirty] = useState(false);

  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(null); // 'setup' | 'generate' | 'regenerate' | 'history' | 'open' | 'save' | 'download' | 'delete' | null
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const hydrateEditor = useCallback((doc, tab = 'edit') => {
    setActiveDoc(doc);
    setDraftTitle(doc?.title || 'Cover Letter');
    setTone(doc?.tone || 'professional');
    const content = doc?.letterContent ? structuredClone(doc.letterContent) : null;
    setDraftContent(content);
    setBodyText((content?.paragraphs || []).join('\n\n'));
    setDirty(false);
    setEditorTab(tab);
    setView('editor');
  }, []);

  const loadSetupChoices = useCallback(async () => {
    setBusy('setup');
    setErrorMessage('');
    try {
      const [analysesRes, optRes] = await Promise.all([
        fetchJobAnalyses(30),
        fetchOptimizedResumes({ limit: 30 }),
      ]);
      if ((analysesRes.status === 401 || optRes.status === 401) && onUnauthorized) {
        onUnauthorized(analysesRes.error || optRes.error);
        return;
      }
      if (analysesRes.ok) {
        const items = analysesRes.data?.items || [];
        setAnalyses(items);
        setSelectedJobId((prev) => prev || initialJobAnalysisId || items[0]?.id || '');
      } else {
        setErrorMessage(analysesRes.error || 'Unable to load saved job analyses.');
      }
      if (optRes.ok) {
        setOptimizedList(optRes.data?.items || []);
      }
    } finally {
      setBusy(null);
    }
  }, [initialJobAnalysisId, onUnauthorized]);

  const loadHistory = useCallback(async () => {
    setBusy('history');
    setErrorMessage('');
    try {
      const res = await fetchCoverLetters({ limit: 25 });
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to load cover letter history.');
        return;
      }
      setHistory(res.data?.items || []);
    } finally {
      setBusy(null);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    if (view === 'setup') {
      loadSetupChoices();
    } else if (view === 'history') {
      loadHistory();
    }
  }, [view, loadSetupChoices, loadHistory]);

  const buildPayloadFromDraft = () => {
    const paragraphs = bodyText
      .split(/\n\s*\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
    return {
      title: draftTitle.trim() || activeDoc?.title || 'Cover Letter',
      tone,
      letterContent: {
        ...draftContent,
        paragraphs,
      },
    };
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!selectedJobId) {
      setErrorMessage('Select a saved Job Analysis first.');
      return;
    }

    setBusy('generate');
    try {
      const res = await generateCoverLetter({
        jobAnalysisId: selectedJobId,
        optimizedResumeId: selectedOptId || null,
        tone,
      });
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to generate cover letter.');
        return;
      }
      hydrateEditor(res.data?.coverLetter, 'edit');
      setSuccessMessage('Cover letter draft ready. Review, edit, save, and download PDF when ready.');
    } finally {
      setBusy(null);
    }
  };

  const handleRegenerate = async () => {
    if (!activeDoc) return;
    setErrorMessage('');
    setSuccessMessage('');
    setBusy('regenerate');
    try {
      const res = await regenerateCoverLetter(activeDoc.id, { tone });
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to regenerate cover letter.');
        return;
      }
      hydrateEditor(res.data?.coverLetter, editorTab);
      setSuccessMessage('Regenerated a fresh draft strictly from verified user facts.');
    } finally {
      setBusy(null);
    }
  };

  const handleSave = async () => {
    if (!activeDoc || !draftContent) return;
    setErrorMessage('');
    setSuccessMessage('');
    const payload = buildPayloadFromDraft();
    if (payload.letterContent.paragraphs.length === 0) {
      setErrorMessage('Cover letter must contain at least one paragraph.');
      return;
    }

    setBusy('save');
    try {
      const res = await updateCoverLetter(activeDoc.id, payload);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to save cover letter edits.');
        return;
      }
      hydrateEditor(res.data?.coverLetter, editorTab);
      setSuccessMessage('Cover letter saved.');
    } finally {
      setBusy(null);
    }
  };

  const handleOpen = async (id) => {
    setErrorMessage('');
    setSuccessMessage('');
    setBusy('open');
    try {
      const res = await fetchCoverLetterById(id);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to load cover letter.');
        return;
      }
      hydrateEditor(res.data?.coverLetter, 'edit');
    } finally {
      setBusy(null);
    }
  };

  const handleDownload = async (id) => {
    setErrorMessage('');
    setSuccessMessage('');
    setBusy('download');
    try {
      if (activeDoc && id === activeDoc.id && dirty && draftContent) {
        const payload = buildPayloadFromDraft();
        if (payload.letterContent.paragraphs.length === 0) {
          setErrorMessage('Add at least one paragraph before exporting PDF.');
          return;
        }
        const saveRes = await updateCoverLetter(activeDoc.id, payload);
        if (!saveRes.ok) {
          if (saveRes.status === 401 && onUnauthorized) {
            onUnauthorized(saveRes.error);
            return;
          }
          setErrorMessage(saveRes.error || 'Save your edits before downloading PDF.');
          return;
        }
        hydrateEditor(saveRes.data?.coverLetter, editorTab);
      }

      const res = await downloadCoverLetterPdf(id);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to download cover letter PDF.');
        return;
      }
      triggerBrowserDownload(res.blob, res.fileName);
      setSuccessMessage('PDF downloaded. Upload it manually when submitting your application.');
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async (id) => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setBusy('delete');
    try {
      const res = await deleteCoverLetter(id);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to delete cover letter.');
        return;
      }
      setHistory((prev) => prev.filter((item) => item.id !== id));
      if (activeDoc?.id === id) {
        setActiveDoc(null);
        setDraftContent(null);
        setView('history');
        loadHistory();
      }
    } finally {
      setBusy(null);
    }
  };

  const matchingOptimized = optimizedList.filter(
    (item) => !selectedJobId || item.jobAnalysisId === selectedJobId
  );
  const previewParagraphs = bodyText
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="space-y-3">
      {/* Sub-navigation */}
      <div className="flex items-center justify-between gap-2">
        {!embedded || view !== 'setup' ? (
          <button
            type="button"
            onClick={view === 'setup' ? onBack : () => setView('setup')}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {view === 'setup' ? '← Back' : '← New cover letter'}
          </button>
        ) : (
          <span />
        )}

        {view !== 'history' && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => setView('history')}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-indigo-600 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
          >
            History
          </button>
        )}
      </div>

      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={successMessage} onDismiss={() => setSuccessMessage('')} />
      )}

      {(busy === 'generate' || busy === 'regenerate') && (
        <LoadingState
          message={
            busy === 'regenerate'
              ? 'Regenerating cover letter from verified user facts...'
              : 'Drafting tailored cover letter strictly from verified facts...'
          }
        />
      )}

      {/* SETUP VIEW */}
      {view === 'setup' && busy !== 'generate' && (
        <form
          onSubmit={handleGenerate}
          className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5"
        >
          <div>
            <h2 className="text-xs font-semibold text-slate-900">AI Cover Letter Generator</h2>
            <p className="text-[10px] text-slate-500">
              Uses your saved profile, original resume, selected Job Analysis, and optional Optimized Resume.
            </p>
          </div>

          {busy === 'setup' ? (
            <LoadingState message="Loading saved analyses..." />
          ) : analyses.length === 0 ? (
            <p className="rounded-lg bg-slate-50 px-3 py-3 text-[10px] text-slate-600">
              No saved Job Analysis found yet. Analyze a job description first, then return here to generate a tailored cover letter.
            </p>
          ) : (
            <>
              <label className="block text-[10px] font-medium text-slate-600">
                Job Analysis (required)
                <select
                  value={selectedJobId}
                  onChange={(e) => {
                    setSelectedJobId(e.target.value);
                    setSelectedOptId('');
                  }}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  {analyses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {[a.jobTitle || 'Untitled role', a.companyName].filter(Boolean).join(' — ')}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-[10px] font-medium text-slate-600">
                Optimized Resume (optional)
                <select
                  value={selectedOptId}
                  onChange={(e) => setSelectedOptId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="">None — use profile &amp; original resume</option>
                  {matchingOptimized.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-[10px] font-medium text-slate-600">
                Tone
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  {TONE_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="submit"
                disabled={busy !== null}
                className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
              >
                Generate Cover Letter
              </button>
            </>
          )}

          <p className="text-center text-[10px] text-slate-500">
            Autofy never fabricates facts and never uploads or submits automatically.
          </p>
        </form>
      )}

      {/* HISTORY VIEW */}
      {view === 'history' && busy !== 'generate' && busy !== 'regenerate' && (
        <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
          <h2 className="text-xs font-semibold text-slate-900">Saved Cover Letters</h2>

          {busy === 'history' && <LoadingState message="Loading cover letters..." />}

          {busy !== 'history' && history.length === 0 && (
            <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-[11px] text-slate-500">
              No saved cover letters yet. Select a Job Analysis to generate your first one.
            </p>
          )}

          {history.length > 0 && (
            <ul className="max-h-80 space-y-2 overflow-y-auto pr-0.5">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 text-[11px]"
                >
                  <p className="truncate font-semibold text-slate-900">{item.title}</p>
                  <p className="truncate text-[10px] text-slate-500">
                    {[item.companyName, item.tone, formatDate(item.createdAt)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
                    <span className="text-slate-500">
                      {item.warningsCount > 0 ? `${item.warningsCount} warning(s)` : 'Ready'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => handleOpen(item.id)}
                        className="rounded font-medium text-indigo-600 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                      >
                        Edit / View
                      </button>
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => handleDownload(item.id)}
                        className="rounded font-medium text-emerald-700 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50"
                      >
                        PDF
                      </button>
                      <InlineConfirmDelete
                        itemName={item.title || 'cover letter'}
                        disabled={busy !== null}
                        busy={busy === 'delete'}
                        onConfirm={() => handleDelete(item.id)}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* EDITOR & PREVIEW VIEW */}
      {view === 'editor' &&
        activeDoc &&
        draftContent &&
        busy !== 'generate' &&
        busy !== 'regenerate' && (
          <div className="space-y-2.5">
            {/* Controls Card */}
            <section className="space-y-2 rounded-xl border border-indigo-200 bg-white p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex rounded-md bg-slate-100 p-0.5 text-[10px] font-medium">
                  <button
                    type="button"
                    onClick={() => setEditorTab('edit')}
                    className={`rounded px-2.5 py-1 ${
                      editorTab === 'edit'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('preview')}
                    className={`rounded px-2.5 py-1 ${
                      editorTab === 'preview'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Preview
                  </button>
                </div>

                <select
                  aria-label="Cover letter tone"
                  value={tone}
                  onChange={(e) => {
                    setTone(e.target.value);
                    setDirty(true);
                  }}
                  className="rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[10px] text-slate-700"
                >
                  {TONE_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={busy !== null || !dirty}
                  onClick={handleSave}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                >
                  {busy === 'save' ? 'Saving...' : dirty ? 'Save' : 'Saved'}
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleRegenerate}
                  className="rounded-lg border border-indigo-200 bg-indigo-50/60 px-2.5 py-1.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                >
                  Regenerate
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => handleDownload(activeDoc.id)}
                  className="flex-1 rounded-lg bg-indigo-600 px-2 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {busy === 'download' ? 'Exporting...' : 'Download PDF'}
                </button>
              </div>

              <p className="text-[10px] text-slate-500">
                Review carefully before saving or exporting. Download and upload manually when applying.
              </p>
            </section>

            {/* Warnings & Missing Info */}
            {(activeDoc.warnings?.length > 0 || activeDoc.missingInformation?.length > 0) && (
              <section className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[10px]">
                {activeDoc.warnings?.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-amber-900">Safety Warnings</h3>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-amber-800">
                      {activeDoc.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {activeDoc.missingInformation?.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-slate-800">Missing Information</h3>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-700">
                      {activeDoc.missingInformation.map((m, idx) => (
                        <li key={idx}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {/* EDIT TAB */}
            {editorTab === 'edit' && (
              <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 text-[10px]">
                <label className="block font-medium text-slate-600">
                  Document Title
                  <input
                    type="text"
                    maxLength={180}
                    value={draftTitle}
                    onChange={(e) => {
                      setDraftTitle(e.target.value);
                      setDirty(true);
                    }}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block font-medium text-slate-600">
                    Recipient
                    <input
                      type="text"
                      maxLength={160}
                      value={draftContent.recipientLine || ''}
                      onChange={(e) => {
                        setDraftContent((prev) => ({ ...prev, recipientLine: e.target.value }));
                        setDirty(true);
                      }}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </label>
                  <label className="block font-medium text-slate-600">
                    Salutation
                    <input
                      type="text"
                      maxLength={120}
                      value={draftContent.salutation || ''}
                      onChange={(e) => {
                        setDraftContent((prev) => ({ ...prev, salutation: e.target.value }));
                        setDirty(true);
                      }}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </label>
                </div>

                <label className="block font-medium text-slate-600">
                  Subject
                  <input
                    type="text"
                    maxLength={200}
                    value={draftContent.subject || ''}
                    onChange={(e) => {
                      setDraftContent((prev) => ({ ...prev, subject: e.target.value }));
                      setDirty(true);
                    }}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500"
                  />
                </label>

                <label className="block font-medium text-slate-600">
                  Body (separate paragraphs with a blank line)
                  <textarea
                    rows={10}
                    value={bodyText}
                    onChange={(e) => {
                      setBodyText(e.target.value);
                      setDirty(true);
                    }}
                    className="mt-1 w-full resize-y rounded-md border border-slate-300 px-2 py-1.5 text-[11px] leading-relaxed text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block font-medium text-slate-600">
                    Sign-off
                    <input
                      type="text"
                      maxLength={80}
                      value={draftContent.signOff || ''}
                      onChange={(e) => {
                        setDraftContent((prev) => ({ ...prev, signOff: e.target.value }));
                        setDirty(true);
                      }}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </label>
                  <label className="block font-medium text-slate-600">
                    Signature Name
                    <input
                      type="text"
                      maxLength={120}
                      value={draftContent.signatureName || ''}
                      onChange={(e) => {
                        setDraftContent((prev) => ({ ...prev, signatureName: e.target.value }));
                        setDirty(true);
                      }}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </label>
                </div>
              </section>
            )}

            {/* PREVIEW TAB */}
            {editorTab === 'preview' && (
              <article className="space-y-2.5 rounded-xl border border-slate-300 bg-white p-4 text-[11px] leading-relaxed text-slate-800 shadow-xs">
                <div className="border-b border-slate-200 pb-2">
                  <p className="text-sm font-bold text-slate-900">
                    {draftContent.contact?.fullName || 'Your Name'}
                  </p>
                  <p className="text-[10px] text-slate-600">
                    {[
                      draftContent.contact?.email,
                      draftContent.contact?.phone,
                      draftContent.contact?.location,
                    ]
                      .filter(Boolean)
                      .join('  |  ')}
                  </p>
                </div>
                {draftContent.dateLine && (
                  <p className="text-[10px] text-slate-500">{draftContent.dateLine}</p>
                )}
                <p className="font-semibold text-slate-900">{draftContent.recipientLine}</p>
                {draftContent.subject && (
                  <p className="font-semibold text-slate-800">Re: {draftContent.subject}</p>
                )}
                <p>{draftContent.salutation || 'Dear Hiring Team,'}</p>
                {previewParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
                <div className="pt-2">
                  <p>{draftContent.signOff || 'Sincerely,'}</p>
                  <p className="mt-3 font-semibold text-slate-900">
                    {draftContent.signatureName || draftContent.contact?.fullName || ''}
                  </p>
                </div>
              </article>
            )}

            <div className="flex justify-end">
              <InlineConfirmDelete
                label="Delete cover letter"
                itemName={activeDoc.title || 'cover letter'}
                disabled={busy !== null}
                busy={busy === 'delete'}
                onConfirm={() => handleDelete(activeDoc.id)}
              />
            </div>
          </div>
        )}
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import {
  deleteOptimizedResume,
  downloadOptimizedResumePdf,
  fetchOptimizedResumeById,
  fetchOptimizedResumes,
  generateOptimizedResume,
  updateOptimizedResume,
} from '../../../services/api.js';
import Banner from '../ui/Banner.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import LoadingState from '../ui/LoadingState.jsx';

const SECTION_LABELS = {
  summary: 'Summary',
  skills: 'Skills',
  experience: 'Work Experience',
  internships: 'Internships',
  projects: 'Projects',
  education: 'Education',
  certifications: 'Certifications',
  achievements: 'Achievements',
  languages: 'Languages',
};

function triggerBrowserDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName || 'Autofy_Optimized_Resume.pdf';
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

export default function OptimizedResumePanel({
  initialJobAnalysisId = null,
  initialMode = 'history', // 'generate' | 'history'
  embedded = false,
  onCreateCoverLetter,
  onBack,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const [view, setView] = useState(initialMode === 'generate' ? 'editor' : 'history');
  const [activeDoc, setActiveDoc] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState(null);
  const [skillsText, setSkillsText] = useState('');
  const [dirty, setDirty] = useState(false);

  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(null); // 'generate' | 'history' | 'open' | 'save' | 'download' | 'delete' | null
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const hydrateEditor = useCallback((doc) => {
    setActiveDoc(doc);
    setDraftTitle(doc?.title || 'Optimized Resume');
    const content = doc?.resumeContent ? structuredClone(doc.resumeContent) : null;
    setDraftContent(content);
    setSkillsText((content?.skills || []).join(', '));
    setDirty(false);
    setView('editor');
  }, []);

  const loadHistory = useCallback(async () => {
    setBusy('history');
    setErrorMessage('');
    try {
      const res = await fetchOptimizedResumes({ limit: 25 });
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to load optimized resumes.');
        return;
      }
      setHistory(res.data?.items || []);
    } finally {
      setBusy(null);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    if (initialMode === 'generate' && initialJobAnalysisId) {
      let cancelled = false;
      (async () => {
        setBusy('generate');
        setErrorMessage('');
        setSuccessMessage('');
        const res = await generateOptimizedResume(initialJobAnalysisId);
        if (cancelled) return;
        setBusy(null);
        if (!res.ok) {
          if (res.status === 401 && onUnauthorized) {
            onUnauthorized(res.error);
            return;
          }
          setErrorMessage(res.error || 'Unable to generate optimized resume.');
          setView('history');
          loadHistory();
          return;
        }
        hydrateEditor(res.data?.optimizedResume);
        setSuccessMessage('Optimized resume generated. Review, edit if needed, and download PDF.');
      })();
      return () => {
        cancelled = true;
      };
    }

    loadHistory();
    return undefined;
  }, [initialMode, initialJobAnalysisId, hydrateEditor, loadHistory, onUnauthorized]);

  const handleOpen = async (id) => {
    setBusy('open');
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const res = await fetchOptimizedResumeById(id);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to load optimized resume.');
        return;
      }
      hydrateEditor(res.data?.optimizedResume);
    } finally {
      setBusy(null);
    }
  };

  const handleSave = async () => {
    if (!activeDoc || !draftContent) return;
    setBusy('save');
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const parsedSkills = skillsText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await updateOptimizedResume(activeDoc.id, {
        title: draftTitle.trim() || activeDoc.title,
        resumeContent: {
          ...draftContent,
          skills: parsedSkills,
        },
      });
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to save edits.');
        return;
      }
      hydrateEditor(res.data?.optimizedResume);
      setSuccessMessage('Edits saved. PDF download will use your updated version.');
    } finally {
      setBusy(null);
    }
  };

  const handleDownload = async (id) => {
    setBusy('download');
    setErrorMessage('');
    setSuccessMessage('');
    try {
      // Save unsaved edits automatically before exporting the active document.
      if (activeDoc && id === activeDoc.id && dirty && draftContent) {
        const parsedSkills = skillsText
          .split(/[\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        const saveRes = await updateOptimizedResume(activeDoc.id, {
          title: draftTitle.trim() || activeDoc.title,
          resumeContent: {
            ...draftContent,
            skills: parsedSkills,
          },
        });
        if (!saveRes.ok) {
          if (saveRes.status === 401 && onUnauthorized) {
            onUnauthorized(saveRes.error);
            return;
          }
          setErrorMessage(saveRes.error || 'Save your edits before downloading PDF.');
          return;
        }
        hydrateEditor(saveRes.data?.optimizedResume);
      }

      const res = await downloadOptimizedResumePdf(id);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to download optimized PDF.');
        return;
      }
      triggerBrowserDownload(res.blob, res.fileName);
      setSuccessMessage('ATS-friendly PDF downloaded. Upload it manually when applying.');
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async (id) => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setBusy('delete');
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const res = await deleteOptimizedResume(id);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to delete optimized resume.');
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

  const updateRoleBullets = (sectionKey, index, textValue) => {
    const bullets = textValue
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);
    setDraftContent((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || []).map((entry, idx) =>
        idx === index ? { ...entry, bullets } : entry
      ),
    }));
    setDirty(true);
  };

  const updateProjectDescription = (index, value) => {
    setDraftContent((prev) => ({
      ...prev,
      projects: (prev.projects || []).map((proj, idx) =>
        idx === index ? { ...proj, description: value } : proj
      ),
    }));
    setDirty(true);
  };

  const moveSectionOrder = (index, direction) => {
    const nextIdx = index + direction;
    setDraftContent((prev) => {
      const order = [...(prev.sectionOrder || [])];
      if (nextIdx < 0 || nextIdx >= order.length) return prev;
      [order[index], order[nextIdx]] = [order[nextIdx], order[index]];
      return { ...prev, sectionOrder: order };
    });
    setDirty(true);
  };

  return (
    <div className="space-y-3">
      {(!embedded || view === 'editor') && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={view === 'editor' && history.length > 0 ? () => { setView('history'); } : onBack}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {view === 'editor' && history.length > 0 ? '← History' : embedded ? '← Analysis' : '← Back'}
          </button>

          {view === 'editor' && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                setView('history');
                loadHistory();
              }}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-indigo-600 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
            >
              All Optimized
            </button>
          )}
        </div>
      )}

      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={successMessage} onDismiss={() => setSuccessMessage('')} />
      )}

      {busy === 'generate' && (
        <LoadingState message="Optimizing resume strictly from your verified profile and resume..." />
      )}

      {/* HISTORY VIEW */}
      {view === 'history' && busy !== 'generate' && (
        <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
          <div>
            <h2 className="text-xs font-semibold text-slate-900">Optimized Resumes</h2>
            <p className="text-[10px] text-slate-500">
              Separate job-specific versions. Your original uploaded resume is never modified.
            </p>
          </div>

          {busy === 'history' && <LoadingState message="Loading optimized resumes..." />}

          {busy !== 'history' && history.length === 0 && (
            <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-[11px] text-slate-500">
              No optimized resumes yet. Run a Job Description Analysis first, then click Optimize Resume.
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
                    {[item.companyName, item.location, formatDate(item.createdAt)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
                    <span className="text-slate-500">
                      {item.changesCount} change{item.changesCount === 1 ? '' : 's'}
                      {item.warningsCount > 0 ? ` · ${item.warningsCount} warning(s)` : ''}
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
                        itemName={item.title || 'optimized resume'}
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

      {/* EDITABLE PREVIEW VIEW */}
      {view === 'editor' && activeDoc && draftContent && busy !== 'generate' && (
        <div className="space-y-2.5">
          {/* Action Header */}
          <section className="space-y-2 rounded-xl border border-indigo-200 bg-white p-3.5">
            <label className="block text-[10px] font-medium text-slate-500">
              Resume Title
              <input
                type="text"
                maxLength={180}
                value={draftTitle}
                onChange={(e) => {
                  setDraftTitle(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy !== null || !dirty}
                onClick={handleSave}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                {busy === 'save' ? 'Saving...' : dirty ? 'Save edits' : 'Saved'}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => handleDownload(activeDoc.id)}
                className="flex-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {busy === 'download' ? 'Exporting...' : 'Download PDF'}
              </button>
            </div>

            {onCreateCoverLetter && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  onCreateCoverLetter({
                    jobAnalysisId: activeDoc.jobAnalysisId,
                    optimizedResumeId: activeDoc.id,
                  })
                }
                className="w-full rounded-lg border border-indigo-200 bg-indigo-50/50 px-2.5 py-1.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
              >
                Write Cover Letter with This Resume
              </button>
            )}

            <p className="text-[10px] text-slate-500">
              Original resume and profile are untouched. Review carefully and upload the PDF manually when applying.
            </p>
          </section>

          {/* Warnings & Missing Information */}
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

          {/* Changes & Reasons */}
          {activeDoc.changes?.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-3 text-[10px]">
              <h3 className="font-semibold text-slate-900">
                Optimization Changes ({activeDoc.changes.length})
              </h3>
              <ul className="mt-1.5 space-y-1.5">
                {activeDoc.changes.map((c, idx) => (
                  <li key={idx} className="rounded bg-slate-50 px-2 py-1">
                    <span className="font-semibold uppercase text-[10px] text-indigo-600">
                      {c.section}
                    </span>
                    <p className="text-slate-800">{c.description}</p>
                    {c.reason && <p className="text-[10px] text-slate-600">{c.reason}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Editable Summary & Skills */}
          <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-[10px]">
            <h3 className="text-[11px] font-semibold text-slate-900">Editable Resume Preview</h3>

            <label className="block font-medium text-slate-600">
              Professional Summary
              <textarea
                rows={4}
                maxLength={1500}
                value={draftContent.summary || ''}
                onChange={(e) => {
                  setDraftContent((prev) => ({ ...prev, summary: e.target.value }));
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <label className="block font-medium text-slate-600">
              Skills (comma-separated, verified only)
              <textarea
                rows={2}
                value={skillsText}
                onChange={(e) => {
                  setSkillsText(e.target.value);
                  setDirty(true);
                }}
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            {/* Experience & Internships */}
            {['experience', 'internships'].map((secKey) =>
              (draftContent[secKey] || []).length > 0 ? (
                <div key={secKey} className="space-y-2 border-t border-slate-100 pt-2">
                  <h4 className="font-semibold text-slate-800">{SECTION_LABELS[secKey]}</h4>
                  {draftContent[secKey].map((entry, idx) => (
                    <div key={`${secKey}-${idx}`} className="rounded-lg bg-slate-50 p-2">
                      <p className="font-medium text-slate-900">
                        {[entry.jobTitle, entry.company].filter(Boolean).join(' — ') || 'Role'}
                      </p>
                      <p className="text-[10px] text-slate-600">
                        {[entry.startDate, entry.endDate].filter(Boolean).join(' - ')}
                      </p>
                      <textarea
                        rows={Math.max(2, (entry.bullets || []).length)}
                        value={(entry.bullets || []).join('\n')}
                        onChange={(e) => updateRoleBullets(secKey, idx, e.target.value)}
                        aria-label={`Bullets for ${entry.company || secKey}`}
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-[10px] text-slate-900 outline-none focus:border-indigo-500"
                      />
                    </div>
                  ))}
                </div>
              ) : null
            )}

            {/* Projects */}
            {(draftContent.projects || []).length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-2">
                <h4 className="font-semibold text-slate-800">Projects</h4>
                {draftContent.projects.map((proj, idx) => (
                  <div key={`proj-${idx}`} className="rounded-lg bg-slate-50 p-2">
                    <p className="font-medium text-slate-900">{proj.name}</p>
                    <textarea
                      rows={2}
                      maxLength={1200}
                      value={proj.description || ''}
                      onChange={(e) => updateProjectDescription(idx, e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-[10px] text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Read-only factual records summary */}
            {(draftContent.education || []).length > 0 && (
              <div className="border-t border-slate-100 pt-2">
                <h4 className="font-semibold text-slate-800">Education (preserved facts)</h4>
                <ul className="mt-1 space-y-0.5 text-slate-600">
                  {draftContent.education.map((ed, idx) => (
                    <li key={idx}>
                      {[ed.degree, ed.field, ed.institution].filter(Boolean).join(' · ')}
                      {ed.endYear ? ` (${ed.endYear})` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(draftContent.certifications || []).length > 0 && (
              <div className="border-t border-slate-100 pt-2">
                <h4 className="font-semibold text-slate-800">Certifications</h4>
                <ul className="mt-1 space-y-0.5 text-slate-600">
                  {draftContent.certifications.map((c, idx) => (
                    <li key={idx}>{[c.name, c.issuer, c.date].filter(Boolean).join(' · ')}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Section Order */}
            <div className="border-t border-slate-100 pt-2">
              <h4 className="font-semibold text-slate-800">PDF Section Order</h4>
              <ul className="mt-1 space-y-1">
                {(draftContent.sectionOrder || []).map((key, idx) => (
                  <li
                    key={key}
                    className="flex items-center justify-between rounded bg-slate-50 px-2 py-1 text-[10px]"
                  >
                    <span className="text-slate-700">{SECTION_LABELS[key] || key}</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSectionOrder(idx, -1)}
                        className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-40"
                        aria-label={`Move ${SECTION_LABELS[key] || key} up`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === draftContent.sectionOrder.length - 1}
                        onClick={() => moveSectionOrder(idx, 1)}
                        className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-40"
                        aria-label={`Move ${SECTION_LABELS[key] || key} down`}
                      >
                        ↓
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <div className="flex justify-end">
            <InlineConfirmDelete
              label="Delete optimized resume"
              itemName={activeDoc.title || 'optimized resume'}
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

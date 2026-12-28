import { useCallback, useEffect, useState } from 'react';
import { JOB_FIT_LEVELS } from '../../../../../shared/constants.js';
import {
  analyzeJobDescription,
  deleteJobAnalysis,
  fetchJobAnalyses,
  fetchJobAnalysisById,
} from '../../../services/api.js';
import { extractJobFromActiveTab } from '../../../services/jobAnalysis.js';
import Banner from '../ui/Banner.jsx';
import InlineConfirmDelete from '../ui/InlineConfirmDelete.jsx';
import LoadingState from '../ui/LoadingState.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';
import CoverLetterPanel from './CoverLetterPanel.jsx';
import OptimizedResumePanel from './OptimizedResumePanel.jsx';

const MAX_JD_CHARS = 20000;

const FIT_BADGE_MAP = {
  [JOB_FIT_LEVELS.STRONG_EVIDENCE]: { label: 'Strong evidence', tone: 'emerald' },
  [JOB_FIT_LEVELS.MODERATE_EVIDENCE]: { label: 'Moderate evidence', tone: 'indigo' },
  [JOB_FIT_LEVELS.PARTIAL_EVIDENCE]: { label: 'Partial evidence', tone: 'amber' },
  [JOB_FIT_LEVELS.LIMITED_EVIDENCE]: { label: 'Limited evidence', tone: 'rose' },
  [JOB_FIT_LEVELS.INSUFFICIENT_PROFILE_DATA]: {
    label: 'More profile data needed',
    tone: 'slate',
  },
};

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

export default function JobAnalysisPanel({
  resume,
  profile,
  initialJobDescription = '',
  embedded = false,
  onBack,
  onSwitchTab,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const [view, setView] = useState('input'); // 'input' | 'result' | 'history' | 'optimize' | 'cover_letter'
  const [optimizeConfig, setOptimizeConfig] = useState({ mode: 'history', jobAnalysisId: null });
  const [coverLetterConfig, setCoverLetterConfig] = useState({
    mode: 'setup',
    jobAnalysisId: '',
    optimizedResumeId: '',
  });
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [location, setLocation] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [jobDescription, setJobDescription] = useState(initialJobDescription || '');

  useEffect(() => {
    if (initialJobDescription) {
      setJobDescription(initialJobDescription);
      setView('input');
    }
  }, [initialJobDescription]);

  const [analysis, setAnalysis] = useState(null);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(null); // 'extract' | 'analyze' | 'history' | 'open' | 'delete' | null
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const hasProfile = Boolean(
    profile &&
      (profile.summary ||
        profile.education?.length ||
        profile.experience?.length ||
        profile.projects?.length ||
        Object.values(profile.skills || {}).some((list) => Array.isArray(list) && list.length > 0))
  );
  const hasResume = Boolean(resume);

  const loadHistory = useCallback(async () => {
    setBusy('history');
    setErrorMessage('');
    try {
      const res = await fetchJobAnalyses(20);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to load analysis history.');
        return;
      }
      setHistory(res.data?.items || []);
    } finally {
      setBusy(null);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    if (view === 'history') {
      loadHistory();
    }
  }, [view, loadHistory]);

  const handleExtractFromPage = async () => {
    setErrorMessage('');
    setInfoMessage('');
    setBusy('extract');
    try {
      const res = await extractJobFromActiveTab();
      if (!res.ok) {
        setErrorMessage(res.error || 'Unable to extract job details from this page.');
        return;
      }
      if (res.jobTitle) setJobTitle(res.jobTitle);
      if (res.companyName) setCompanyName(res.companyName);
      if (res.location) setLocation(res.location);
      if (res.sourceUrl) setSourceUrl(res.sourceUrl);

      if (res.jobDescription) {
        setJobDescription(res.jobDescription.slice(0, MAX_JD_CHARS));
        setInfoMessage('Extracted job details from the active page. Review before analyzing.');
      } else {
        setInfoMessage('Could not find a full job description on this page. Paste it manually below.');
      }
    } finally {
      setBusy(null);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const trimmedJd = jobDescription.trim();
    if (trimmedJd.length < 40) {
      setErrorMessage('Please paste at least 40 characters of the job description.');
      return;
    }

    setBusy('analyze');
    try {
      const res = await analyzeJobDescription({
        jobDescription: trimmedJd,
        jobTitle: jobTitle.trim(),
        companyName: companyName.trim(),
        location: location.trim(),
        sourceUrl: sourceUrl.trim() || undefined,
      });

      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'AI job analysis failed. Please try again.');
        return;
      }

      setAnalysis(res.data?.analysis || null);
      setView('result');
    } finally {
      setBusy(null);
    }
  };

  const handleOpenHistoryItem = async (id) => {
    setErrorMessage('');
    setBusy('open');
    try {
      const res = await fetchJobAnalysisById(id);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to open saved analysis.');
        return;
      }
      setAnalysis(res.data?.analysis || null);
      setView('result');
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteHistoryItem = async (id) => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setInfoMessage('');
    setBusy('delete');
    try {
      const res = await deleteJobAnalysis(id);
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Unable to delete saved analysis.');
        return;
      }
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } finally {
      setBusy(null);
    }
  };

  if (view === 'optimize') {
    return (
      <OptimizedResumePanel
        initialMode={optimizeConfig.mode}
        initialJobAnalysisId={optimizeConfig.jobAnalysisId}
        onCreateCoverLetter={({ jobAnalysisId, optimizedResumeId }) => {
          setCoverLetterConfig({
            mode: 'setup',
            jobAnalysisId: jobAnalysisId || '',
            optimizedResumeId: optimizedResumeId || '',
          });
          setView('cover_letter');
        }}
        onBack={() => setView(analysis ? 'result' : 'input')}
        onUnauthorized={onUnauthorized}
      />
    );
  }

  if (view === 'cover_letter') {
    return (
      <CoverLetterPanel
        initialMode={coverLetterConfig.mode}
        initialJobAnalysisId={coverLetterConfig.jobAnalysisId}
        initialOptimizedResumeId={coverLetterConfig.optimizedResumeId}
        onBack={() => setView(analysis ? 'result' : 'input')}
        onUnauthorized={onUnauthorized}
      />
    );
  }

  return (
    <div className="space-y-3">
      {/* Header / Sub-navigation */}
      {(!embedded || view !== 'input') && (
        <div className="flex items-center justify-between gap-2">
          {!embedded || view !== 'input' ? (
            <button
              type="button"
              onClick={view === 'input' ? onBack : () => setView('input')}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {view === 'input' ? '← Back' : '← New analysis'}
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1.5">
            {!embedded && (
              <>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => {
                    setCoverLetterConfig({ mode: 'history', jobAnalysisId: '', optimizedResumeId: '' });
                    setView('cover_letter');
                  }}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                >
                  Cover Letters
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => {
                    setOptimizeConfig({ mode: 'history', jobAnalysisId: null });
                    setView('optimize');
                  }}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                >
                  Optimized
                </button>
              </>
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
        </div>
      )}

      {embedded && view === 'input' && (
        <div className="flex items-center justify-end">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => setView('history')}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-indigo-600 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
          >
            History
          </button>
        </div>
      )}

      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="info" message={infoMessage} onDismiss={() => setInfoMessage('')} />
      )}

      {/* INPUT VIEW */}
      {view === 'input' && (
        <form
          onSubmit={handleAnalyze}
          className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold text-slate-900">AI Job Description Analysis</h2>
              <p className="text-[10px] text-slate-500">
                Compares requirements strictly against your saved profile and resume.
              </p>
            </div>
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleExtractFromPage}
              className="shrink-0 rounded-md border border-indigo-200 bg-indigo-50/60 px-2 py-1 text-[10px] font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
            >
              {busy === 'extract' ? 'Extracting...' : 'Extract from page'}
            </button>
          </div>

          {!hasProfile && !hasResume && (
            <p className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-[10px] text-amber-800">
              No saved profile or resume found yet. Autofy will list gaps honestly until you add them.
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[10px] font-medium text-slate-600">
              Job title (optional)
              <input
                type="text"
                maxLength={180}
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Backend Engineer"
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <label className="block text-[10px] font-medium text-slate-600">
              Company (optional)
              <input
                type="text"
                maxLength={180}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Acme Corp"
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>
          </div>

          <label className="block text-[10px] font-medium text-slate-600">
            Location (optional)
            <input
              type="text"
              maxLength={180}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Bengaluru / Remote"
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>

          <label className="block text-[10px] font-medium text-slate-600">
            Job description
            <textarea
              rows={7}
              maxLength={MAX_JD_CHARS}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the complete job description here (requirements, responsibilities, preferred skills)..."
              className="mt-1 w-full resize-y rounded-md border border-slate-300 px-2 py-1.5 text-[11px] leading-snug text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>

          <div className="flex items-center justify-between text-[10px] text-slate-500">
            <span>Untrusted text is sanitized on the backend.</span>
            <span>
              {jobDescription.length} / {MAX_JD_CHARS}
            </span>
          </div>

          <button
            type="submit"
            disabled={busy !== null}
            className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === 'analyze' ? 'Analyzing with AI...' : 'Analyze Job Description'}
          </button>

          <p className="text-center text-[10px] text-slate-500">
            Original resume and profile are never modified during analysis.
          </p>
        </form>
      )}

      {/* HISTORY VIEW */}
      {view === 'history' && (
        <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
          <h2 className="text-xs font-semibold text-slate-900">Saved Analyses</h2>

          {busy === 'history' && <LoadingState message="Loading analysis history..." />}

          {busy !== 'history' && history.length === 0 && (
            <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-[11px] text-slate-500">
              No saved job analyses yet. Paste or extract a job description to run your first check.
            </p>
          )}

          {history.length > 0 && (
            <ul className="max-h-80 space-y-2 overflow-y-auto pr-0.5">
              {history.map((item) => {
                const badge =
                  FIT_BADGE_MAP[item.overallFitLevel] ||
                  FIT_BADGE_MAP[JOB_FIT_LEVELS.INSUFFICIENT_PROFILE_DATA];
                return (
                  <li
                    key={item.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 text-[11px]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-900">
                          {item.jobTitle || 'Untitled role'}
                        </p>
                        <p className="truncate text-[10px] text-slate-500">
                          {[item.companyName, item.location, formatDate(item.createdAt)]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <StatusBadge label={badge.label} tone={badge.tone} dot={false} />
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
                      <span className="text-slate-500">
                        {item.counts?.mandatoryMatched || 0} matched ·{' '}
                        {item.counts?.mandatoryPartial || 0} partial ·{' '}
                        {item.counts?.mandatoryMissing || 0} missing (required)
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => handleOpenHistoryItem(item.id)}
                          className="rounded font-medium text-indigo-600 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                        >
                          View
                        </button>
                        <InlineConfirmDelete
                          itemName={item.jobTitle || 'analysis'}
                          disabled={busy !== null}
                          busy={busy === 'delete'}
                          onConfirm={() => handleDeleteHistoryItem(item.id)}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* RESULT VIEW */}
      {view === 'result' && analysis && (
        <AnalysisResultView
          analysis={analysis}
          onOptimize={() => {
            if (onSwitchTab) {
              onSwitchTab('resume', { mode: 'generate', jobAnalysisId: analysis.id });
              return;
            }
            setOptimizeConfig({ mode: 'generate', jobAnalysisId: analysis.id });
            setView('optimize');
          }}
          onCoverLetter={() => {
            if (onSwitchTab) {
              onSwitchTab('cover_letter', {
                mode: 'setup',
                jobAnalysisId: analysis.id,
                optimizedResumeId: '',
              });
              return;
            }
            setCoverLetterConfig({
              mode: 'setup',
              jobAnalysisId: analysis.id,
              optimizedResumeId: '',
            });
            setView('cover_letter');
          }}
        />
      )}
    </div>
  );
}

function AnalysisResultView({ analysis, onOptimize, onCoverLetter }) {
  const { jobInfo = {}, matching = {}, securityFlags = [], profileSnapshotMeta = {} } = analysis;
  const counts = matching.counts || {};
  const fitBadge =
    FIT_BADGE_MAP[matching.overallFitLevel] ||
    FIT_BADGE_MAP[JOB_FIT_LEVELS.INSUFFICIENT_PROFILE_DATA];

  const confirmedSkills = (matching.matchingSkills || []).filter(
    (s) => s.matchLevel === 'confirmed'
  );
  const partialSkills = (matching.matchingSkills || []).filter(
    (s) => s.matchLevel === 'partial'
  );
  const missingSkills = matching.missingSkills || [];
  const experienceItems = matching.relevantExperience || [];
  const strengths = matching.strengths || [];
  const gaps = matching.gaps || [];

  return (
    <div className="space-y-2.5">
      {/* Summary Header */}
      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate text-xs font-semibold text-slate-900">
              {jobInfo.jobTitle || 'Untitled role'}
            </h2>
            <p className="truncate text-[10px] text-slate-500">
              {[jobInfo.companyName, jobInfo.location, jobInfo.employmentType]
                .filter(Boolean)
                .join(' · ') || 'Job metadata limited'}
            </p>
          </div>
          <StatusBadge label={fitBadge.label} tone={fitBadge.tone} />
        </div>

        {securityFlags.includes('prompt_injection_pattern_detected') && (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] text-amber-800">
            Suspicious instruction-like text in the job description was neutralized during analysis.
          </p>
        )}

        <p className="text-[11px] leading-relaxed text-slate-700">
          {matching.overallSummary}
        </p>

        <div className="grid grid-cols-2 gap-1.5 text-center text-[10px]">
          <div className="rounded-md bg-slate-50 p-1.5">
            <p className="font-semibold text-slate-900">
              {counts.mandatoryMatched || 0} / {counts.mandatoryPartial || 0} /{' '}
              {counts.mandatoryMissing || 0}
            </p>
            <p className="text-[10px] text-slate-600">Required (Match / Partial / Missing)</p>
          </div>
          <div className="rounded-md bg-slate-50 p-1.5">
            <p className="font-semibold text-slate-900">
              {counts.preferredMatched || 0} / {counts.preferredPartial || 0} /{' '}
              {counts.preferredMissing || 0}
            </p>
            <p className="text-[10px] text-slate-600">Preferred (Match / Partial / Missing)</p>
          </div>
        </div>

        <p className="text-[10px] text-slate-500">
          Evidence checked against {profileSnapshotMeta.hasProfile ? 'saved profile' : 'no profile'}
          {profileSnapshotMeta.hasResume
            ? ` + resume (${profileSnapshotMeta.resumeFileName || 'uploaded'})`
            : ' (no resume uploaded)'}
          . Not a hiring probability.
        </p>
      </section>

      {/* Confirmed & Partial Matches */}
      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
        <h3 className="text-[11px] font-semibold text-slate-900">
          Matching Skills ({confirmedSkills.length} confirmed, {partialSkills.length} partial)
        </h3>

        {confirmedSkills.length === 0 && partialSkills.length === 0 && (
          <p className="text-[10px] text-slate-500">
            No matching skills were verified from your profile or resume.
          </p>
        )}

        {confirmedSkills.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {confirmedSkills.map((item) => (
              <span
                key={`c-${item.skill}-${item.priority}`}
                title={item.evidenceSource ? `Evidence: ${item.evidenceSource}` : undefined}
                className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800"
              >
                {item.skill}
                {item.priority === 'preferred' ? ' (pref.)' : ''}
              </span>
            ))}
          </div>
        )}

        {partialSkills.length > 0 && (
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-700">
              Partial evidence
            </p>
            <div className="flex flex-wrap gap-1">
              {partialSkills.map((item) => (
                <span
                  key={`p-${item.skill}-${item.priority}`}
                  title={item.evidenceDetail || item.evidenceSource || undefined}
                  className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800"
                >
                  {item.skill}
                  {item.priority === 'preferred' ? ' (pref.)' : ''}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Missing Requirements */}
      <section className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5">
        <h3 className="text-[11px] font-semibold text-slate-900">
          Missing Requirements ({missingSkills.length})
        </h3>
        {missingSkills.length === 0 ? (
          <p className="text-[10px] text-slate-500">No missing requirements flagged.</p>
        ) : (
          <ul className="space-y-1">
            {missingSkills.map((item) => (
              <li
                key={`m-${item.skill}-${item.priority}`}
                className="flex items-start justify-between gap-2 rounded bg-rose-50/60 px-2 py-1 text-[10px]"
              >
                <div className="min-w-0">
                  <span className="font-medium text-rose-800">{item.skill}</span>
                  {item.note && <p className="text-[10px] text-slate-600">{item.note}</p>}
                </div>
                <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-600">
                  {item.priority === 'preferred' ? 'Preferred' : 'Required'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Relevant Experience */}
      {experienceItems.length > 0 && (
        <section className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5">
          <h3 className="text-[11px] font-semibold text-slate-900">Relevant Experience</h3>
          <ul className="space-y-1.5 text-[10px]">
            {experienceItems.map((exp, idx) => (
              <li key={`${exp.area}-${idx}`} className="rounded bg-slate-50 px-2 py-1.5">
                <p className="font-medium text-slate-800">{exp.area}</p>
                {exp.relevance && <p className="text-[10px] text-slate-600">{exp.relevance}</p>}
                {exp.evidenceSource && (
                  <p className="text-[10px] text-slate-500">Source: {exp.evidenceSource}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Strengths & Gaps */}
      {(strengths.length > 0 || gaps.length > 0) && (
        <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 text-[10px]">
          {strengths.length > 0 && (
            <div>
              <h3 className="font-semibold text-emerald-800">Strengths</h3>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-700">
                {strengths.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          {gaps.length > 0 && (
            <div>
              <h3 className="font-semibold text-amber-800">Potential Gaps</h3>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-700">
                {gaps.map((g, idx) => (
                  <li key={idx}>{g}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Phase 10 & 11 Actions */}
      <section className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3">
        <p className="text-[10px] text-slate-700">
          Generate tailored, ATS-friendly documents for this role using only verified facts from your profile and original resume.
        </p>
        <button
          type="button"
          onClick={onOptimize}
          className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Optimize Resume for This Job
        </button>
        <button
          type="button"
          onClick={onCoverLetter}
          className="w-full rounded-lg border border-indigo-300 bg-white px-3 py-2 text-xs font-medium text-indigo-700 transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Generate Cover Letter
        </button>
        <p className="text-center text-[10px] text-slate-600">
          Your original resume will not be modified. Manual upload remains required.
        </p>
      </section>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  analyzeJobDescription,
  downloadOptimizedResumePdf,
  downloadResumeFile,
  generateOptimizedResume,
  updateOptimizedResume,
} from '../../../services/api.js';
import { focusApplyControlOnTab } from '../../../services/jobAnalysis.js';
import { computeLocalSkillMatch } from '../../../services/jobContextStore.js';
import { getCompanyAvatarTheme } from '../../utils/homeFeedHelpers.js';
import Banner from '../ui/Banner.jsx';
import { IconDownload, IconFormDoc } from '../ui/Icons.jsx';

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Job Context & Dual-Mode Fill Application Screen (modeled on the 51s reference recording).
 *
 * Shows automatically when Autofy detects a job listing or retains job context across
 * Apply -> Loading / Redirect / New Tab -> Application Form.
 *
 * Strictly separates:
 * - **Tailor & apply**: runs existing JD Analysis + Optimized Resume backend APIs,
 *   lets the user review & edit factual changes, keeps the original resume unchanged,
 *   generates a separate tailored PDF copy only after user approval, then proceeds.
 * - **Fill application**: uses ONLY original resume + profile + Answer Memory.
 */
export default function JobContextScreen({
  resume = null,
  profile = null,
  jobContext = null,
  waitingForForm = false,
  formDetected = false,
  onStartFillNormal,
  onProceedWithTailored,
  onEnterWaitingMode,
  onBackToHome,
  onChangeResume,
  onUnauthorized,
}) {
  const [showDescription, setShowDescription] = useState(false);
  const [busy, setBusy] = useState(null); // 'tailor' | 'approve' | 'download' | 'highlight' | null
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // Tailor & Apply inline review state (keeps original resume completely untouched).
  const [tailorState, setTailorState] = useState(null);
  const [draftSummary, setDraftSummary] = useState('');
  const [draftSkills, setDraftSkills] = useState('');

  const jobTitle = jobContext?.jobTitle || jobContext?.title || 'Job opening';
  const companyName = jobContext?.companyName || jobContext?.company || '';
  const location = jobContext?.location || '';
  const workMode = jobContext?.workMode || '';
  const country = jobContext?.country || '';
  const expReq = jobContext?.experienceRequirement || '';
  const jdText = jobContext?.jobDescription || jobContext?.extractedJd || '';
  const applyLabel = jobContext?.applyButtonLabel || 'Quick Apply';
  const hasResume = Boolean(resume);
  const resumeName = resume?.originalFileName || 'No résumé uploaded';

  const avatar = useMemo(() => getCompanyAvatarTheme(companyName || jobTitle), [companyName, jobTitle]);
  const skillMatch = useMemo(
    () => computeLocalSkillMatch(jdText, profile, resume),
    [jdText, profile, resume]
  );

  const ringBorderClass =
    skillMatch.label === 'Strong'
      ? 'border-[#16a34a] text-[#114239]'
      : skillMatch.label === 'Good'
        ? 'border-[#0f766e] text-[#1f5c52]'
        : 'border-[#9ca3af] text-[#525b58]';

  const handleDownloadOriginal = async () => {
    if (!hasResume || busy) return;
    setErrorMessage('');
    setBusy('download');
    try {
      const res = await downloadResumeFile();
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Could not download your saved résumé.');
        return;
      }
      triggerDownload(res.blob, res.fileName || resumeName);
    } finally {
      setBusy(null);
    }
  };

  const handleStartTailor = async () => {
    setErrorMessage('');
    setInfoMessage('');
    if (!jdText || jdText.trim().length < 60) {
      setErrorMessage('Job description is not available yet. Expand and paste it, or use normal Fill Application.');
      return;
    }
    setBusy('tailor');
    try {
      const analysisRes = await analyzeJobDescription({
        jobTitle: jobTitle !== 'Job opening' ? jobTitle : '',
        companyName,
        location,
        sourceUrl: jobContext?.sourceUrl || jobContext?.url || '',
        jobDescription: jdText.slice(0, 20000),
      });
      if (!analysisRes.ok) {
        if (analysisRes.status === 401 && onUnauthorized) {
          onUnauthorized(analysisRes.error);
          return;
        }
        setErrorMessage(analysisRes.error || 'Could not analyze this job description.');
        return;
      }

      const analysisId = analysisRes.data?.analysis?.id || analysisRes.data?.id;
      if (!analysisId) {
        setErrorMessage('Job analysis completed without an identifier.');
        return;
      }

      const optRes = await generateOptimizedResume(analysisId);
      if (!optRes.ok) {
        if (optRes.status === 401 && onUnauthorized) {
          onUnauthorized(optRes.error);
          return;
        }
        setErrorMessage(optRes.error || 'Could not prepare a tailored copy.');
        return;
      }

      const optDoc = optRes.data?.optimizedResume;
      setTailorState({
        analysis: analysisRes.data?.analysis || null,
        optimizedResume: optDoc,
      });
      setDraftSummary(optDoc?.resumeContent?.summary || '');
      setDraftSkills((optDoc?.resumeContent?.skills || []).join(', '));
    } finally {
      setBusy(null);
    }
  };

  const handleApproveTailoredAndContinue = async () => {
    if (!tailorState?.optimizedResume?.id) return;
    setErrorMessage('');
    setBusy('approve');
    try {
      const optId = tailorState.optimizedResume.id;
      const nextSkills = draftSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const updateRes = await updateOptimizedResume(optId, {
        title: tailorState.optimizedResume.title || `${jobTitle} - ${companyName || 'Tailored'}`.slice(0, 180),
        resumeContent: {
          ...tailorState.optimizedResume.resumeContent,
          summary: draftSummary.trim(),
          skills: nextSkills,
        },
      });
      if (!updateRes.ok) {
        if (updateRes.status === 401 && onUnauthorized) {
          onUnauthorized(updateRes.error);
          return;
        }
        setErrorMessage(updateRes.error || 'Could not save tailored resume changes.');
        return;
      }

      const pdfRes = await downloadOptimizedResumePdf(optId);
      if (pdfRes.ok) {
        triggerDownload(
          pdfRes.blob,
          pdfRes.fileName || `Autofy_Tailored_${(companyName || 'Resume').replace(/[^a-z0-9]/gi, '_')}.pdf`
        );
      } else if (pdfRes.status === 401 && onUnauthorized) {
        onUnauthorized(pdfRes.error);
        return;
      }

      setInfoMessage('Separate tailored PDF created. Original résumé remains unchanged.');
      if (formDetected) {
        onProceedWithTailored?.({
          tailoredResumeId: optId,
          tailoredResumeTitle: updateRes.data?.optimizedResume?.title || 'Tailored Resume',
          jobContext,
        });
      } else {
        onEnterWaitingMode?.({
          mode: 'tailor',
          tailoredResumeId: optId,
          tailoredResumeTitle: updateRes.data?.optimizedResume?.title || 'Tailored Resume',
        });
      }
    } finally {
      setBusy(null);
    }
  };

  const handleNormalFillClick = async () => {
    setErrorMessage('');
    if (formDetected) {
      onStartFillNormal?.(jobContext);
      return;
    }
    // No form visible yet -> highlight the portal Apply button cleanly & enter Waiting mode!
    if (jobContext?.tabId) {
      await focusApplyControlOnTab(jobContext.tabId);
    }
    onEnterWaitingMode?.({ mode: 'normal' });
  };

  const handleShowApplyControl = async () => {
    setErrorMessage('');
    setBusy('highlight');
    try {
      const res = await focusApplyControlOnTab(jobContext?.tabId);
      if (!res.ok) {
        setErrorMessage(res.error || 'No Apply button detected on this page.');
      }
    } finally {
      setBusy(null);
    }
  };

  // Compact Waiting-for-form View (matches 51s recording 00:25–00:48!)
  if (waitingForForm && !formDetected) {
    return (
      <div className="space-y-3 pt-1">
        <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
        {!errorMessage && (
          <Banner tone="info" message={infoMessage} onDismiss={() => setInfoMessage('')} />
        )}

        {/* Pinned compact job context header */}
        <section className="flex items-center justify-between gap-2.5 rounded-[4px] border border-[#dcd5c8] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(16,55,48,0.04)]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] text-[12px] font-bold ${avatar.bg} ${avatar.text}`}
            >
              {avatar.letter}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-bold text-[#18221f]">{jobTitle}</p>
              {companyName && (
                <p className="truncate text-[10px] text-[#5c6562]">{companyName}</p>
              )}
            </div>
          </div>
          {(country || workMode) && (
            <span className="shrink-0 rounded-full border border-[#d8d1c4] bg-[#faf8f4] px-2 py-0.5 text-[10px] font-semibold text-[#4c5652]">
              {country || workMode}
            </span>
          )}
        </section>

        <section className="space-y-2.5 rounded-[4px] border border-[#dcd5c8] bg-white p-4 shadow-[0_1px_3px_rgba(16,55,48,0.05)]">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-[#114239]" />
            <h2 className="text-[14px] font-bold text-[#114239]">
              Waiting for the form
            </h2>
          </div>
          <p className="text-[12px] leading-snug text-[#4c5652]">
            {jobContext?.applyButtonLabel
              ? `Press "${applyLabel}" on the page. Autofy keeps this job context and detects the form when it loads.`
              : 'Open or wait for the application form to finish loading. Autofy keeps this job context automatically.'}
          </p>
        </section>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToHome}
            className="h-9 rounded-[4px] border border-[#d8d1c4] bg-white px-3.5 text-[11px] font-semibold text-[#3b4441] hover:bg-[#faf8f4]"
          >
            Back
          </button>
          {jobContext?.applyButtonLabel ? (
            <button
              type="button"
              disabled={busy === 'highlight'}
              onClick={handleShowApplyControl}
              className="h-9 flex-1 rounded-[4px] bg-[#114239] px-3 text-[12px] font-semibold text-white hover:bg-[#0d332c] disabled:opacity-60"
            >
              Show me
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onStartFillNormal?.(jobContext)}
              className="h-9 flex-1 rounded-[4px] border border-[#d8d1c4] bg-white px-3 text-[12px] font-semibold text-[#114239] hover:bg-[#faf8f4]"
            >
              Fill anyway
            </button>
          )}
        </div>
      </div>
    );
  }

  // Inline Tailor & Apply Review Screen (original resume strictly preserved!)
  if (tailorState?.optimizedResume) {
    return (
      <div className="space-y-3 pt-1">
        <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
        <section className="space-y-2.5 rounded-[4px] border border-[#dcd5c8] bg-white p-3.5 shadow-[0_1px_3px_rgba(16,55,48,0.05)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-bold text-[#114239]">Review tailored résumé</h2>
              <p className="mt-0.5 text-[10px] text-[#5c6562]">
                Original résumé stays unchanged. A separate tailored PDF copy is created only when you approve.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTailorState(null)}
              className="text-[10px] font-semibold text-[#5c6562] hover:text-[#114239]"
            >
              Cancel
            </button>
          </div>

          <p className="rounded-[3px] border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-[10px] leading-snug text-amber-900">
            Format note: Tailored copy exports as a clean Autofy PDF to avoid corrupting your uploaded binary layout.
          </p>

          <div className="space-y-1">
            <label htmlFor="tailor-summary" className="text-[10px] font-semibold text-[#18221f]">
              Tailored Summary (grounded only)
            </label>
            <textarea
              id="tailor-summary"
              rows={4}
              value={draftSummary}
              onChange={(e) => setDraftSummary(e.target.value)}
              className="w-full resize-y rounded-[3px] border border-[#d8d1c4] bg-white px-2.5 py-1.5 text-[11px] leading-relaxed text-[#18221f] outline-none focus:border-[#114239]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="tailor-skills" className="text-[10px] font-semibold text-[#18221f]">
              Prioritized Verified Skills
            </label>
            <textarea
              id="tailor-skills"
              rows={2}
              value={draftSkills}
              onChange={(e) => setDraftSkills(e.target.value)}
              className="w-full resize-none rounded-[3px] border border-[#d8d1c4] bg-white px-2.5 py-1.5 text-[11px] text-[#18221f] outline-none focus:border-[#114239]"
            />
          </div>

          <button
            type="button"
            disabled={busy === 'approve'}
            onClick={handleApproveTailoredAndContinue}
            className="flex h-10 w-full items-center justify-center rounded-[3px] bg-[#114239] px-3 text-[12px] font-semibold text-white hover:bg-[#0d332c] disabled:opacity-60"
          >
            {busy === 'approve'
              ? 'Creating tailored copy...'
              : 'Approve copy & continue to Fill →'}
          </button>
        </section>
      </div>
    );
  }

  // Primary Job Context View (matches 51s recording 00:15–00:20!)
  return (
    <div className="space-y-3 pt-1">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="info" message={infoMessage} onDismiss={() => setInfoMessage('')} />
      )}

      <section className="overflow-hidden rounded-[4px] border border-[#dcd5c8] bg-white shadow-[0_1px_4px_rgba(16,55,48,0.06)]">
        {/* Header: Monogram + Job Title + Company + Fit Ring */}
        <div className="p-4 pb-3">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex min-w-0 items-start gap-2.5">
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] text-[14px] font-bold ${avatar.bg} ${avatar.text}`}
              >
                {avatar.letter}
              </span>
              <div className="min-w-0">
                <h2 className="line-clamp-2 text-[15px] font-bold leading-snug text-[#18221f]">
                  {jobTitle}
                </h2>
                {companyName && (
                  <p className="mt-0.5 truncate text-[12px] text-[#5c6562]">{companyName}</p>
                )}
              </div>
            </div>

            {skillMatch.total > 0 && (
              <div
                aria-label={`Skill match: ${skillMatch.label}`}
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[3px] text-[10px] font-bold ${ringBorderClass}`}
              >
                {skillMatch.label}
              </div>
            )}
          </div>

          {/* Status & Metadata row */}
          <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#166534]">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#16a34a]" />
              {formDetected ? 'Application form detected' : 'On this page'}
            </span>
            <span className="truncate text-[10px] font-semibold text-[#5c6562]">
              {[country || location, workMode, expReq].filter(Boolean).join(' · ')}
            </span>
          </div>

          {/* Skill Breakdown */}
          {skillMatch.total > 0 && (
            <div className="mt-3 space-y-2">
              <p className="text-[11px] font-medium text-[#18221f]">
                You have{' '}
                <strong className="font-bold">
                  {skillMatch.matched.length} of {skillMatch.total}
                </strong>{' '}
                skills
              </p>

              {skillMatch.matched.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {skillMatch.matched.slice(0, 10).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-[3px] border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}

              {skillMatch.missing.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {skillMatch.missing.slice(0, 8).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-[3px] border border-[#e5dfd3] bg-[#f8f5ef] px-1.5 py-0.5 text-[10px] text-[#6a726f]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Expandable Job Description */}
          <div className="mt-3 border-t border-[#f0ebe0] pt-2.5">
            <button
              type="button"
              onClick={() => setShowDescription((prev) => !prev)}
              aria-expanded={showDescription}
              className="flex w-full items-center justify-between text-[11px] font-semibold text-[#18221f] hover:text-[#114239]"
            >
              <span>See the description</span>
              <span className="text-[10px] text-[#6a726f]">
                {showDescription ? '▲' : '▼'}
              </span>
            </button>
            {showDescription && (
              <div className="mt-2 max-h-40 overflow-y-auto rounded-[3px] border border-[#ece6da] bg-[#faf8f4] p-2.5 text-[10px] leading-relaxed whitespace-pre-wrap text-[#3b4441]">
                {jdText || 'Job description details were not available on this page.'}
              </div>
            )}
          </div>
        </div>

        {/* Original Resume Row */}
        <div className="flex items-center justify-between gap-2.5 border-t border-[#ece6da] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-8 shrink-0 items-center justify-center rounded-[2px] border border-[#ddd6c8] bg-[#faf8f4] text-[#5c6562]">
              <IconFormDoc className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[#6a726f]">Goes in with</p>
              <p className="truncate text-[12px] font-bold text-[#18221f]">{resumeName}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onChangeResume}
              className="h-8 rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 text-[11px] font-semibold text-[#1b2b27] hover:bg-[#faf8f4]"
            >
              {hasResume ? 'Change' : 'Upload'}
            </button>
            {hasResume && (
              <button
                type="button"
                disabled={busy === 'download'}
                onClick={handleDownloadOriginal}
                aria-label="Download saved resume"
                className="flex h-8 w-8 items-center justify-center rounded-[4px] text-[#4c5652] hover:bg-[#f6f2e9] hover:text-[#114239] disabled:opacity-50"
              >
                <IconDownload className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Primary: Tailor & apply */}
      <button
        type="button"
        disabled={busy !== null}
        onClick={handleStartTailor}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-[3px] bg-[#114239] px-4 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(16,55,48,0.08)] transition hover:bg-[#0d332c] disabled:opacity-60"
      >
        <span>{busy === 'tailor' ? 'Analyzing JD & preparing copy...' : 'Tailor & apply'}</span>
        {busy !== 'tailor' && (
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
            JD fit
          </span>
        )}
      </button>

      {/* Secondary: Normal Fill application */}
      <button
        type="button"
        disabled={busy !== null}
        onClick={handleNormalFillClick}
        className="flex h-9 w-full items-center justify-center rounded-[3px] border border-[#d8d1c4] bg-white px-4 text-[12px] font-semibold text-[#18221f] transition hover:bg-[#faf8f4] disabled:opacity-60"
      >
        Fill application
      </button>
    </div>
  );
}

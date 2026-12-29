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
import {
  buildCleanDocumentFileName,
  createJobContextId,
  saveJobDocumentBinding,
} from '../../../services/jobDocumentStore.js';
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
 * Job Context, JD Analysis & Resume Optimization Choice Screen.
 *
 * After analyzing the job description, clearly offers:
 * 1. "Optimize Resume for This Job" — generates a separate, truthful, layout-preserving
 *    job-specific PDF with a clean professional filename (NO AI/tailoring/Autofy labels),
 *    bound exclusively to this job's unique `jobContextId`.
 * 2. "Continue Without Resume Optimization" — keeps the original uploaded resume,
 *    ProfessionalProfile, and Answer Memory untouched.
 */
export default function JobContextScreen({
  user = null,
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
  const userId = user?.id || user?._id || '';
  const [showDescription, setShowDescription] = useState(false);
  const [busy, setBusy] = useState(null); // 'analyze' | 'optimize' | 'approve' | 'download' | 'highlight' | null
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // Inline JD analysis & review state (original resume strictly preserved).
  const [analysisResult, setAnalysisResult] = useState(null);
  const [resumeDraftState, setResumeDraftState] = useState(null);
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
  const resumeName = resume?.originalFileName || 'No resume uploaded';

  const jobContextId = useMemo(
    () =>
      jobContext?.jobContextId ||
      createJobContextId({
        url: jobContext?.sourceUrl || jobContext?.url || '',
        jobTitle: jobTitle !== 'Job opening' ? jobTitle : '',
        companyName,
        tabId: jobContext?.tabId ?? null,
      }),
    [jobContext, jobTitle, companyName]
  );

  const candidateFullName =
    profile?.personal?.fullName ||
    [profile?.personal?.firstName, profile?.personal?.lastName].filter(Boolean).join(' ') ||
    resume?.parsedData?.personal?.fullName ||
    '';

  const professionalPdfFileName = useMemo(
    () =>
      buildCleanDocumentFileName({
        fullName: candidateFullName,
        jobTitle: jobTitle !== 'Job opening' ? jobTitle : '',
        kind: 'resume',
      }),
    [candidateFullName, jobTitle]
  );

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
        setErrorMessage(res.error || 'Could not download your saved resume.');
        return;
      }
      triggerDownload(res.blob, res.fileName || resumeName);
    } finally {
      setBusy(null);
    }
  };

  const ensureJobAnalysis = async () => {
    if (analysisResult?.id) return analysisResult;
    if (!jdText || jdText.trim().length < 60) {
      setErrorMessage('Job description is not available yet. You can continue without resume optimization.');
      return null;
    }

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
        return null;
      }
      setErrorMessage(analysisRes.error || 'Could not analyze this job description.');
      return null;
    }
    const analysisDoc = analysisRes.data?.analysis || { id: analysisRes.data?.id };
    if (!analysisDoc?.id) {
      setErrorMessage('Job analysis completed without an identifier.');
      return null;
    }
    setAnalysisResult(analysisDoc);

    if (userId) {
      await saveJobDocumentBinding(userId, {
        jobContextId,
        tabId: jobContext?.tabId ?? null,
        sourceUrl: jobContext?.sourceUrl || jobContext?.url || '',
        companyName,
        jobTitle: jobTitle !== 'Job opening' ? jobTitle : '',
        jobAnalysisId: analysisDoc.id,
        originalResumeId: resume?.id || resume?._id || null,
        originalResumeFileName: resume?.originalFileName || null,
        status: 'active',
      });
    }

    return analysisDoc;
  };

  const handleOptimizeForJob = async () => {
    setErrorMessage('');
    setInfoMessage('');
    setBusy('optimize');
    try {
      const analysisDoc = await ensureJobAnalysis();
      if (!analysisDoc?.id) return;

      const optRes = await generateOptimizedResume(analysisDoc.id);
      if (!optRes.ok) {
        if (optRes.status === 401 && onUnauthorized) {
          onUnauthorized(optRes.error);
          return;
        }
        setErrorMessage(optRes.error || 'Could not prepare a job-specific resume.');
        return;
      }

      const optDoc = optRes.data?.optimizedResume;
      setResumeDraftState({
        analysis: analysisDoc,
        optimizedResume: optDoc,
      });
      setDraftSummary(optDoc?.resumeContent?.summary || '');
      setDraftSkills((optDoc?.resumeContent?.skills || []).join(', '));
    } finally {
      setBusy(null);
    }
  };

  const handleApproveAndContinue = async () => {
    if (!resumeDraftState?.optimizedResume?.id) return;
    setErrorMessage('');
    setBusy('approve');
    try {
      const optId = resumeDraftState.optimizedResume.id;
      const nextSkills = draftSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const updateRes = await updateOptimizedResume(optId, {
        title: jobTitle !== 'Job opening' ? jobTitle.slice(0, 180) : 'Resume',
        resumeContent: {
          ...resumeDraftState.optimizedResume.resumeContent,
          summary: draftSummary.trim(),
          skills: nextSkills,
        },
      });
      if (!updateRes.ok) {
        if (updateRes.status === 401 && onUnauthorized) {
          onUnauthorized(updateRes.error);
          return;
        }
        setErrorMessage(updateRes.error || 'Could not save resume updates.');
        return;
      }

      // Bind this job-specific resume strictly to THIS jobContextId only (never global default).
      if (userId) {
        await saveJobDocumentBinding(userId, {
          jobContextId,
          tabId: jobContext?.tabId ?? null,
          sourceUrl: jobContext?.sourceUrl || jobContext?.url || '',
          companyName,
          jobTitle: jobTitle !== 'Job opening' ? jobTitle : '',
          jobAnalysisId: resumeDraftState.analysis?.id || null,
          originalResumeId: resume?.id || resume?._id || null,
          originalResumeFileName: resume?.originalFileName || null,
          useJobSpecificResume: true,
          jobSpecificResumeId: optId,
          jobSpecificResumeFileName: professionalPdfFileName,
          status: 'active',
        });
      }

      const pdfRes = await downloadOptimizedResumePdf(optId);
      if (pdfRes.ok) {
        triggerDownload(pdfRes.blob, professionalPdfFileName);
      } else if (pdfRes.status === 401 && onUnauthorized) {
        onUnauthorized(pdfRes.error);
        return;
      }

      const enrichedContext = {
        ...jobContext,
        jobContextId,
        jobAnalysisId: resumeDraftState.analysis?.id || null,
      };

      setInfoMessage(`Prepared ${professionalPdfFileName}. Your original resume remains unchanged.`);
      if (formDetected) {
        onProceedWithTailored?.({
          jobContextId,
          jobAnalysisId: resumeDraftState.analysis?.id || null,
          jobSpecificResumeId: optId,
          jobSpecificResumeFileName: professionalPdfFileName,
          jobContext: enrichedContext,
        });
      } else {
        onEnterWaitingMode?.({
          mode: 'tailor',
          jobContextId,
          jobAnalysisId: resumeDraftState.analysis?.id || null,
          jobSpecificResumeId: optId,
          jobSpecificResumeFileName: professionalPdfFileName,
        });
      }
    } finally {
      setBusy(null);
    }
  };

  const handleContinueWithoutOptimization = async () => {
    setErrorMessage('');
    if (userId) {
      await saveJobDocumentBinding(userId, {
        jobContextId,
        tabId: jobContext?.tabId ?? null,
        sourceUrl: jobContext?.sourceUrl || jobContext?.url || '',
        companyName,
        jobTitle: jobTitle !== 'Job opening' ? jobTitle : '',
        jobAnalysisId: analysisResult?.id || null,
        originalResumeId: resume?.id || resume?._id || null,
        originalResumeFileName: resume?.originalFileName || null,
        useJobSpecificResume: false,
        jobSpecificResumeId: null,
        jobSpecificResumeFileName: null,
        status: 'active',
      });
    }

    const enrichedContext = {
      ...jobContext,
      jobContextId,
      jobAnalysisId: analysisResult?.id || null,
    };

    if (formDetected) {
      onStartFillNormal?.(enrichedContext);
      return;
    }
    if (jobContext?.tabId) {
      await focusApplyControlOnTab(jobContext.tabId);
    }
    onEnterWaitingMode?.({ mode: 'normal', jobContextId });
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

  // Waiting-for-form View
  if (waitingForForm && !formDetected) {
    return (
      <div className="space-y-3 pt-1">
        <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
        {!errorMessage && (
          <Banner tone="info" message={infoMessage} onDismiss={() => setInfoMessage('')} />
        )}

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
              onClick={() => onStartFillNormal?.({ ...jobContext, jobContextId })}
              className="h-9 flex-1 rounded-[4px] border border-[#d8d1c4] bg-white px-3 text-[12px] font-semibold text-[#114239] hover:bg-[#faf8f4]"
            >
              Fill anyway
            </button>
          )}
        </div>
      </div>
    );
  }

  // Review screen for the job-specific resume before binding it strictly to this jobContextId.
  if (resumeDraftState?.optimizedResume) {
    return (
      <div className="space-y-3 pt-1">
        <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
        <section className="space-y-2.5 rounded-[4px] border border-[#dcd5c8] bg-white p-3.5 shadow-[0_1px_3px_rgba(16,55,48,0.05)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-bold text-[#114239]">Review updated resume</h2>
              <p className="mt-0.5 text-[10px] text-[#5c6562]">
                Saved as <strong>{professionalPdfFileName}</strong> for this job only. Original resume stays unchanged.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setResumeDraftState(null)}
              className="text-[10px] font-semibold text-[#5c6562] hover:text-[#114239]"
            >
              Cancel
            </button>
          </div>

          <div className="space-y-1">
            <label htmlFor="tailor-summary" className="text-[10px] font-semibold text-[#18221f]">
              Professional Summary (verified facts only)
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
            onClick={handleApproveAndContinue}
            className="flex h-10 w-full items-center justify-center rounded-[3px] bg-[#114239] px-3 text-[12px] font-semibold text-white hover:bg-[#0d332c] disabled:opacity-60"
          >
            {busy === 'approve' ? 'Preparing PDF...' : 'Use for this job & continue →'}
          </button>
        </section>
      </div>
    );
  }

  // Primary Job Context & Resume Choice View
  return (
    <div className="space-y-3 pt-1">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="info" message={infoMessage} onDismiss={() => setInfoMessage('')} />
      )}

      <section className="overflow-hidden rounded-[4px] border border-[#dcd5c8] bg-white shadow-[0_1px_4px_rgba(16,55,48,0.06)]">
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

          <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#166534]">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#16a34a]" />
              {formDetected ? 'Application form detected' : 'On this page'}
            </span>
            <span className="truncate text-[10px] font-semibold text-[#5c6562]">
              {[country || location, workMode, expReq].filter(Boolean).join(' · ')}
            </span>
          </div>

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

      {/* Two Clear Choices */}
      <button
        type="button"
        disabled={busy !== null}
        onClick={handleOptimizeForJob}
        className="flex w-full flex-col items-start rounded-[3px] bg-[#114239] px-3.5 py-2.5 text-left text-white shadow-[0_1px_2px_rgba(16,55,48,0.08)] transition hover:bg-[#0d332c] disabled:opacity-60"
      >
        <span className="text-[12.5px] font-semibold">
          {busy === 'optimize' ? 'Analyzing JD & preparing resume...' : 'Optimize Resume for This Job'}
        </span>
        <span className="mt-0.5 text-[10px] leading-snug text-white/80">
          Updates wording and order using verified facts only. Saved separately for this job.
        </span>
      </button>

      <button
        type="button"
        disabled={busy !== null}
        onClick={handleContinueWithoutOptimization}
        className="flex w-full flex-col items-start rounded-[3px] border border-[#d8d1c4] bg-white px-3.5 py-2.5 text-left text-[#18221f] transition hover:bg-[#faf8f4] disabled:opacity-60"
      >
        <span className="text-[12.5px] font-semibold text-[#18221f]">
          Continue Without Resume Optimization
        </span>
        <span className="mt-0.5 text-[10px] leading-snug text-[#5c6562]">
          Use your original uploaded resume and saved profile details.
        </span>
      </button>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  downloadOptimizedResumePdf,
  downloadResumeFile,
} from '../../../services/api.js';
import { computeLocalSkillMatch } from '../../../services/jobContextStore.js';
import Banner from '../ui/Banner.jsx';
import { IconDownload, IconFormDoc } from '../ui/Icons.jsx';

export default function ApplicationFoundScreen({
  resume = null,
  profile = null,
  fillContext = null,
  onFillApplication,
  onChangeResume,
  onTailorResume,
  onUnauthorized,
}) {
  const initialJd =
    fillContext?.extractedJd || fillContext?.job?.jobDescription || '';
  const [showJdInput, setShowJdInput] = useState(false);
  const [jobDescription, setJobDescription] = useState(initialJd);
  const [downloading, setDownloading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const skillMatch = useMemo(
    () => computeLocalSkillMatch(jobDescription || initialJd, profile, resume),
    [jobDescription, initialJd, profile, resume]
  );

  // Use the job-specific resume filename ONLY when explicitly bound to this exact job context.
  // Never display AI, tailored, or optimized labels in employer-facing filenames or rows.
  const hasJobSpecificResume = Boolean(fillContext?.jobSpecificResumeId);
  const hasResume = Boolean(resume) || hasJobSpecificResume;
  const resumeName = hasJobSpecificResume
    ? fillContext?.jobSpecificResumeFileName || resume?.originalFileName || 'Resume.pdf'
    : resume?.originalFileName || 'No resume uploaded';
  const jobMetaLine = [
    fillContext?.job?.title || fillContext?.detection?.jobTitle || '',
    fillContext?.job?.company || fillContext?.detection?.companyName || '',
  ]
    .filter(Boolean)
    .join(' · ');

  const handleDownload = async () => {
    if (!hasResume || downloading) return;
    setErrorMessage('');
    setDownloading(true);
    try {
      const res = hasJobSpecificResume
        ? await downloadOptimizedResumePdf(fillContext.jobSpecificResumeId)
        : await downloadResumeFile();
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Could not download your saved resume.');
        return;
      }
      const url = URL.createObjectURL(res.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = hasJobSpecificResume ? resumeName : res.fileName || resumeName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setDownloading(false);
    }
  };

  const handleFillClick = () => {
    setErrorMessage('');
    if (onFillApplication) {
      onFillApplication({
        ...fillContext,
        selectedResume: resume || null,
        extractedJd: jobDescription.trim() || initialJd,
      });
    }
  };

  return (
    <div className="flex flex-col gap-3 pt-1">
      <Banner
        tone="error"
        message={errorMessage}
        onDismiss={() => setErrorMessage('')}
      />

      <section
        aria-label="Application form found"
        className="rounded-[2px] border border-[#dcd5c8] bg-white shadow-[0_1px_4px_rgba(16,55,48,0.06)]"
      >
        <div className="p-4">
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center text-[#18221f]"
            >
              <IconFormDoc className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] font-bold leading-snug tracking-[-0.015em] text-[#114239]">
                Application form found
              </h2>
              <p className="mt-0.5 text-[12px] leading-snug text-[#4c5652]">
                We found an application form on this page.
              </p>
              {jobMetaLine && (
                <p className="mt-1 truncate text-[11px] font-medium text-[#5c6562]">
                  {jobMetaLine}
                </p>
              )}

              {skillMatch.total > 0 && (
                <div className="mt-2 space-y-1">
                  <p className="text-[10px] font-semibold text-[#18221f]">
                    {skillMatch.label} · {skillMatch.matched.length} of {skillMatch.total} skills matched
                  </p>
                  {skillMatch.matched.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {skillMatch.matched.slice(0, 6).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-[2px] border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] text-emerald-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowJdInput((prev) => !prev)}
                className="mt-2.5 text-left text-[12px] font-semibold text-[#114239] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
              >
                {jobDescription.trim()
                  ? 'Job description attached · Edit or tailor'
                  : 'Tailor first? Paste the job description'}
              </button>
            </div>
          </div>

          {showJdInput && (
            <div className="mt-3 space-y-2 border-t border-[#ece6da] pt-3">
              <label htmlFor="found-jd-input" className="sr-only">
                Job description
              </label>
              <textarea
                id="found-jd-input"
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description..."
                className="w-full resize-y rounded-[2px] border border-[#d7d0c3] bg-white px-2.5 py-2 text-[11px] leading-relaxed text-[#18221f] outline-none placeholder:text-[#8c8982] focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
              />
              {onTailorResume && (
                <button
                  type="button"
                  onClick={() => onTailorResume(jobDescription.trim())}
                  className="text-[11px] font-semibold text-[#114239] underline underline-offset-2 hover:text-[#0d332c]"
                >
                  Open in Docs →
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2.5 border-t border-[#ece6da] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              aria-hidden="true"
              className="flex h-10 w-8 shrink-0 items-center justify-center rounded-[2px] border border-[#ddd6c8] bg-[#faf8f4] text-[#5c6562]"
            >
              <IconFormDoc className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[#6a726f]">Goes in with</p>
              <p className="truncate text-[12px] font-bold text-[#18221f]">
                {resumeName}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onChangeResume}
              className="h-8 rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 text-[11px] font-semibold text-[#1b2b27] transition hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
            >
              {hasResume ? 'Change' : 'Upload'}
            </button>
            {hasResume && (
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownload}
                aria-label="Download saved resume"
                title="Download saved resume"
                className="flex h-8 w-8 items-center justify-center rounded-[4px] text-[#4c5652] transition hover:bg-[#f6f2e9] hover:text-[#114239] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30 disabled:opacity-50"
              >
                <IconDownload className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={handleFillClick}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-[2px] bg-[#114239] px-4 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(16,55,48,0.08)] transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239] focus-visible:ring-offset-1"
      >
        <span>Fill Application</span>
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );
}

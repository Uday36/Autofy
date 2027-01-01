import { useState } from 'react';
import { AGENT_STAGES } from '../../../../../shared/constants.js';

const STAGE_LABEL = {
  [AGENT_STAGES.SEARCHING_JOBS]: 'Finding job listings',
  [AGENT_STAGES.LISTING_DETECTED]: 'Finding job listings',
  [AGENT_STAGES.SELECTING_JOB]: 'Selecting relevant job',
  [AGENT_STAGES.OPENING_JOB]: 'Opening job details',
  [AGENT_STAGES.OPENING_JOB_DETAILS]: 'Opening job details',
  [AGENT_STAGES.ANALYSING_JOB]: 'Inspecting job requirements',
  [AGENT_STAGES.INSPECTING_REQUIREMENTS]: 'Inspecting job requirements',
  [AGENT_STAGES.CHECKING_LOGIN]: 'Checking page',
  [AGENT_STAGES.REASONING]: 'Analysing next step',
  [AGENT_STAGES.SEARCHING_CTA]: 'Looking for form',
  [AGENT_STAGES.MONITORING_PAGE]: 'Looking for form',
  [AGENT_STAGES.OPENING_PORTAL]: 'Opening application portal',
  [AGENT_STAGES.FORM_DETECTED]: 'Application form detected',
  [AGENT_STAGES.WAITING_FOR_LOGIN]: 'Waiting for login',
  [AGENT_STAGES.WAITING_FOR_OTP]: 'Waiting for OTP',
  [AGENT_STAGES.WAITING_FOR_CAPTCHA]: 'Waiting for CAPTCHA',
  [AGENT_STAGES.WAITING_FOR_PAGE_LOAD]: 'Loading page',
  [AGENT_STAGES.WAITING_FOR_USER_INFO]: 'Needs your input',
  [AGENT_STAGES.NEEDS_USER_ACTION]: 'Needs your input',
  [AGENT_STAGES.FINDING_FORM]: 'Looking for form',
  [AGENT_STAGES.FILLING_DETAILS]: 'Filling application',
  [AGENT_STAGES.UPLOADING_RESUME]: 'Uploading resume',
  [AGENT_STAGES.ANSWERING_QUESTIONS]: 'Completing application questions',
  [AGENT_STAGES.NEXT_STEP]: 'Processing next step',
  [AGENT_STAGES.VERIFYING]: 'Verifying application',
  [AGENT_STAGES.READY_FOR_REVIEW]: 'Ready for final review',
  [AGENT_STAGES.AWAITING_USER_SUBMISSION]: 'Ready for final review',
  [AGENT_STAGES.SUBMITTING]: 'Submitting application',
  [AGENT_STAGES.SUBMISSION_PENDING_CONFIRMATION]: 'Awaiting confirmation',
  [AGENT_STAGES.SUBMISSION_UNCONFIRMED]: 'Awaiting confirmation',
  [AGENT_STAGES.CONFIRMED]: 'Submission confirmed',
  [AGENT_STAGES.SUBMITTED]: 'Submission confirmed',
  [AGENT_STAGES.JOB_UNAVAILABLE]: 'Job unavailable',
  [AGENT_STAGES.APPLICATION_BLOCKED]: 'Blocked',
  [AGENT_STAGES.BLOCKED]: 'Blocked',
  [AGENT_STAGES.FAILED]: 'Failed',
  [AGENT_STAGES.PAUSED]: 'Paused',
  [AGENT_STAGES.STOPPED]: 'Stopped',
  [AGENT_STAGES.UNSUPPORTED]: 'Manual handoff',
  [AGENT_STAGES.ERROR]: 'Attention needed',
};

const ACTIVE_STAGES = new Set([
  AGENT_STAGES.SEARCHING_JOBS,
  AGENT_STAGES.LISTING_DETECTED,
  AGENT_STAGES.SELECTING_JOB,
  AGENT_STAGES.OPENING_JOB,
  AGENT_STAGES.OPENING_JOB_DETAILS,
  AGENT_STAGES.ANALYSING_JOB,
  AGENT_STAGES.INSPECTING_REQUIREMENTS,
  AGENT_STAGES.CHECKING_LOGIN,
  AGENT_STAGES.REASONING,
  AGENT_STAGES.SEARCHING_CTA,
  AGENT_STAGES.MONITORING_PAGE,
  AGENT_STAGES.OPENING_PORTAL,
  AGENT_STAGES.FORM_DETECTED,
  AGENT_STAGES.WAITING_FOR_PAGE_LOAD,
  AGENT_STAGES.FINDING_FORM,
  AGENT_STAGES.FILLING_DETAILS,
  AGENT_STAGES.UPLOADING_RESUME,
  AGENT_STAGES.ANSWERING_QUESTIONS,
  AGENT_STAGES.NEXT_STEP,
  AGENT_STAGES.VERIFYING,
  AGENT_STAGES.SUBMITTING,
]);

const RESUMABLE_STAGES = new Set([
  AGENT_STAGES.WAITING_FOR_LOGIN,
  AGENT_STAGES.WAITING_FOR_OTP,
  AGENT_STAGES.WAITING_FOR_CAPTCHA,
  AGENT_STAGES.WAITING_FOR_USER_INFO,
  AGENT_STAGES.NEEDS_USER_ACTION,
  AGENT_STAGES.PAUSED,
]);

export default function AgentProgressCard({
  session,
  running = false,
  onPause,
  onStop,
  onResume,
  onRemove,
  onCheckSubmission,
  onOpenFillReview,
  onDismiss,
}) {
  const [confirmStop, setConfirmStop] = useState(false);

  if (!session) return null;

  const stage = session.stage || AGENT_STAGES.IDLE;
  const isActive = running || ACTIVE_STAGES.has(stage);
  const canResume = !running && RESUMABLE_STAGES.has(stage);
  const isSubmitted = stage === AGENT_STAGES.SUBMITTED || stage === AGENT_STAGES.CONFIRMED;
  const isDone =
    stage === AGENT_STAGES.READY_FOR_REVIEW ||
    stage === AGENT_STAGES.AWAITING_USER_SUBMISSION;
  const isBlocked =
    stage === AGENT_STAGES.WAITING_FOR_LOGIN ||
    stage === AGENT_STAGES.WAITING_FOR_OTP ||
    stage === AGENT_STAGES.WAITING_FOR_CAPTCHA ||
    stage === AGENT_STAGES.WAITING_FOR_USER_INFO ||
    stage === AGENT_STAGES.NEEDS_USER_ACTION ||
    stage === AGENT_STAGES.JOB_UNAVAILABLE ||
    stage === AGENT_STAGES.APPLICATION_BLOCKED ||
    stage === AGENT_STAGES.BLOCKED ||
    stage === AGENT_STAGES.FAILED ||
    stage === AGENT_STAGES.UNSUPPORTED ||
    stage === AGENT_STAGES.ERROR;

  const retryBadgeText =
    stage === AGENT_STAGES.SEARCHING_CTA || stage === AGENT_STAGES.MONITORING_PAGE
      ? 'Looking for form'
      : null;

  const badgeTone = isSubmitted
    ? 'bg-emerald-100 text-emerald-900'
    : isDone
      ? 'bg-[#edf7f0] text-[#14532d]'
      : isBlocked
        ? 'bg-amber-50 text-amber-900'
        : isActive
          ? 'bg-[#edf7f0] text-[#114239]'
          : 'bg-[#f1ede2] text-[#4c5652]';

  const modeBadge = session.mode === 'assisted' ? 'Assisted Apply' : 'Autonomous AI';
  const jobLine = [session.job?.title, session.job?.company].filter(Boolean).join(' · ');

  return (
    <section
      aria-label="Autonomous application progress"
      className="space-y-2.5 rounded-[4px] border border-[#dcd5c8] bg-white p-3.5 shadow-[0_1px_3px_rgba(16,55,48,0.05)]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-[#114239] px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {modeBadge}
            </span>
            {isActive && (
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-[#d5cdbe] border-t-[#114239]"
              />
            )}
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeTone}`}>
              {retryBadgeText || STAGE_LABEL[stage] || 'Working'}
            </span>
          </div>
          {jobLine && (
            <p className="mt-1 truncate text-[12px] font-bold text-[#18221f]">{jobLine}</p>
          )}
        </div>
        {!isActive && onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss agent status"
            className="rounded px-1 text-sm text-[#6c7572] hover:text-[#114239]"
          >
            ×
          </button>
        )}
      </div>

      <p className="text-[11px] leading-snug text-[#4c5652]">{session.message}</p>

      {Array.isArray(session.aiDecisions) && session.aiDecisions.length > 0 && (
        <p className="rounded-[4px] border border-[#e6dfd2] bg-[#faf8f4] px-2 py-1 text-[10px] text-[#4c5652]">
          <span className="font-semibold text-[#114239]">AI:</span>{' '}
          {session.aiDecisions[session.aiDecisions.length - 1].reason}
        </p>
      )}

      {(session.stepCount > 0 || session.filledTotal > 0) && (
        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-medium text-[#5c6562]">
          <span>Steps completed: {session.stepCount}</span>
          <span>Fields verified: {session.filledTotal}</span>
          {session.adapterName && (
            <span className="truncate">{session.adapterName}</span>
          )}
        </div>
      )}

      {Array.isArray(session.manualItems) && session.manualItems.length > 0 && (
        <ul className="space-y-1 rounded-[4px] border border-amber-200 bg-amber-50/70 px-2.5 py-2 text-[10px] leading-snug text-amber-900">
          {session.manualItems.map((note, idx) => (
            <li key={idx}>• {note}</li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-1.5 pt-0.5">
        {isActive && !confirmStop && (
          <>
            <button
              type="button"
              onClick={onPause}
              className="flex-1 rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#114239] hover:bg-[#faf8f4]"
            >
              Pause
            </button>
            <button
              type="button"
              onClick={() => setConfirmStop(true)}
              className="flex-1 rounded-[4px] border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
            >
              Stop
            </button>
          </>
        )}

        {isActive && confirmStop && (
          <>
            <button
              type="button"
              onClick={() => setConfirmStop(false)}
              className="flex-1 rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#4c5652]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmStop(false);
                onStop?.();
              }}
              className="flex-1 rounded-[4px] bg-rose-700 px-2.5 py-1.5 text-[11px] font-semibold text-white"
            >
              Confirm Stop
            </button>
          </>
        )}

        {canResume && (
          <button
            type="button"
            onClick={onResume}
            className="flex-1 rounded-[4px] bg-[#114239] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0d332c]"
          >
            Resume
          </button>
        )}

        {isDone && onCheckSubmission && (
          <button
            type="button"
            onClick={onCheckSubmission}
            className="flex-1 rounded-[4px] border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            Verify Submission
          </button>
        )}

        {(isDone || canResume || stage === AGENT_STAGES.UNSUPPORTED) && onOpenFillReview && (
          <button
            type="button"
            onClick={onOpenFillReview}
            className="flex-1 rounded-[4px] border border-[#114239] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#114239] hover:bg-[#f6f2e9]"
          >
            Review Application
          </button>
        )}

        {onRemove && !confirmStop && (
          <button
            type="button"
            onClick={onRemove}
            className="rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#5c6562] hover:bg-[#f6f2e9]"
          >
            Remove
          </button>
        )}
      </div>

      {isDone && (
        <p className="text-[10px] text-[#6a726f]">
          Final Submit stays completely under your control.
        </p>
      )}
    </section>
  );
}

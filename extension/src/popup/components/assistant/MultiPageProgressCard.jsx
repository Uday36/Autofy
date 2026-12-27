import {
  MULTIPAGE_SESSION_STATUS,
  STEP_STATUS,
} from '../../../../../shared/constants.js';
import { getSessionProgressSummary } from '../../../content/multipage/progressStore.js';
import StatusBadge from '../ui/StatusBadge.jsx';

const SESSION_BADGE = {
  [MULTIPAGE_SESSION_STATUS.IN_PROGRESS]: { label: 'In progress', tone: 'indigo' },
  [MULTIPAGE_SESSION_STATUS.PAUSED]: { label: 'Paused', tone: 'amber' },
  [MULTIPAGE_SESSION_STATUS.STOPPED]: { label: 'Stopped', tone: 'slate' },
  [MULTIPAGE_SESSION_STATUS.READY_TO_SUBMIT]: { label: 'Final step', tone: 'emerald' },
};

const STEP_BADGE = {
  [STEP_STATUS.COMPLETED]: { label: 'Verified', tone: 'emerald' },
  [STEP_STATUS.NEEDS_MANUAL]: { label: 'Needs manual', tone: 'indigo' },
  [STEP_STATUS.PARTIAL]: { label: 'Partial', tone: 'amber' },
  [STEP_STATUS.PENDING]: { label: 'Pending', tone: 'slate' },
  [STEP_STATUS.PAUSED]: { label: 'Paused', tone: 'amber' },
};

export default function MultiPageProgressCard({
  session,
  stepInfo,
  busy,
  onCheckNextStep,
  onStopSession,
  onResumeSession,
  onTakeMeThere,
  onNavigateToStep,
  onEndSession,
}) {
  if (!session && !stepInfo?.isMultiPage) {
    return null;
  }

  const summary = getSessionProgressSummary(session);
  const currentRecord = summary.currentStepRecord;
  const sessionStatus = session?.status || MULTIPAGE_SESSION_STATUS.IN_PROGRESS;
  const statusMeta = SESSION_BADGE[sessionStatus] || { label: 'Multi-page', tone: 'indigo' };

  const currentNumber = stepInfo?.currentStep ?? summary.currentStepNumber;
  const totalSteps = stepInfo?.totalSteps ?? summary.totalSteps;

  const headline =
    currentNumber && totalSteps
      ? `Step ${currentNumber} of ${totalSteps}`
      : currentNumber
        ? `Step ${currentNumber}`
        : summary.visitedSteps > 0
          ? `Multi-page · ${summary.visitedSteps} step${summary.visitedSteps === 1 ? '' : 's'} visited`
          : 'Multi-page form detected';

  const progressPercent =
    totalSteps && totalSteps >= 2
      ? Math.min(100, Math.round((summary.completedSteps / totalSteps) * 100))
      : null;

  const hasNext = Boolean(stepInfo?.hasNextControl ?? currentRecord?.hasNextControl);
  const hasSubmit = Boolean(stepInfo?.hasSubmitControl ?? currentRecord?.hasSubmitControl);
  const nextLabel = stepInfo?.nextControlLabel || currentRecord?.nextControlLabel || 'Next';
  const submitLabel = stepInfo?.submitControlLabel || currentRecord?.submitControlLabel || 'Submit';
  const captchaDetected = Boolean(stepInfo?.captchaDetected || session?.captchaDetected);
  const isPausedOrStopped =
    sessionStatus === MULTIPAGE_SESSION_STATUS.PAUSED ||
    sessionStatus === MULTIPAGE_SESSION_STATUS.STOPPED;

  const stepperList = Array.isArray(stepInfo?.stepList) ? stepInfo.stepList : [];

  return (
    <section
      className="space-y-2.5 rounded-xl border border-indigo-200 bg-white p-3.5"
      aria-label="Multi-page application progress"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-indigo-600">
            Multi-Page Progress
          </p>
          <h3 className="truncate text-xs font-semibold text-slate-900">{headline}</h3>
        </div>
        <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
      </div>

      {progressPercent !== null && (
        <div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="mt-1 text-[10px] text-slate-500">
            {summary.completedSteps} of {totalSteps} step{totalSteps === 1 ? '' : 's'} verified complete
          </p>
        </div>
      )}

      {summary.visitedSteps > 0 && (
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-md bg-emerald-50/70 p-1.5">
            <p className="text-xs font-semibold text-emerald-700">{summary.completedSteps}</p>
            <p className="text-[10px] text-emerald-700">Verified</p>
          </div>
          <div className="rounded-md bg-indigo-50/70 p-1.5">
            <p className="text-xs font-semibold text-indigo-700">{summary.manualSteps}</p>
            <p className="text-[10px] text-indigo-700">Manual</p>
          </div>
          <div className="rounded-md bg-slate-50 p-1.5">
            <p className="text-xs font-semibold text-slate-700">{summary.visitedSteps}</p>
            <p className="text-[10px] text-slate-600">Visited</p>
          </div>
        </div>
      )}

      {captchaDetected && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-[10px] text-amber-800">
          CAPTCHA detected on this step. Please complete it manually — Autofy never bypasses CAPTCHAs.
        </p>
      )}

      {summary.orderedSteps.length > 0 && (
        <ul className="max-h-36 space-y-1 overflow-y-auto pr-0.5">
          {summary.orderedSteps.map((step) => {
            const badge = STEP_BADGE[step.status] || STEP_BADGE[STEP_STATUS.PENDING];
            const isCurrent = step.stepKey === session?.currentStepKey;
            const title = step.label || `Step ${step.stepNumber || step.visitOrder}`;
            const verifiedCount =
              (step.summary?.filled || 0) + (step.summary?.alreadyPopulated || 0);

            return (
              <li
                key={step.stepKey}
                className={`flex items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-[10px] ${
                  isCurrent
                    ? 'border-indigo-200 bg-indigo-50/40'
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-800">
                    {step.stepNumber ? `${step.stepNumber}. ` : ''}
                    {title}
                    {isCurrent && (
                      <span className="ml-1 text-[10px] font-semibold text-indigo-700">(current)</span>
                    )}
                  </p>
                  <p className="text-[10px] text-slate-600">
                    {verifiedCount} verified
                    {step.summary?.manualActionRequired > 0
                      ? ` · ${step.summary.manualActionRequired} manual`
                      : ''}
                    {step.summary?.failedVerification > 0
                      ? ` · ${step.summary.failedVerification} failed`
                      : ''}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <StatusBadge label={badge.label} tone={badge.tone} dot={false} />
                  {!isCurrent && step.url && (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => onNavigateToStep(step.stepKey)}
                      className="rounded px-1.5 py-0.5 text-[10px] font-medium text-indigo-600 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                    >
                      Go
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {summary.orderedSteps.length === 0 && stepperList.length >= 2 && (
        <ul className="space-y-1">
          {stepperList.map((item) => (
            <li
              key={item.index}
              className="flex items-center justify-between rounded-md bg-slate-50 px-2 py-1 text-[10px] text-slate-700"
            >
              <span className="truncate">
                {item.index}. {item.label}
              </span>
              <span className="text-[10px] capitalize text-slate-500">{item.status}</span>
            </li>
          ))}
        </ul>
      )}

      <p className="text-[10px] leading-snug text-slate-500">
        {hasSubmit && !hasNext
          ? `Final step detected. Review all answers carefully and click "${submitLabel}" manually.`
          : hasNext
            ? `Click "${nextLabel}" manually on the page when ready, then check for the next step.`
            : 'Autofy fills only the current visible step and never clicks Next or Submit.'}
      </p>

      <div className="flex flex-wrap gap-1.5">
        {!isPausedOrStopped ? (
          <>
            <button
              type="button"
              disabled={busy !== null}
              onClick={onCheckNextStep}
              className="flex-1 rounded-md border border-indigo-200 bg-indigo-50/50 px-2.5 py-1.5 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
            >
              {busy === 'transition' ? 'Checking step...' : 'Check next step'}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={onStopSession}
              className="rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-rose-700 transition hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60"
            >
              Stop
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={busy !== null}
            onClick={onResumeSession}
            className="flex-1 rounded-md bg-indigo-600 px-2.5 py-1.5 text-[11px] font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
          >
            {busy === 'scan' || busy === 'prepare' ? 'Resuming...' : 'Resume session'}
          </button>
        )}

        <button
          type="button"
          disabled={busy !== null}
          onClick={onTakeMeThere}
          className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
        >
          Take me there
        </button>
      </div>

      {session && (
        <div className="flex justify-end border-t border-slate-100 pt-1.5">
          <button
            type="button"
            disabled={busy !== null}
            onClick={onEndSession}
            className="text-[10px] font-medium text-slate-400 hover:text-slate-600 disabled:opacity-50"
          >
            Reset progress
          </button>
        </div>
      )}
    </section>
  );
}

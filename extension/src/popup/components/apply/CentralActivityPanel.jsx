import { useState } from 'react';
import { TASK_STATUSES } from '../../../../../shared/constants.js';

const STATUS_BADGE = {
  [TASK_STATUSES.RUNNING]: { label: 'Active', cls: 'bg-[#edf7f0] text-[#14532d]' },
  [TASK_STATUSES.WAITING]: { label: 'Waiting', cls: 'bg-amber-50 text-amber-900' },
  [TASK_STATUSES.PAUSED]: { label: 'Paused', cls: 'bg-[#f1ede2] text-[#4c5652]' },
  [TASK_STATUSES.SUBMITTED]: { label: 'Submitted', cls: 'bg-emerald-100 text-emerald-900' },
  [TASK_STATUSES.COMPLETED]: { label: 'Completed', cls: 'bg-[#edf7f0] text-[#114239]' },
  [TASK_STATUSES.FAILED]: { label: 'Blocked', cls: 'bg-rose-50 text-rose-800' },
  [TASK_STATUSES.STOPPED]: { label: 'Stopped', cls: 'bg-[#f1ede2] text-[#5c6562]' },
};

const RETRY_STAGE_BADGE = {
  searching_cta: 'Searching CTA',
  monitoring_page: 'Monitoring',
  waiting_for_page_load: 'Loading',
  waiting_for_login: 'Waiting login',
  waiting_for_otp: 'Waiting OTP',
  waiting_for_captcha: 'Waiting CAPTCHA',
  job_unavailable: 'Unavailable',
  application_blocked: 'Blocked',
  ready_for_review: 'Final review',
};

const MODE_LABEL = {
  assisted: 'Assisted Apply',
  autonomous: 'Autonomous Apply',
};

function formatTimeAgo(iso) {
  const ms = Date.parse(iso || '');
  if (Number.isNaN(ms)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export default function CentralActivityPanel({
  tasks = [],
  onPauseTask,
  onResumeTask,
  onStopTask,
  onDeleteTask,
  onStopAll,
  onCheckSubmission,
  onFocusTab,
  onClose,
}) {
  const [confirmStopAll, setConfirmStopAll] = useState(false);
  const [confirmStopId, setConfirmStopId] = useState('');

  // Show only active/waiting/paused Auto Apply tasks so stale completed/stopped tasks never pile up.
  const visibleTasks = tasks.filter(
    (t) =>
      t.status === TASK_STATUSES.RUNNING ||
      t.status === TASK_STATUSES.WAITING ||
      t.status === TASK_STATUSES.PAUSED
  );
  const activeCount = visibleTasks.length;

  return (
    <section
      aria-label="Auto Apply tasks"
      className="space-y-2.5 rounded-[6px] border border-[#d8d1c4] bg-white p-3 shadow-[0_1px_3px_rgba(16,55,48,0.05)]"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-[12.5px] font-bold text-[#18221f]">
            Auto Apply Tasks {activeCount > 0 ? `(${activeCount})` : ''}
          </h3>
          <p className="text-[10.5px] text-[#5c6562]">
            Active Auto Apply jobs running independently across tabs.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {activeCount > 0 && !confirmStopAll && (
            <button
              type="button"
              onClick={() => setConfirmStopAll(true)}
              className="rounded-[4px] border border-rose-200 bg-rose-50 px-2 py-1 text-[10.5px] font-semibold text-rose-700 hover:bg-rose-100"
            >
              Stop All
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close activity panel"
              className="rounded px-1.5 py-0.5 text-sm text-[#6c7572] hover:bg-[#f6f2e9] hover:text-[#114239]"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {confirmStopAll && (
        <div className="flex items-center justify-between gap-2 rounded-[4px] border border-rose-200 bg-rose-50 px-2.5 py-2 text-[10.5px] text-rose-900">
          <span>Stop all {activeCount} active task(s)? History is kept.</span>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={() => setConfirmStopAll(false)}
              className="rounded border border-rose-200 bg-white px-2 py-0.5 font-semibold text-[#4c5652]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmStopAll(false);
                onStopAll?.();
              }}
              className="rounded bg-rose-700 px-2 py-0.5 font-semibold text-white"
            >
              Confirm Stop All
            </button>
          </div>
        </div>
      )}

      {visibleTasks.length === 0 ? (
        <p className="rounded-[4px] bg-[#faf8f4] px-3 py-5 text-center text-[11px] text-[#5c6562]">
          No active Auto Apply tasks. Confirmed submissions appear under Applied Jobs.
        </p>
      ) : (
        <ul className="max-h-[280px] space-y-2 overflow-y-auto pr-0.5">
          {visibleTasks.map((task) => {
            const baseBadge = STATUS_BADGE[task.status] || STATUS_BADGE[TASK_STATUSES.PAUSED];
            const retryInfo = task.recovery?.ctaRetry;
            const customLabel =
              task.stage === 'searching_cta' && retryInfo?.attempt > 0
                ? `Attempt ${retryInfo.attempt} of ${retryInfo.maxAttempts || 9}`
                : RETRY_STAGE_BADGE[task.stage] || baseBadge.label;
            const badge = { ...baseBadge, label: customLabel };
            const modeLabel = MODE_LABEL[task.mode] || 'Auto Apply';
            const titleLine = [task.jobContext?.title, task.jobContext?.company]
              .filter(Boolean)
              .join(' · ') || task.portalName || modeLabel;
            const isRunning = task.status === TASK_STATUSES.RUNNING;
            const isWaiting = task.status === TASK_STATUSES.WAITING;
            const isPaused = task.status === TASK_STATUSES.PAUSED;
            const isActive = isRunning || isWaiting || isPaused;
            const confirmingThis = confirmStopId === task.taskId;

            return (
              <li
                key={task.taskId}
                className="space-y-1.5 rounded-[5px] border border-[#e5dfd3] bg-[#fcfbf8] p-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="rounded bg-[#15453b]/10 px-1.5 py-[1px] text-[10px] font-semibold text-[#15453b]">
                        {modeLabel}
                      </span>
                      <span className={`rounded-full px-1.5 py-[1px] text-[10px] font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      {task.portalName && (
                        <span className="truncate text-[10px] text-[#6a726f]">
                          {task.portalName}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-[11.5px] font-bold text-[#18221f]">
                      {titleLine}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] text-[#6a726f]">
                    {formatTimeAgo(task.updatedAt)}
                  </span>
                </div>

                {task.message && (
                  <p className="text-[10.5px] leading-snug text-[#4c5652]">{task.message}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] text-[#6a726f]">
                    {task.progress?.filledCount > 0 ? `${task.progress.filledCount} filled` : ''}
                    {task.progress?.filledCount > 0 && task.progress?.submittedCount > 0 ? ' · ' : ''}
                    {task.progress?.submittedCount > 0
                      ? `${task.progress.submittedCount}${task.progress.targetLimit ? `/${task.progress.targetLimit}` : ''} confirmed`
                      : task.progress?.unlimited
                        ? 'Unlimited'
                        : ''}
                  </span>

                  <div className="flex flex-wrap items-center gap-1">
                    {Number.isInteger(task.tabId) && task.tabId > 0 && onFocusTab && (
                      <button
                        type="button"
                        onClick={() => onFocusTab(task.tabId)}
                        className="rounded-[4px] border border-[#d8d1c4] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#15453b] hover:bg-[#f6f2e9]"
                      >
                        Open
                      </button>
                    )}

                    {isWaiting && task.pauseReason === 'awaiting_user_submission' && onCheckSubmission && (
                      <button
                        type="button"
                        onClick={() => onCheckSubmission(task)}
                        className="rounded-[4px] border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-900 hover:bg-emerald-100"
                      >
                        Confirm Sent
                      </button>
                    )}

                    {isRunning && onPauseTask && (
                      <button
                        type="button"
                        onClick={() => onPauseTask(task.taskId)}
                        className="rounded-[4px] border border-[#d8d1c4] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#114239] hover:bg-[#f6f2e9]"
                      >
                        Pause
                      </button>
                    )}

                    {(isPaused || isWaiting) && onResumeTask && (
                      <button
                        type="button"
                        onClick={() => onResumeTask(task.taskId)}
                        className="rounded-[4px] bg-[#15453b] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#0f352d]"
                      >
                        Resume
                      </button>
                    )}

                    {isActive && !confirmingThis && onStopTask && (
                      <button
                        type="button"
                        onClick={() => setConfirmStopId(task.taskId)}
                        className="rounded-[4px] border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Stop
                      </button>
                    )}

                    {onDeleteTask && !confirmingThis && (
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.taskId)}
                        className="rounded-[4px] border border-[#d8d1c4] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#5c6562] hover:bg-[#f6f2e9]"
                      >
                        Remove
                      </button>
                    )}

                    {confirmingThis && (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmStopId('')}
                          className="rounded-[4px] border border-[#d8d1c4] bg-white px-1.5 py-0.5 text-[10px] text-[#4c5652]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmStopId('');
                            onStopTask(task.taskId);
                          }}
                          className="rounded-[4px] bg-rose-700 px-1.5 py-0.5 text-[10px] font-semibold text-white"
                        >
                          Confirm
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

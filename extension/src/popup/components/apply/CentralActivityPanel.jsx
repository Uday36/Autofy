import { useState } from 'react';
import { TASK_STATUSES } from '../../../../../shared/constants.js';

const STATUS_BADGE = {
  [TASK_STATUSES.RUNNING]: { label: 'Running', cls: 'bg-[#edf7f0] text-[#14532d]' },
  [TASK_STATUSES.WAITING]: { label: 'Waiting', cls: 'bg-amber-50 text-amber-900' },
  [TASK_STATUSES.PAUSED]: { label: 'Paused', cls: 'bg-[#f1ede2] text-[#4c5652]' },
  [TASK_STATUSES.SUBMITTED]: { label: 'Confirmed', cls: 'bg-emerald-100 text-emerald-900' },
  [TASK_STATUSES.COMPLETED]: { label: 'Completed', cls: 'bg-[#edf7f0] text-[#114239]' },
  [TASK_STATUSES.FAILED]: { label: 'Blocked', cls: 'bg-rose-50 text-rose-800' },
  [TASK_STATUSES.STOPPED]: { label: 'Stopped', cls: 'bg-[#f1ede2] text-[#5c6562]' },
};

const SHORT_STAGE_LABELS = {
  searching_jobs: 'Finding jobs',
  listing_detected: 'Listing found',
  selecting_job: 'Selecting job',
  opening_job: 'Opening job',
  opening_job_details: 'Opening job',
  analysing_job: 'Reading job details',
  inspecting_requirements: 'Reading job details',
  checking_login: 'Checking access',
  reasoning: 'Planning next step',
  searching_cta: 'Looking for form',
  monitoring_page: 'Looking for form',
  finding_form: 'Looking for form',
  opening_portal: 'Opening portal',
  form_detected: 'Form ready',
  filling_details: 'Filling form',
  uploading_resume: 'Uploading resume',
  answering_questions: 'Answering questions',
  next_step: 'Next step',
  verifying: 'Checking fields',
  submitting: 'Submitting',
  submission_pending_confirmation: 'Awaiting confirmation',
  submission_unconfirmed: 'Awaiting confirmation',
  ready_for_review: 'Ready for review',
  awaiting_user_submission: 'Ready for review',
  waiting_for_login: 'Waiting for login',
  waiting_for_otp: 'Waiting for OTP',
  waiting_for_captcha: 'Verification needed',
  waiting_for_page_load: 'Loading page',
  waiting_for_user_info: 'Needs your input',
  needs_user_action: 'Needs your input',
  job_unavailable: 'Unavailable',
  application_blocked: 'Blocked',
  blocked: 'Blocked',
  paused: 'Paused',
  stopped: 'Stopped',
  confirmed: 'Confirmed',
  submitted: 'Confirmed',
  failed: 'Failed',
};

const VERBOSE_TECH_RE =
  /monitoring\s+page\s+changes|after\s+\d+\s+attempts|resume\s+monitoring|attempt\s+\d+\s+of\s+\d+/i;

function getShortMeaningfulStatus(task) {
  const stageLabel = SHORT_STAGE_LABELS[task.stage] || '';
  if (stageLabel) return stageLabel;
  const rawMsg = String(task.message || '').trim();
  if (!rawMsg || VERBOSE_TECH_RE.test(rawMsg)) {
    return STATUS_BADGE[task.status]?.label || 'In progress';
  }
  return rawMsg.length > 56 ? `${rawMsg.slice(0, 53)}...` : rawMsg;
}

export default function CentralActivityPanel({
  tasks = [],
  onPauseTask,
  onResumeTask,
  onStopTask,
  onDeleteTask,
  onStopAll,
  onFocusTab,
  onClose,
}) {
  const [confirmStopAll, setConfirmStopAll] = useState(false);
  const [confirmStopId, setConfirmStopId] = useState('');

  // Active tasks only — completed, stopped, removed, and terminal failed tasks never stay here.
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
              aria-label="Close tasks panel"
              className="rounded px-1.5 py-0.5 text-sm text-[#6c7572] hover:bg-[#f6f2e9] hover:text-[#114239]"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {confirmStopAll && (
        <div className="flex items-center justify-between gap-2 rounded-[4px] border border-rose-200 bg-rose-50 px-2.5 py-2 text-[10.5px] text-rose-900">
          <span>Stop all {activeCount} active task(s)?</span>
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
          No active tasks. Confirmed applications appear under Applied Jobs.
        </p>
      ) : (
        <ul className="max-h-[280px] space-y-2 overflow-y-auto pr-0.5">
          {visibleTasks.map((task) => {
            const badge = STATUS_BADGE[task.status] || STATUS_BADGE[TASK_STATUSES.PAUSED];
            const jobTitle = task.jobContext?.title || task.portalName || 'Job Application';
            const company = task.jobContext?.company || '';
            const shortStatus = getShortMeaningfulStatus(task);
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
                    <p className="truncate text-[12px] font-bold text-[#18221f]">{jobTitle}</p>
                    {company && (
                      <p className="truncate text-[10.5px] text-[#5c6562]">{company}</p>
                    )}
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}>
                    {badge.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] font-medium text-[#4c5652]">{shortStatus}</span>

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

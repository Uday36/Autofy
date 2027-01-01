import {
  AGENT_STAGES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../../../../../shared/constants.js';

/**
 * Strictly returns the active Auto Apply task owned by `tabId` (direct tabId
 * or an attached childTabId). Never matches Fill Application, Auto Email,
 * unrelated tabs, or inactive/removed tasks.
 */
export function findActiveAutoApplyTaskForTab(tasks = [], tabId = null) {
  if (!Number.isInteger(tabId) || tabId <= 0 || !Array.isArray(tasks) || tasks.length === 0) {
    return null;
  }
  const matches = tasks.filter((t) => {
    if (!t || t.workflow !== TASK_WORKFLOWS.AUTO_APPLY) return false;
    const isActive =
      t.status === TASK_STATUSES.RUNNING ||
      t.status === TASK_STATUSES.WAITING ||
      t.status === TASK_STATUSES.PAUSED;
    if (!isActive) return false;
    if (t.tabId === tabId) return true;
    const childIds = t.recovery?.childTabIds;
    return Array.isArray(childIds) && childIds.includes(tabId);
  });
  if (matches.length === 0) return null;
  return (
    matches.find((t) => t.status === TASK_STATUSES.RUNNING || t.status === TASK_STATUSES.WAITING) ||
    matches.find((t) => t.status === TASK_STATUSES.PAUSED) ||
    matches[0]
  );
}

/**
 * Maps a durable TaskRegistry record into the session shape consumed by
 * `<AgentProgressCard />` so AutoApplyScreen and the normal panel share one view model.
 */
export function mapTaskToSession(task) {
  if (!task) return null;
  const fallbackStage =
    task.status === TASK_STATUSES.PAUSED
      ? AGENT_STAGES.PAUSED
      : task.status === TASK_STATUSES.STOPPED
        ? AGENT_STAGES.STOPPED
        : task.status === TASK_STATUSES.SUBMITTED
          ? AGENT_STAGES.SUBMITTED
          : task.status === TASK_STATUSES.FAILED
            ? AGENT_STAGES.ERROR
            : AGENT_STAGES.IDLE;

  return {
    taskId: task.taskId,
    tabId: task.tabId,
    mode: task.mode,
    stage: task.stage || fallbackStage,
    job: task.jobContext || {},
    message: task.message || task.pauseReason || '',
    aiDecisions: task.aiDecisions || [],
    stepCount: task.progress?.stepsCompleted || 0,
    filledTotal: task.progress?.filledCount || 0,
    adapterName: task.portalName || '',
    manualItems: task.manualItems || [],
    ctaRetry: task.recovery?.ctaRetry || null,
    recovery: task.recovery || null,
    _fromTaskRegistry: true,
    _status: task.status,
  };
}

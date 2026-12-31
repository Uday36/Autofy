import {
  EXTENSION_MESSAGES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../../../shared/constants.js';
import {
  patchAutomationTaskStatus,
  stopAllBackendAutomationTasks,
  upsertBackendAutomationTask,
} from './api.js';
import { clearTaskRetryAlarm } from './retryScheduler.js';

export const TASKS_STORAGE_KEY = 'autofy_tasks_v1';
const MAX_STORED_TASKS = 80;
const TASK_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days history retention
const STALE_RUNNING_MS = 5 * 60 * 1000; // 5 minutes without heartbeat -> stale

// In-memory coordination signals (never sole source of truth for durability).
let memoryTasks = {};
let writeLockChain = Promise.resolve();
const pauseRequests = new Set();
const stopRequests = new Set();
const activeTaskLocks = new Set();

// Coalesce & deduplicate background task sync POSTs to prevent HTTP 429 burst storms.
const TASK_SYNC_DEBOUNCE_MS = 1200;
const pendingTaskSyncs = new Map(); // taskId -> { payload, signature, timer }
const lastSyncedSignatures = new Map(); // taskId -> signature
let nextAllowedTaskSyncAtMs = 0;

export function __resetTaskSyncStateForTests() {
  for (const entry of pendingTaskSyncs.values()) {
    if (entry.timer) clearTimeout(entry.timer);
  }
  pendingTaskSyncs.clear();
  lastSyncedSignatures.clear();
  nextAllowedTaskSyncAtMs = 0;
}

function withWriteLock(fn) {
  const next = writeLockChain.then(fn, fn);
  writeLockChain = next.catch(() => {});
  return next;
}

function getChromeApi(override) {
  return override || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

export function generateTaskId(prefix = 'task') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function pruneTasks(rawMap = {}, nowMs = Date.now()) {
  const valid = Object.entries(rawMap || {}).filter(([, task]) => {
    if (!task || typeof task !== 'object' || !task.taskId) return false;
    const ts = Number(task.updatedAtMs || Date.parse(task.updatedAt || ''));
    if (Number.isNaN(ts)) return true;
    // Keep active tasks regardless of TTL; prune only old terminal records.
    if (
      task.status === TASK_STATUSES.RUNNING ||
      task.status === TASK_STATUSES.WAITING ||
      task.status === TASK_STATUSES.PAUSED
    ) {
      return true;
    }
    return nowMs - ts <= TASK_TTL_MS;
  });

  valid.sort(
    (a, b) =>
      Number(b[1].updatedAtMs || Date.parse(b[1].updatedAt || 0)) -
      Number(a[1].updatedAtMs || Date.parse(a[1].updatedAt || 0))
  );

  const kept = {};
  for (const [key, val] of valid.slice(0, MAX_STORED_TASKS)) {
    kept[key] = val;
  }
  return kept;
}

async function readAllTasks(chromeApi = getChromeApi()) {
  const area = chromeApi?.storage?.local;
  if (!area || typeof area.get !== 'function') {
    return pruneTasks(memoryTasks);
  }
  try {
    const res = await area.get(TASKS_STORAGE_KEY);
    return pruneTasks(res?.[TASKS_STORAGE_KEY] || {});
  } catch {
    return pruneTasks(memoryTasks);
  }
}

async function writeAllTasks(map, chromeApi = getChromeApi()) {
  const pruned = pruneTasks(map);
  memoryTasks = pruned;
  const area = chromeApi?.storage?.local;
  if (area && typeof area.set === 'function') {
    try {
      await area.set({ [TASKS_STORAGE_KEY]: pruned });
    } catch {
      // Ignore transient storage errors.
    }
  }
  return pruned;
}

function broadcastTaskUpdated(task, chromeApi = getChromeApi()) {
  if (!chromeApi?.runtime?.sendMessage) return;
  try {
    const p = chromeApi.runtime.sendMessage({
      type: EXTENSION_MESSAGES.TASK_UPDATED,
      taskId: task?.taskId || null,
      task,
    });
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  } catch {
    // Popup / side panel may be closed — safe to ignore.
  }
}

function safeSyncTaskToBackend(task, { syncBackend = false } = {}) {
  if (!syncBackend || !task?.taskId) return;
  const payload = {
    taskId: task.taskId,
    tabId: Number.isInteger(task.tabId) && task.tabId > 0 ? task.tabId : null,
    workflow: task.workflow || TASK_WORKFLOWS.AUTO_APPLY,
    mode: task.mode || '',
    portalId: String(task.portalId || '').slice(0, 80),
    portalName: String(task.portalName || '').slice(0, 120),
    status: task.status || TASK_STATUSES.RUNNING,
    stage: String(task.stage || 'idle').slice(0, 80),
    stageMessage: String(task.message || task.stageMessage || '').slice(0, 500),
    progress: {
      current: Math.max(0, Number(task.progress?.current) || 0),
      total: Math.max(0, Number(task.progress?.total) || 0),
      filledCount: Math.max(0, Number(task.progress?.filledCount) || 0),
      stepsCompleted: Math.max(0, Number(task.progress?.stepsCompleted) || 0),
      submittedCount: Math.max(0, Number(task.progress?.submittedCount) || 0),
      targetLimit:
        task.progress?.targetLimit === null || task.progress?.targetLimit === undefined
          ? null
          : Math.max(1, Number(task.progress.targetLimit)),
      unlimited: Boolean(task.progress?.unlimited),
    },
    jobContext: {
      jobId: String(task.jobContext?.jobId || task.jobContext?.id || '').slice(0, 320),
      title: String(task.jobContext?.title || '').slice(0, 220),
      company: String(task.jobContext?.company || '').slice(0, 180),
      location: String(task.jobContext?.location || '').slice(0, 180),
      url: String(task.jobContext?.url || '').slice(0, 900),
    },
    pauseReason: String(task.pauseReason || '').slice(0, 200),
    error: String(task.error || '').slice(0, 500),
    recovery: {
      stepFingerprint: String(task.recovery?.stepFingerprint || '').slice(0, 180),
      entryHops: Math.max(0, Number(task.recovery?.entryHops) || 0),
      lastUrl: String(task.recovery?.lastUrl || '').slice(0, 900),
      actionSignatures: Array.isArray(task.recovery?.actionSignatures)
        ? task.recovery.actionSignatures.slice(-40)
        : [],
    },
    ...(task.submissionEvidence?.confirmed
      ? {
          submissionEvidence: {
            confirmed: true,
            confirmationText: String(task.submissionEvidence.confirmationText || '').slice(0, 300),
            confirmedAt: task.submissionEvidence.confirmedAt || new Date().toISOString(),
            url: String(task.submissionEvidence.url || task.jobContext?.url || '').slice(0, 900),
          },
        }
      : {}),
  };
  const signature = JSON.stringify({
    status: payload.status,
    stage: payload.stage,
    stageMessage: payload.stageMessage,
    current: payload.progress.current,
    filledCount: payload.progress.filledCount,
    submittedCount: payload.progress.submittedCount,
    confirmed: Boolean(payload.submissionEvidence?.confirmed),
    url: payload.jobContext.url,
  });

  const isCritical =
    Boolean(payload.submissionEvidence?.confirmed) ||
    payload.status === TASK_STATUSES.SUBMITTED ||
    payload.status === TASK_STATUSES.FAILED ||
    payload.status === TASK_STATUSES.STOPPED ||
    payload.status === TASK_STATUSES.PAUSED ||
    payload.status === TASK_STATUSES.COMPLETED;

  // Skip identical unchanged payloads unless a previous sync never landed.
  if (!isCritical && lastSyncedSignatures.get(payload.taskId) === signature) {
    return;
  }

  const flushTaskSync = (taskId) => {
    const entry = pendingTaskSyncs.get(taskId);
    if (!entry) return;
    pendingTaskSyncs.delete(taskId);
    if (entry.timer) clearTimeout(entry.timer);
    if (Date.now() < nextAllowedTaskSyncAtMs) {
      return;
    }
    lastSyncedSignatures.set(taskId, entry.signature);
    Promise.resolve()
      .then(() => upsertBackendAutomationTask(entry.payload))
      .then((res) => {
        if (res && !res.ok && res.status === 429) {
          const waitSec = Math.min(60, Math.max(5, Number(res.retryAfterSeconds) || 15));
          nextAllowedTaskSyncAtMs = Date.now() + waitSec * 1000;
          lastSyncedSignatures.delete(taskId);
        }
      })
      .catch(() => {
        lastSyncedSignatures.delete(taskId);
      });
  };

  const prev = pendingTaskSyncs.get(payload.taskId);
  if (prev?.timer) clearTimeout(prev.timer);

  const timer = isCritical
    ? null
    : setTimeout(() => flushTaskSync(payload.taskId), TASK_SYNC_DEBOUNCE_MS);
  pendingTaskSyncs.set(payload.taskId, { payload, signature, timer });

  if (isCritical) {
    flushTaskSync(payload.taskId);
  }
}

export function createTaskRecord({
  taskId = generateTaskId('task'),
  userId = '',
  tabId = null,
  parentTaskId = null,
  workflow = TASK_WORKFLOWS.AUTO_APPLY,
  mode = '',
  portalId = '',
  portalName = '',
  status = TASK_STATUSES.RUNNING,
  stage = 'idle',
  message = '',
  jobContext = null,
  progress = {},
  recovery = {},
  allowAiAnswers = false,
  selectedPortalIds = null,
  nowMs = Date.now(),
} = {}) {
  const nowIso = new Date(nowMs).toISOString();
  return {
    taskId,
    userId: String(userId || ''),
    tabId: Number.isInteger(tabId) && tabId > 0 ? tabId : null,
    parentTaskId: parentTaskId || null,
    workflow,
    mode: mode || '',
    portalId: portalId || '',
    portalName: portalName || '',
    status,
    stage,
    message,
    allowAiAnswers: Boolean(allowAiAnswers),
    ...(Array.isArray(selectedPortalIds) ? { selectedPortalIds: [...selectedPortalIds] } : {}),
    jobContext: jobContext
      ? {
          jobId: String(jobContext.jobId || jobContext.id || ''),
          title: String(jobContext.title || jobContext.jobTitle || ''),
          company: String(jobContext.company || jobContext.companyName || ''),
          location: String(jobContext.location || ''),
          url: String(jobContext.url || jobContext.sourceUrl || ''),
          jobDescription: String(jobContext.jobDescription || jobContext.descriptionExcerpt || '').slice(0, 12000),
        }
      : null,
    progress: {
      current: Number(progress.current) || 0,
      total: Number(progress.total) || 0,
      filledCount: Number(progress.filledCount) || 0,
      stepsCompleted: Number(progress.stepsCompleted) || 0,
      submittedCount: Number(progress.submittedCount) || 0,
      targetLimit:
        progress.targetLimit === null || progress.targetLimit === undefined
          ? null
          : Number(progress.targetLimit),
      unlimited: Boolean(progress.unlimited),
    },
    pauseReason: '',
    error: '',
    aiDecisions: [],
    manualItems: [],
    recovery: {
      stepFingerprint: String(recovery.stepFingerprint || ''),
      entryHops: Number(recovery.entryHops) || 0,
      lastUrl: String(recovery.lastUrl || jobContext?.url || ''),
      actionSignatures: Array.isArray(recovery.actionSignatures)
        ? recovery.actionSignatures.slice(-40)
        : [],
      clickedNextFingerprints: Array.isArray(recovery.clickedNextFingerprints)
        ? recovery.clickedNextFingerprints.slice(-40)
        : [],
      processedJobUrls: Array.isArray(recovery.processedJobUrls)
        ? recovery.processedJobUrls.slice(-100)
        : [],
      childTabIds: Array.isArray(recovery.childTabIds)
        ? recovery.childTabIds.filter((id) => Number.isInteger(id) && id > 0).slice(-10)
        : [],
      ctaRetry: recovery.ctaRetry && typeof recovery.ctaRetry === 'object' ? recovery.ctaRetry : null,
    },
    submissionEvidence: {
      confirmed: false,
      confirmationText: '',
      confirmedAt: null,
      url: '',
    },
    createdAt: nowIso,
    updatedAt: nowIso,
    updatedAtMs: nowMs,
  };
}

export function acquireTaskLock(taskId) {
  if (!taskId || activeTaskLocks.has(taskId)) return false;
  activeTaskLocks.add(taskId);
  return true;
}

export function releaseTaskLock(taskId) {
  activeTaskLocks.delete(taskId);
}

export function isTaskLocked(taskId) {
  return activeTaskLocks.has(taskId);
}

export function requestTaskPauseSignal(taskId) {
  if (!taskId) return;
  pauseRequests.add(taskId);
}

export function requestTaskStopSignal(taskId) {
  if (!taskId) return;
  stopRequests.add(taskId);
  pauseRequests.delete(taskId);
}

export function clearTaskSignals(taskId) {
  pauseRequests.delete(taskId);
  stopRequests.delete(taskId);
}

export function getTaskStopSignal(taskId) {
  if (!taskId) return null;
  if (stopRequests.has(taskId)) return 'stopped';
  if (pauseRequests.has(taskId)) return 'paused';
  return null;
}

export async function getTask(taskId, { userId = '', chromeApi = getChromeApi() } = {}) {
  if (!taskId) return null;
  const all = await readAllTasks(chromeApi);
  const task = all[taskId] || null;
  if (!task) return null;
  if (userId && task.userId && task.userId !== String(userId)) {
    return null;
  }
  return task;
}

export function isActiveTaskStatus(status = '') {
  return (
    status === TASK_STATUSES.RUNNING ||
    status === TASK_STATUSES.WAITING ||
    status === TASK_STATUSES.PAUSED
  );
}

export async function listTasks(
  { userId = '', workflow = '', status = '', tabId = null, activeOnly = false } = {},
  { chromeApi = getChromeApi() } = {}
) {
  const all = await readAllTasks(chromeApi);
  let items = Object.values(all);
  if (userId) {
    items = items.filter((t) => t.userId === String(userId));
  }
  if (workflow) items = items.filter((t) => t.workflow === workflow);
  if (status) items = items.filter((t) => t.status === status);
  if (activeOnly) items = items.filter((t) => isActiveTaskStatus(t.status));
  if (Number.isInteger(tabId)) items = items.filter((t) => t.tabId === tabId);
  items.sort((a, b) => Number(b.updatedAtMs || 0) - Number(a.updatedAtMs || 0));
  return items;
}

/**
 * Deletes a single task immediately from active task storage (scoped to userId).
 * NEVER deletes confirmed Applied Jobs records.
 */
export async function deleteTask(
  taskId,
  { userId = '', chromeApi = getChromeApi() } = {}
) {
  if (!taskId) return false;
  const removed = await withWriteLock(async () => {
    const all = await readAllTasks(chromeApi);
    const existing = all[taskId];
    if (!existing) return false;
    if (userId && existing.userId && existing.userId !== String(userId)) {
      return false;
    }
    delete all[taskId];
    const pending = pendingTaskSyncs.get(taskId);
    if (pending?.timer) clearTimeout(pending.timer);
    pendingTaskSyncs.delete(taskId);
    lastSyncedSignatures.delete(taskId);
    await writeAllTasks(all, chromeApi);
    return true;
  });
  if (removed) {
    clearTaskRetryAlarm(taskId, { chromeApi }).catch(() => {});
    broadcastTaskUpdated(null, chromeApi);
  }
  return removed;
}

/**
 * Removes completed, stopped, submitted, and stale failed tasks from active storage
 * without affecting Applied Jobs history or other users' tasks.
 */
export async function removeInactiveTasks({
  userId = '',
  workflow = '',
  chromeApi = getChromeApi(),
} = {}) {
  const removedCount = await withWriteLock(async () => {
    const all = await readAllTasks(chromeApi);
    let count = 0;
    for (const [id, task] of Object.entries(all)) {
      if (userId && task.userId && task.userId !== String(userId)) continue;
      if (workflow && task.workflow !== workflow) continue;
      if (!isActiveTaskStatus(task.status)) {
        delete all[id];
        count += 1;
      }
    }
    if (count > 0) {
      await writeAllTasks(all, chromeApi);
    }
    return count;
  });
  if (removedCount > 0) {
    broadcastTaskUpdated(null, chromeApi);
  }
  return { removedCount };
}

export async function findActiveTaskForTab(tabId, { chromeApi = getChromeApi() } = {}) {
  if (!Number.isInteger(tabId) || tabId <= 0) return null;
  const all = await readAllTasks(chromeApi);
  const candidates = Object.values(all)
    .filter(
      (t) =>
        t.tabId === tabId ||
        (Array.isArray(t.recovery?.childTabIds) && t.recovery.childTabIds.includes(tabId))
    )
    .sort((a, b) => Number(b.updatedAtMs || 0) - Number(a.updatedAtMs || 0));
  return (
    candidates.find(
      (t) =>
        t.status === TASK_STATUSES.RUNNING ||
        t.status === TASK_STATUSES.WAITING ||
        t.status === TASK_STATUSES.PAUSED
    ) ||
    candidates[0] ||
    null
  );
}

/**
 * Associates a newly opened job-detail or external-ATS child tab with an active
 * Auto Apply task without ever bleeding context across unrelated tabs.
 */
export async function attachChildTabToTask(
  taskId,
  childTabId,
  { chromeApi = getChromeApi(), nowMs = Date.now() } = {}
) {
  if (!taskId || !Number.isInteger(childTabId) || childTabId <= 0) return null;
  return withWriteLock(async () => {
    const all = await readAllTasks(chromeApi);
    const task = all[taskId];
    if (!task) return null;
    const prevIds = Array.isArray(task.recovery?.childTabIds) ? task.recovery.childTabIds : [];
    const nextIds = Array.from(new Set([...prevIds, childTabId])).slice(-10);
    const updated = {
      ...task,
      recovery: {
        ...(task.recovery || {}),
        childTabIds: nextIds,
      },
      updatedAtMs: nowMs,
      updatedAt: new Date(nowMs).toISOString(),
    };
    all[taskId] = updated;
    await writeAllTasks(all, chromeApi);
    return updated;
  });
}

export async function upsertTask(
  taskInput,
  { chromeApi = getChromeApi(), nowMs = Date.now(), broadcast = true, syncBackend = false } = {}
) {
  if (!taskInput?.taskId) return null;
  const next = await withWriteLock(async () => {
    const all = await readAllTasks(chromeApi);
    const prev = all[taskInput.taskId] || null;
    const base = prev || createTaskRecord({ ...taskInput, nowMs });

    const mergedProgress = {
      ...(base.progress || {}),
      ...(taskInput.progress || {}),
    };
    const mergedRecovery = {
      ...(base.recovery || {}),
      ...(taskInput.recovery || {}),
    };
    const mergedJobContext =
      taskInput.jobContext === undefined
        ? base.jobContext
        : taskInput.jobContext
          ? { ...(base.jobContext || {}), ...taskInput.jobContext }
          : null;
    const mergedSubmission =
      taskInput.submissionEvidence
        ? { ...(base.submissionEvidence || {}), ...taskInput.submissionEvidence }
        : base.submissionEvidence;

    // Never allow status='submitted' without confirmed submission evidence!
    let nextStatus = taskInput.status !== undefined ? taskInput.status : base.status;
    if (nextStatus === TASK_STATUSES.SUBMITTED && !mergedSubmission?.confirmed) {
      nextStatus = TASK_STATUSES.WAITING;
    }

    const updated = {
      ...base,
      ...taskInput,
      status: nextStatus,
      progress: mergedProgress,
      recovery: mergedRecovery,
      jobContext: mergedJobContext,
      submissionEvidence: mergedSubmission,
      updatedAtMs: nowMs,
      updatedAt: new Date(nowMs).toISOString(),
    };

    all[updated.taskId] = updated;
    await writeAllTasks(all, chromeApi);
    return updated;
  });
  if (broadcast) broadcastTaskUpdated(next, chromeApi);
  if (syncBackend) safeSyncTaskToBackend(next, { syncBackend: true });
  return next;
}

function notifyTaskTabs(task, message, chromeApi = getChromeApi()) {
  if (!chromeApi?.tabs?.sendMessage || !task) return;
  const tabIds = new Set();
  if (Number.isInteger(task.tabId) && task.tabId > 0) tabIds.add(task.tabId);
  for (const cid of task.recovery?.childTabIds || []) {
    if (Number.isInteger(cid) && cid > 0) tabIds.add(cid);
  }
  for (const tid of tabIds) {
    try {
      const p = chromeApi.tabs.sendMessage(tid, message);
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Tab may already be closed — safe to ignore.
    }
  }
}

export async function pauseTask(
  taskId,
  { userId = '', reason = 'Paused by user.', chromeApi = getChromeApi(), syncBackend = false } = {}
) {
  const existing = await getTask(taskId, { userId, chromeApi });
  if (!existing) return null;
  requestTaskPauseSignal(taskId);
  await clearTaskRetryAlarm(taskId, { chromeApi });
  notifyTaskTabs(existing, { type: EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH }, chromeApi);
  if (
    existing.status === TASK_STATUSES.SUBMITTED ||
    existing.status === TASK_STATUSES.STOPPED ||
    existing.status === TASK_STATUSES.COMPLETED
  ) {
    return existing;
  }
  const pausedCtaRetry = existing.recovery?.ctaRetry
    ? { ...existing.recovery.ctaRetry, phase: 'paused', nextCheckAtMs: null }
    : null;
  const updated = await upsertTask(
    {
      taskId,
      status: TASK_STATUSES.PAUSED,
      stage: 'paused',
      pauseReason: reason,
      message: reason,
      ...(pausedCtaRetry ? { recovery: { ctaRetry: pausedCtaRetry } } : {}),
    },
    { chromeApi, syncBackend }
  );
  notifyTaskTabs(
    updated,
    {
      type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE,
      payload: {
        taskId,
        stage: 'paused',
        message: reason,
        jobTitle: updated.jobContext?.title || '',
        company: updated.jobContext?.company || '',
        jobUrl: updated.jobContext?.url || '',
        filledCount: updated.progress?.filledCount || 0,
        completedSteps: [],
      },
    },
    chromeApi
  );
  if (syncBackend) {
    Promise.resolve()
      .then(() =>
        patchAutomationTaskStatus(taskId, {
          status: TASK_STATUSES.PAUSED,
          stage: 'paused',
          stageMessage: reason,
          pauseReason: reason,
        })
      )
      .catch(() => {});
  }
  return updated;
}

export async function stopTask(
  taskId,
  {
    userId = '',
    reason = 'Stopped by user.',
    chromeApi = getChromeApi(),
    syncBackend = false,
    removeOnStop = false,
  } = {}
) {
  const existing = await getTask(taskId, { userId, chromeApi });
  if (!existing) return null;
  requestTaskStopSignal(taskId);
  await clearTaskRetryAlarm(taskId, { chromeApi });
  notifyTaskTabs(existing, { type: EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH }, chromeApi);
  notifyTaskTabs(
    existing,
    { type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE, hide: true, payload: { taskId, stage: 'stopped' } },
    chromeApi
  );
  if (existing.status === TASK_STATUSES.SUBMITTED) {
    if (removeOnStop) {
      await deleteTask(taskId, { userId, chromeApi });
    }
    return existing;
  }
  const stoppedCtaRetry = existing.recovery?.ctaRetry
    ? { ...existing.recovery.ctaRetry, phase: 'stopped', nextCheckAtMs: null }
    : null;
  if (removeOnStop) {
    await deleteTask(taskId, { userId, chromeApi });
    if (syncBackend) {
      Promise.resolve()
        .then(() =>
          patchAutomationTaskStatus(taskId, {
            status: TASK_STATUSES.STOPPED,
            stage: 'stopped',
            stageMessage: reason,
          })
        )
        .catch(() => {});
    }
    return {
      ...existing,
      status: TASK_STATUSES.STOPPED,
      stage: 'stopped',
      pauseReason: '',
      message: reason,
      ...(stoppedCtaRetry ? { recovery: { ...(existing.recovery || {}), ctaRetry: stoppedCtaRetry } } : {}),
    };
  }
  const updated = await upsertTask(
    {
      taskId,
      status: TASK_STATUSES.STOPPED,
      stage: 'stopped',
      pauseReason: '',
      message: reason,
      ...(stoppedCtaRetry ? { recovery: { ctaRetry: stoppedCtaRetry } } : {}),
    },
    { chromeApi, syncBackend }
  );
  if (syncBackend) {
    Promise.resolve()
      .then(() =>
        patchAutomationTaskStatus(taskId, {
          status: TASK_STATUSES.STOPPED,
          stage: 'stopped',
          stageMessage: reason,
        })
      )
      .catch(() => {});
  }
  return updated;
}

/**
 * Stops ALL active/waiting/paused tasks for the scoped user/workflow.
 * When `removeOnStop` is true (UI Stop All), immediately removes stopped entries
 * from the active Tasks registry while preserving Applied Jobs history.
 */
export async function stopAllTasks({
  userId = '',
  workflow = '',
  chromeApi = getChromeApi(),
  syncBackend = false,
  removeOnStop = false,
} = {}) {
  const stoppedCount = await withWriteLock(async () => {
    const all = await readAllTasks(chromeApi);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    let count = 0;

    for (const [id, task] of Object.entries(all)) {
      if (userId && task.userId !== String(userId)) continue;
      if (workflow && task.workflow !== workflow) continue;
      if (isActiveTaskStatus(task.status)) {
        requestTaskStopSignal(task.taskId);
        clearTaskRetryAlarm(task.taskId, { chromeApi }).catch(() => {});
        notifyTaskTabs(task, { type: EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH }, chromeApi);
        notifyTaskTabs(
          task,
          { type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE, hide: true, payload: { taskId: task.taskId, stage: 'stopped' } },
          chromeApi
        );
        if (removeOnStop) {
          delete all[id];
        } else {
          task.status = TASK_STATUSES.STOPPED;
          task.stage = 'stopped';
          task.message = 'Stopped by user (Stop All).';
          task.pauseReason = '';
          if (task.recovery?.ctaRetry) {
            task.recovery.ctaRetry = { ...task.recovery.ctaRetry, phase: 'stopped', nextCheckAtMs: null };
          }
          task.updatedAtMs = nowMs;
          task.updatedAt = nowIso;
        }
        count += 1;
      } else if (removeOnStop) {
        delete all[id];
      }
    }

    await writeAllTasks(all, chromeApi);
    return count;
  });
  broadcastTaskUpdated(null, chromeApi);

  if (syncBackend) {
    Promise.resolve()
      .then(() => stopAllBackendAutomationTasks())
      .catch(() => {});
  }

  return { stoppedCount };
}

/**
 * Recovers tasks left in `running` state after MV3 service worker restart or
 * stale heartbeat without losing job context, progress, or action signatures.
 */
export async function recoverInterruptedTasks({
  chromeApi = getChromeApi(),
  nowMs = Date.now(),
} = {}) {
  const all = await readAllTasks(chromeApi);
  let recovered = 0;
  for (const task of Object.values(all)) {
    const isStale = nowMs - Number(task.updatedAtMs || 0) >= STALE_RUNNING_MS;
    const isMonitoringCta =
      task.stage === 'monitoring_page' ||
      task.stage === 'searching_cta' ||
      task.recovery?.ctaRetry?.phase === 'monitoring' ||
      task.recovery?.ctaRetry?.phase === 'retrying';
    if (task.status === TASK_STATUSES.RUNNING && (!activeTaskLocks.has(task.taskId) || isStale)) {
      if (isMonitoringCta) {
        // Keep CTA retry / monitoring tasks active across MV3 SW suspension; alarms wake them up!
        task.message =
          task.recovery?.ctaRetry?.phase === 'monitoring'
            ? 'Monitoring page changes for application CTA...'
            : `Searching for application CTA (Attempt ${task.recovery?.ctaRetry?.attempt || 1} of 9)...`;
        task.updatedAtMs = nowMs;
        task.updatedAt = new Date(nowMs).toISOString();
        recovered += 1;
        continue;
      }
      task.status = TASK_STATUSES.PAUSED;
      task.stage = 'paused';
      task.pauseReason = 'worker_restarted';
      task.message = 'Paused safely after background restart. Click Resume to continue.';
      task.updatedAtMs = nowMs;
      task.updatedAt = new Date(nowMs).toISOString();
      recovered += 1;
    }
  }
  if (recovered > 0) {
    await writeAllTasks(all, chromeApi);
    broadcastTaskUpdated(null, chromeApi);
  }
  return { recovered };
}

/**
 * Counts unique confirmed submissions across tasks for a user (used to enforce
 * custom application limits honestly — unconfirmed forms never count!).
 */
export async function countConfirmedTaskSubmissions(
  userId,
  { chromeApi = getChromeApi(), sinceMs = 0, parentTaskId = null } = {}
) {
  const tasks = await listTasks({ userId }, { chromeApi });
  const seenUrls = new Set();
  for (const t of tasks) {
    if (!t.submissionEvidence?.confirmed) continue;
    if (parentTaskId && t.parentTaskId !== parentTaskId && t.taskId !== parentTaskId) continue;
    if (sinceMs > 0) {
      const confirmedAt = Date.parse(t.submissionEvidence.confirmedAt || t.updatedAt || '');
      if (Number.isFinite(confirmedAt) && confirmedAt < sinceMs) continue;
    }
    const raw = t.submissionEvidence.url || t.jobContext?.url || t.taskId;
    const key = String(raw).split('#')[0].split('?')[0].toLowerCase();
    seenUrls.add(key);
  }
  return seenUrls.size;
}

export async function clearTaskHistory(
  userId = '',
  { chromeApi = getChromeApi(), keepActive = true } = {}
) {
  const all = await readAllTasks(chromeApi);
  const next = {};
  for (const [key, task] of Object.entries(all)) {
    const sameUser = !userId || !task.userId || task.userId === String(userId);
    if (!sameUser) {
      next[key] = task;
      continue;
    }
    const isActive =
      task.status === TASK_STATUSES.RUNNING ||
      task.status === TASK_STATUSES.WAITING ||
      task.status === TASK_STATUSES.PAUSED;
    if (keepActive && isActive) {
      next[key] = task;
    }
  }
  await writeAllTasks(next, chromeApi);
  broadcastTaskUpdated(null, chromeApi);
}

export function __resetTaskRegistryForTests() {
  memoryTasks = {};
  writeLockChain = Promise.resolve();
  pauseRequests.clear();
  stopRequests.clear();
  activeTaskLocks.clear();
}

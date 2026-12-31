/**
 * Durable 9-attempt CTA retry & adaptive monitoring state helpers for Auto Apply.
 * Zero parallel task store: retry state lives inside `task.recovery.ctaRetry`
 * via `taskRegistry.js` and schedules Chrome MV3 alarms so retries survive
 * service-worker suspension and side-panel closing.
 */

export const CTA_RETRY_DELAYS_SEC = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9]);
export const MAX_CTA_RETRY_ATTEMPTS = CTA_RETRY_DELAYS_SEC.length; // 9
export const CTA_ALARM_PREFIX = 'autofy_cta_retry:';
export const BLOCKER_ALARM_PREFIX = 'autofy_blocker_watch:';

// Chrome MV3 alarms allow >= 0.5 min (30s) in Chrome 120+; fallback cleanly to 1 min if needed.
export const MONITOR_RETRY_DELAY_MS = 30_000;
export const MONITOR_MAX_BACKOFF_MS = 120_000;

function getChromeApi(override) {
  return override || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

export function getRetryAlarmName(taskId) {
  return `${CTA_ALARM_PREFIX}${String(taskId || '')}`;
}

export function parseTaskIdFromAlarm(alarmName = '') {
  const name = String(alarmName || '');
  if (name.startsWith(CTA_ALARM_PREFIX)) {
    return { kind: 'cta_retry', taskId: name.slice(CTA_ALARM_PREFIX.length) };
  }
  if (name.startsWith(BLOCKER_ALARM_PREFIX)) {
    return { kind: 'blocker_watch', taskId: name.slice(BLOCKER_ALARM_PREFIX.length) };
  }
  return null;
}

export function getBlockerAlarmName(taskId) {
  return `${BLOCKER_ALARM_PREFIX}${String(taskId || '')}`;
}

export function createCtaRetryState({
  jobKey = '',
  phase = 'retrying',
  attempt = 0,
  nowMs = Date.now(),
} = {}) {
  return {
    phase, // 'idle' | 'retrying' | 'monitoring' | 'found' | 'exhausted_unavailable' | 'stopped'
    attempt: Math.max(0, Number(attempt) || 0),
    maxAttempts: MAX_CTA_RETRY_ATTEMPTS,
    lastStrategy: '',
    nextDelaySec: CTA_RETRY_DELAYS_SEC[0],
    nextCheckAtMs: null,
    monitorChecks: 0,
    jobKey: String(jobKey || '').slice(0, 300),
    startedAtMs: nowMs,
    updatedAtMs: nowMs,
  };
}

/**
 * Advances the retry state by ONE inspection step:
 * - Attempts 1..9 schedule increasing delays [1,2,3,4,5,6,7,8,9] seconds.
 * - After attempt 9, transitions into adaptive `monitoring` mode (NEVER auto-pauses).
 */
export function advanceCtaRetryState(prevState = null, { strategy = '', nowMs = Date.now() } = {}) {
  const base = prevState && typeof prevState === 'object'
    ? prevState
    : createCtaRetryState({ nowMs });

  const nextAttempt = (Number(base.attempt) || 0) + 1;
  if (nextAttempt <= MAX_CTA_RETRY_ATTEMPTS) {
    const delaySec = CTA_RETRY_DELAYS_SEC[nextAttempt - 1];
    return {
      ...base,
      phase: 'retrying',
      attempt: nextAttempt,
      maxAttempts: MAX_CTA_RETRY_ATTEMPTS,
      lastStrategy: String(strategy || base.lastStrategy || '').slice(0, 80),
      nextDelaySec: delaySec,
      nextCheckAtMs: nowMs + delaySec * 1000,
      updatedAtMs: nowMs,
    };
  }

  const monitorChecks = (Number(base.monitorChecks) || 0) + 1;
  const adaptiveDelayMs = Math.min(
    MONITOR_MAX_BACKOFF_MS,
    MONITOR_RETRY_DELAY_MS * Math.min(4, monitorChecks)
  );
  return {
    ...base,
    phase: 'monitoring',
    attempt: MAX_CTA_RETRY_ATTEMPTS,
    maxAttempts: MAX_CTA_RETRY_ATTEMPTS,
    lastStrategy: String(strategy || 'comprehensive_monitor').slice(0, 80),
    nextDelaySec: Math.round(adaptiveDelayMs / 1000),
    nextCheckAtMs: nowMs + adaptiveDelayMs,
    monitorChecks,
    updatedAtMs: nowMs,
  };
}

export function getAttemptDelayMs(attemptNumber) {
  const idx = Math.max(0, Math.min(MAX_CTA_RETRY_ATTEMPTS - 1, (Number(attemptNumber) || 1) - 1));
  return CTA_RETRY_DELAYS_SEC[idx] * 1000;
}

/**
 * Schedules a single deduplicated Chrome MV3 alarm for a task's next CTA retry
 * or adaptive monitoring check. Safe no-op when `chrome.alarms` is unavailable (Node tests).
 */
export async function scheduleTaskRetryAlarm(
  taskId,
  delayMs,
  { chromeApi = getChromeApi(), kind = 'cta_retry' } = {}
) {
  if (!taskId || !chromeApi?.alarms?.create) {
    return { ok: false, supported: false };
  }
  const alarmName = kind === 'blocker_watch' ? getBlockerAlarmName(taskId) : getRetryAlarmName(taskId);
  try {
    if (typeof chromeApi.alarms.clear === 'function') {
      await chromeApi.alarms.clear(alarmName);
    }
    const safeDelayMs = Math.max(1000, Number(delayMs) || MONITOR_RETRY_DELAY_MS);
    const delayInMinutes = Math.max(0.5, safeDelayMs / 60_000);
    try {
      await chromeApi.alarms.create(alarmName, { delayInMinutes });
    } catch {
      // Older Chromium builds enforce a 1-minute minimum alarm delay.
      await chromeApi.alarms.create(alarmName, { delayInMinutes: Math.max(1, delayInMinutes) });
    }
    return { ok: true, supported: true, alarmName, delayInMinutes };
  } catch {
    return { ok: false, supported: true };
  }
}

export async function clearTaskRetryAlarm(
  taskId,
  { chromeApi = getChromeApi() } = {}
) {
  if (!taskId || !chromeApi?.alarms?.clear) {
    return false;
  }
  let cleared = false;
  for (const name of [getRetryAlarmName(taskId), getBlockerAlarmName(taskId)]) {
    try {
      const res = await chromeApi.alarms.clear(name);
      if (res) cleared = true;
    } catch {
      // Safe to ignore missing alarm.
    }
  }
  return cleared;
}

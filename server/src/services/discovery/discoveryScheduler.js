import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { DiscoveryRun } from '../../models/DiscoveryRun.js';
import { DiscoveryTask } from '../../models/DiscoveryTask.js';
import { JobSource } from '../../models/JobSource.js';
import { getSourceAdapterById } from '../jobSources/index.js';
import { syncSingleSourceCatalog } from '../jobCatalogService.js';
import { seedJobSources, updateSourceHealth } from './sourceRegistryService.js';

export const DAILY_DISCOVERY_CYCLES = 6;
export const FOUR_HOURS_MS = Math.floor((24 * 60 * 60 * 1000) / DAILY_DISCOVERY_CYCLES); // 6 cycles/day
const DEFAULT_LEASE_MS = 10 * 60 * 1000; // 10 min stale-task recovery window
const TICK_INTERVAL_MS = 15 * 60 * 1000; // Poll due MongoDB tasks every 15 min
const BASE_BACKOFF_MS = 15 * 60 * 1000; // 15 min exponential backoff base

let schedulerTimer = null;
let tickInFlight = null;

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export function computeRetryBackoffMs(retryCount = 1) {
  const exp = Math.max(0, Math.min(5, Number(retryCount) - 1));
  return BASE_BACKOFF_MS * Math.pow(2, exp);
}

/**
 * Recovers RUNNING tasks whose worker lease expired (e.g., after a Render free-tier
 * sleep, crash, or restart) so tasks never remain permanently stuck.
 */
export async function recoverStaleTasks(
  { now = new Date() } = {},
  { TaskModel = DiscoveryTask } = {}
) {
  if (!isDbConnected() || typeof TaskModel?.updateMany !== 'function') {
    return { ok: false, recovered: 0 };
  }

  const res = await TaskModel.updateMany(
    {
      status: 'RUNNING',
      lockExpiresAt: { $ne: null, $lte: now },
    },
    {
      $set: {
        status: 'RETRY_SCHEDULED',
        lockedBy: '',
        lockExpiresAt: null,
        scheduledAt: now,
        error: 'Recovered after stale worker lease expired',
      },
    }
  );
  return { ok: true, recovered: res?.modifiedCount || 0 };
}

/**
 * Enqueues persistent MongoDB SOURCE_SYNC / ATS_SYNC tasks for every enabled source
 * whose refreshIntervalMs has elapsed, preventing duplicate active tasks per source.
 */
export async function enqueueDueSourceTasks(
  { now = new Date() } = {},
  { JobSourceModel = JobSource, TaskModel = DiscoveryTask } = {}
) {
  if (!isDbConnected() || typeof JobSourceModel?.find !== 'function') {
    return { ok: false, enqueued: 0 };
  }

  const sources = await JobSourceModel.find({
    enabled: true,
    status: { $in: ['ACTIVE', 'PAUSED', 'FAILED'] },
    sourceType: { $in: ['JOB_API', 'RSS_FEED', 'ATS', 'CAREER_PAGE'] },
  }).lean();

  let enqueued = 0;
  for (const src of sources) {
    const adapter = getSourceAdapterById(src.sourceId);
    if (!adapter) continue;

    const lastSync = src.lastSuccessfulSync
      ? new Date(src.lastSuccessfulSync).getTime()
      : src.lastAttemptedSync
        ? new Date(src.lastAttemptedSync).getTime()
        : 0;
    const intervalMs = Math.max(60 * 1000, Number(src.refreshIntervalMs) || FOUR_HOURS_MS);
    if (lastSync && now.getTime() - lastSync < intervalMs) {
      continue;
    }

    const existing = await TaskModel.findOne({
      sourceId: src.sourceId,
      status: { $in: ['PENDING', 'RUNNING', 'RETRY_SCHEDULED'] },
    }).lean();
    if (existing) continue;

    const taskId = `task_${src.sourceId}_${now.getTime()}_${crypto.randomBytes(3).toString('hex')}`;
    await TaskModel.create({
      taskId,
      sourceId: src.sourceId,
      taskType: src.sourceType === 'ATS' ? 'ATS_SYNC' : 'SOURCE_SYNC',
      status: 'PENDING',
      priority: src.sourceType === 'ATS' ? 7 : 5,
      scheduledAt: now,
      checkpoint: src.checkpoint || null,
    });
    enqueued += 1;
  }

  return { ok: true, enqueued };
}

/**
 * Atomically claims the next due task using findOneAndUpdate locking so multiple
 * worker instances or overlapping ticks can never execute the same task twice.
 */
export async function claimNextTask(
  { workerId = `worker_${process.pid}`, leaseMs = DEFAULT_LEASE_MS, now = new Date() } = {},
  { TaskModel = DiscoveryTask } = {}
) {
  if (!isDbConnected() || typeof TaskModel?.findOneAndUpdate !== 'function') {
    return null;
  }

  const lockExpiresAt = new Date(now.getTime() + leaseMs);
  const task = await TaskModel.findOneAndUpdate(
    {
      status: { $in: ['PENDING', 'RETRY_SCHEDULED'] },
      scheduledAt: { $lte: now },
    },
    {
      $set: {
        status: 'RUNNING',
        startedAt: now,
        lockedBy: workerId,
        lockExpiresAt,
      },
    },
    {
      sort: { priority: -1, scheduledAt: 1 },
      new: true,
    }
  );
  return task || null;
}

async function executeClaimedTask(
  task,
  {
    syncSourceFn = syncSingleSourceCatalog,
    RunModel = DiscoveryRun,
    TaskModel = DiscoveryTask,
    JobSourceModel = JobSource,
    now = new Date(),
  } = {}
) {
  const startedAt = new Date();
  const adapter = getSourceAdapterById(task.sourceId);
  const runId = `run_${task.sourceId}_${startedAt.getTime()}_${crypto.randomBytes(3).toString('hex')}`;

  try {
    if (!adapter) {
      throw new Error(`No executable adapter registered for source: ${task.sourceId}`);
    }

    const summary = await syncSourceFn(adapter, { checkpoint: task.checkpoint || null });
    const completedAt = new Date();
    const durationMs = Math.max(0, completedAt.getTime() - startedAt.getTime());

    if (summary?.ok === false) {
      throw new Error(summary.error || 'Source sync returned failure');
    }

    await RunModel.create({
      runId,
      sourceId: task.sourceId,
      taskId: task.taskId,
      status: 'COMPLETED',
      startedAt,
      completedAt,
      durationMs,
      fetchedCount: summary?.fetchedCount || 0,
      normalizedCount: summary?.normalizedCount || 0,
      upsertedCount: summary?.upserted || 0,
      mergedDuplicates: summary?.mergedDuplicates || 0,
      closedCount: summary?.closed || 0,
      unverifiedCount: summary?.unverified || 0,
      error: '',
    });

    await updateSourceHealth(
      task.sourceId,
      {
        ok: true,
        discoveredCount: summary?.upserted || 0,
        checkpoint: summary?.checkpoint,
        now: completedAt,
      },
      { JobSourceModel }
    );

    await TaskModel.updateOne(
      { taskId: task.taskId },
      {
        $set: {
          status: 'COMPLETED',
          completedAt,
          lockedBy: '',
          lockExpiresAt: null,
          error: '',
          checkpoint: summary?.checkpoint ?? task.checkpoint ?? null,
          resultSummary: {
            runId,
            fetchedCount: summary?.fetchedCount || 0,
            upserted: summary?.upserted || 0,
            mergedDuplicates: summary?.mergedDuplicates || 0,
            closed: summary?.closed || 0,
          },
        },
      }
    );

    return { ok: true, taskId: task.taskId, sourceId: task.sourceId, runId, summary };
  } catch (err) {
    const completedAt = new Date();
    const durationMs = Math.max(0, completedAt.getTime() - startedAt.getTime());
    const errorMsg = String(err?.message || 'Discovery task failed').slice(0, 500);
    const nextRetryCount = (Number(task.retryCount) || 0) + 1;
    const canRetry = nextRetryCount <= (Number(task.maxRetries) || 3);
    const nextStatus = canRetry ? 'RETRY_SCHEDULED' : 'FAILED';
    const nextScheduledAt = new Date(
      now.getTime() + computeRetryBackoffMs(nextRetryCount)
    );

    try {
      await RunModel.create({
        runId,
        sourceId: task.sourceId,
        taskId: task.taskId,
        status: 'FAILED',
        startedAt,
        completedAt,
        durationMs,
        error: errorMsg,
      });
    } catch {
      // Do not hide original task error if run log write fails.
    }

    await updateSourceHealth(
      task.sourceId,
      { ok: false, error: errorMsg, now: completedAt },
      { JobSourceModel }
    );

    await TaskModel.updateOne(
      { taskId: task.taskId },
      {
        $set: {
          status: nextStatus,
          completedAt: canRetry ? null : completedAt,
          scheduledAt: canRetry ? nextScheduledAt : task.scheduledAt,
          lockedBy: '',
          lockExpiresAt: null,
          retryCount: nextRetryCount,
          error: errorMsg,
        },
      }
    );

    return {
      ok: false,
      taskId: task.taskId,
      sourceId: task.sourceId,
      status: nextStatus,
      retryCount: nextRetryCount,
      error: errorMsg,
    };
  }
}

/**
 * Executes one bounded worker tick with stale-lease recovery, due task enqueueing,
 * and bounded concurrency so one slow/failing source never blocks others.
 */
export async function runDiscoveryWorkerTick(
  {
    maxTasks = 6,
    concurrency = 2,
    workerId = `worker_${process.pid}`,
    now = new Date(),
  } = {},
  deps = {}
) {
  if (!isDbConnected()) {
    return { ok: false, reason: 'db_unavailable', recovered: 0, enqueued: 0, results: [] };
  }

  const recovery = await recoverStaleTasks({ now }, deps);
  const enqueueRes = await enqueueDueSourceTasks({ now }, deps);

  const results = [];
  const safeMax = Math.max(1, Math.min(20, Number(maxTasks) || 6));
  const safeConc = Math.max(1, Math.min(4, Number(concurrency) || 2));

  let remaining = safeMax;
  while (remaining > 0) {
    const batchCount = Math.min(safeConc, remaining);
    const claims = [];
    for (let i = 0; i < batchCount; i += 1) {
      const claimed = await claimNextTask({ workerId, now }, deps);
      if (!claimed) break;
      claims.push(claimed);
    }
    if (claims.length === 0) break;

    const settled = await Promise.allSettled(
      claims.map((task) => executeClaimedTask(task, { ...deps, now }))
    );
    for (const s of settled) {
      if (s.status === 'fulfilled') results.push(s.value);
    }
    remaining -= claims.length;
  }

  return {
    ok: true,
    recovered: recovery.recovered,
    enqueued: enqueueRes.enqueued,
    processed: results.length,
    results,
  };
}

export function triggerSchedulerTickInBackground() {
  if (tickInFlight) return tickInFlight;
  tickInFlight = runDiscoveryWorkerTick()
    .catch((err) => {
      console.warn('[discovery-scheduler] Tick error:', err?.message || err);
    })
    .finally(() => {
      tickInFlight = null;
    });
  return tickInFlight;
}

/**
 * Starts the MongoDB-backed persistent discovery scheduler.
 * NOTE (zero-budget Render free tier): Render free Web Services sleep after idle periods,
 * so in-process setInterval pauses while asleep. Stale leases are recovered and overdue
 * tasks resume automatically upon wake-up or via a protected POST /api/jobs/scheduler/tick ping.
 */
export function startPersistentDiscoveryScheduler() {
  if (schedulerTimer || process.env.NODE_ENV === 'test') return;

  const warmup = setTimeout(async () => {
    try {
      await seedJobSources();
      await recoverStaleTasks();
      await triggerSchedulerTickInBackground();
    } catch (err) {
      console.warn('[discovery-scheduler] Warmup error:', err?.message || err);
    }
  }, 6000);
  if (typeof warmup.unref === 'function') warmup.unref();

  schedulerTimer = setInterval(() => {
    triggerSchedulerTickInBackground();
  }, TICK_INTERVAL_MS);
  if (typeof schedulerTimer.unref === 'function') schedulerTimer.unref();
}

export function stopPersistentDiscoveryScheduler() {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
}

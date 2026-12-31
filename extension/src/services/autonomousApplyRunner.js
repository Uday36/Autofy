import {
  AGENT_STAGES,
  AUTO_APPLY_MODES,
  EXTENSION_MESSAGES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../../../shared/constants.js';
import { buildPortalSearchUrl } from '../content/discovery/portalExtractor.js';
import { runAutonomousApplication } from './agentOrchestrator.js';
import { ingestBrowserJobs } from './api.js';
import { deriveSearchFromProfile } from './browserDiscoveryAgent.js';
import { ensureContentScript } from './formDetection.js';
import { findPortalById, getAllPortals, savePortalStatus } from './portalRegistry.js';
import { hasAppliedToJob } from './appliedJobsStore.js';
import {
  buildCanonicalJobKey,
  isNonJobUtilityUrlOrTitle,
  safeTabsCreate,
} from './tabOperationHelper.js';
import {
  acquireTaskLock,
  countConfirmedTaskSubmissions,
  deleteTask,
  generateTaskId,
  getTaskStopSignal,
  listTasks,
  releaseTaskLock,
  upsertTask,
} from './taskRegistry.js';

const MAX_GLOBAL_CONCURRENCY = 3; // Safe resource cap for 16 GB RAM laptop
const TAB_LOAD_TIMEOUT_MS = 18000;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function getChromeApi(override) {
  return override || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function normalizeJobKey(rawUrl = '', company = '', title = '') {
  return buildCanonicalJobKey({ url: rawUrl, company, title });
}

async function waitForTabLoad(tabId, chromeApi, timeoutMs = TAB_LOAD_TIMEOUT_MS) {
  if (!chromeApi?.tabs?.get) return null;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const tab = await chromeApi.tabs.get(tabId);
      if (tab?.status === 'complete' && /^https?:\/\//i.test(tab.url || '')) {
        return tab;
      }
    } catch {
      return null;
    }
    await sleep(350);
  }
  return null;
}

/**
 * Runs a single portal's autonomous discovery + application queue independently.
 * Respects `portal.supportsParallel` and NEVER clicks final Submit/Apply.
 * - Throttles tab/job openings using `slotAllocator` so `applicationLimit: 2`
 *   NEVER opens 20 tabs while waiting for the user to submit!
 * - Counts ONLY confirmed successful submissions toward final `submittedCount`.
 */
export async function runPortalAutonomousWorker(
  {
    parentTaskId,
    portal,
    userId,
    query,
    location,
    applicationLimit, // number or null (Unlimited)
    unlimited,
    profile,
    resume,
    allowAiAnswers,
    seenJobUrls,
    sessionStartMs,
    syncBackend,
    existingPortalTask = null,
    slotAllocator = null,
  },
  deps = {}
) {
  const chromeApi = getChromeApi(deps.chromeApi);
  const runAppFn = deps.runApplication || runAutonomousApplication;
  const waitTabFn = deps.waitForTabLoad || ((tid) => waitForTabLoad(tid, chromeApi));
  const sleepFn = deps.sleepFn || sleep;
  const upsertTaskFn = deps.upsertTask || ((t) => upsertTask(t, { chromeApi, syncBackend }));
  const countConfirmedFn =
    deps.countConfirmed ||
    (() => countConfirmedTaskSubmissions(userId, { chromeApi, sinceMs: sessionStartMs, parentTaskId }));
  const ingestFn = deps.ingestJobs || ingestBrowserJobs;
  const extractPortalFn =
    deps.extractPortal ||
    (async (tabId, portalId) => {
      const injected = await ensureContentScript(tabId, { chromeApi });
      if (!injected.ok) {
        return { ok: false, status: 'manual_access_required', reason: injected.error || 'Grant site access first.' };
      }
      try {
        const res = await chromeApi.tabs.sendMessage(tabId, {
          type: EXTENSION_MESSAGES.DISCOVERY_EXTRACT_PORTAL,
          portalId,
        });
        return res || { ok: false, status: 'temporarily_unavailable', reason: 'No response from portal.' };
      } catch {
        return { ok: false, status: 'temporarily_unavailable', reason: 'Lost connection to portal tab.' };
      }
    });

  const portalTaskId = existingPortalTask?.taskId || generateTaskId(`portal_${portal.id}`);
  if (!acquireTaskLock(portalTaskId)) {
    return { portalId: portal.id, status: 'already_running', processed: 0 };
  }

  const processedUrls = new Set(
    Array.isArray(existingPortalTask?.recovery?.processedJobUrls)
      ? existingPortalTask.recovery.processedJobUrls
      : []
  );
  const checkStop = () =>
    getTaskStopSignal(portalTaskId) || getTaskStopSignal(parentTaskId);

  const updatePortalTask = (patch) =>
    upsertTaskFn({
      ...patch,
      taskId: portalTaskId,
      parentTaskId,
      userId,
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      mode: AUTO_APPLY_MODES.AUTONOMOUS,
      portalId: portal.id,
      portalName: portal.name,
      allowAiAnswers: Boolean(allowAiAnswers),
      progress: {
        targetLimit: unlimited ? null : applicationLimit,
        unlimited: Boolean(unlimited),
        ...(patch.progress || {}),
      },
      recovery: {
        ...(existingPortalTask?.recovery || {}),
        ...(patch.recovery || {}),
        processedJobUrls: Array.from(processedUrls).slice(-100),
      },
    });

  try {
    const startUrl = buildPortalSearchUrl(portal.id, { query, location }) || portal.homeUrl;
    if (!startUrl || !chromeApi?.tabs?.create) {
      await updatePortalTask({
        status: TASK_STATUSES.FAILED,
        stage: AGENT_STAGES.UNSUPPORTED,
        message: 'Portal requires Chrome extension browser control.',
      });
      return { portalId: portal.id, status: 'failed', processed: 0 };
    }

    let searchTabId = Number.isInteger(existingPortalTask?.tabId) ? existingPortalTask.tabId : null;
    if (searchTabId && chromeApi?.tabs?.get) {
      try {
        await chromeApi.tabs.get(searchTabId);
      } catch {
        searchTabId = null;
      }
    }

    if (!searchTabId) {
      await updatePortalTask({
        status: TASK_STATUSES.RUNNING,
        stage: AGENT_STAGES.SEARCHING_JOBS,
        message: `Searching jobs on ${portal.name}...`,
        jobContext: { url: startUrl, title: `${portal.name} search`, company: portal.name, location },
      });

      const createdTab = await safeTabsCreate(chromeApi, { url: startUrl, active: false });
      searchTabId = createdTab?.id || null;
      if (!searchTabId) {
        await updatePortalTask({
          status: TASK_STATUSES.FAILED,
          stage: AGENT_STAGES.ERROR,
          message: `Could not open ${portal.name} tab.`,
        });
        return { portalId: portal.id, status: 'failed', processed: 0 };
      }
      await updatePortalTask({ tabId: searchTabId });
      await waitTabFn(searchTabId);
      await sleepFn(800);
    }

    const stopBeforeExtract = checkStop();
    if (stopBeforeExtract) {
      await updatePortalTask({
        status: stopBeforeExtract === 'paused' ? TASK_STATUSES.PAUSED : TASK_STATUSES.STOPPED,
        stage: stopBeforeExtract,
        message: stopBeforeExtract === 'paused' ? 'Paused by user.' : 'Stopped by user.',
      });
      return { portalId: portal.id, status: stopBeforeExtract, processed: 0 };
    }

    let extracted = await extractPortalFn(searchTabId, portal.id);

    if (extracted?.status === 'login_required' || extracted?.status === 'manual_access_required') {
      await savePortalStatus(userId, portal.id, {
        connectionStatus: extracted.status === 'login_required' ? 'login_required' : 'attention',
        message: extracted.reason || 'Sign in required.',
      }, { chromeApi });
      await updatePortalTask({
        status: TASK_STATUSES.WAITING,
        stage: extracted.status === 'login_required' ? AGENT_STAGES.WAITING_FOR_LOGIN : AGENT_STAGES.WAITING_FOR_CAPTCHA,
        pauseReason: extracted.status,
        message: extracted.reason || `Sign in on ${portal.name}, then click Resume.`,
      });
      return { portalId: portal.id, status: 'waiting', processed: 0 };
    }

    if (extracted?.status === 'temporarily_unavailable') {
      await savePortalStatus(userId, portal.id, {
        connectionStatus: 'attention',
        message: extracted.reason || 'Portal did not return accessible listings.',
      }, { chromeApi });
    } else {
      await savePortalStatus(userId, portal.id, {
        connectionStatus: 'connected',
        message: 'Accessible in Chrome.',
      }, { chromeApi });
    }

    const rawJobs = Array.isArray(extracted?.jobs) ? extracted.jobs : [];
    const eligibleJobs = [];
    for (const job of rawJobs) {
      const url = job.applyUrl || job.url || '';
      if (!/^https?:\/\//i.test(url)) continue;
      if (isNonJobUtilityUrlOrTitle({ url, title: job.title || '' })) continue;
      const key = normalizeJobKey(url, job.company || '', job.title || '');
      if (seenJobUrls.has(key) || processedUrls.has(key)) continue;
      const alreadyApplied = await hasAppliedToJob(
        userId,
        { url, company: job.company || '', title: job.title || '' },
        { chromeApi }
      );
      if (alreadyApplied) continue;
      seenJobUrls.add(key);
      eligibleJobs.push({
        id: job.externalId || url,
        key,
        title: job.title || '',
        company: job.company || '',
        location: job.location || '',
        url,
        source: portal.id,
        descriptionExcerpt: job.descriptionExcerpt || '',
      });
    }

    // Best-effort catalog sync for discovered jobs (never blocks automation)
    if (rawJobs.length > 0 && typeof ingestFn === 'function') {
      Promise.resolve().then(() => ingestFn(rawJobs)).catch(() => {});
    }

    if (eligibleJobs.length === 0) {
      await updatePortalTask({
        status: TASK_STATUSES.COMPLETED,
        stage: AGENT_STAGES.IDLE,
        message: `No new accessible jobs found on ${portal.name} right now.`,
      });
      return { portalId: portal.id, status: 'completed', processed: 0 };
    }

    const portalConcurrency = portal.supportsParallel
      ? Math.max(1, Math.min(portal.maxConcurrency || 1, MAX_GLOBAL_CONCURRENCY))
      : 1;

    let processedCount = Number(existingPortalTask?.progress?.current) || 0;
    let cursor = 0;
    let hitLimit = false;

    const processNextJob = async () => {
      while (cursor < eligibleJobs.length) {
        const stopSignal = checkStop();
        if (stopSignal) {
          await updatePortalTask({
            status: stopSignal === 'paused' ? TASK_STATUSES.PAUSED : TASK_STATUSES.STOPPED,
            stage: stopSignal,
            message: stopSignal === 'paused' ? 'Paused by user.' : 'Stopped by user.',
          });
          return;
        }

        // Synchronous atomic slot reservation so concurrent workers NEVER exceed `applicationLimit`
        // (counts opened/active/prepared/awaiting-review jobs, not just post-submit confirmations!).
        if (!unlimited && Number.isInteger(applicationLimit) && applicationLimit > 0) {
          const allowed = slotAllocator ? slotAllocator.tryReserve() : processedCount < applicationLimit;
          if (!allowed) {
            hitLimit = true;
            const confirmedSoFar = await countConfirmedFn();
            await updatePortalTask({
              status: TASK_STATUSES.WAITING,
              stage: AGENT_STAGES.READY_FOR_REVIEW,
              pauseReason: 'limit_reached',
              message: `Application limit reached (${applicationLimit} opened/prepared, ${confirmedSoFar} confirmed). Review & submit manually.`,
              progress: { submittedCount: confirmedSoFar, current: processedCount, total: eligibleJobs.length },
            });
            return;
          }
        }

        const idx = cursor;
        cursor += 1;
        const job = eligibleJobs[idx];
        processedUrls.add(job.key);
        processedCount += 1;

        await updatePortalTask({
          status: TASK_STATUSES.RUNNING,
          stage: AGENT_STAGES.OPENING_JOB,
          message: `Preparing ${job.title || 'application'} (${idx + 1}/${eligibleJobs.length}) on ${portal.name}...`,
          progress: { current: processedCount, total: eligibleJobs.length },
        });

        await runAppFn({
          userId,
          job,
          parentTaskId,
          originListingTabId: searchTabId,
          mode: AUTO_APPLY_MODES.AUTONOMOUS,
          portalId: portal.id,
          portalName: portal.name,
          profile,
          resume,
          allowAiAnswers: Boolean(allowAiAnswers),
          syncBackend,
          removeCompletedOnSubmit: true,
          shouldStop: () => Boolean(checkStop()),
          getStopReason: () =>
            checkStop() === 'paused' ? AGENT_STAGES.PAUSED : AGENT_STAGES.STOPPED,
        });
      }
    };

    const workers = [];
    for (let w = 0; w < portalConcurrency; w += 1) {
      workers.push(processNextJob());
    }
    await Promise.all(workers);

    const finalConfirmed = await countConfirmedFn();
    if (!checkStop() && !hitLimit) {
      await updatePortalTask({
        status: finalConfirmed > 0 ? TASK_STATUSES.COMPLETED : TASK_STATUSES.WAITING,
        stage: finalConfirmed > 0 ? AGENT_STAGES.SUBMITTED : AGENT_STAGES.READY_FOR_REVIEW,
        message: `Processed ${processedCount} job${processedCount === 1 ? '' : 's'} on ${portal.name} (${finalConfirmed} confirmed submission${finalConfirmed === 1 ? '' : 's'}).`,
        progress: {
          current: processedCount,
          total: eligibleJobs.length,
          submittedCount: finalConfirmed,
        },
      });
    }

    return { portalId: portal.id, status: hitLimit ? 'limit_reached' : 'done', processed: processedCount };
  } catch (err) {
    await updatePortalTask({
      status: TASK_STATUSES.FAILED,
      stage: AGENT_STAGES.ERROR,
      error: err?.message || 'Portal worker error.',
      message: err?.message || `Error running ${portal.name}.`,
    });
    return { portalId: portal.id, status: 'failed', processed: 0 };
  } finally {
    releaseTaskLock(portalTaskId);
  }
}

/**
 * Multi-portal, controlled-parallel Autonomous Apply Coordinator.
 * - Starts selected portals concurrently without blocking one behind another.
 * - Atomically enforces `applicationLimit` across active/prepared/confirmed jobs
 *   so `limit: 2` NEVER opens 20 tabs!
 * - Supports safe resume via `existingParentTask` without spawning duplicate workers.
 * - Never clicks final Submit/Apply automatically.
 */
export async function runMultiPortalAutonomousApply(
  {
    userId,
    selectedPortalIds = [],
    applicationLimit = null, // null = Unlimited
    unlimited = true,
    profile = null,
    resume = null,
    allowAiAnswers = false,
    syncBackend = false,
    existingParentTask = null,
  },
  deps = {}
) {
  const chromeApi = getChromeApi(deps.chromeApi);
  const allPortals = deps.portals || (await getAllPortals(userId, { chromeApi }));
  const requestedIds = selectedPortalIds.length > 0
    ? selectedPortalIds
    : existingParentTask?.selectedPortalIds || [];
  const portals = requestedIds
    .map((id) => findPortalById(id, allPortals))
    .filter(Boolean);

  if (portals.length === 0) {
    return { ok: false, error: 'Select at least one portal to start Autonomous Apply.' };
  }

  const isUnlimited =
    existingParentTask?.progress?.unlimited !== undefined && selectedPortalIds.length === 0
      ? Boolean(existingParentTask.progress.unlimited)
      : Boolean(unlimited) || applicationLimit === null || applicationLimit === '';
  const effectiveLimitRaw =
    applicationLimit !== null && applicationLimit !== undefined
      ? applicationLimit
      : existingParentTask?.progress?.targetLimit;
  const numericLimit = isUnlimited ? null : Math.max(1, Math.min(500, Math.floor(Number(effectiveLimitRaw) || 10)));
  const parentTaskId = existingParentTask?.taskId || generateTaskId('auto_run');
  const sessionStartMs = existingParentTask?.createdAt
    ? Date.parse(existingParentTask.createdAt) || Date.now()
    : Date.now();
  const seenJobUrls = new Set();
  const { query, location } = deriveSearchFromProfile(profile, resume);
  const upsertTaskFn = deps.upsertTask || ((t) => upsertTask(t, { chromeApi, syncBackend }));

  if (!acquireTaskLock(parentTaskId)) {
    return { ok: false, alreadyRunning: true, parentTaskId };
  }

  // Load any previously checkpointed child portal tasks so resume reuses them without duplication.
  const existingChildren = existingParentTask
    ? (await listTasks({ userId, workflow: TASK_WORKFLOWS.AUTO_APPLY }, { chromeApi })).filter(
        (t) => t.parentTaskId === parentTaskId && t.portalId && t.taskId.startsWith('portal_')
      )
    : [];
  const childByPortalId = new Map(existingChildren.map((c) => [c.portalId, c]));
  for (const child of existingChildren) {
    for (const urlKey of child.recovery?.processedJobUrls || []) {
      seenJobUrls.add(urlKey);
    }
  }

  // Shared synchronous slot allocator across ALL concurrent portals for this run.
  let reservedSlots = existingChildren.reduce(
    (sum, c) => sum + (Number(c.progress?.current) || 0),
    0
  );
  const slotAllocator = {
    tryReserve() {
      if (isUnlimited || !numericLimit) return true;
      if (reservedSlots >= numericLimit) return false;
      reservedSlots += 1;
      return true;
    },
    getReserved() {
      return reservedSlots;
    },
  };

  await upsertTaskFn({
    taskId: parentTaskId,
    userId,
    workflow: TASK_WORKFLOWS.AUTO_APPLY,
    mode: AUTO_APPLY_MODES.AUTONOMOUS,
    selectedPortalIds: portals.map((p) => p.id),
    allowAiAnswers: Boolean(allowAiAnswers),
    portalName: portals.map((p) => p.name).join(', '),
    status: TASK_STATUSES.RUNNING,
    stage: AGENT_STAGES.SEARCHING_JOBS,
    message: `Running Autonomous Apply across ${portals.length} portal${portals.length === 1 ? '' : 's'} (${isUnlimited ? 'Unlimited' : `Limit: ${numericLimit}`}).`,
    progress: {
      current: reservedSlots,
      total: portals.length,
      submittedCount: 0,
      targetLimit: numericLimit,
      unlimited: isUnlimited,
    },
  });

  try {
    const sleepFn = deps.sleepFn || sleep;
    const workerPromises = portals.map((portal, idx) =>
      (async () => {
        if (idx > 0) {
          await sleepFn(idx * 250);
        }
        return runPortalAutonomousWorker(
          {
            parentTaskId,
            portal,
            userId,
            query,
            location,
            applicationLimit: numericLimit,
            unlimited: isUnlimited,
            profile,
            resume,
            allowAiAnswers: Boolean(allowAiAnswers),
            seenJobUrls,
            sessionStartMs,
            syncBackend,
            existingPortalTask: childByPortalId.get(portal.id) || null,
            slotAllocator,
          },
          deps
        );
      })()
    );

    const results = await Promise.all(workerPromises);
    const totalProcessed = results.reduce((sum, r) => sum + (r.processed || 0), 0);
    const confirmed = await (deps.countConfirmed
      ? deps.countConfirmed()
      : countConfirmedTaskSubmissions(userId, { chromeApi, sinceMs: sessionStartMs, parentTaskId }));

    const stopSignal = getTaskStopSignal(parentTaskId);
    const finalStatus =
      stopSignal === 'stopped'
        ? TASK_STATUSES.STOPPED
        : stopSignal === 'paused'
          ? TASK_STATUSES.PAUSED
          : confirmed > 0
            ? TASK_STATUSES.COMPLETED
            : TASK_STATUSES.WAITING;

    await upsertTaskFn({
      taskId: parentTaskId,
      userId,
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      mode: AUTO_APPLY_MODES.AUTONOMOUS,
      selectedPortalIds: portals.map((p) => p.id),
      allowAiAnswers: Boolean(allowAiAnswers),
      status: finalStatus,
      stage:
        stopSignal === 'stopped'
          ? AGENT_STAGES.STOPPED
          : stopSignal === 'paused'
            ? AGENT_STAGES.PAUSED
            : confirmed > 0
              ? AGENT_STAGES.SUBMITTED
              : AGENT_STAGES.READY_FOR_REVIEW,
      message:
        stopSignal === 'stopped'
          ? `Stopped (${totalProcessed} processed, ${confirmed} confirmed).`
          : `Processed ${totalProcessed} application${totalProcessed === 1 ? '' : 's'} across ${portals.length} portal${portals.length === 1 ? '' : 's'} (${confirmed} confirmed).`,
      progress: {
        current: totalProcessed,
        total: totalProcessed,
        submittedCount: confirmed,
        targetLimit: numericLimit,
        unlimited: isUnlimited,
      },
    });

    return { ok: true, parentTaskId, totalProcessed, confirmed, results };
  } finally {
    releaseTaskLock(parentTaskId);
  }
}

/**
 * Discovers ALL eligible jobs on the user's current listing tab and launches
 * independent per-job Auto Apply tasks with controlled concurrency (max 3).
 * - Never closes or shows progress overlays on the original listing tab.
 * - Closing the listing tab or side panel never stops spawned job tasks.
 * - Filters non-job utility pages, duplicates, and already-submitted jobs.
 */
export async function runListingPageMultiJobApply(
  {
    userId,
    listingTabId,
    listingUrl = '',
    applicationLimit = null,
    unlimited = true,
    profile = null,
    resume = null,
    allowAiAnswers = false,
    syncBackend = false,
  },
  deps = {}
) {
  const chromeApi = getChromeApi(deps.chromeApi);
  const runAppFn = deps.runApplication || runAutonomousApplication;
  const sleepFn = deps.sleepFn || sleep;
  const discoverFn =
    deps.discoverListing ||
    (async (tid) => {
      const injected = await ensureContentScript(tid, { chromeApi });
      if (!injected.ok) return { ok: false, cards: [] };
      try {
        return (
          (await chromeApi.tabs.sendMessage(tid, {
            type: EXTENSION_MESSAGES.AGENT_DISCOVER_LISTING,
          })) || { ok: false, cards: [] }
        );
      } catch {
        return { ok: false, cards: [] };
      }
    });

  const discovered = await discoverFn(listingTabId);
  const rawCards = Array.isArray(discovered?.cards) ? discovered.cards : [];
  const seenKeys = new Set();
  const eligible = [];
  for (const card of rawCards) {
    const url = card?.url || '';
    if (!/^https?:\/\//i.test(url)) continue;
    if (isNonJobUtilityUrlOrTitle({ url, title: card.title || '' })) continue;
    const key = buildCanonicalJobKey({ url, company: card.company || '', title: card.title || '' });
    if (seenKeys.has(key)) continue;
    if (await hasAppliedToJob(userId, { url, company: card.company || '', title: card.title || '' }, { chromeApi })) {
      continue;
    }
    seenKeys.add(key);
    eligible.push({
      id: card.listingId || url,
      key,
      title: card.title || '',
      company: card.company || '',
      location: card.location || '',
      url,
      descriptionExcerpt: card.descriptionExcerpt || '',
    });
  }

  const isUnlimited = Boolean(unlimited) || applicationLimit === null || applicationLimit === '';
  const maxJobs = isUnlimited
    ? eligible.length
    : Math.max(1, Math.min(eligible.length, Math.floor(Number(applicationLimit) || 10)));
  const selected = eligible.slice(0, maxJobs);
  if (selected.length === 0) {
    return { ok: false, totalFound: rawCards.length, started: 0, error: 'No eligible job cards found on this listing page.' };
  }

  const batchTaskId = generateTaskId('listing_batch');
  const queue = [...selected];
  const results = [];
  let active = 0;

  const worker = async (workerIdx) => {
    if (workerIdx > 0) await sleepFn(workerIdx * 250);
    while (queue.length > 0) {
      if (getTaskStopSignal(batchTaskId)) break;
      const job = queue.shift();
      if (!job) break;
      active += 1;
      try {
        const res = await runAppFn({
          userId,
          job,
          parentTaskId: batchTaskId,
          originListingTabId: listingTabId,
          mode: AUTO_APPLY_MODES.AUTONOMOUS,
          profile,
          resume,
          allowAiAnswers: Boolean(allowAiAnswers),
          syncBackend,
          removeCompletedOnSubmit: true,
          shouldStop: () => Boolean(getTaskStopSignal(batchTaskId)),
        });
        results.push(res);
      } catch (err) {
        results.push({ stage: AGENT_STAGES.ERROR, error: err?.message || 'Task error' });
      } finally {
        active -= 1;
      }
    }
  };

  const concurrency = Math.max(1, Math.min(MAX_GLOBAL_CONCURRENCY, selected.length));
  await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)));

  // Cleanup any transient batch coordinator entry so active Tasks stays clean.
  await deleteTask(batchTaskId, { userId, chromeApi }).catch(() => {});

  return {
    ok: true,
    batchTaskId,
    listingUrl,
    totalFound: rawCards.length,
    started: selected.length,
    results,
  };
}

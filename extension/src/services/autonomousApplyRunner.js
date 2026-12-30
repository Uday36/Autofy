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
import {
  acquireTaskLock,
  countConfirmedTaskSubmissions,
  generateTaskId,
  getTaskStopSignal,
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

function normalizeJobKey(rawUrl = '') {
  return String(rawUrl || '').split('#')[0].split('?')[0].trim().toLowerCase();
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
 * Only confirmed successful submissions count toward `applicationLimit`.
 */
async function runPortalAutonomousWorker(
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

  const portalTaskId = generateTaskId(`portal_${portal.id}`);
  acquireTaskLock(portalTaskId);

  const checkStop = () =>
    getTaskStopSignal(portalTaskId) || getTaskStopSignal(parentTaskId);

  const updatePortalTask = (patch) =>
    upsertTaskFn({
      taskId: portalTaskId,
      parentTaskId,
      userId,
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      mode: AUTO_APPLY_MODES.AUTONOMOUS,
      portalId: portal.id,
      portalName: portal.name,
      progress: {
        targetLimit: unlimited ? null : applicationLimit,
        unlimited: Boolean(unlimited),
        ...(patch.progress || {}),
      },
      ...patch,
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

    await updatePortalTask({
      status: TASK_STATUSES.RUNNING,
      stage: AGENT_STAGES.SEARCHING_JOBS,
      message: `Searching jobs on ${portal.name}...`,
      jobContext: { url: startUrl, title: `${portal.name} search`, company: portal.name, location },
    });

    const createdTab = await chromeApi.tabs.create({ url: startUrl, active: false });
    const searchTabId = createdTab?.id || null;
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

    const stopBeforeExtract = checkStop();
    if (stopBeforeExtract) {
      await updatePortalTask({
        status: stopBeforeExtract === 'paused' ? TASK_STATUSES.PAUSED : TASK_STATUSES.STOPPED,
        stage: stopBeforeExtract,
        message: stopBeforeExtract === 'paused' ? 'Paused by user.' : 'Stopped by user.',
      });
      return { portalId: portal.id, status: stopBeforeExtract, processed: 0 };
    }

    // Attempt extraction (and semantic on-page search if custom portal supports search)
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

    await savePortalStatus(userId, portal.id, {
      connectionStatus: 'connected',
      message: 'Accessible in Chrome.',
    }, { chromeApi });

    const rawJobs = Array.isArray(extracted?.jobs) ? extracted.jobs : [];
    const eligibleJobs = [];
    for (const job of rawJobs) {
      const url = job.applyUrl || job.url || '';
      if (!/^https?:\/\//i.test(url)) continue;
      const key = normalizeJobKey(url);
      if (seenJobUrls.has(key)) continue;
      seenJobUrls.add(key);
      eligibleJobs.push({
        id: job.externalId || url,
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

    // Process jobs respecting per-portal parallelism capability and application limit
    const portalConcurrency = portal.supportsParallel
      ? Math.max(1, Math.min(portal.maxConcurrency || 1, MAX_GLOBAL_CONCURRENCY))
      : 1;

    let processedCount = 0;
    let cursor = 0;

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

        // Enforce application limit strictly using CONFIRMED submissions only!
        if (!unlimited && Number.isInteger(applicationLimit) && applicationLimit > 0) {
          const confirmedSoFar = await countConfirmedFn();
          if (confirmedSoFar >= applicationLimit) {
            await updatePortalTask({
              status: TASK_STATUSES.COMPLETED,
              stage: AGENT_STAGES.SUBMITTED,
              message: `Reached confirmed limit (${confirmedSoFar}/${applicationLimit}).`,
              progress: { submittedCount: confirmedSoFar, current: processedCount, total: eligibleJobs.length },
            });
            return;
          }
        }

        const idx = cursor;
        cursor += 1;
        const job = eligibleJobs[idx];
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
          mode: AUTO_APPLY_MODES.AUTONOMOUS,
          portalId: portal.id,
          portalName: portal.name,
          profile,
          resume,
          allowAiAnswers,
          syncBackend,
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
    if (!checkStop()) {
      await updatePortalTask({
        status: TASK_STATUSES.WAITING,
        stage: AGENT_STAGES.READY_FOR_REVIEW,
        message: `Prepared ${processedCount} application${processedCount === 1 ? '' : 's'} on ${portal.name}. Review & submit each manually (${finalConfirmed} confirmed).`,
        progress: {
          current: processedCount,
          total: eligibleJobs.length,
          submittedCount: finalConfirmed,
        },
      });
    }

    return { portalId: portal.id, status: 'done', processed: processedCount };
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
 * - Enforces custom application limit (counting ONLY confirmed submissions) OR Unlimited mode.
 * - One portal failing or waiting for login NEVER stops other portals.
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
  },
  deps = {}
) {
  const chromeApi = getChromeApi(deps.chromeApi);
  const allPortals = deps.portals || (await getAllPortals(userId, { chromeApi }));
  const portals = selectedPortalIds
    .map((id) => findPortalById(id, allPortals))
    .filter(Boolean);

  if (portals.length === 0) {
    return { ok: false, error: 'Select at least one portal to start Autonomous Apply.' };
  }

  const isUnlimited = Boolean(unlimited) || applicationLimit === null || applicationLimit === '';
  const numericLimit = isUnlimited ? null : Math.max(1, Math.min(500, Math.floor(Number(applicationLimit) || 10)));
  const parentTaskId = generateTaskId('auto_run');
  const sessionStartMs = Date.now();
  const seenJobUrls = new Set();
  const { query, location } = deriveSearchFromProfile(profile, resume);
  const upsertTaskFn = deps.upsertTask || ((t) => upsertTask(t, { chromeApi, syncBackend }));

  acquireTaskLock(parentTaskId);

  await upsertTaskFn({
    taskId: parentTaskId,
    userId,
    workflow: TASK_WORKFLOWS.AUTO_APPLY,
    mode: AUTO_APPLY_MODES.AUTONOMOUS,
    portalName: portals.map((p) => p.name).join(', '),
    status: TASK_STATUSES.RUNNING,
    stage: AGENT_STAGES.SEARCHING_JOBS,
    message: `Running Autonomous Apply across ${portals.length} portal${portals.length === 1 ? '' : 's'} (${isUnlimited ? 'Unlimited' : `Limit: ${numericLimit}`}).`,
    progress: {
      current: 0,
      total: portals.length,
      submittedCount: 0,
      targetLimit: numericLimit,
      unlimited: isUnlimited,
    },
  });

  try {
    // Launch portals concurrently across independent workers (capped by global resource safety)
    const workerPromises = [];
    for (let i = 0; i < portals.length; i += 1) {
      const portal = portals[i];
      workerPromises.push(
        runPortalAutonomousWorker(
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
            allowAiAnswers,
            seenJobUrls,
            sessionStartMs,
            syncBackend,
          },
          deps
        )
      );
    }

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
          : TASK_STATUSES.WAITING;

    await upsertTaskFn({
      taskId: parentTaskId,
      userId,
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      mode: AUTO_APPLY_MODES.AUTONOMOUS,
      status: finalStatus,
      stage:
        stopSignal === 'stopped'
          ? AGENT_STAGES.STOPPED
          : stopSignal === 'paused'
            ? AGENT_STAGES.PAUSED
            : AGENT_STAGES.READY_FOR_REVIEW,
      message:
        stopSignal === 'stopped'
          ? `Stopped (${totalProcessed} prepared, ${confirmed} confirmed).`
          : `Prepared ${totalProcessed} application${totalProcessed === 1 ? '' : 's'} across ${portals.length} portal${portals.length === 1 ? '' : 's'} (${confirmed} confirmed). Review & submit manually.`,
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

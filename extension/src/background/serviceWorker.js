import { APP_NAME, EXTENSION_MESSAGES } from '../../../shared/constants.js';
import {
  disconnectGmailServerAccount,
  fetchGmailServerStatus,
  logoutCurrentSession,
  sendGmailEmail,
  verifyGmailSendStatuses,
} from '../services/api.js';
import {
  configureTrustedStorageAccess,
  getStoredSession,
} from '../services/authStorage.js';
import { startGoogleSignIn } from '../services/googleAuth.js';
import {
  connectGmailWithPkce,
  disconnectGmailSendToken,
  getGmailTokenStatus,
  invalidateGmailToken,
  requestGmailSendToken,
} from '../services/gmailAuth.js';
import { classifyTabAccessError } from '../services/permissions.js';
import {
  configureSidePanelBehavior,
  openSidePanel,
} from '../services/sidePanel.js';
import { clearTabState, saveTabState } from '../services/tabStateStore.js';
import {
  clearJobContextForTab,
  linkOpenerTabContext,
} from '../services/jobContextStore.js';
import {
  checkSubmissionConfirmationOnTab,
  runAutonomousApplication,
} from '../services/agentOrchestrator.js';
import {
  runListingPageMultiJobApply,
  runMultiPortalAutonomousApply,
  runPortalAutonomousWorker,
} from '../services/autonomousApplyRunner.js';
import { invalidatePersonalLibraryCache } from '../services/personalLibraryClient.js';
import { getPreferences } from '../services/preferences.js';
import { canAutoFillAiAnswers } from '../popup/utils/fillWorkflow.js';
import {
  AUTO_EMAIL_SEND_DELAY_MS,
  EMAIL_BULK_DEFAULTS,
  EMAIL_QUEUE_STATUS,
  executeQueueSendBatch,
  loadAutoEmailState,
  partitionEmailQueue,
  saveAutoEmailState,
} from '../popup/utils/emailHelpers.js';
import { findPortalById, getAllPortals } from '../services/portalRegistry.js';
import { deriveSearchFromProfile } from '../services/browserDiscoveryAgent.js';
import {
  attachChildTabToTask,
  clearTaskSignals,
  deleteTask,
  findActiveTaskForTab,
  getTask,
  isTaskLocked,
  listTasks,
  pauseTask,
  recoverInterruptedTasks,
  removeInactiveTasks,
  stopAllTasks,
  stopTask,
  upsertTask,
} from '../services/taskRegistry.js';
import {
  clearTaskRetryAlarm,
  parseTaskIdFromAlarm,
  scheduleTaskRetryAlarm,
} from '../services/retryScheduler.js';
import {
  fetchCurrentResume,
  fetchProfile,
} from '../services/api.js';
import {
  AGENT_STAGES,
  AUTO_APPLY_MODES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../../../shared/constants.js';
import {
  getFillSession,
  handleTabStepTransition,
  listFillSessions,
  recoverInterruptedFillSessions,
  removeFillSession,
  requestStopFillSession,
  runBackgroundFillCycle,
  upsertFillSession,
} from '../services/fillSessionManager.js';
import { ensureContentScript } from '../services/formDetection.js';
import { classifyWebsite } from '../services/siteClassifier.js';

// Checks whether a waiting login/OTP/CAPTCHA blocker has cleared on a task's tab,
// or wakes a monitoring CTA task for its next persistent discovery check.
async function handlePersistentTaskWakeup({ taskId, kind = 'cta_retry', targetTabId = null } = {}) {
  if (!taskId || isTaskLocked(taskId)) return;
  const task = await getTask(taskId).catch(() => null);
  if (
    !task ||
    task.workflow !== TASK_WORKFLOWS.AUTO_APPLY ||
    task.status === TASK_STATUSES.STOPPED ||
    task.status === TASK_STATUSES.PAUSED ||
    task.status === TASK_STATUSES.SUBMITTED ||
    task.status === TASK_STATUSES.COMPLETED ||
    task.status === TASK_STATUSES.FAILED
  ) {
    await clearTaskRetryAlarm(taskId).catch(() => {});
    const stopTabId = Number.isInteger(targetTabId) ? targetTabId : task?.tabId;
    if (Number.isInteger(stopTabId) && stopTabId > 0) {
      chrome.tabs.sendMessage(stopTabId, { type: EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH }).catch(() => {});
    }
    return;
  }

  const tabId = Number.isInteger(targetTabId) && targetTabId > 0 ? targetTabId : task.tabId;
  if (!Number.isInteger(tabId) || tabId <= 0) return;

  const isBlockerWait =
    task.stage === AGENT_STAGES.WAITING_FOR_LOGIN ||
    task.stage === AGENT_STAGES.WAITING_FOR_OTP ||
    task.stage === AGENT_STAGES.WAITING_FOR_CAPTCHA;
  const isCtaMonitor =
    task.stage === AGENT_STAGES.MONITORING_PAGE ||
    task.stage === AGENT_STAGES.SEARCHING_CTA ||
    task.recovery?.ctaRetry?.phase === 'monitoring' ||
    task.recovery?.ctaRetry?.phase === 'retrying';

  if (kind === 'blocker_watch' || isBlockerWait) {
    const state = await chrome.tabs
      .sendMessage(tabId, { type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE, targetJob: task.jobContext })
      .catch(() => null);
    if (!state?.ok) {
      await scheduleTaskRetryAlarm(taskId, 30_000, { kind: 'blocker_watch' }).catch(() => {});
      return;
    }
    if (state.captchaDetected || state.otpRequired || state.loginRequired) {
      // Still waiting for user to finish login/OTP/CAPTCHA — keep watching cleanly.
      await scheduleTaskRetryAlarm(taskId, 30_000, { kind: 'blocker_watch' }).catch(() => {});
      return;
    }
  } else if (!isCtaMonitor) {
    return;
  }

  const [profileRes, resumeRes, prefs] = await Promise.all([
    fetchProfile().catch(() => null),
    fetchCurrentResume().catch(() => null),
    getPreferences({ userId: task.userId }).catch(() => ({})),
  ]);
  const allowedAiNow = Boolean(task.allowAiAnswers) && canAutoFillAiAnswers(prefs);

  await clearTaskRetryAlarm(taskId).catch(() => {});
  runAutonomousApplication({
    userId: task.userId,
    taskId: task.taskId,
    parentTaskId: task.parentTaskId || null,
    mode: task.mode || AUTO_APPLY_MODES.AUTONOMOUS,
    portalId: task.portalId || '',
    portalName: task.portalName || '',
    existingTabId: tabId,
    existingSession: {
      id: task.taskId,
      taskId: task.taskId,
      userId: task.userId,
      tabId,
      childTabIds: task.recovery?.childTabIds || [],
      mode: task.mode || AUTO_APPLY_MODES.AUTONOMOUS,
      portalId: task.portalId || '',
      portalName: task.portalName || '',
      job: task.jobContext || {},
      currentUrl: task.recovery?.lastUrl || task.jobContext?.url || '',
      stepCount: task.progress?.stepsCompleted || 0,
      entryHops: task.recovery?.entryHops || 0,
      filledTotal: task.progress?.filledCount || 0,
      clickedNextFingerprints: task.recovery?.clickedNextFingerprints || [],
      actionSignatures: task.recovery?.actionSignatures || [],
      ctaRetry: task.recovery?.ctaRetry || null,
      completedSteps: [],
      filledValues: [],
      aiDecisions: task.aiDecisions || [],
      manualItems: task.manualItems || [],
    },
    profile: profileRes?.ok ? profileRes.data?.profile || null : null,
    resume: resumeRes?.ok ? resumeRes.data?.resume || null : null,
    allowAiAnswers: allowedAiNow,
    syncBackend: true,
    startFromMonitor: isCtaMonitor && !isBlockerWait,
  }).catch(() => {});
}

if (chrome.alarms?.onAlarm?.addListener) {
  chrome.alarms.onAlarm.addListener((alarm) => {
    const parsed = parseTaskIdFromAlarm(alarm?.name || '');
    if (!parsed?.taskId) return;
    handlePersistentTaskWakeup({ taskId: parsed.taskId, kind: parsed.kind }).catch(() => {});
  });
}
// Tracks in-flight Auto Email batch sends per userId so reopening the side panel
// mid-batch restores live sending progress instead of marking active items uncertain.
const activeEmailBatches = new Map();

function initializeServiceWorker() {
  configureTrustedStorageAccess();
  configureSidePanelBehavior();
  recoverInterruptedFillSessions().catch(() => {});
  recoverInterruptedTasks().catch(() => {});
}

async function autoInspectNewTab(tabId, url) {
  if (!Number.isInteger(tabId) || tabId <= 0 || !/^https?:\/\//i.test(url || '')) {
    return;
  }
  // Never inject or run job/form scanning on email clients (e.g. Gmail) or browser pages.
  if (classifyWebsite(url).skipFormScan) {
    return;
  }
  try {
    // Only auto-inject when the user has already granted host permission (never prompts or widens permissions).
    let originPattern = '';
    try {
      const parsed = new URL(url);
      originPattern = `${parsed.origin}/*`;
    } catch {
      return;
    }
    if (chrome.permissions?.contains) {
      const allowed = await chrome.permissions.contains({ origins: [originPattern] });
      if (!allowed) return;
    }
    const injected = await ensureContentScript(tabId);
    if (!injected?.ok) return;
    const scanRes = await chrome.tabs.sendMessage(tabId, {
      type: EXTENSION_MESSAGES.DETECTION_SCAN,
    });
    if (scanRes?.ok) {
      await saveTabState(tabId, {
        url,
        detection: scanRes,
      }).catch(() => {});
      await handleTabStepTransition({ tabId, url, detection: scanRes }).catch(() => {});
    }
  } catch {
    // Non-fatal: tab may be navigating, closed, or unsupported.
  }
}

initializeServiceWorker();

chrome.runtime.onInstalled.addListener((details) => {
  initializeServiceWorker();
  console.info(`[${APP_NAME}] Service worker installed (reason: ${details.reason}).`);
});

if (chrome.runtime.onStartup?.addListener) {
  chrome.runtime.onStartup.addListener(() => {
    initializeServiceWorker();
  });
}

function isTrustedExtensionSender(sender) {
  if (sender?.id !== chrome.runtime.id) return false;
  // Side panel & action popup have no sender.tab. Standalone extension tabs/popup windows
  // (chrome-extension://<ownId>/index.html) DO have sender.tab — verify both URLs belong
  // strictly to our own extension origin so webpages/content scripts remain rejected.
  if (!sender?.tab) return true;
  const ownOrigin = chrome.runtime.getURL('');
  const senderUrl = String(sender.url || '');
  const tabUrl = String(sender.tab.url || senderUrl);
  return senderUrl.startsWith(ownOrigin) && tabUrl.startsWith(ownOrigin);
}

function broadcastTabContextChanged(payload) {
  try {
    const maybePromise = chrome.runtime.sendMessage({
      type: EXTENSION_MESSAGES.TAB_CONTEXT_CHANGED,
      ...payload,
    });
    if (maybePromise && typeof maybePromise.catch === 'function') {
      maybePromise.catch(() => {
        // Side panel may be closed — safe to ignore.
      });
    }
  } catch {
    // No receiving extension view is currently open.
  }
}

// Track tab switching, reloads, and URL navigation persistently without in-memory globals.
if (chrome.tabs?.onActivated?.addListener) {
  chrome.tabs.onActivated.addListener((activeInfo) => {
    if (!Number.isInteger(activeInfo?.tabId)) return;
    if (chrome.tabs?.get) {
      chrome.tabs
        .get(activeInfo.tabId)
        .then((tab) => {
          if (tab?.status === 'complete' && /^https?:\/\//i.test(tab.url || '')) {
            autoInspectNewTab(tab.id, tab.url).catch(() => {});
          }
        })
        .catch(() => {});
    }
    broadcastTabContextChanged({
      changeKind: 'activated',
      tabId: activeInfo.tabId,
      windowId: activeInfo.windowId ?? null,
    });
  });
}

if (chrome.tabs?.onUpdated?.addListener) {
  chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (!Number.isInteger(tabId)) return;
    if (changeInfo.url || changeInfo.status === 'complete') {
      const nextUrl = changeInfo.url || tab?.url || '';
      if (changeInfo.url) {
        saveTabState(tabId, { url: nextUrl }).catch(() => {});
      }
      if (changeInfo.status === 'complete' && /^https?:\/\//i.test(nextUrl)) {
        autoInspectNewTab(tabId, nextUrl).catch(() => {});
        // Passive read-only submission confirmation check for tabs awaiting user Submit.
        findActiveTaskForTab(tabId)
          .then((task) => {
            if (!task || task.workflow !== TASK_WORKFLOWS.AUTO_APPLY) return;
            if (
              task.status === TASK_STATUSES.WAITING &&
              task.pauseReason === 'awaiting_user_submission'
            ) {
              checkSubmissionConfirmationOnTab({
                taskId: task.taskId,
                tabId,
                userId: task.userId,
              }, { syncBackend: true }).catch(() => {});
              return;
            }
            // Auto-resume when user finishes login/OTP/CAPTCHA navigation or reload.
            if (
              task.status === TASK_STATUSES.WAITING &&
              (task.stage === AGENT_STAGES.WAITING_FOR_LOGIN ||
                task.stage === AGENT_STAGES.WAITING_FOR_OTP ||
                task.stage === AGENT_STAGES.WAITING_FOR_CAPTCHA)
            ) {
              handlePersistentTaskWakeup({
                taskId: task.taskId,
                kind: 'blocker_watch',
                targetTabId: tabId,
              }).catch(() => {});
            }
          })
          .catch(() => {});
      }
      broadcastTabContextChanged({
        changeKind: changeInfo.url ? 'url_changed' : 'reloaded',
        tabId,
        windowId: tab?.windowId ?? null,
        url: nextUrl || undefined,
        status: changeInfo.status || undefined,
      });
    }
  });
}

if (chrome.tabs?.onCreated?.addListener) {
  chrome.tabs.onCreated.addListener((tab) => {
    if (Number.isInteger(tab?.id) && Number.isInteger(tab?.openerTabId)) {
      linkOpenerTabContext(tab.id, tab.openerTabId).catch(() => {});
      // If opener belongs to an active Auto Apply task, associate the new child tab with it.
      findActiveTaskForTab(tab.openerTabId)
        .then((task) => {
          if (
            task &&
            task.workflow === TASK_WORKFLOWS.AUTO_APPLY &&
            (task.status === TASK_STATUSES.RUNNING || task.status === TASK_STATUSES.WAITING)
          ) {
            attachChildTabToTask(task.taskId, tab.id).catch(() => {});
          }
        })
        .catch(() => {});
    }
  });
}

if (chrome.tabs?.onRemoved?.addListener) {
  chrome.tabs.onRemoved.addListener((tabId) => {
    clearTabState(tabId).catch(() => {});
    clearJobContextForTab(tabId).catch(() => {});
    removeFillSession(tabId).catch(() => {});
    findActiveTaskForTab(tabId)
      .then((task) => {
        if (task && (task.status === TASK_STATUSES.RUNNING || task.status === TASK_STATUSES.WAITING)) {
          clearTaskRetryAlarm(task.taskId).catch(() => {});
          pauseTask(task.taskId, {
            reason: 'Application tab was closed. Click Open or Resume to continue this job.',
            syncBackend: true,
          }).catch(() => {});
        }
      })
      .catch(() => {});
    broadcastTabContextChanged({
      changeKind: 'removed',
      tabId,
    });
  });
}

if (chrome.windows?.onFocusChanged?.addListener) {
  chrome.windows.onFocusChanged.addListener((windowId) => {
    if (!Number.isInteger(windowId) || windowId < 0) return;
    broadcastTabContextChanged({
      changeKind: 'activated',
      tabId: null,
      windowId,
    });
  });
}

if (chrome.permissions?.onAdded?.addListener) {
  chrome.permissions.onAdded.addListener(() => {
    broadcastTabContextChanged({
      changeKind: 'permission_granted',
      tabId: null,
    });
  });
}

if (chrome.permissions?.onRemoved?.addListener) {
  chrome.permissions.onRemoved.addListener(() => {
    broadcastTabContextChanged({
      changeKind: 'permission_revoked',
      tabId: null,
    });
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === EXTENSION_MESSAGES.GOOGLE_SIGN_IN) {
    if (!isTrustedExtensionSender(sender)) {
      sendResponse({
        ok: false,
        error: 'Google Sign-In request was rejected (untrusted extension context).',
      });
      return false;
    }

    startGoogleSignIn()
      .then((result) => {
        sendResponse(result);
      })
      .catch((error) => {
        const safeDetail = String(error?.message || '').trim();
        sendResponse({
          ok: false,
          error: safeDetail
            ? `Unexpected error during Google sign-in: ${safeDetail}`
            : 'An unexpected error occurred during Google sign-in.',
        });
      });
    return true;
  }

  // Content script reporting relevant DOM mutations for a monitored Auto Apply task
  // (newly appeared CTA, modal, form, or cleared login/OTP/CAPTCHA blocker).
  if (
    message?.type === EXTENSION_MESSAGES.AGENT_DOM_SIGNAL &&
    sender?.id === chrome.runtime.id &&
    Number.isInteger(sender?.tab?.id) &&
    message?.taskId
  ) {
    handlePersistentTaskWakeup({
      taskId: String(message.taskId),
      targetTabId: sender.tab.id,
    }).catch(() => {});
    sendResponse({ ok: true });
    return false;
  }

  // Content script notifying SPA navigation inside its own tab.
  if (
    message?.type === EXTENSION_MESSAGES.CONTENT_NAV_CHANGED &&
    sender?.id === chrome.runtime.id &&
    Number.isInteger(sender?.tab?.id)
  ) {
    const tabId = sender.tab.id;
    const url = typeof message.url === 'string' ? message.url : sender.tab.url || '';
    saveTabState(tabId, { url }).catch(() => {});
    broadcastTabContextChanged({
      changeKind: 'spa_nav',
      tabId,
      windowId: sender.tab.windowId ?? null,
      url: url || undefined,
    });
    sendResponse({ ok: true });
    return false;
  }

  // Content script reporting live detection/step transition for its OWN tab.
  // Saves per-tab state and triggers automatic multi-step continuation in the background
  // even when the user switched tabs or closed the side panel.
  if (
    message?.type === EXTENSION_MESSAGES.DETECTION_UPDATED &&
    sender?.id === chrome.runtime.id &&
    Number.isInteger(sender?.tab?.id)
  ) {
    const tabId = sender.tab.id;
    const tabUrl = typeof message.tabUrl === 'string' ? message.tabUrl : sender.tab.url || '';
    if (message.result?.ok) {
      saveTabState(tabId, {
        url: tabUrl,
        detection: message.result,
        ...(message.transitionDetected ? { fillResults: [], aiAnswers: [], lastSummary: null } : {}),
      }).catch(() => {});
      handleTabStepTransition({
        tabId,
        url: tabUrl,
        detection: message.result,
      }).catch(() => {});
    }
    return false;
  }

  if (!isTrustedExtensionSender(sender)) {
    return false;
  }

  if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_START) {
    const tabId = message?.tabId;
    if (!Number.isInteger(tabId) || tabId <= 0) {
      sendResponse({ ok: false, error: 'Valid tabId is required.' });
      return false;
    }
    getStoredSession()
      .then((session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401, error: 'Please sign in to continue.' });
          return null;
        }
        return runBackgroundFillCycle({
          tabId,
          userId,
          url: message.url || '',
          jobContext: message.jobContext || null,
          jobContextId: message.jobContextId || null,
          allowAiAnswers: Boolean(message.allowAiAnswers),
          isContinuation: Boolean(message.isContinuation),
        });
      })
      .then((res) => {
        if (res !== null) sendResponse(res);
      })
      .catch(() => sendResponse({ ok: false, error: 'Background fill session failed.' }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_GET) {
    getStoredSession()
      .then((session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        return getFillSession(message?.tabId, { expectedUrl: message?.url || '', userId });
      })
      .then((session) => sendResponse({ ok: true, session }))
      .catch(() => sendResponse({ ok: false, session: null }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_LIST) {
    getStoredSession()
      .then((session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        return listFillSessions({ userId });
      })
      .then((sessions) => sendResponse({ ok: true, sessions }))
      .catch(() => sendResponse({ ok: true, sessions: [] }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_STOP) {
    getStoredSession()
      .then((session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        return requestStopFillSession(message?.tabId, { userId });
      })
      .then((session) => sendResponse({ ok: true, session }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_UPDATE) {
    getStoredSession()
      .then((session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401 });
          return null;
        }
        return upsertFillSession(message?.tabId, { ...(message?.patch || {}), userId });
      })
      .then((session) => {
        if (session !== null) sendResponse({ ok: true, session });
      })
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_CLEAR) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401 });
          return;
        }
        const existing = await getFillSession(message?.tabId, { userId });
        if (existing) {
          await removeFillSession(message?.tabId);
        }
        sendResponse({ ok: true });
      })
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  // =========================================================================
  // Auto Apply Task Coordinator (MV3 Service Worker)
  // STRICT FEATURE ISOLATION:
  // - Manages ONLY `TASK_WORKFLOWS.AUTO_APPLY` tasks for the authenticated user.
  // - NEVER aggregates, pauses, or stops Fill Application or Auto Email sessions.
  // - Always respects live user AI consent preferences (`aiAnswersOptIn`).
  // =========================================================================
  if (message?.type === EXTENSION_MESSAGES.TASK_LIST) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401, error: 'Please sign in to continue.', tasks: [] });
          return;
        }
        const activeOnly = message?.activeOnly !== false;
        if (activeOnly) {
          // Prune stale completed/stopped/submitted entries from active Tasks list
          // (confirmed Applied Jobs history is stored separately and untouched).
          await removeInactiveTasks({ userId, workflow: TASK_WORKFLOWS.AUTO_APPLY });
        }
        const tasks = await listTasks({
          userId,
          workflow: TASK_WORKFLOWS.AUTO_APPLY,
          status: message.status || '',
          activeOnly,
        });
        sendResponse({ ok: true, tasks });
      })
      .catch(() => sendResponse({ ok: true, tasks: [] }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_START_ASSISTED) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401, error: 'Please sign in to continue.' });
          return;
        }
        const targetTabId = Number.isInteger(message.tabId) ? message.tabId : null;
        if (!targetTabId && !message.job?.url) {
          sendResponse({ ok: false, error: 'Open a job page tab first.' });
          return;
        }
        const [profileRes, resumeRes, prefs] = await Promise.all([
          message.profile ? Promise.resolve({ ok: true, data: { profile: message.profile } }) : fetchProfile(),
          message.resume ? Promise.resolve({ ok: true, data: { resume: message.resume } }) : fetchCurrentResume(),
          getPreferences({ userId }),
        ]);
        if (profileRes?.status === 401 || resumeRes?.status === 401) {
          sendResponse({ ok: false, status: 401, error: 'Your session expired. Please sign in again.' });
          return;
        }
        const effectiveAllowAi = Boolean(message.allowAiAnswers) && canAutoFillAiAnswers(prefs);
        const taskId = message.taskId || `assisted_${targetTabId || 'tab'}_${Date.now()}`;
        sendResponse({ ok: true, taskId, started: true });
        runAutonomousApplication({
          userId,
          taskId,
          mode: AUTO_APPLY_MODES.ASSISTED,
          existingTabId: targetTabId,
          job: message.job || {},
          profile: profileRes?.ok ? profileRes.data?.profile || null : null,
          resume: resumeRes?.ok ? resumeRes.data?.resume || null : null,
          allowAiAnswers: effectiveAllowAi,
          syncBackend: true,
        }).catch(() => {});
      })
      .catch(() => sendResponse({ ok: false, error: 'Could not start Assisted Apply.' }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_START_AUTONOMOUS) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401, error: 'Please sign in to continue.' });
          return;
        }
        const portalIds = Array.isArray(message.selectedPortalIds) ? message.selectedPortalIds : [];
        if (portalIds.length === 0 && !message.job?.url && !Number.isInteger(message.listingTabId)) {
          sendResponse({ ok: false, error: 'Select at least one portal.' });
          return;
        }
        const [profileRes, resumeRes, prefs] = await Promise.all([
          message.profile ? Promise.resolve({ ok: true, data: { profile: message.profile } }) : fetchProfile(),
          message.resume ? Promise.resolve({ ok: true, data: { resume: message.resume } }) : fetchCurrentResume(),
          getPreferences({ userId }),
        ]);
        if (profileRes?.status === 401 || resumeRes?.status === 401) {
          sendResponse({ ok: false, status: 401, error: 'Your session expired. Please sign in again.' });
          return;
        }
        const profile = profileRes?.ok ? profileRes.data?.profile || null : null;
        const resume = resumeRes?.ok ? resumeRes.data?.resume || null : null;
        const effectiveAllowAi = Boolean(message.allowAiAnswers) && canAutoFillAiAnswers(prefs);

        // Multi-job start from an existing listing tab: extract ALL eligible cards and
        // launch independent per-job background tabs with controlled concurrency (max 3).
        if (Number.isInteger(message.listingTabId) && message.listingTabId > 0) {
          sendResponse({ ok: true, started: true, multiJob: true });
          runListingPageMultiJobApply({
            userId,
            listingTabId: message.listingTabId,
            listingUrl: message.listingUrl || '',
            applicationLimit: message.unlimited ? null : message.applicationLimit,
            unlimited: Boolean(message.unlimited),
            profile,
            resume,
            allowAiAnswers: effectiveAllowAi,
            syncBackend: true,
          }).catch(() => {});
          return;
        }

        if (message.job?.url && portalIds.length === 0) {
          const taskId = message.taskId || `auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          sendResponse({ ok: true, taskId, started: true });
          runAutonomousApplication({
            userId,
            taskId,
            mode: AUTO_APPLY_MODES.AUTONOMOUS,
            job: message.job,
            profile,
            resume,
            allowAiAnswers: effectiveAllowAi,
            syncBackend: true,
            removeCompletedOnSubmit: true,
          }).catch(() => {});
          return;
        }

        sendResponse({ ok: true, started: true });
        runMultiPortalAutonomousApply({
          userId,
          selectedPortalIds: portalIds,
          applicationLimit: message.unlimited ? null : message.applicationLimit,
          unlimited: Boolean(message.unlimited),
          profile,
          resume,
          allowAiAnswers: effectiveAllowAi,
          syncBackend: true,
        }).catch(() => {});
      })
      .catch(() => sendResponse({ ok: false, error: 'Could not start Autonomous Apply.' }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_PAUSE) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401, error: 'Please sign in to continue.' });
          return;
        }
        const existing = await getTask(message?.taskId, { userId });
        if (!existing || existing.workflow !== TASK_WORKFLOWS.AUTO_APPLY) {
          sendResponse({ ok: false, error: 'Auto Apply task not found.' });
          return;
        }
        const task = await pauseTask(message.taskId, {
          userId,
          reason: message?.reason || 'Paused by user.',
          syncBackend: true,
        });
        sendResponse({ ok: Boolean(task), task });
      })
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_STOP) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401, error: 'Please sign in to continue.' });
          return;
        }
        const existing = await getTask(message?.taskId, { userId });
        if (!existing || existing.workflow !== TASK_WORKFLOWS.AUTO_APPLY) {
          sendResponse({ ok: false, error: 'Auto Apply task not found.' });
          return;
        }
        const task = await stopTask(message.taskId, {
          userId,
          reason: message?.reason || 'Stopped by user.',
          syncBackend: true,
          removeOnStop: true,
        });
        // If stopping a coordinator/portal task, also stop its child tasks (same user, Auto Apply only).
        const children = await listTasks({ userId, workflow: TASK_WORKFLOWS.AUTO_APPLY });
        for (const child of children) {
          if (child.parentTaskId === message.taskId) {
            await stopTask(child.taskId, {
              userId,
              reason: 'Stopped with parent task.',
              syncBackend: true,
              removeOnStop: true,
            }).catch(() => {});
          }
        }
        sendResponse({ ok: Boolean(task), task });
      })
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_DELETE) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401, error: 'Please sign in to continue.' });
          return;
        }
        const existing = await getTask(message?.taskId, { userId });
        if (!existing || existing.workflow !== TASK_WORKFLOWS.AUTO_APPLY) {
          sendResponse({ ok: false, error: 'Auto Apply task not found.' });
          return;
        }
        // Cancel any live retries, MutationObservers, alarms, and tab overlays before removing.
        await stopTask(message.taskId, {
          userId,
          reason: 'Removed by user.',
          syncBackend: true,
          removeOnStop: true,
        });
        sendResponse({ ok: true });
      })
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_STOP_ALL) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401, error: 'Please sign in to continue.' });
          return;
        }
        // Strictly stop & remove ONLY this user's Auto Apply tasks — NEVER Fill Application, Auto Email, or Applied Jobs!
        const res = await stopAllTasks({
          userId,
          workflow: TASK_WORKFLOWS.AUTO_APPLY,
          syncBackend: true,
          removeOnStop: true,
        });
        sendResponse({ ok: true, stoppedCount: res.stoppedCount });
      })
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_RESUME) {
    const taskId = message?.taskId;
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401, error: 'Please sign in to continue.' });
          return;
        }
        const task = await getTask(taskId, { userId });
        if (!task || task.workflow !== TASK_WORKFLOWS.AUTO_APPLY) {
          sendResponse({ ok: false, error: 'Task not found.' });
          return;
        }
        clearTaskSignals(taskId);
        const [profileRes, resumeRes, prefs] = await Promise.all([
          fetchProfile(),
          fetchCurrentResume(),
          getPreferences({ userId }),
        ]);
        if (profileRes?.status === 401 || resumeRes?.status === 401) {
          sendResponse({ ok: false, status: 401, error: 'Your session expired. Please sign in again.' });
          return;
        }
        const profile = profileRes?.ok ? profileRes.data?.profile || null : null;
        const resume = resumeRes?.ok ? resumeRes.data?.resume || null : null;
        // NEVER hardcode allowAiAnswers: true! Respect BOTH the live user opt-in and task setting.
        const allowedAiNow = Boolean(task.allowAiAnswers) && canAutoFillAiAnswers(prefs);

        // Route multi-portal parent tasks back to runMultiPortalAutonomousApply (never single-job!).
        if (task.taskId.startsWith('auto_run_')) {
          sendResponse({ ok: true, resumed: true, taskId, kind: 'multi_portal' });
          runMultiPortalAutonomousApply({
            userId,
            selectedPortalIds: task.selectedPortalIds || [],
            applicationLimit: task.progress?.unlimited ? null : task.progress?.targetLimit,
            unlimited: Boolean(task.progress?.unlimited),
            profile,
            resume,
            allowAiAnswers: allowedAiNow,
            syncBackend: true,
            existingParentTask: task,
          }).catch(() => {});
          return;
        }

        // Route individual portal worker tasks back to runPortalAutonomousWorker!
        if (task.taskId.startsWith('portal_') && task.portalId) {
          const portals = await getAllPortals(userId);
          const portal = findPortalById(task.portalId, portals);
          if (!portal) {
            sendResponse({ ok: false, error: 'Portal configuration not found.' });
            return;
          }
          const { query, location } = deriveSearchFromProfile(profile, resume);
          const seenJobUrls = new Set(task.recovery?.processedJobUrls || []);
          sendResponse({ ok: true, resumed: true, taskId, kind: 'portal_worker' });
          runPortalAutonomousWorker({
            parentTaskId: task.parentTaskId || task.taskId,
            portal,
            userId,
            query,
            location,
            applicationLimit: task.progress?.unlimited ? null : task.progress?.targetLimit,
            unlimited: Boolean(task.progress?.unlimited),
            profile,
            resume,
            allowAiAnswers: allowedAiNow,
            seenJobUrls,
            sessionStartMs: Date.parse(task.createdAt || '') || Date.now(),
            syncBackend: true,
            existingPortalTask: task,
          }).catch(() => {});
          return;
        }

        sendResponse({ ok: true, resumed: true, taskId, kind: 'single_job' });
        runAutonomousApplication({
          userId,
          taskId: task.taskId,
          parentTaskId: task.parentTaskId || null,
          mode: task.mode || AUTO_APPLY_MODES.AUTONOMOUS,
          portalId: task.portalId || '',
          portalName: task.portalName || '',
          existingTabId: task.tabId,
          existingSession: {
            id: task.taskId,
            taskId: task.taskId,
            userId,
            tabId: task.tabId,
            mode: task.mode || AUTO_APPLY_MODES.AUTONOMOUS,
            portalId: task.portalId || '',
            portalName: task.portalName || '',
            job: task.jobContext || {},
            currentUrl: task.recovery?.lastUrl || task.jobContext?.url || '',
            stepCount: task.progress?.stepsCompleted || 0,
            entryHops: task.recovery?.entryHops || 0,
            filledTotal: task.progress?.filledCount || 0,
            clickedNextFingerprints: task.recovery?.clickedNextFingerprints || [],
            actionSignatures: task.recovery?.actionSignatures || [],
            childTabIds: task.recovery?.childTabIds || [],
            ctaRetry: task.recovery?.ctaRetry || null,
            completedSteps: [],
            filledValues: [],
            aiDecisions: task.aiDecisions || [],
            manualItems: task.manualItems || [],
          },
          profile,
          resume,
          allowAiAnswers: allowedAiNow,
          syncBackend: true,
        }).catch(() => {});
      })
      .catch(() => sendResponse({ ok: false, error: 'Could not resume task.' }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_CHECK_SUBMISSION) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401, confirmed: false });
          return;
        }
        const existing = await getTask(message?.taskId, { userId });
        if (!existing || existing.workflow !== TASK_WORKFLOWS.AUTO_APPLY) {
          sendResponse({ ok: false, confirmed: false });
          return;
        }
        const res = await checkSubmissionConfirmationOnTab(
          { taskId: existing.taskId, tabId: message?.tabId ?? existing.tabId, userId },
          { syncBackend: true }
        );
        sendResponse(res);
      })
      .catch(() => sendResponse({ ok: false, confirmed: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_REGISTER || message?.type === EXTENSION_MESSAGES.TASK_UPDATE) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401 });
          return;
        }
        const task = await upsertTask(
          { ...(message?.task || {}), userId },
          { syncBackend: Boolean(message?.syncBackend) }
        );
        sendResponse({ ok: Boolean(task), task });
      })
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.PING) {
    sendResponse({ ok: true, source: 'background' });
    return false;
  }

  if (message?.type === EXTENSION_MESSAGES.GMAIL_STATUS) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        const serverStatus = await fetchGmailServerStatus();
        if (serverStatus?.ok) {
          sendResponse({
            ok: true,
            connected: Boolean(serverStatus.data?.connected),
            scope: serverStatus.data?.scope || null,
            connectedAt: serverStatus.data?.connectedAt || null,
            needsReconnect: Boolean(serverStatus.data?.needsReconnect),
            mode: 'server',
          });
          return;
        }
        // Fallback strictly when backend endpoint is not yet deployed (404).
        if (serverStatus?.status === 404) {
          sendResponse({ ok: true, ...getGmailTokenStatus(userId), mode: 'local' });
          return;
        }
        sendResponse({ ok: true, ...getGmailTokenStatus(userId), mode: 'local' });
      })
      .catch(() => sendResponse({ ok: true, connected: false, expiresAt: null, scope: null }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.GMAIL_CONNECT) {
    if (!isTrustedExtensionSender(sender)) {
      sendResponse({ ok: false, error: 'Gmail authorization request was rejected.' });
      return false;
    }

    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        // Prefer persistent one-time server-side connection (Authorization Code + PKCE).
        const serverStatus = await fetchGmailServerStatus();
        if (serverStatus?.ok) {
          if (serverStatus.data?.connected && !message?.forceConsent) {
            sendResponse({
              ok: true,
              connected: true,
              scope: serverStatus.data.scope,
              connectedAt: serverStatus.data.connectedAt,
              reused: true,
              mode: 'server',
            });
            return;
          }
          const pkceRes = await connectGmailWithPkce();
          if (pkceRes.ok) {
            sendResponse(pkceRes);
            return;
          }
          // Fall back to local cache ONLY if server connect route is missing (404)
          if (pkceRes.status !== 404) {
            sendResponse({
              ok: false,
              code: pkceRes.code,
              error: pkceRes.error,
            });
            return;
          }
        }

        const result = await requestGmailSendToken({
          userId,
          forceConsent: Boolean(message?.forceConsent),
          allowInteractive: message?.allowInteractive !== false,
        });
        if (!result.ok) {
          sendResponse({
            ok: false,
            code: result.code,
            needsReauth: Boolean(result.needsReauth),
            error: result.error,
          });
          return;
        }
        // Return non-secret connection metadata only; raw token stays in service worker memory.
        sendResponse({
          ok: true,
          connected: true,
          scope: result.scope,
          expiresAt: result.expiresAt,
          reused: Boolean(result.reused),
          source: result.source,
          mode: 'local',
        });
      })
      .catch(() =>
        sendResponse({
          ok: false,
          error: 'An unexpected error occurred during Gmail authorization.',
        })
      );
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.GMAIL_DISCONNECT) {
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        await disconnectGmailServerAccount().catch(() => {});
        return disconnectGmailSendToken(userId);
      })
      .then((res) => sendResponse(res))
      .catch(() => {
        invalidateGmailToken();
        sendResponse({ ok: true, connected: false });
      });
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.AUTO_EMAIL_STATUS) {
    getStoredSession()
      .then((session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        const active = userId ? activeEmailBatches.get(userId) || null : null;
        sendResponse({ ok: true, sending: Boolean(active), sendProgress: active?.progress || null });
      })
      .catch(() => sendResponse({ ok: true, sending: false, sendProgress: null }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.GMAIL_SEND_BATCH) {
    // Independent Auto Email background batch runner — survives side-panel closing.
    // Runs strictly AFTER explicit user click on "Send Email" / "Send All Emails (N)".
    // Completely isolated from Fill Application and Auto Apply task registries.
    if (!isTrustedExtensionSender(sender)) {
      sendResponse({ ok: false, error: 'Email batch request was rejected.' });
      return false;
    }
    const targetIds = Array.isArray(message?.targetIds) ? message.targetIds : [];
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';
        if (!userId) {
          sendResponse({ ok: false, status: 401, error: 'Please sign in to continue.' });
          return;
        }
        const saved = await loadAutoEmailState(userId);
        const startQueue =
          Array.isArray(message?.queue) && message.queue.length > 0
            ? message.queue
            : saved?.queue || [];
        const sentKeyHistory = Array.isArray(message?.sentKeyHistory)
          ? message.sentKeyHistory
          : saved?.sentKeyHistory || [];
        const startBatchSentCount =
          Number.isInteger(message?.batchSentCount)
            ? message.batchSentCount
            : saved?.batchSentCount || 0;

        if (!targetIds.length || !startQueue.length) {
          sendResponse({ ok: false, error: 'No pending emails to send.' });
          return;
        }
        if (activeEmailBatches.has(userId)) {
          sendResponse({
            ok: false,
            status: 409,
            code: 'BATCH_ALREADY_RUNNING',
            error: 'A bulk email batch is already running.',
          });
          return;
        }

        const broadcastEmailUpdate = (payload) => {
          try {
            const p = chrome.runtime.sendMessage({
              type: EXTENSION_MESSAGES.AUTO_EMAIL_UPDATED,
              userId,
              ...payload,
            });
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch {
            // Side panel may be closed — state is safely persisted!
          }
        };

        // Acknowledge immediately so closing the side panel never aborts the batch!
        activeEmailBatches.set(userId, { progress: { current: 1, total: targetIds.length, email: '', id: '' } });
        sendResponse({ ok: true, accepted: true, total: targetIds.length });

        try {
        const serverStatus = await fetchGmailServerStatus();
        const sendOneItem = async (item) => {
          if (serverStatus?.ok) {
            if (!serverStatus.data?.connected) {
              return {
                ok: false,
                status: 403,
                code: serverStatus.data?.needsReconnect ? 'GMAIL_RECONNECT_REQUIRED' : 'GMAIL_NOT_CONNECTED',
                needsReauth: true,
                error: 'Gmail is not connected yet. Click Connect Gmail once before sending.',
              };
            }
            return sendGmailEmail({
              recipientEmail: item.recipientEmail,
              subject: item.subject,
              body: item.body,
              attachResume: Boolean(item.attachResume),
              idempotencyKey: item.idempotencyKey,
            });
          }
          const tokenRes = await requestGmailSendToken({ userId, allowInteractive: false });
          if (!tokenRes.ok || !tokenRes.accessToken) {
            return {
              ok: false,
              status: 403,
              code: tokenRes.code || 'GMAIL_AUTH_FAILED',
              needsReauth: Boolean(tokenRes.needsReauth),
              error: tokenRes.error || 'Gmail authorization was not completed.',
            };
          }
          return sendGmailEmail({
            recipientEmail: item.recipientEmail,
            subject: item.subject,
            body: item.body,
            gmailAccessToken: tokenRes.accessToken,
            attachResume: Boolean(item.attachResume),
            idempotencyKey: item.idempotencyKey,
          });
        };

        let persistChain = Promise.resolve();
        const queuePersistState = (patchFn) => {
          persistChain = persistChain
            .then(async () => {
              const latest = await loadAutoEmailState(userId);
              const nextState = patchFn(latest || saved || {});
              await saveAutoEmailState(userId, nextState);
              return nextState;
            })
            .catch(() => null);
          return persistChain;
        };

        const result = await executeQueueSendBatch({
          queue: startQueue,
          targetIds,
          sentKeyHistory,
          delayMs: targetIds.length <= 2 ? 0 : AUTO_EMAIL_SEND_DELAY_MS,
          maxRateLimitRetries: EMAIL_BULK_DEFAULTS.maxRateLimitRetries,
          baseBackoffMs: EMAIL_BULK_DEFAULTS.baseBackoffMs,
          maxBackoffMs: EMAIL_BULK_DEFAULTS.maxBackoffMs,
          jitterRatio: EMAIL_BULK_DEFAULTS.jitterRatio,
          verifyBeforeRetry: async (keys) => {
            const vRes = await verifyGmailSendStatuses(keys);
            return vRes?.ok ? vRes.data : null;
          },
          sendOne: sendOneItem,
          onProgress: (progress) => {
            activeEmailBatches.set(userId, { progress });
            broadcastEmailUpdate({ sending: true, sendProgress: progress });
          },
          onItemUpdate: (nextQueue) => {
            // Re-read latest persisted draft fields before writing so concurrent user typing
            // during a background send batch is never clobbered.
            const liveSentKeys = nextQueue
              .filter((i) => i.status === EMAIL_QUEUE_STATUS.SENT && i.idempotencyKey)
              .map((i) => i.idempotencyKey);
            const mergedKeys = Array.from(new Set([...sentKeyHistory, ...liveSentKeys])).slice(-250);
            queuePersistState((latest) => ({
              ...latest,
              queue: nextQueue,
              batchSentCount: Math.max(startBatchSentCount, liveSentKeys.length),
              sentKeyHistory: mergedKeys,
              lastBatchSuccess: null,
            }));
            broadcastEmailUpdate({ sending: true, queue: nextQueue, sentKeyHistory: mergedKeys });
          },
        });

        const remPart = partitionEmailQueue(result.queue);
        const allSentInQueue = result.queue.filter((i) => i.status === EMAIL_QUEUE_STATUS.SENT);
        const updatedKeyHistory = Array.from(
          new Set([
            ...sentKeyHistory,
            ...result.newlySentKeys,
            ...allSentInQueue.map((i) => i.idempotencyKey).filter(Boolean),
          ])
        ).slice(-250);
        const updatedSentCount = Math.max(
          allSentInQueue.length,
          startBatchSentCount + result.newlySentIds.length
        );
        const remainingIncomplete =
          remPart.pending.length +
          remPart.ready.length +
          remPart.generating.length +
          remPart.sending.length +
          remPart.aiFailed.length +
          remPart.failed.length +
          remPart.uncertain.length;
        const allDone = remainingIncomplete === 0 && updatedSentCount > 0;
        const successPayload = allDone ? { count: updatedSentCount, sentAt: Date.now() } : null;

        // Preserve confirmed Sent recipients with messageId inside partial/incomplete batches
        // so users can inspect every recipient status across close/reopen/restart and retry failed only.
        const nextState = {
          queue: allDone ? [] : result.queue,
          batchSentCount: allDone ? 0 : updatedSentCount,
          sentKeyHistory: updatedKeyHistory,
          lastBatchSuccess: successPayload,
        };
        await queuePersistState((latest) => ({
          ...latest,
          ...nextState,
        }));
        broadcastEmailUpdate({
          sending: false,
          sendProgress: null,
          queue: nextState.queue,
          batchSentCount: nextState.batchSentCount,
          sentKeyHistory: updatedKeyHistory,
          lastBatchSuccess: successPayload,
          unauthorizedHit: result.unauthorizedHit,
          unauthorizedError: result.unauthorizedError,
          gmailAuthFailed: result.gmailAuthFailed,
          gmailAuthError: result.gmailAuthError,
          rateLimited: result.rateLimited,
          rateLimitError: result.rateLimitError,
          remainingFailedCount: remPart.failed.length + remPart.aiFailed.length,
          remainingUncertainCount: remPart.uncertain.length,
        });
        } finally {
          activeEmailBatches.delete(userId);
        }
      })
      .catch(() => sendResponse({ ok: false, error: 'Could not start email send batch.' }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.AUTO_EMAIL_VERIFY_UNCERTAIN) {
    if (!isTrustedExtensionSender(sender)) {
      sendResponse({ ok: false, error: 'Verification request was rejected.' });
      return false;
    }
    const keys = Array.isArray(message?.idempotencyKeys) ? message.idempotencyKeys : [];
    verifyGmailSendStatuses(keys)
      .then((res) => sendResponse(res))
      .catch(() => sendResponse({ ok: false, error: 'Unable to verify delivery status right now.' }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.GMAIL_SEND_EMAIL) {
    if (!isTrustedExtensionSender(sender)) {
      sendResponse({ ok: false, error: 'Email send request was rejected.' });
      return false;
    }

    const payload = message?.payload || {};
    getStoredSession()
      .then(async (session) => {
        const userId = session?.user?.id || session?.user?._id || '';

        // 1. Check persistent server-side Gmail connection first (zero OAuth popups!).
        const serverStatus = await fetchGmailServerStatus();
        if (serverStatus?.ok) {
          if (!serverStatus.data?.connected) {
            sendResponse({
              ok: false,
              status: 403,
              code: serverStatus.data?.needsReconnect
                ? 'GMAIL_RECONNECT_REQUIRED'
                : 'GMAIL_NOT_CONNECTED',
              needsReauth: true,
              error: serverStatus.data?.needsReconnect
                ? 'Gmail authorization expired or was revoked. Click Connect Gmail to reconnect.'
                : 'Gmail is not connected yet. Click Connect Gmail once before sending.',
            });
            return;
          }

          const serverSendRes = await sendGmailEmail({
            recipientEmail: payload.recipientEmail,
            subject: payload.subject,
            body: payload.body,
            attachResume: Boolean(payload.attachResume),
            idempotencyKey: payload.idempotencyKey,
          });
          sendResponse(serverSendRes);
          return;
        }

        // 2. Fallback when server Gmail connection routes are not yet deployed (404).
        const tokenRes = await requestGmailSendToken({
          userId,
          allowInteractive: message?.allowInteractive !== false,
        });
        if (!tokenRes.ok || !tokenRes.accessToken) {
          sendResponse({
            ok: false,
            status: 403,
            code: tokenRes.code || 'GMAIL_AUTH_FAILED',
            needsReauth: Boolean(tokenRes.needsReauth),
            error: tokenRes.error || 'Gmail authorization was not completed.',
          });
          return;
        }

        let sendRes = await sendGmailEmail({
          recipientEmail: payload.recipientEmail,
          subject: payload.subject,
          body: payload.body,
          gmailAccessToken: tokenRes.accessToken,
          attachResume: Boolean(payload.attachResume),
          idempotencyKey: payload.idempotencyKey,
        });

        // If Gmail reported HTTP 401 (expired token rejected before delivery),
        // invalidate cache and attempt ONE silent renewal before returning error.
        if (!sendRes.ok && sendRes.code === 'GMAIL_TOKEN_EXPIRED') {
          invalidateGmailToken(userId);
          const renewed = await requestGmailSendToken({
            userId,
            skipCache: true,
            allowInteractive: false,
          });
          if (renewed.ok && renewed.accessToken) {
            sendRes = await sendGmailEmail({
              recipientEmail: payload.recipientEmail,
              subject: payload.subject,
              body: payload.body,
              gmailAccessToken: renewed.accessToken,
              attachResume: Boolean(payload.attachResume),
              idempotencyKey: payload.idempotencyKey,
            });
          } else {
            sendResponse({
              ok: false,
              status: 403,
              code: 'GMAIL_AUTH_FAILED',
              needsReauth: true,
              error: 'Gmail authorization expired. Click Connect Gmail to reconnect.',
            });
            return;
          }
        }

        if (!sendRes.ok && (sendRes.code === 'GMAIL_AUTH_FAILED' || sendRes.code === 'GMAIL_TOKEN_EXPIRED')) {
          invalidateGmailToken(userId);
        }

        sendResponse(sendRes);
      })
      .catch(() =>
        sendResponse({
          ok: false,
          status: 0,
          code: 'NETWORK_ERROR',
          error: 'Unable to reach Gmail right now. Check your Sent folder before retrying.',
        })
      );
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.SIDE_PANEL_OPEN) {
    openSidePanel({ windowId: message?.windowId ?? null })
      .then((res) => sendResponse(res))
      .catch(() => sendResponse({ ok: false, error: 'Unable to open side panel.' }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.SIGN_OUT) {
    invalidateGmailToken();
    invalidatePersonalLibraryCache();
    logoutCurrentSession()
      .then((result) => sendResponse(result))
      .catch(() =>
        sendResponse({
          ok: false,
          error: 'Unable to complete sign-out.',
        })
      );
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.DETECTION_INJECT) {
    const tabId = message?.tabId;
    if (!Number.isInteger(tabId) || tabId <= 0) {
      sendResponse({ ok: false, error: 'Invalid active tab identifier.' });
      return false;
    }

    if (!chrome.scripting || typeof chrome.scripting.executeScript !== 'function') {
      const permissions = chrome.runtime.getManifest?.()?.permissions || [];
      const hasScriptingPermission = permissions.includes('scripting');
      sendResponse({
        ok: false,
        code: 'SCRIPTING_UNAVAILABLE',
        error: hasScriptingPermission
          ? 'Chrome scripting API is unavailable in the service worker. Remove and reload Autofy at chrome://extensions.'
          : 'The "scripting" permission is not active yet. Click Reload (↻) on Autofy at chrome://extensions.',
      });
      return false;
    }

    chrome.scripting
      .executeScript({
        target: { tabId },
        files: ['content/contentScript.js'],
      })
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        const classified = classifyTabAccessError(error?.message || '');
        sendResponse({
          ok: false,
          code: classified.code,
          error: classified.message,
        });
      });
    return true;
  }

  return false;
});

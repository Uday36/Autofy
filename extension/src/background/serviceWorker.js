import { APP_NAME, EXTENSION_MESSAGES } from '../../../shared/constants.js';
import {
  disconnectGmailServerAccount,
  fetchGmailServerStatus,
  logoutCurrentSession,
  sendGmailEmail,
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
import { runMultiPortalAutonomousApply } from '../services/autonomousApplyRunner.js';
import {
  findActiveTaskForTab,
  listTasks,
  pauseTask,
  recoverInterruptedTasks,
  stopAllTasks,
  stopTask,
  upsertTask,
} from '../services/taskRegistry.js';
import {
  fetchCurrentResume,
  fetchProfile,
} from '../services/api.js';
import {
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
  return sender?.id === chrome.runtime.id && !sender?.tab;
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
            if (
              task &&
              task.workflow === TASK_WORKFLOWS.AUTO_APPLY &&
              task.status === TASK_STATUSES.WAITING &&
              task.pauseReason === 'awaiting_user_submission'
            ) {
              checkSubmissionConfirmationOnTab({
                taskId: task.taskId,
                tabId,
                userId: task.userId,
              }, { syncBackend: true }).catch(() => {});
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
          pauseTask(task.taskId, {
            reason: 'Tab was closed. Open the job link again to resume.',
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
    runBackgroundFillCycle({
      tabId,
      userId: message.userId || '',
      url: message.url || '',
      jobContext: message.jobContext || null,
      jobContextId: message.jobContextId || null,
      allowAiAnswers: Boolean(message.allowAiAnswers),
      isContinuation: Boolean(message.isContinuation),
    })
      .then((res) => sendResponse(res))
      .catch(() => sendResponse({ ok: false, error: 'Background fill session failed.' }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_GET) {
    getFillSession(message?.tabId, { expectedUrl: message?.url || '' })
      .then((session) => sendResponse({ ok: true, session }))
      .catch(() => sendResponse({ ok: false, session: null }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_LIST) {
    listFillSessions()
      .then((sessions) => sendResponse({ ok: true, sessions }))
      .catch(() => sendResponse({ ok: true, sessions: [] }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_STOP) {
    requestStopFillSession(message?.tabId)
      .then((session) => sendResponse({ ok: true, session }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_UPDATE) {
    upsertFillSession(message?.tabId, message?.patch || {})
      .then((session) => sendResponse({ ok: true, session }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_CLEAR) {
    removeFillSession(message?.tabId)
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  // =========================================================================
  // Application-Wide Multitasking Task Coordinator (MV3 Service Worker)
  // Tasks survive tab switches and side-panel closing.
  // =========================================================================
  if (message?.type === EXTENSION_MESSAGES.TASK_LIST) {
    getStoredSession()
      .then(async (session) => {
        const userId = message.userId || session?.user?.id || session?.user?._id || '';
        const [tasks, fillSessions] = await Promise.all([
          listTasks({ userId, workflow: message.workflow || '', status: message.status || '' }),
          listFillSessions(),
        ]);
        // Surface live Fill Application sessions read-only alongside task registry items
        // without touching FillScreen.jsx!
        const existingTabIds = new Set(
          tasks.filter((t) => t.workflow === TASK_WORKFLOWS.FILL_APPLICATION && t.tabId).map((t) => t.tabId)
        );
        const mappedFills = fillSessions
          .filter((fs) => !existingTabIds.has(fs.tabId))
          .map((fs) => ({
            taskId: fs.sessionId || `fill_${fs.tabId}`,
            userId: fs.userId || userId,
            tabId: fs.tabId,
            workflow: TASK_WORKFLOWS.FILL_APPLICATION,
            mode: '',
            portalName: (() => {
              try { return new URL(fs.url).hostname.replace(/^www\./i, ''); } catch { return ''; }
            })(),
            status:
              fs.lifecycleState === 'filling' || fs.lifecycleState === 'continuing' || fs.lifecycleState === 'detecting_next'
                ? TASK_STATUSES.RUNNING
                : fs.lifecycleState === 'waiting_user_input' || fs.lifecycleState === 'waiting_transition'
                  ? TASK_STATUSES.WAITING
                  : fs.lifecycleState === 'completed'
                    ? TASK_STATUSES.COMPLETED
                    : fs.lifecycleState === 'failed'
                      ? TASK_STATUSES.FAILED
                      : TASK_STATUSES.PAUSED,
            stage: fs.lifecycleState || 'ready_to_fill',
            message: fs.error || (fs.stepCount > 0 ? `Step ${fs.stepCount} processed` : 'Fill Application active'),
            jobContext: {
              title: fs.jobContext?.jobTitle || fs.detection?.jobTitle || '',
              company: fs.jobContext?.companyName || fs.detection?.companyName || '',
              url: fs.url || '',
            },
            progress: {
              current: fs.stepCount || 0,
              total: Math.max(fs.stepCount || 0, 1),
              filledCount: (fs.fillResults || []).filter((r) => r?.verified && r?.outcome === 'filled').length,
              stepsCompleted: fs.stepCount || 0,
            },
            updatedAt: fs.updatedAt,
            updatedAtMs: fs.updatedAtMs || Date.parse(fs.updatedAt || 0),
          }));
        const combined = [...tasks, ...mappedFills].sort(
          (a, b) => Number(b.updatedAtMs || Date.parse(b.updatedAt || 0)) - Number(a.updatedAtMs || Date.parse(a.updatedAt || 0))
        );
        sendResponse({ ok: true, tasks: combined });
      })
      .catch(() => sendResponse({ ok: true, tasks: [] }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_START_ASSISTED) {
    getStoredSession()
      .then(async (session) => {
        const userId = message.userId || session?.user?.id || session?.user?._id || '';
        const targetTabId = Number.isInteger(message.tabId) ? message.tabId : null;
        if (!targetTabId && !message.job?.url) {
          sendResponse({ ok: false, error: 'Open a job page tab first.' });
          return;
        }
        const [profileRes, resumeRes] = await Promise.all([
          message.profile ? Promise.resolve({ ok: true, data: { profile: message.profile } }) : fetchProfile(),
          message.resume ? Promise.resolve({ ok: true, data: { resume: message.resume } }) : fetchCurrentResume(),
        ]);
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
          allowAiAnswers: Boolean(message.allowAiAnswers),
          syncBackend: true,
        }).catch(() => {});
      })
      .catch(() => sendResponse({ ok: false, error: 'Could not start Assisted Apply.' }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_START_AUTONOMOUS) {
    getStoredSession()
      .then(async (session) => {
        const userId = message.userId || session?.user?.id || session?.user?._id || '';
        const portalIds = Array.isArray(message.selectedPortalIds) ? message.selectedPortalIds : [];
        if (portalIds.length === 0 && !message.job?.url) {
          sendResponse({ ok: false, error: 'Select at least one portal.' });
          return;
        }
        const [profileRes, resumeRes] = await Promise.all([
          message.profile ? Promise.resolve({ ok: true, data: { profile: message.profile } }) : fetchProfile(),
          message.resume ? Promise.resolve({ ok: true, data: { resume: message.resume } }) : fetchCurrentResume(),
        ]);
        const profile = profileRes?.ok ? profileRes.data?.profile || null : null;
        const resume = resumeRes?.ok ? resumeRes.data?.resume || null : null;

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
            allowAiAnswers: Boolean(message.allowAiAnswers),
            syncBackend: true,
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
          allowAiAnswers: Boolean(message.allowAiAnswers),
          syncBackend: true,
        }).catch(() => {});
      })
      .catch(() => sendResponse({ ok: false, error: 'Could not start Autonomous Apply.' }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_PAUSE) {
    pauseTask(message?.taskId, {
      reason: message?.reason || 'Paused by user.',
      syncBackend: true,
    })
      .then((task) => sendResponse({ ok: Boolean(task), task }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_STOP) {
    const taskId = message?.taskId;
    if (typeof taskId === 'string' && taskId.startsWith('fs_')) {
      const tabNum = Number(taskId.split('_')[1]);
      if (Number.isInteger(tabNum) && tabNum > 0) {
        requestStopFillSession(tabNum)
          .then((session) => sendResponse({ ok: true, session }))
          .catch(() => sendResponse({ ok: false }));
        return true;
      }
    }
    stopTask(taskId, {
      reason: message?.reason || 'Stopped by user.',
      syncBackend: true,
    })
      .then((task) => sendResponse({ ok: Boolean(task), task }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_STOP_ALL) {
    Promise.all([
      stopAllTasks({ userId: message?.userId || '', syncBackend: true }),
      listFillSessions().then((sessions) =>
        Promise.all(
          sessions
            .filter((s) => ['filling', 'continuing', 'detecting_next', 'waiting_transition', 'waiting_user_input'].includes(s.lifecycleState))
            .map((s) => requestStopFillSession(s.tabId))
        )
      ),
    ])
      .then(([res]) => sendResponse({ ok: true, stoppedCount: res.stoppedCount }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_RESUME) {
    const taskId = message?.taskId;
    listTasks({ includeAllUsers: true })
      .then(async (tasks) => {
        const task = tasks.find((t) => t.taskId === taskId);
        if (!task) {
          sendResponse({ ok: false, error: 'Task not found.' });
          return;
        }
        const [profileRes, resumeRes] = await Promise.all([fetchProfile(), fetchCurrentResume()]);
        sendResponse({ ok: true, resumed: true, taskId });
        runAutonomousApplication({
          userId: task.userId,
          taskId: task.taskId,
          parentTaskId: task.parentTaskId || null,
          mode: task.mode || AUTO_APPLY_MODES.AUTONOMOUS,
          portalId: task.portalId || '',
          portalName: task.portalName || '',
          existingTabId: task.tabId,
          existingSession: {
            id: task.taskId,
            taskId: task.taskId,
            userId: task.userId,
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
            completedSteps: [],
            filledValues: [],
            aiDecisions: task.aiDecisions || [],
            manualItems: task.manualItems || [],
          },
          profile: profileRes?.ok ? profileRes.data?.profile || null : null,
          resume: resumeRes?.ok ? resumeRes.data?.resume || null : null,
          allowAiAnswers: true,
          syncBackend: true,
        }).catch(() => {});
      })
      .catch(() => sendResponse({ ok: false, error: 'Could not resume task.' }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_CHECK_SUBMISSION) {
    checkSubmissionConfirmationOnTab(
      { taskId: message?.taskId, tabId: message?.tabId, userId: message?.userId || '' },
      { syncBackend: true }
    )
      .then((res) => sendResponse(res))
      .catch(() => sendResponse({ ok: false, confirmed: false }));
    return true;
  }

  if (message?.type === EXTENSION_MESSAGES.TASK_REGISTER || message?.type === EXTENSION_MESSAGES.TASK_UPDATE) {
    upsertTask(message?.task || {}, { syncBackend: Boolean(message?.syncBackend) })
      .then((task) => sendResponse({ ok: Boolean(task), task }))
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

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

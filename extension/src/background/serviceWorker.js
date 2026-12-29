import { APP_NAME, EXTENSION_MESSAGES } from '../../../shared/constants.js';
import { logoutCurrentSession } from '../services/api.js';
import { configureTrustedStorageAccess } from '../services/authStorage.js';
import { startGoogleSignIn } from '../services/googleAuth.js';
import { requestGmailComposeToken } from '../services/gmailAuth.js';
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

function initializeServiceWorker() {
  configureTrustedStorageAccess();
  configureSidePanelBehavior();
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

  if (!isTrustedExtensionSender(sender)) {
    return false;
  }

  if (message?.type === EXTENSION_MESSAGES.PING) {
    sendResponse({ ok: true, source: 'background' });
    return false;
  }

  if (message?.type === EXTENSION_MESSAGES.GMAIL_CONNECT) {
    if (!isTrustedExtensionSender(sender)) {
      sendResponse({ ok: false, error: 'Gmail authorization request was rejected.' });
      return false;
    }

    requestGmailComposeToken()
      .then((result) => sendResponse(result))
      .catch(() =>
        sendResponse({
          ok: false,
          error: 'An unexpected error occurred during Gmail authorization.',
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

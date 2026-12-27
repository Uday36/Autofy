import { APP_NAME, EXTENSION_MESSAGES } from '../../../shared/constants.js';
import { logoutCurrentSession } from '../services/api.js';
import { configureTrustedStorageAccess } from '../services/authStorage.js';
import { startGoogleSignIn } from '../services/googleAuth.js';

configureTrustedStorageAccess();

chrome.runtime.onInstalled.addListener((details) => {
  configureTrustedStorageAccess();
  console.info(`[${APP_NAME}] Service worker installed (reason: ${details.reason}).`);
});

function isTrustedExtensionSender(sender) {
  return sender?.id === chrome.runtime.id && !sender?.tab;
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

  if (!isTrustedExtensionSender(sender)) {
    return false;
  }

  if (message?.type === EXTENSION_MESSAGES.PING) {
    sendResponse({ ok: true, source: 'background' });
    return false;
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
      .catch(() =>
        sendResponse({
          ok: false,
          error:
            'Unable to inspect this page. Chrome restricts scanning on certain pages (such as Chrome Web Store or internal pages).',
        })
      );
    return true;
  }

  return false;
});

import { EXTENSION_MESSAGES } from '../../../shared/constants.js';
import { selectAdapterForUrl } from './adapters/index.js';
import {
  createAutofillController,
  findElementByFieldId,
} from './autofill/autofillController.js';
import { highlightFieldElement } from './autofill/fieldFiller.js';
import { createFormObserver } from './engine/observerManager.js';
import { extractJobDetailsFromDocument } from './job/jobExtractor.js';
import { findNavigationControl } from './multipage/stepDetector.js';
import { waitForStepTransition } from './multipage/transitionWatcher.js';

/**
 * Autofy Content Script — Phase 6 Detection, Phase 7 User-Approved Autofill,
 * Phase 8 Multi-Page Step Tracking, and Phase 9 Read-Only JD Extraction.
 *
 * Strictly user-controlled:
 * - Detection and JD extraction are read-only.
 * - Autofill runs ONLY when the user explicitly approves a plan in the popup.
 * - Never fills passwords/OTPs/payment/ID/legal fields.
 * - Never clicks Next, Continue, Apply, Finish, or Submit buttons.
 */
(() => {
  const CONTENT_SCRIPT_MARKER = 'autofy-content-script-ready';
  if (globalThis[CONTENT_SCRIPT_MARKER]) {
    return;
  }
  globalThis[CONTENT_SCRIPT_MARKER] = true;

  let lastResult = null;
  let lastStepFingerprint = null;
  let observer = null;
  let navListenersBound = false;
  let transitionCancelRequested = false;

  const autofillController = createAutofillController({
    doc: globalThis.document,
    EventImpl: globalThis.Event,
  });

  const runScan = () => {
    const previousStepFingerprint = lastStepFingerprint;
    const url = globalThis.location?.href || '';
    const adapter = selectAdapterForUrl(url);
    const result = adapter.scan({
      doc: globalThis.document,
      win: globalThis.window,
      url,
    });
    lastResult = result;
    const nextFingerprint = result?.stepInfo?.stepFingerprint || null;
    const transitionDetected = Boolean(
      previousStepFingerprint && nextFingerprint && previousStepFingerprint !== nextFingerprint
    );
    lastStepFingerprint = nextFingerprint;

    return {
      result,
      transitionDetected,
      previousStepFingerprint,
    };
  };

  const notifyDetectionUpdate = () => {
    const { result, transitionDetected, previousStepFingerprint } = runScan();
    try {
      chrome.runtime?.sendMessage?.({
        type: EXTENSION_MESSAGES.DETECTION_UPDATED,
        result,
        transitionDetected,
        previousStepFingerprint,
      });
    } catch {
      // Popup may be closed; results stay cached in lastResult for Refresh.
    }
  };

  let navTimer = null;
  const handleNavigationEvent = () => {
    if (navTimer !== null) {
      clearTimeout(navTimer);
    }
    navTimer = setTimeout(() => {
      navTimer = null;
      notifyDetectionUpdate();
    }, 300);
  };

  // Watch document.body so SPA wizards that replace the entire <form> node are detected.
  const getObserverRoot = () => {
    return globalThis.document?.body || globalThis.document?.documentElement;
  };

  const startWatching = () => {
    if (!observer) {
      observer = createFormObserver({
        onDetect: notifyDetectionUpdate,
        debounceMs: 250,
      });
    }
    const root = getObserverRoot();
    if (root) {
      observer.start(root);
    }

    if (!navListenersBound) {
      globalThis.addEventListener?.('popstate', handleNavigationEvent);
      globalThis.addEventListener?.('hashchange', handleNavigationEvent);
      navListenersBound = true;
    }
  };

  const stopWatching = () => {
    if (observer) {
      observer.stop();
    }
    if (navTimer !== null) {
      clearTimeout(navTimer);
      navTimer = null;
    }
    if (navListenersBound) {
      globalThis.removeEventListener?.('popstate', handleNavigationEvent);
      globalThis.removeEventListener?.('hashchange', handleNavigationEvent);
      navListenersBound = false;
    }
  };

  const handlePageUnload = () => {
    transitionCancelRequested = true;
    stopWatching();
    autofillController.requestStop();
  };

  globalThis.addEventListener?.('pagehide', handlePageUnload);
  globalThis.addEventListener?.('beforeunload', handlePageUnload);

  chrome.runtime?.onMessage?.addListener((message, sender, sendResponse) => {
    // Only accept commands from our own extension runtime.
    if (sender?.id !== chrome.runtime.id) {
      return false;
    }

    const type = message?.type;

    if (type === EXTENSION_MESSAGES.DETECTION_PING) {
      sendResponse({
        ok: true,
        observing: Boolean(observer?.isActive()),
        hasResult: Boolean(lastResult),
        filling: autofillController.isRunning(),
      });
      return false;
    }

    if (
      type === EXTENSION_MESSAGES.DETECTION_SCAN ||
      type === EXTENSION_MESSAGES.DETECTION_RESCAN
    ) {
      const { result, transitionDetected, previousStepFingerprint } = runScan();
      startWatching();
      sendResponse({
        ...result,
        observing: Boolean(observer?.isActive()),
        transitionDetected,
        previousStepFingerprint,
      });
      return false;
    }

    if (type === EXTENSION_MESSAGES.DETECTION_GET_RESULTS) {
      sendResponse({
        ok: true,
        result: lastResult,
        observing: Boolean(observer?.isActive()),
      });
      return false;
    }

    if (type === EXTENSION_MESSAGES.DETECTION_STOP) {
      transitionCancelRequested = true;
      stopWatching();
      sendResponse({
        ok: true,
        observing: false,
      });
      return false;
    }

    if (type === EXTENSION_MESSAGES.AUTOFILL_EXECUTE) {
      const items = Array.isArray(message?.items) ? message.items : [];
      autofillController
        .execute(items)
        .then((result) => sendResponse(result))
        .catch(() =>
          sendResponse({
            ok: false,
            error: 'An unexpected error occurred while filling form fields.',
          })
        );
      return true;
    }

    if (type === EXTENSION_MESSAGES.AUTOFILL_STOP) {
      transitionCancelRequested = true;
      autofillController.requestStop();
      sendResponse({ ok: true });
      return false;
    }

    if (type === EXTENSION_MESSAGES.AUTOFILL_FOCUS_FIELD) {
      const el = findElementByFieldId(message?.fieldId, globalThis.document);
      const focused = highlightFieldElement(el);
      sendResponse({ ok: focused });
      return false;
    }

    if (type === EXTENSION_MESSAGES.MULTIPAGE_FOCUS_CONTROL) {
      // Strictly scrolls to and highlights the control — NEVER clicks or submits it.
      const el = findNavigationControl(
        message?.controlType,
        globalThis.document,
        globalThis.window
      );
      const focused = highlightFieldElement(el);
      sendResponse({ ok: focused });
      return false;
    }

    if (type === EXTENSION_MESSAGES.MULTIPAGE_WAIT_TRANSITION) {
      transitionCancelRequested = false;
      const previousFingerprint = String(message?.previousFingerprint || lastStepFingerprint || '');
      const timeoutMs = Math.min(8000, Math.max(500, Number(message?.timeoutMs) || 3500));

      waitForStepTransition({
        getSnapshot: () => runScan().result,
        previousFingerprint,
        timeoutMs,
        isCancelled: () => transitionCancelRequested,
      })
        .then((transition) => {
          startWatching();
          sendResponse({
            ok: true,
            changed: transition.changed,
            timedOut: transition.timedOut,
            cancelled: transition.cancelled,
            result: transition.snapshot,
            observing: Boolean(observer?.isActive()),
          });
        })
        .catch(() =>
          sendResponse({
            ok: false,
            error: 'Unable to check for the next step on this page.',
          })
        );
      return true;
    }

    if (type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) {
      const extracted = extractJobDetailsFromDocument({
        doc: globalThis.document,
        url: globalThis.location?.href || '',
      });
      sendResponse(extracted);
      return false;
    }

    return false;
  });
})();

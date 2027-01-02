import { EXTENSION_MESSAGES } from '../../../shared/constants.js';
import { selectAdapterForUrl } from './adapters/index.js';
import {
  clickApplyEntryControl,
  clickAutonomousFinalSubmit,
  clickClassifiedCtaOnPage,
  clickSafeNextStepControl,
  detectPortalConnectionState,
  detectSubmissionConfirmation,
  discoverCtaForStrategy,
  discoverListingState,
  inspectAgentPageState,
  openJobCardOnPage,
  runPortalSearchOnPage,
  scrollAndDiscoverElements,
} from './agent/pageActions.js';
import { extractJobsFromPortalPage } from './discovery/portalExtractor.js';
import {
  createAutofillController,
  findElementByFieldId,
} from './autofill/autofillController.js';
import { createDynamicFieldMonitor } from './autofill/dynamicFieldMonitor.js';
import { attachAndVerifyFileOnInput } from './autofill/fileUploader.js';
import { highlightFieldElement } from './autofill/fieldFiller.js';
import { createFormObserver } from './engine/observerManager.js';
import { expandAndDiscoverFormSections } from './engine/scanner.js';
import {
  executeRepeatableSections,
  executeSkillsAutocomplete,
} from './repeatable/repeatableSectionEngine.js';
import {
  extractJobDetailsFromDocument,
  findPortalApplyControl,
} from './job/jobExtractor.js';
import { findNavigationControl } from './multipage/stepDetector.js';
import { waitForStepTransition } from './multipage/transitionWatcher.js';
import { createProgressOverlay } from './ui/progressOverlay.js';
import { createAgentTabProgressOverlay } from './ui/agentProgressOverlay.js';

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
  let lastKnownHref = globalThis.location?.href || '';
  let observer = null;
  let ctaMutationObserver = null;
  let ctaWatchTimer = null;
  let agentTabOverlay = null;
  let ctaWatchLastSignalAt = 0;
  let ctaWatchTaskId = '';
  let navListenersBound = false;
  let transitionCancelRequested = false;
  let repeatableStopRequested = false;

  const stopCtaWatch = () => {
    if (ctaMutationObserver) {
      try {
        ctaMutationObserver.disconnect();
      } catch {
        // Ignore disconnect failures.
      }
      ctaMutationObserver = null;
    }
    if (ctaWatchTimer !== null) {
      clearTimeout(ctaWatchTimer);
      ctaWatchTimer = null;
    }
    ctaWatchTaskId = '';
  };

  const emitDomSignal = (reason = 'mutation') => {
    if (!ctaWatchTaskId) return;
    const now = Date.now();
    if (now - ctaWatchLastSignalAt < 650) return;
    ctaWatchLastSignalAt = now;
    try {
      const p = chrome.runtime?.sendMessage?.({
        type: EXTENSION_MESSAGES.AGENT_DOM_SIGNAL,
        taskId: ctaWatchTaskId,
        reason,
        url: globalThis.location?.href || lastKnownHref,
      });
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Service worker may be waking up.
    }
  };

  const startCtaWatch = (taskId = '') => {
    if (!taskId || typeof globalThis.MutationObserver !== 'function') return false;
    stopCtaWatch();
    ctaWatchTaskId = String(taskId);
    const root = getObserverRoot();
    if (!root) return false;

    const relevantNodeRe = /^(?:BUTTON|A|FORM|INPUT|SELECT|TEXTAREA|DIALOG)$/;
    const isRelevantMutation = (mutation) => {
      if (mutation.type === 'attributes') {
        const attr = String(mutation.attributeName || '');
        return attr === 'disabled' || attr === 'aria-disabled' || attr === 'aria-busy' || attr === 'hidden' || attr === 'open';
      }
      for (const node of Array.from(mutation.addedNodes || [])) {
        if (!node || node.nodeType !== 1) continue;
        if (relevantNodeRe.test(node.tagName || '')) return true;
        if (node.getAttribute?.('role') === 'button' || node.getAttribute?.('role') === 'dialog') return true;
        if (node.querySelector?.('button, a[href], [role="button"], form, [role="dialog"], input[type="password"]')) return true;
      }
      return false;
    };

    try {
      ctaMutationObserver = new globalThis.MutationObserver((mutations) => {
        if (!ctaWatchTaskId) return;
        if (!mutations.some(isRelevantMutation)) return;
        if (ctaWatchTimer !== null) clearTimeout(ctaWatchTimer);
        ctaWatchTimer = setTimeout(() => {
          ctaWatchTimer = null;
          emitDomSignal('relevant_dom_mutation');
        }, 250);
      });
      ctaMutationObserver.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['disabled', 'aria-disabled', 'aria-busy', 'hidden', 'open'],
      });
      return true;
    } catch {
      ctaMutationObserver = null;
      return false;
    }
  };

  const emitAutofillProgress = (progress) => {
    try {
      const p = chrome.runtime?.sendMessage?.({
        type: EXTENSION_MESSAGES.AUTOFILL_PROGRESS,
        tabUrl: globalThis.location?.href || lastKnownHref,
        progress,
      });
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch {
      // Side panel may be closed; floating overlay stays synced on page.
    }
  };

  let autofillController = null;
  let dynamicMonitor = null;
  const progressOverlay = createProgressOverlay({
    doc: globalThis.document,
    onStop: () => {
      transitionCancelRequested = true;
      repeatableStopRequested = true;
      autofillController?.requestStop();
      dynamicMonitor?.stop({ byUser: true });
      emitAutofillProgress({ stage: 'stopped', stoppedEarly: true, monitoring: false });
    },
  });

  autofillController = createAutofillController({
    doc: globalThis.document,
    EventImpl: globalThis.Event,
    onProgress: (progress) => {
      progressOverlay.update(progress);
      emitAutofillProgress(progress);
    },
    onFieldVerified: (el) => {
      progressOverlay.flashField(el);
    },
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
    lastKnownHref = globalThis.location?.href || '';
    const { result, transitionDetected, previousStepFingerprint } = runScan();
    dynamicMonitor?.notifyDomChange();
    try {
      const p = chrome.runtime?.sendMessage?.({
        type: EXTENSION_MESSAGES.DETECTION_UPDATED,
        tabUrl: lastKnownHref,
        result,
        transitionDetected,
        previousStepFingerprint,
      });
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch {
      // Side panel may be closed; results stay cached in lastResult for Refresh.
    }
  };

  let navTimer = null;
  const handleNavigationEvent = () => {
    const currentHref = globalThis.location?.href || '';
    if (currentHref && currentHref !== lastKnownHref) {
      lastKnownHref = currentHref;
      try {
        const p = chrome.runtime?.sendMessage?.({
          type: EXTENSION_MESSAGES.CONTENT_NAV_CHANGED,
          url: currentHref,
        });
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      } catch {
        // Side panel / SW may be inactive.
      }
    }
    if (navTimer !== null) {
      clearTimeout(navTimer);
    }
    navTimer = setTimeout(() => {
      navTimer = null;
      notifyDetectionUpdate();
    }, 300);
  };

  const patchSpaHistoryOnce = () => {
    const HISTORY_MARKER = 'autofy-history-patched';
    const hist = globalThis.history;
    if (!hist || globalThis[HISTORY_MARKER]) {
      return;
    }
    globalThis[HISTORY_MARKER] = true;

    for (const method of ['pushState', 'replaceState']) {
      if (typeof hist[method] === 'function') {
        const original = hist[method];
        hist[method] = function patchedHistoryMethod(...args) {
          const ret = original.apply(this, args);
          handleNavigationEvent();
          return ret;
        };
      }
    }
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

    patchSpaHistoryOnce();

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
    stopCtaWatch();
    stopWatching();
    autofillController.requestStop();
    progressOverlay.hide();
    lastResult = null;
    lastStepFingerprint = null;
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
        monitoring: Boolean(dynamicMonitor?.isActive()),
        monitorStoppedByUser: Boolean(dynamicMonitor?.isStoppedByUser()),
        monitorRefillCount: dynamicMonitor?.getRefillCount?.() || 0,
        monitorDynamicFillCount: dynamicMonitor?.getDynamicFillCount?.() || 0,
      });
      return false;
    }

    if (type === EXTENSION_MESSAGES.DETECTION_STOP) {
      transitionCancelRequested = true;
      dynamicMonitor?.stop({ byUser: true });
      stopWatching();
      sendResponse({
        ok: true,
        observing: false,
        monitoring: false,
      });
      return false;
    }

    if (type === EXTENSION_MESSAGES.AUTOFILL_PREPARE_SCAN) {
      progressOverlay.update({ stage: 'scanning', total: lastResult?.fields?.length || 0 });
      emitAutofillProgress({ stage: 'scanning', total: lastResult?.fields?.length || 0 });
      expandAndDiscoverFormSections({
        doc: globalThis.document,
        win: globalThis.window,
      })
        .then((discoveryMeta) => {
          const { result, transitionDetected, previousStepFingerprint } = runScan();
          startWatching();
          const sectionHeading = result?.sectionsDetected?.[0] || '';
          const scanProgress = {
            stage: 'scanning',
            total: result?.fields?.length || 0,
            sectionHeading,
          };
          progressOverlay.update(scanProgress);
          emitAutofillProgress(scanProgress);
          sendResponse({
            ...result,
            observing: Boolean(observer?.isActive()),
            transitionDetected,
            previousStepFingerprint,
            discoveryMeta,
          });
        })
        .catch(() => {
          const { result } = runScan();
          sendResponse({
            ...result,
            observing: Boolean(observer?.isActive()),
          });
        });
      return true;
    }

    if (type === EXTENSION_MESSAGES.AUTOFILL_EXECUTE) {
      const items = Array.isArray(message?.items) ? message.items : [];
      const monitorContext = message?.monitorContext || null;
      if (!dynamicMonitor) {
        dynamicMonitor = createDynamicFieldMonitor({
          doc: globalThis.document,
          EventImpl: globalThis.Event,
          MutationObserverImpl: globalThis.MutationObserver,
          scanFn: () => runScan().result,
          onFieldRefilled: (el) => progressOverlay.flashField(el),
          onFieldAdded: (el) => progressOverlay.flashField(el),
          onStateChange: (state) => {
            emitAutofillProgress({
              stage: state.active ? 'monitoring' : state.stoppedByUser ? 'stopped' : 'idle',
              monitoring: state.active,
              monitorStoppedByUser: state.stoppedByUser,
              refillCount: state.refillCount,
              dynamicFillCount: state.dynamicFillCount,
            });
          },
        });
      }
      autofillController
        .execute(items)
        .then((result) => {
          if (result?.ok && !result.summary?.stoppedEarly) {
            dynamicMonitor.start({
              items,
              results: result.results || [],
              monitorContext,
            });
            startWatching();
            result.monitoring = true;
          } else {
            result.monitoring = Boolean(dynamicMonitor?.isActive());
          }
          sendResponse(result);
        })
        .catch(() => {
          progressOverlay.hide();
          sendResponse({
            ok: false,
            error: 'An unexpected error occurred while filling form fields.',
          });
        });
      return true;
    }

    if (type === EXTENSION_MESSAGES.AUTOFILL_UPLOAD_FILE) {
      const outcome = attachAndVerifyFileOnInput({
        fieldId: message?.fieldId,
        fileKind: message?.fileKind || 'resume',
        fileName: message?.fileName,
        mimeType: message?.mimeType || 'application/pdf',
        base64Data: message?.base64Data,
        doc: globalThis.document,
      });
      sendResponse(outcome);
      return false;
    }

    if (type === EXTENSION_MESSAGES.AUTOFILL_FILL_REPEATABLE) {
      repeatableStopRequested = false;
      const profile = message?.profile || null;
      executeRepeatableSections({
        doc: globalThis.document,
        win: globalThis.window,
        profile,
        EventImpl: globalThis.Event,
        shouldStop: () => repeatableStopRequested,
        onProgress: (rep) => {
          const msg = {
            stage: 'filling',
            total: rep.entryTotal || 1,
            currentIndex: rep.entryIndex || 1,
            currentLabel: rep.currentLabel || `Adding ${rep.sectionLabel || 'entries'}...`,
            sectionHeading: rep.sectionLabel || '',
            filled: 0,
            alreadyPopulated: 0,
            unresolved: 0,
            skipped: 0,
            pending: Math.max(0, (rep.entryTotal || 1) - (rep.entryIndex || 1)),
            repeatable: true,
          };
          progressOverlay.update(msg);
          emitAutofillProgress(msg);
        },
        onFieldVerified: (el) => progressOverlay.flashField(el),
      })
        .then(async (result) => {
          if (!repeatableStopRequested && profile) {
            const skillsRes = await executeSkillsAutocomplete({
              doc: globalThis.document,
              win: globalThis.window,
              profile,
              jdText: message?.jdText || '',
              EventImpl: globalThis.Event,
              shouldStop: () => repeatableStopRequested,
              onFieldVerified: (el) => progressOverlay.flashField(el),
            });
            if (skillsRes?.found) {
              result.skills = skillsRes;
              if (result.summary) {
                result.summary.fieldsFilled = (result.summary.fieldsFilled || 0) + (skillsRes.added?.length || 0);
                result.summary.fieldsFailed = (result.summary.fieldsFailed || 0) + (skillsRes.failed?.length || 0);
              }
            }
          }
          sendResponse(result);
        })
        .catch(() =>
          sendResponse({
            ok: false,
            error: 'Could not complete repeatable section entries.',
          })
        );
      return true;
    }

    if (type === EXTENSION_MESSAGES.AUTOFILL_STOP) {
      transitionCancelRequested = true;
      repeatableStopRequested = true;
      autofillController.requestStop();
      dynamicMonitor?.stop({ byUser: true });
      progressOverlay.update({ stage: 'stopped', stoppedEarly: true });
      emitAutofillProgress({ stage: 'stopped', stoppedEarly: true, monitoring: false, monitorStoppedByUser: true });
      sendResponse({ ok: true, monitoring: false, monitorStoppedByUser: true });
      return false;
    }

    if (type === EXTENSION_MESSAGES.AUTOFILL_FOCUS_FIELD) {
      if (message?.stopMonitoring) {
        transitionCancelRequested = true;
        repeatableStopRequested = true;
        autofillController.requestStop();
        dynamicMonitor?.stop({ byUser: true });
        emitAutofillProgress({ stage: 'stopped', stoppedEarly: true, monitoring: false, monitorStoppedByUser: true });
      }
      const el = findElementByFieldId(message?.fieldId, globalThis.document);
      const focused = message?.attention
        ? progressOverlay.showAttentionField(el, {
            chipLabel: message?.chipLabel || 'Answer it',
          })
        : highlightFieldElement(el);
      sendResponse({ ok: focused, monitoring: Boolean(dynamicMonitor?.isActive()) });
      return false;
    }

    if (type === EXTENSION_MESSAGES.AUTOFILL_HIDE_OVERLAY) {
      progressOverlay.hide();
      sendResponse({ ok: true });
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

    if (type === EXTENSION_MESSAGES.JOB_FOCUS_APPLY_CONTROL) {
      const hit = findPortalApplyControl(globalThis.document);
      if (!hit?.el) {
        sendResponse({ ok: false, error: 'Could not find an Apply button on this page.' });
        return false;
      }
      const focused = progressOverlay.showAttentionField(hit.el, {
        chipLabel: 'Press here',
      });
      sendResponse({ ok: focused, label: hit.label });
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
      const state = inspectAgentPageState({
        doc: globalThis.document,
        win: globalThis.window,
        url: globalThis.location?.href || '',
        targetJob: message?.targetJob || null,
      });
      lastResult = state.scan;
      lastStepFingerprint = state.scan?.stepInfo?.stepFingerprint || lastStepFingerprint;
      startWatching();
      sendResponse(state);
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_DISCOVER_LISTING) {
      const listing = discoverListingState({
        doc: globalThis.document,
        win: globalThis.window,
        url: globalThis.location?.href || '',
      });
      sendResponse(listing);
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_OPEN_JOB_CARD) {
      const outcome = openJobCardOnPage({
        doc: globalThis.document,
        win: globalThis.window,
        url: globalThis.location?.href || '',
        targetJob: message?.targetJob || {},
        preferredTitle: message?.preferredTitle || '',
        preferredListingId: message?.preferredListingId || '',
      });
      sendResponse(outcome);
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_DISCOVER_CTA) {
      const outcome = discoverCtaForStrategy({
        doc: globalThis.document,
        win: globalThis.window,
        url: globalThis.location?.href || '',
        strategyIndex: message?.strategyIndex ?? 0,
        targetJob: message?.targetJob || null,
        inActiveWorkflow: Boolean(message?.inActiveWorkflow),
        visitedSignatures: message?.visitedSignatures || [],
      });
      sendResponse(outcome);
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_CLICK_CTA) {
      const outcome = clickClassifiedCtaOnPage({
        doc: globalThis.document,
        win: globalThis.window,
        url: globalThis.location?.href || '',
        strategyIndex: message?.strategyIndex ?? 8,
        preferredLabel: message?.preferredLabel || '',
        preferredSignature: message?.preferredSignature || '',
        targetJob: message?.targetJob || null,
        inActiveWorkflow: Boolean(message?.inActiveWorkflow),
        visitedSignatures: message?.visitedSignatures || [],
      });
      sendResponse(outcome);
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_START_CTA_WATCH) {
      const watching = startCtaWatch(message?.taskId || '');
      sendResponse({ ok: true, watching });
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH) {
      stopCtaWatch();
      sendResponse({ ok: true, watching: false });
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_CLICK_APPLY) {
      const outcome = clickApplyEntryControl({
        doc: globalThis.document,
        win: globalThis.window,
        url: globalThis.location?.href || '',
      });
      sendResponse(outcome);
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_CLICK_NEXT) {
      const outcome = clickSafeNextStepControl({
        doc: globalThis.document,
        win: globalThis.window,
        url: globalThis.location?.href || '',
      });
      sendResponse(outcome);
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT) {
      const outcome = clickAutonomousFinalSubmit({
        mode: message?.mode || '',
        doc: globalThis.document,
        win: globalThis.window,
        url: globalThis.location?.href || '',
      });
      sendResponse(outcome);
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_DETECT_SUBMISSION) {
      const outcome = detectSubmissionConfirmation({
        doc: globalThis.document,
        win: globalThis.window,
        url: globalThis.location?.href || '',
      });
      sendResponse({ ok: true, ...outcome });
      return false;
    }

    if (type === EXTENSION_MESSAGES.AGENT_SCROLL_DISCOVER) {
      scrollAndDiscoverElements({
        doc: globalThis.document,
        win: globalThis.window,
        maxSteps: message?.maxSteps || 4,
      })
        .then((outcome) => sendResponse(outcome))
        .catch(() => sendResponse({ ok: false, discoveredMore: false }));
      return true;
    }

    if (type === EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE) {
      if (message?.hide || message?.payload?.stage === 'stopped' || message?.payload?.stage === 'paused') {
        stopCtaWatch();
      }
      if (!agentTabOverlay) {
        agentTabOverlay = createAgentTabProgressOverlay({
          doc: globalThis.document,
          onStopTask: (stopTaskId) => {
            stopCtaWatch();
            agentTabOverlay?.hide();
            try {
              const p = chrome.runtime?.sendMessage?.({
                type: EXTENSION_MESSAGES.TASK_STOP,
                taskId: stopTaskId,
                reason: 'Stopped from application tab.',
              });
              if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch {
              // Ignore if service worker is waking up.
            }
          },
        });
      }
      if (message?.hide) {
        agentTabOverlay.hide();
      } else {
        agentTabOverlay.render(message?.payload || {});
      }
      sendResponse({ ok: true });
      return false;
    }

    if (type === EXTENSION_MESSAGES.PORTAL_CHECK_STATUS) {
      const outcome = detectPortalConnectionState({
        doc: globalThis.document,
        win: globalThis.window,
        url: globalThis.location?.href || '',
      });
      sendResponse({ ok: true, ...outcome });
      return false;
    }

    if (type === EXTENSION_MESSAGES.PORTAL_SEARCH_JOBS) {
      const outcome = runPortalSearchOnPage({
        query: message?.query || '',
        doc: globalThis.document,
        win: globalThis.window,
      });
      sendResponse(outcome);
      return false;
    }

    if (type === EXTENSION_MESSAGES.DISCOVERY_EXTRACT_PORTAL) {
      const outcome = extractJobsFromPortalPage({
        doc: globalThis.document,
        win: globalThis.window,
        url: globalThis.location?.href || '',
        portalId: message?.portalId || '',
      });
      sendResponse(outcome);
      return false;
    }

    return false;
  });
})();

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EXTENSION_MESSAGES,
  MULTIPAGE_SESSION_STATUS,
} from '../../../../../shared/constants.js';
import {
  CONFIDENCE_THRESHOLDS,
  MATCH_STATUS,
} from '../../../content/autofill/autofillConstants.js';
import { buildAutofillPlan } from '../../../content/autofill/fieldMatcher.js';
import {
  applySessionProgressToPlan,
  createMultiPageSession,
  findNextAttentionTarget,
  recordStepFillOutcome,
  recordStepScan,
  setSessionStatus,
} from '../../../content/multipage/progressStore.js';
import {
  createAnswerMemory,
  generateApplicationAnswers,
} from '../../../services/api.js';
import {
  executeAutofillOnTab,
  focusFieldOnTab,
  prepareAutofillPlan,
  stopAutofillOnTab,
} from '../../../services/autofill.js';
import { extractJobFromActiveTab } from '../../../services/jobAnalysis.js';
import {
  getActivePageDetectionResults,
  runActivePageScan,
  stopActivePageDetection,
} from '../../../services/formDetection.js';
import {
  clearMultiPageSession,
  focusNavigationControlOnTab,
  loadMultiPageSession,
  navigateTabToSavedStep,
  saveMultiPageSession,
  waitForStepTransitionOnTab,
} from '../../../services/multipageSession.js';
import { getActivePageContext } from '../../../services/pageContext.js';
import {
  buildDirectAutofillPayload,
  canAutoFillAiAnswers,
  canRunDirectAutofill,
  getEffectiveAutofillMode,
  mergeAiAnswersIntoPlan,
  partitionPlanForMinimalUi,
  selectAutoFillItems,
  selectEligibleAiQuestions,
  shouldAutoScanOnOpen,
} from '../../utils/fillWorkflow.js';
import { computeProfileCompletion } from '../../utils/profileMetrics.js';
import AutofillPreview from '../assistant/AutofillPreview.jsx';
import MultiPageProgressCard from '../assistant/MultiPageProgressCard.jsx';
import Banner from '../ui/Banner.jsx';
import { IconGlobe } from '../ui/Icons.jsx';
import LoadingState from '../ui/LoadingState.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';
import FilledFieldsDrawer from './FilledFieldsDrawer.jsx';
import FirstRunConsentCard from './FirstRunConsentCard.jsx';
import NeedsInputList from './NeedsInputList.jsx';

export default function FillScreen({
  resume,
  profile,
  preferences,
  onAcceptConsent,
  onNavigate,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const [pageContext, setPageContext] = useState(null);
  const [detection, setDetection] = useState(null);
  const [observing, setObserving] = useState(false);
  const [activeTabId, setActiveTabId] = useState(null);

  const [initializing, setInitializing] = useState(true);
  const [busy, setBusy] = useState(null); // 'scan' | 'fill' | 'transition' | 'stop' | 'prepare' | null
  const [busyFieldId, setBusyFieldId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const [fillResults, setFillResults] = useState([]);
  const [aiAnswers, setAiAnswers] = useState([]);
  const [lastSummary, setLastSummary] = useState(null);
  const [reviewPlan, setReviewPlan] = useState(null);
  const [reviewStepKey, setReviewStepKey] = useState(null);

  const [mpSession, setMpSession] = useState(null);
  const mpSessionRef = useRef(null);
  mpSessionRef.current = mpSession;
  const didAutoScanRef = useRef(false);

  const hasResume = Boolean(resume);
  const completion = computeProfileCompletion(profile);
  const consentGranted = Boolean(preferences?.autofillConsentGranted);
  const effectiveMode = getEffectiveAutofillMode(preferences);
  const directAutofillEnabled = canRunDirectAutofill(preferences);
  const aiAutoFillEnabled = canAutoFillAiAnswers(preferences);
  const aiOptedIn = Boolean(preferences?.aiAnswersOptIn);

  const commitSession = useCallback(async (nextSession) => {
    mpSessionRef.current = nextSession;
    setMpSession(nextSession);
    if (nextSession) {
      await saveMultiPageSession(nextSession);
    }
  }, []);

  const syncScanWithSession = useCallback(
    async (scanResult, tabId, rawUrl) => {
      if (!scanResult?.ok) return mpSessionRef.current;

      const existing = mpSessionRef.current;
      const shouldTrack =
        Boolean(scanResult.stepInfo?.isMultiPage) ||
        Boolean(existing && Object.keys(existing.steps || {}).length > 0);

      if (!shouldTrack) {
        return null;
      }

      const base =
        existing && (!tabId || existing.tabId === tabId)
          ? existing
          : createMultiPageSession({
              tabId,
              url: rawUrl || scanResult.stepInfo?.sanitizedUrl || '',
              domain: scanResult.domain || null,
              companyName: scanResult.companyName || null,
              jobTitle: scanResult.jobTitle || null,
            });

      const updated = recordStepScan(base, scanResult);
      await commitSession(updated);
      return updated;
    },
    [commitSession]
  );

  // Automatic active-tab detection on popup open (uses existing activeTab + scripting permissions).
  useEffect(() => {
    if (didAutoScanRef.current) return;
    didAutoScanRef.current = true;

    let cancelled = false;

    const initialize = async () => {
      setInitializing(true);
      try {
        const [ctx, cached] = await Promise.all([
          getActivePageContext(),
          getActivePageDetectionResults(),
        ]);
        if (cancelled) return;

        setPageContext(ctx);
        const resolvedTabId = cached.ok
          ? cached.tabId || ctx?.tabId || null
          : ctx?.tabId || null;
        if (resolvedTabId) {
          setActiveTabId(resolvedTabId);
        }

        let restored = null;
        if (resolvedTabId && ctx?.url) {
          restored = await loadMultiPageSession(resolvedTabId, ctx.url);
          if (!cancelled && restored) {
            mpSessionRef.current = restored;
            setMpSession(restored);
          }
        }

        const cachedResult = cached.ok ? cached.result : null;
        if (cachedResult && !cancelled) {
          setDetection(cachedResult);
          setObserving(Boolean(cached.observing));
          await syncScanWithSession(cachedResult, resolvedTabId, ctx?.url);
        }

        if (
          shouldAutoScanOnOpen({
            pageContext: ctx,
            restoredSession: restored,
            cachedDetection: cachedResult,
          })
        ) {
          const scanRes = await runActivePageScan({
            rescan: Boolean(cachedResult),
          });
          if (cancelled) return;

          if (scanRes.ok) {
            const nextTabId = scanRes.tabId || resolvedTabId || null;
            const prevStepKey = restored?.currentStepKey || cachedResult?.stepInfo?.stepFingerprint || null;
            const nextStepKey = scanRes.result?.stepInfo?.stepFingerprint || null;
            const stepChanged = Boolean(
              scanRes.result?.transitionDetected ||
                (prevStepKey && nextStepKey && prevStepKey !== nextStepKey)
            );

            setActiveTabId(nextTabId);
            setDetection(scanRes.result);
            setObserving(Boolean(scanRes.observing));
            const updatedSession = await syncScanWithSession(
              scanRes.result,
              nextTabId,
              ctx?.url
            );
            if (stepChanged && updatedSession) {
              setFillResults([]);
              setAiAnswers([]);
              setLastSummary(null);
              setReviewPlan(null);
              setInfoMessage('New application step detected automatically.');
            }
          } else if (ctx?.pageType === 'web') {
            setErrorMessage(scanRes.error || '');
          }
        }
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    };

    initialize();
    return () => {
      cancelled = true;
    };
  }, [syncScanWithSession]);

  // Listen for live SPA step changes pushed from the content script observer.
  useEffect(() => {
    if (
      typeof chrome === 'undefined' ||
      !chrome.runtime ||
      !chrome.runtime.onMessage
    ) {
      return undefined;
    }

    const handleMessage = (message, sender) => {
      if (message?.type !== EXTENSION_MESSAGES.DETECTION_UPDATED) {
        return;
      }
      if (activeTabId && sender?.tab?.id && sender.tab.id !== activeTabId) {
        return;
      }
      if (!message.result?.ok) {
        return;
      }

      setDetection(message.result);
      syncScanWithSession(message.result, activeTabId, pageContext?.url);

      if (message.transitionDetected) {
        setReviewPlan(null);
        setReviewStepKey(null);
        setFillResults([]);
        setAiAnswers([]);
        setLastSummary(null);
        setInfoMessage('New application step detected. Ready to autofill.');
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);
    return () => chrome.runtime.onMessage.removeListener(handleMessage);
  }, [activeTabId, pageContext?.url, syncScanWithSession]);

  const currentStepKey =
    detection?.stepInfo?.stepFingerprint || mpSession?.currentStepKey || null;

  const computedPlan = useMemo(() => {
    if (!detection?.fields?.length) {
      return [];
    }
    const basePlan = buildAutofillPlan({
      fields: detection.fields,
      profile,
      hasUploadedResume: hasResume,
    });
    const stepRecord =
      currentStepKey && mpSession?.steps?.[currentStepKey]
        ? mpSession.steps[currentStepKey]
        : null;
    const progressed = applySessionProgressToPlan(basePlan, stepRecord);
    return aiAnswers.length > 0
      ? mergeAiAnswersIntoPlan(progressed, aiAnswers)
      : progressed;
  }, [detection, profile, hasResume, currentStepKey, mpSession, aiAnswers]);

  const eligibleAiQuestions = useMemo(
    () => selectEligibleAiQuestions(computedPlan),
    [computedPlan]
  );

  const autoFillItems = useMemo(
    () => selectAutoFillItems(computedPlan, { allowAiAnswers: aiAutoFillEnabled }),
    [computedPlan, aiAutoFillEnabled]
  );

  const partitioned = useMemo(
    () =>
      partitionPlanForMinimalUi({
        plan: computedPlan,
        fillResults,
        unsupportedFields: detection?.unsupportedFields || [],
      }),
    [computedPlan, fillResults, detection?.unsupportedFields]
  );

  const handleRescan = async () => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setInfoMessage('');
    setBusy('scan');
    try {
      const response = await runActivePageScan({ rescan: true });
      if (!response.ok) {
        setErrorMessage(response.error || 'Unable to scan this page.');
        return;
      }
      const nextTabId = response.tabId || activeTabId || null;
      setActiveTabId(nextTabId);
      setDetection(response.result);
      setObserving(Boolean(response.observing));
      setFillResults([]);
      setAiAnswers([]);
      setLastSummary(null);
      await syncScanWithSession(response.result, nextTabId, pageContext?.url);
    } finally {
      setBusy(null);
    }
  };

  const handleStopDetection = async () => {
    setBusy('stop');
    try {
      await stopActivePageDetection();
      setObserving(false);
    } finally {
      setBusy(null);
    }
  };

  const handleOpenFullPreview = async () => {
    setErrorMessage('');
    setInfoMessage('');
    if (!detection?.fields?.length) {
      setErrorMessage('No editable form fields detected on this page.');
      return;
    }

    setBusy('prepare');
    try {
      const planRes = await prepareAutofillPlan({
        fields: detection.fields,
        hasUploadedResume: hasResume,
      });
      if (!planRes.ok) {
        if (planRes.status === 401 && onUnauthorized) {
          onUnauthorized(planRes.error);
          return;
        }
        setErrorMessage(planRes.error || 'Unable to prepare review plan.');
        return;
      }

      const stepRecord =
        currentStepKey && mpSessionRef.current?.steps?.[currentStepKey]
          ? mpSessionRef.current.steps[currentStepKey]
          : null;
      setReviewStepKey(currentStepKey);
      setReviewPlan(applySessionProgressToPlan(planRes.plan, stepRecord));
    } finally {
      setBusy(null);
    }
  };

  const fetchAiDraftsForCurrentPage = async (planSnapshot) => {
    const questions = selectEligibleAiQuestions(planSnapshot);
    if (questions.length === 0) {
      return { ok: true, answers: [] };
    }

    let jobContext = {
      jobTitle: detection?.jobTitle || mpSessionRef.current?.jobTitle || '',
      companyName: detection?.companyName || mpSessionRef.current?.companyName || '',
      location: '',
      jobDescription: '',
    };

    const extracted = await extractJobFromActiveTab();
    if (extracted?.ok) {
      jobContext = {
        jobTitle: extracted.jobTitle || jobContext.jobTitle,
        companyName: extracted.companyName || jobContext.companyName,
        location: extracted.location || '',
        jobDescription: extracted.jobDescription || '',
      };
    }

    const aiRes = await generateApplicationAnswers({
      questions,
      jobContext,
    });

    if (!aiRes.ok) {
      if (aiRes.status === 401 && onUnauthorized) {
        onUnauthorized(aiRes.error);
      }
      return {
        ok: false,
        status: aiRes.status,
        error: aiRes.error || 'AI answers are unavailable right now.',
      };
    }

    const answers = aiRes.data?.answers || [];
    setAiAnswers(answers);
    return { ok: true, answers };
  };

  const handleDraftAiAnswersOnly = async () => {
    if (!consentGranted || !aiOptedIn) return;
    setErrorMessage('');
    setInfoMessage('');
    setBusy('ai');
    try {
      const res = await fetchAiDraftsForCurrentPage(computedPlan);
      if (!res.ok) {
        if (res.status === 401) {
          return;
        }
        setErrorMessage(res.error);
        return;
      }
      const readyCount = res.answers.filter((a) => a.status === 'ready').length;
      setInfoMessage(
        readyCount > 0
          ? `Prepared ${readyCount} grounded AI draft${readyCount === 1 ? '' : 's'} for your review.`
          : 'No questions had sufficient verified evidence for an AI draft.'
      );
    } finally {
      setBusy(null);
    }
  };

  const handlePrimaryAutofill = async () => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setInfoMessage('');

    // Hard safety gate: never autofill before explicit first-run consent.
    if (!consentGranted) {
      setErrorMessage('Please accept autofill consent before filling fields.');
      return;
    }

    if (!detection?.fields?.length) {
      setErrorMessage('No editable form fields detected on this page.');
      return;
    }

    if (!directAutofillEnabled || effectiveMode === 'ask_first') {
      await handleOpenFullPreview();
      return;
    }

    if (!activeTabId) {
      setErrorMessage('Active browser tab is unavailable.');
      return;
    }

    setBusy('fill');
    try {
      let activeSession = await syncScanWithSession(
        detection,
        activeTabId,
        pageContext?.url
      );
      if (
        activeSession &&
        activeSession.status === MULTIPAGE_SESSION_STATUS.PAUSED
      ) {
        activeSession = setSessionStatus(
          activeSession,
          MULTIPAGE_SESSION_STATUS.IN_PROGRESS
        );
        await commitSession(activeSession);
      }

      let effectivePlan = computedPlan;
      if (aiAutoFillEnabled && selectEligibleAiQuestions(computedPlan).length > 0) {
        const aiDrafts = await fetchAiDraftsForCurrentPage(computedPlan);
        if (aiDrafts.ok) {
          effectivePlan = mergeAiAnswersIntoPlan(computedPlan, aiDrafts.answers);
        } else if (aiDrafts.status === 401) {
          return;
        } else {
          setInfoMessage(
            `${aiDrafts.error} Standard profile fields were still filled.`
          );
        }
      }

      const payload = buildDirectAutofillPayload(effectivePlan, {
        allowAiAnswers: aiAutoFillEnabled,
      });
      const res = await executeAutofillOnTab(activeTabId, payload);
      if (!res.ok) {
        setErrorMessage(res.error || 'Autofill failed.');
        return;
      }

      if (mpSessionRef.current && currentStepKey) {
        const updatedSession = recordStepFillOutcome(
          mpSessionRef.current,
          currentStepKey,
          res.results || [],
          { stoppedEarly: Boolean(res.summary?.stoppedEarly) }
        );
        await commitSession(updatedSession);
      }

      setFillResults(res.results || []);
      setLastSummary(res.summary || null);
    } finally {
      setBusy(null);
    }
  };

  const handleSaveToMemory = async (questionText, answerText, source = 'user_edited') => {
    const contextParts = [
      detection?.jobTitle || mpSessionRef.current?.jobTitle || '',
      detection?.companyName || mpSessionRef.current?.companyName || '',
    ].filter(Boolean);
    const jobContextHint = contextParts.length === 2
      ? `${contextParts[0]} @ ${contextParts[1]}`
      : contextParts[0] || '';

    const res = await createAnswerMemory({
      questionText,
      answerText,
      source,
      jobContextHint,
    });
    if (!res.ok) {
      if (res.status === 401 && onUnauthorized) {
        onUnauthorized(res.error);
        return false;
      }
      setErrorMessage(res.error || 'Could not save answer to memory.');
      return false;
    }
    setInfoMessage('Saved answer to reusable Answer Memory.');
    return true;
  };

  const handleInlineFill = async (item, value, { saveToMemory = false } = {}) => {
    if (!activeTabId) return;
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setBusyFieldId(item.fieldId);
    try {
      const res = await executeAutofillOnTab(activeTabId, [
        {
          fieldId: item.fieldId,
          label: item.label,
          expectedType: item.expectedType || item.type || '',
          expectedName: item.expectedName || '',
          expectedLabel: item.expectedLabel || item.label || '',
          matchSource: item.matchSource || null,
          approved: true,
          value,
          allowOverwrite: true,
          reason: 'Entered or edited by user in Autofy.',
        },
      ]);

      if (!res.ok) {
        setErrorMessage(res.error || `Unable to fill "${item.label}".`);
        return;
      }

      const newEntries = res.results || [];
      setFillResults((prev) => {
        const filtered = prev.filter((r) => r.fieldId !== item.fieldId);
        return [...filtered, ...newEntries];
      });

      if (mpSessionRef.current && currentStepKey && newEntries.length > 0) {
        const updatedSession = recordStepFillOutcome(
          mpSessionRef.current,
          currentStepKey,
          newEntries,
          { stoppedEarly: false }
        );
        await commitSession(updatedSession);
      }

      if (saveToMemory && item.allowSaveToMemory && item.matchSource === 'open_ended_question') {
        const source =
          item.aiAnswer && value.trim() === item.aiAnswer.trim()
            ? 'user_approved'
            : 'user_edited';
        await handleSaveToMemory(item.label, value, source);
      }
    } finally {
      setBusyFieldId(null);
    }
  };

  const handleExecutePreview = async () => {
    if (!reviewPlan || !activeTabId || !consentGranted) {
      return;
    }

    setErrorMessage('');
    setBusy('fill');
    try {
      const payload = reviewPlan.map((item) => ({
        fieldId: item.fieldId,
        label: item.label,
        expectedType: item.expectedType || item.type || '',
        expectedName: item.expectedName || '',
        expectedLabel: item.expectedLabel || item.label || '',
        matchSource: item.matchSource || null,
        approved: Boolean(item.approved),
        value: item.proposedValue,
        allowOverwrite: Boolean(item.allowOverwrite),
        reason: item.reason,
      }));

      const res = await executeAutofillOnTab(activeTabId, payload);
      if (!res.ok) {
        setErrorMessage(res.error || 'Autofill failed.');
        return;
      }

      if (mpSessionRef.current && reviewStepKey) {
        const updatedSession = recordStepFillOutcome(
          mpSessionRef.current,
          reviewStepKey,
          res.results || [],
          { stoppedEarly: Boolean(res.summary?.stoppedEarly) }
        );
        await commitSession(updatedSession);
      }

      setFillResults(res.results || []);
      setLastSummary(res.summary || null);
      setReviewPlan(null);
      setReviewStepKey(null);
    } finally {
      setBusy(null);
    }
  };

  const handleHighlightField = async (fieldId) => {
    if (!activeTabId) return;
    const res = await focusFieldOnTab(activeTabId, fieldId);
    if (!res.ok) {
      setErrorMessage('Could not locate that field on the page. Try Rescan page.');
    }
  };

  const handleCheckNextStep = async () => {
    if (!activeTabId) return;
    setErrorMessage('');
    setInfoMessage('');
    setBusy('transition');
    try {
      const prevFingerprint = currentStepKey || '';
      const response = await waitForStepTransitionOnTab(
        activeTabId,
        prevFingerprint,
        { timeoutMs: 3500 }
      );
      if (!response.ok) {
        setErrorMessage(response.error || 'Unable to check for next step.');
        return;
      }
      if (response.result?.ok) {
        setDetection(response.result);
        setObserving(Boolean(response.observing));
        await syncScanWithSession(response.result, activeTabId, pageContext?.url);
      }
      if (response.changed) {
        setFillResults([]);
        setLastSummary(null);
        setReviewPlan(null);
        setInfoMessage('Next step detected — ready to autofill.');
      } else if (response.timedOut) {
        setInfoMessage('Still on the same step. Click Next on the page, then check again.');
      }
    } finally {
      setBusy(null);
    }
  };

  const handleStopSession = async () => {
    setBusy('stop');
    try {
      await stopAutofillOnTab(activeTabId);
      await stopActivePageDetection();
      setObserving(false);
      if (mpSessionRef.current) {
        await commitSession(
          setSessionStatus(mpSessionRef.current, MULTIPAGE_SESSION_STATUS.PAUSED)
        );
      }
      setInfoMessage('Session paused. Progress is saved.');
    } finally {
      setBusy(null);
    }
  };

  const handleResumeSession = async () => {
    setErrorMessage('');
    setBusy('scan');
    try {
      const response = await runActivePageScan({ rescan: true });
      if (!response.ok) {
        setErrorMessage(response.error || 'Unable to resume on this page.');
        return;
      }
      const nextTabId = response.tabId || activeTabId || null;
      setActiveTabId(nextTabId);
      setDetection(response.result);
      setObserving(Boolean(response.observing));
      let updated = await syncScanWithSession(
        response.result,
        nextTabId,
        pageContext?.url
      );
      if (updated) {
        updated = setSessionStatus(updated, MULTIPAGE_SESSION_STATUS.IN_PROGRESS);
        await commitSession(updated);
      }
    } finally {
      setBusy(null);
    }
  };

  const handleTakeMeThere = async () => {
    setErrorMessage('');
    setInfoMessage('');
    const target = findNextAttentionTarget(mpSessionRef.current);
    if (!target) {
      const fallback = detection?.stepInfo?.hasNextControl
        ? 'next'
        : detection?.stepInfo?.hasSubmitControl
          ? 'submit'
          : null;
      if (fallback && activeTabId) {
        await focusNavigationControlOnTab(activeTabId, fallback);
      }
      return;
    }
    if (target.kind === 'field') {
      await focusFieldOnTab(activeTabId, target.fieldId);
    } else if (target.kind === 'control') {
      const res = await focusNavigationControlOnTab(activeTabId, target.controlType);
      if (res.ok) {
        setInfoMessage(`Highlighted "${target.label}". Click it manually when ready.`);
      }
    }
  };

  const handleNavigateToStep = async (stepKey) => {
    const target = findNextAttentionTarget(mpSessionRef.current, stepKey);
    if (!target || target.kind !== 'navigate_url' || !activeTabId) return;
    const navRes = await navigateTabToSavedStep(
      activeTabId,
      target.url,
      mpSessionRef.current?.origin
    );
    if (!navRes.ok) {
      setErrorMessage(navRes.error || 'Unable to navigate to that step.');
    }
  };

  const handleEndSession = async () => {
    if (activeTabId) {
      await clearMultiPageSession(activeTabId);
    }
    mpSessionRef.current = null;
    setMpSession(null);
    setFillResults([]);
    setLastSummary(null);
  };

  if (initializing) {
    return <LoadingState message="Scanning active page..." />;
  }

  if (reviewPlan) {
    return (
      <div className="space-y-2.5">
        <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
        <AutofillPreview
          plan={reviewPlan}
          filling={busy === 'fill'}
          hasUploadedResume={hasResume}
          onChangeItem={(fieldId, patch) =>
            setReviewPlan((prev) =>
              (prev || []).map((item) =>
                item.fieldId === fieldId ? { ...item, ...patch } : item
              )
            )
          }
          onApproveHighConfidence={() =>
            setReviewPlan((prev) =>
              (prev || []).map((item) =>
                item.status === MATCH_STATUS.READY &&
                !item.alreadyCompletedInSession &&
                item.confidence >= CONFIDENCE_THRESHOLDS.HIGH
                  ? { ...item, approved: true }
                  : item
              )
            )
          }
          onExecute={handleExecutePreview}
          onStop={() => stopAutofillOnTab(activeTabId)}
          onHighlightField={handleHighlightField}
          onCancel={() => {
            setReviewPlan(null);
            setReviewStepKey(null);
          }}
        />
      </div>
    );
  }

  const displayDomain = detection?.domain || pageContext?.domain || null;
  const companyName = detection?.companyName || mpSession?.companyName || null;
  const jobTitle = detection?.jobTitle || mpSession?.jobTitle || null;
  const headline =
    jobTitle && companyName
      ? `${companyName} · ${jobTitle}`
      : jobTitle || companyName || displayDomain || 'No active job page';

  const isBrowserPage = pageContext?.pageType === 'browser_page';
  const hasDetectedFields = Boolean(
    detection?.fields?.length || detection?.unsupportedFields?.length
  );
  const readyCount = autoFillItems.length;
  const needsCount = partitioned.needsInput.length;
  const filledCount = partitioned.filled.length;
  const isFinalStep =
    Boolean(detection?.stepInfo?.hasSubmitControl) &&
    !detection?.stepInfo?.hasNextControl;

  return (
    <div className="space-y-2.5">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="info" message={infoMessage} onDismiss={() => setInfoMessage('')} />
      )}

      {/* Active Page Context Bar */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <IconGlobe className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-slate-900">{headline}</p>
            {displayDomain && (jobTitle || companyName) && (
              <p className="truncate text-[10px] text-slate-500">{displayDomain}</p>
            )}
          </div>
        </div>
        <StatusBadge
          label={
            detection?.isApplicationPage
              ? 'Form found'
              : hasDetectedFields
                ? 'Fields found'
                : 'No form'
          }
          tone={
            detection?.isApplicationPage
              ? 'emerald'
              : hasDetectedFields
                ? 'amber'
                : 'slate'
          }
        />
      </div>

      {/* Slim onboarding prompt only when resume or profile is still empty */}
      {(!hasResume || completion.percent === 0) && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[10px] text-amber-800">
          <span>
            {!hasResume
              ? 'Upload your resume to unlock maximum autofill.'
              : 'Complete your profile for more automatic matches.'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="shrink-0 font-semibold underline hover:text-amber-900"
          >
            Set up
          </button>
        </div>
      )}

      {/* First-Run Consent Gate — strictly blocks autofill until accepted */}
      {!consentGranted && (
        <FirstRunConsentCard busy={busy !== null} onAccept={onAcceptConsent} />
      )}

      {/* Multi-Page Progress (only shown when multi-page form or session exists) */}
      <MultiPageProgressCard
        session={mpSession}
        stepInfo={detection?.stepInfo || null}
        busy={busy}
        onCheckNextStep={handleCheckNextStep}
        onStopSession={handleStopSession}
        onResumeSession={handleResumeSession}
        onTakeMeThere={handleTakeMeThere}
        onNavigateToStep={handleNavigateToStep}
        onEndSession={handleEndSession}
      />

      {/* Primary Action Card */}
      {isBrowserPage ? (
        <section className="rounded-xl border border-slate-200 bg-white p-3.5 text-center">
          <p className="text-xs font-medium text-slate-700">
            Open a job application tab to autofill.
          </p>
          <p className="mt-1 text-[10px] text-slate-400">
            Chrome restricts extensions on browser system pages.
          </p>
        </section>
      ) : !hasDetectedFields ? (
        <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 text-center">
          <p className="text-xs font-medium text-slate-700">
            No editable application fields detected yet.
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleRescan}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {busy === 'scan' ? 'Scanning...' : 'Scan page again'}
          </button>
        </section>
      ) : (
        consentGranted && (
          <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium text-slate-800">
                {lastSummary
                  ? `${filledCount} filled · ${needsCount} need input`
                  : `${readyCount} ready to fill · ${needsCount} need input`}
              </span>
              {detection?.stepInfo?.captchaDetected && (
                <StatusBadge label="CAPTCHA" tone="amber" dot={false} />
              )}
            </div>

            {readyCount > 0 || (aiAutoFillEnabled && eligibleAiQuestions.length > 0) ? (
              <button
                type="button"
                disabled={busy !== null}
                onClick={handlePrimaryAutofill}
                className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
              >
                {busy === 'fill'
                  ? aiAutoFillEnabled && eligibleAiQuestions.length > 0
                    ? 'Filling & drafting AI...'
                    : 'Filling page...'
                  : busy === 'prepare'
                    ? 'Opening review...'
                    : effectiveMode === 'ask_first'
                      ? `Review & Fill (${readyCount})`
                      : aiAutoFillEnabled && eligibleAiQuestions.length > 0
                        ? `Autofill Page (${readyCount + eligibleAiQuestions.length})`
                        : `Autofill Page (${readyCount})`}
              </button>
            ) : (
              <p className="rounded-lg bg-emerald-50/70 px-2.5 py-2 text-[10px] font-medium text-emerald-800">
                {needsCount === 0
                  ? 'All supported fields are filled. Review the page and submit manually.'
                  : 'Automatic fields are complete. Finish the items below.'}
              </p>
            )}

            {aiOptedIn &&
              effectiveMode === 'ask_first' &&
              eligibleAiQuestions.length > 0 && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleDraftAiAnswersOnly}
                  className="w-full rounded-lg border border-indigo-200 bg-indigo-50/50 px-3 py-1.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
                >
                  {busy === 'ai'
                    ? 'Drafting AI answers...'
                    : `Draft AI answers for review (${eligibleAiQuestions.length})`}
                </button>
              )}

            <p className="text-center text-[10px] text-slate-500">
              {isFinalStep
                ? 'Final step — review carefully and click Submit manually.'
                : 'Autofy never clicks Next or Submit automatically.'}
            </p>
          </section>
        )
      )}

      {/* Attention Queue (only missing, ambiguous, sensitive, open-ended, failed & unsupported fields) */}
      {consentGranted && partitioned.needsInput.length > 0 && (
        <NeedsInputList
          items={partitioned.needsInput}
          hasUploadedResume={hasResume}
          busyFieldId={busyFieldId}
          onInlineFill={handleInlineFill}
          onHighlightField={handleHighlightField}
        />
      )}

      {/* Collapsed Filled Fields & Technical Details */}
      {(hasDetectedFields || filledCount > 0) && (
        <FilledFieldsDrawer
          filled={partitioned.filled}
          skipped={partitioned.skipped}
          detection={detection}
          displayDomain={displayDomain}
          observing={observing}
          busy={busy !== null}
          onRescan={handleRescan}
          onOpenFullPreview={consentGranted && detection?.fields?.length ? handleOpenFullPreview : null}
          onStopDetection={handleStopDetection}
          onSaveFilledToMemory={(item) =>
            handleSaveToMemory(item.label, item.value, 'user_approved')
          }
        />
      )}
    </div>
  );
}

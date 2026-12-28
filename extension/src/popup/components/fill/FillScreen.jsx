import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EXTENSION_MESSAGES,
  MULTIPAGE_SESSION_STATUS,
} from '../../../../../shared/constants.js';
import {
  CONFIDENCE_THRESHOLDS,
  MATCH_STATUS,
} from '../../../content/autofill/autofillConstants.js';
import { buildAutofillPlan, isCoverLetterField } from '../../../content/autofill/fieldMatcher.js';
import {
  applySessionProgressToPlan,
  createMultiPageSession,
  findNextAttentionTarget,
  recordStepFillOutcome,
  recordStepScan,
  setSessionStatus,
} from '../../../content/multipage/progressStore.js';
import { sanitizeStepUrl } from '../../../content/multipage/stepDetector.js';
import {
  createAnswerMemory,
  downloadResumeFile,
  fetchAnswerMemories,
  generateApplicationAnswers,
} from '../../../services/api.js';
import {
  getLocalSavedAnswers,
  isBlockedFromLocalMemory,
  saveLocalSavedAnswer,
} from '../../../services/userAnswersStore.js';
import {
  APPLICATION_STATUS,
  buildApplicationRecord,
  buildReusePreview,
  deleteApplicationRecord,
  findExistingApplication,
  getApplicationHistory,
  getLastApplication,
  saveApplicationRecord,
  updateApplicationStatus,
} from '../../../services/applicationHistory.js';
import {
  executeAutofillOnTab,
  focusFieldOnTab,
  prepareAutofillPlan,
  stopAutofillOnTab,
} from '../../../services/autofill.js';
import {
  getActivePageDetectionResults,
  runActivePageScan,
  stopActivePageDetection,
} from '../../../services/formDetection.js';
import { extractJobFromActiveTab } from '../../../services/jobAnalysis.js';
import {
  clearMultiPageSession,
  focusNavigationControlOnTab,
  loadMultiPageSession,
  navigateTabToSavedStep,
  saveMultiPageSession,
  waitForStepTransitionOnTab,
} from '../../../services/multipageSession.js';
import { getActivePageContext } from '../../../services/pageContext.js';
import { requestSiteAccessPermission } from '../../../services/permissions.js';
import {
  loadTabState,
  saveTabState,
} from '../../../services/tabStateStore.js';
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
import HomeOverviewCard from './HomeOverviewCard.jsx';
import LastApplicationReuseCard from './LastApplicationReuseCard.jsx';
import NeedsInputList from './NeedsInputList.jsx';

export default function FillScreen({
  user,
  resume,
  profile,
  preferences,
  onAcceptConsent,
  onNavigate,
  onUnauthorized,
  onClearGlobalBanners,
  historyOpenSignal = 0,
}) {
  const [pageContext, setPageContext] = useState(null);
  const [detection, setDetection] = useState(null);
  const [observing, setObserving] = useState(false);
  const [activeTabId, setActiveTabId] = useState(null);

  const [initializing, setInitializing] = useState(true);
  const [busy, setBusy] = useState(null); // 'scan' | 'fill' | 'ai' | 'transition' | 'stop' | 'prepare' | null
  const [automationStage, setAutomationStage] = useState('');
  const [busyFieldId, setBusyFieldId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const [fillResults, setFillResults] = useState([]);
  const [aiAnswers, setAiAnswers] = useState([]);
  const [lastSummary, setLastSummary] = useState(null);
  const [reviewPlan, setReviewPlan] = useState(null);
  const [reviewStepKey, setReviewStepKey] = useState(null);

  const [mpSession, setMpSession] = useState(null);
  const [jobMeta, setJobMeta] = useState(null);
  const [recentApps, setRecentApps] = useState([]);
  const [lastApp, setLastApp] = useState(null);
  const [savedMemories, setSavedMemories] = useState([]);
  const [showHomeOverview, setShowHomeOverview] = useState(false);

  const mpSessionRef = useRef(null);
  mpSessionRef.current = mpSession;
  const activeTabIdRef = useRef(null);
  activeTabIdRef.current = activeTabId;
  const activeOriginRef = useRef(null);
  activeOriginRef.current = pageContext?.origin || null;
  const pageContextUrlRef = useRef('');
  pageContextUrlRef.current = pageContext?.url || '';
  const syncRequestIdRef = useRef(0);
  const tabEventTimerRef = useRef(null);
  const aiDraftCacheRef = useRef({ key: '', answers: [] });

  const userId = user?.id || user?._id || '';
  const hasResume = Boolean(resume);
  const completion = computeProfileCompletion(profile);
  const consentGranted = Boolean(preferences?.autofillConsentGranted);
  const effectiveMode = getEffectiveAutofillMode(preferences);
  const directAutofillEnabled = canRunDirectAutofill(preferences);
  const aiAutoFillEnabled = canAutoFillAiAnswers(preferences);
  const aiOptedIn = Boolean(preferences?.aiAnswersOptIn);

  const refreshSavedMemories = useCallback(async () => {
    if (!userId) {
      setSavedMemories([]);
      return;
    }
    const [localList, remoteRes] = await Promise.all([
      getLocalSavedAnswers(userId),
      fetchAnswerMemories(100),
    ]);
    const remoteList = remoteRes?.ok && Array.isArray(remoteRes.data?.items)
      ? remoteRes.data.items
      : [];
    setSavedMemories([...localList, ...remoteList]);
  }, [userId]);

  useEffect(() => {
    refreshSavedMemories();
  }, [refreshSavedMemories]);

  const refreshHistory = useCallback(
    async (currentUrl = '') => {
      if (!userId) {
        setRecentApps([]);
        setLastApp(null);
        return;
      }
      const [history, previous] = await Promise.all([
        getApplicationHistory(userId),
        getLastApplication(userId, { excludeUrl: currentUrl }),
      ]);
      setRecentApps(history);
      setLastApp(previous);
    },
    [userId]
  );

  const persistTabSnapshot = useCallback(
    async (tabId, patch = {}) => {
      if (!Number.isInteger(tabId) || tabId <= 0) return;
      await saveTabState(tabId, patch);
    },
    []
  );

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

  const syncWithActiveTab = useCallback(
    async ({ forceRescan = false, silent = false } = {}) => {
      const requestId = ++syncRequestIdRef.current;
      if (!silent) {
        setInitializing(true);
      }

      try {
        const ctx = await getActivePageContext();
        if (requestId !== syncRequestIdRef.current) return;

        const nextTabId = Number.isInteger(ctx?.tabId) ? ctx.tabId : null;
        const tabChanged = Boolean(activeTabIdRef.current && nextTabId !== activeTabIdRef.current);

        setPageContext(ctx);
        setActiveTabId(nextTabId);
        activeTabIdRef.current = nextTabId;
        activeOriginRef.current = ctx?.origin || null;

        // Immediately clear previous tab UI state when switching tabs or origins
        // so one tab's job/application state can NEVER bleed into another.
        if (tabChanged || ctx?.pageType !== 'web') {
          setDetection(null);
          setJobMeta(null);
          setObserving(false);
          setFillResults([]);
          setAiAnswers([]);
          setLastSummary(null);
          setReviewPlan(null);
          setReviewStepKey(null);
          setMpSession(null);
          mpSessionRef.current = null;
          setErrorMessage('');
          setInfoMessage('');
          setShowHomeOverview(false);
        }

        await refreshHistory(ctx?.url || '');
        if (requestId !== syncRequestIdRef.current) return;

        if (!nextTabId || ctx?.pageType !== 'web') {
          return;
        }

        const [cached, restoredSession, savedTab] = await Promise.all([
          getActivePageDetectionResults(),
          loadMultiPageSession(nextTabId, ctx.url),
          loadTabState(nextTabId, ctx.url),
        ]);
        if (requestId !== syncRequestIdRef.current) return;

        setMpSession(restoredSession);
        mpSessionRef.current = restoredSession;

        const cachedResult = cached.ok ? cached.result : null;
        const bestDetection = cachedResult || savedTab?.detection || null;
        if (savedTab?.jobMeta) {
          setJobMeta(savedTab.jobMeta);
        }
        if (bestDetection) {
          setDetection(bestDetection);
          setObserving(Boolean(cached.observing));
          if (savedTab && !forceRescan && (!cachedResult || savedTab.lastSummary)) {
            setFillResults(Array.isArray(savedTab.fillResults) ? savedTab.fillResults : []);
            setAiAnswers(Array.isArray(savedTab.aiAnswers) ? savedTab.aiAnswers : []);
            setLastSummary(savedTab.lastSummary || null);
          }
          await syncScanWithSession(bestDetection, nextTabId, ctx.url);
        }

        if (
          forceRescan ||
          shouldAutoScanOnOpen({
            pageContext: ctx,
            restoredSession,
            cachedDetection: cachedResult,
          })
        ) {
          const scanRes = await runActivePageScan({
            rescan: Boolean(forceRescan || cachedResult),
          });
          if (requestId !== syncRequestIdRef.current) return;

          if (scanRes.ok) {
            const resolvedTabId = scanRes.tabId || nextTabId;
            const prevStepKey =
              restoredSession?.currentStepKey ||
              bestDetection?.stepInfo?.stepFingerprint ||
              null;
            const nextStepKey = scanRes.result?.stepInfo?.stepFingerprint || null;
            const stepChanged = Boolean(
              scanRes.result?.transitionDetected ||
                (prevStepKey && nextStepKey && prevStepKey !== nextStepKey)
            );

            setActiveTabId(resolvedTabId);
            setDetection(scanRes.result);
            setObserving(Boolean(scanRes.observing));

            const updatedSession = await syncScanWithSession(
              scanRes.result,
              resolvedTabId,
              ctx.url
            );

            if (stepChanged) {
              setFillResults([]);
              setAiAnswers([]);
              setLastSummary(null);
              setReviewPlan(null);
              if (updatedSession) {
                setInfoMessage('New application step detected automatically.');
              }
            }

            let nextJobMeta = savedTab?.jobMeta || null;
            if (forceRescan || !nextJobMeta || stepChanged) {
              const extracted = await extractJobFromActiveTab();
              if (requestId === syncRequestIdRef.current && extracted?.ok) {
                nextJobMeta = {
                  pageKind: extracted.pageKind || null,
                  jobTitle: extracted.jobTitle || scanRes.result?.jobTitle || '',
                  companyName: extracted.companyName || scanRes.result?.companyName || '',
                  companyWebsite: extracted.companyWebsite || '',
                  location: extracted.location || '',
                  employmentType: extracted.employmentType || '',
                  hasJd: Boolean(extracted.jobDescription && extracted.jobDescription.length >= 80),
                };
                setJobMeta(nextJobMeta);
              }
            }

            await persistTabSnapshot(resolvedTabId, {
              url: ctx.url,
              origin: ctx.origin,
              detection: scanRes.result,
              ...(nextJobMeta ? { jobMeta: nextJobMeta } : {}),
              ...(stepChanged ? { fillResults: [], aiAnswers: [], lastSummary: null } : {}),
            });
          } else if (!silent && ctx.pageType === 'web') {
            setErrorMessage(scanRes.error || '');
          }
        }
      } finally {
        if (requestId === syncRequestIdRef.current) {
          setInitializing(false);
        }
      }
    },
    [persistTabSnapshot, refreshHistory, syncScanWithSession]
  );

  // Initial sync when panel opens or authenticated user changes.
  useEffect(() => {
    syncWithActiveTab({ forceRescan: false, silent: false });
    return () => {
      syncRequestIdRef.current += 1;
      if (tabEventTimerRef.current !== null) {
        clearTimeout(tabEventTimerRef.current);
      }
    };
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Listen for tab switching, reloads, URL changes, and SPA route transitions.
  useEffect(() => {
    if (
      typeof chrome === 'undefined' ||
      !chrome.runtime ||
      !chrome.runtime.onMessage
    ) {
      return undefined;
    }

    const scheduleTabSync = (forceRescan = false) => {
      if (tabEventTimerRef.current !== null) {
        clearTimeout(tabEventTimerRef.current);
      }
      tabEventTimerRef.current = setTimeout(() => {
        tabEventTimerRef.current = null;
        syncWithActiveTab({ forceRescan, silent: true });
      }, 180);
    };

    const handleMessage = (message, sender) => {
      if (message?.type === EXTENSION_MESSAGES.TAB_CONTEXT_CHANGED) {
        const kind = message.changeKind;
        if (kind === 'activated' || kind === 'permission_granted' || kind === 'permission_revoked') {
          scheduleTabSync(kind === 'permission_granted');
          return;
        }
        if (
          (kind === 'url_changed' || kind === 'reloaded' || kind === 'spa_nav') &&
          (!activeTabIdRef.current || message.tabId === activeTabIdRef.current)
        ) {
          scheduleTabSync(kind !== 'activated');
          return;
        }
        if (kind === 'removed' && message.tabId === activeTabIdRef.current) {
          scheduleTabSync(false);
        }
        return;
      }

      if (message?.type !== EXTENSION_MESSAGES.DETECTION_UPDATED) {
        return;
      }
      if (activeTabIdRef.current && sender?.tab?.id && sender.tab.id !== activeTabIdRef.current) {
        return;
      }
      if (!message.result?.ok) {
        return;
      }

      setDetection(message.result);
      const currentTabUrl = message.tabUrl || pageContextUrlRef.current || '';
      syncScanWithSession(message.result, activeTabIdRef.current, currentTabUrl);
      if (activeTabIdRef.current) {
        persistTabSnapshot(activeTabIdRef.current, {
          url: currentTabUrl,
          detection: message.result,
          ...(message.transitionDetected ? { fillResults: [], aiAnswers: [], lastSummary: null } : {}),
        });
      }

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
  }, [persistTabSnapshot, syncScanWithSession, syncWithActiveTab]);

  useEffect(() => {
    if (historyOpenSignal > 0) {
      setShowHomeOverview(true);
    }
  }, [historyOpenSignal]);

  const currentStepKey =
    detection?.stepInfo?.stepFingerprint || mpSession?.currentStepKey || null;

  const computedPlan = useMemo(() => {
    if (!detection?.fields?.length) {
      return [];
    }
    const basePlan = buildAutofillPlan({
      fields: detection.fields,
      profile,
      answerMemories: savedMemories,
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
  }, [detection, profile, savedMemories, hasResume, currentStepKey, mpSession, aiAnswers]);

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

  const reusePreview = useMemo(() => {
    if (!lastApp || !computedPlan.length) return null;
    return buildReusePreview({
      lastApp,
      currentPlan: computedPlan,
      profile,
    });
  }, [lastApp, computedPlan, profile]);

  const existingAppMatch = useMemo(() => {
    if (!recentApps.length) return null;
    return findExistingApplication(recentApps, {
      url: pageContext?.url || detection?.stepInfo?.sanitizedUrl || '',
      companyName: detection?.companyName || mpSession?.companyName || '',
      jobTitle: detection?.jobTitle || mpSession?.jobTitle || '',
    });
  }, [recentApps, pageContext?.url, detection, mpSession]);

  const hasCoverLetterField = useMemo(
    () => (detection?.fields || []).some((f) => isCoverLetterField(f)),
    [detection?.fields]
  );

  const recordHistorySnapshot = useCallback(
    async ({ planSnapshot, resultsSnapshot, status }) => {
      if (!userId || !Array.isArray(resultsSnapshot) || resultsSnapshot.length === 0) {
        return;
      }
      const record = buildApplicationRecord({
        userId,
        url: pageContext?.url || detection?.stepInfo?.sanitizedUrl || '',
        domain: detection?.domain || pageContext?.domain || '',
        companyName: detection?.companyName || mpSessionRef.current?.companyName || '',
        jobTitle: detection?.jobTitle || mpSessionRef.current?.jobTitle || '',
        status,
        resume,
        plan: planSnapshot,
        fillResults: resultsSnapshot,
      });
      await saveApplicationRecord(userId, record);
      await refreshHistory(pageContext?.url || '');
    },
    [detection, pageContext, refreshHistory, resume, userId]
  );

  const handleDeleteHistory = async (recordId) => {
    if (!userId) return;
    const next = await deleteApplicationRecord(userId, recordId);
    setRecentApps(next);
    const previous = await getLastApplication(userId, { excludeUrl: pageContext?.url || '' });
    setLastApp(previous);
  };

  const handleMarkSubmitted = async (recordId) => {
    if (!userId) return;
    const next = await updateApplicationStatus(
      userId,
      recordId,
      APPLICATION_STATUS.SUBMITTED_BY_USER,
      { userConfirmed: true }
    );
    setRecentApps(next);
    setInfoMessage('Marked as submitted by you.');
  };

  const handleGrantSiteAccess = async () => {
    setErrorMessage('');
    setInfoMessage('');
    setBusy('permission');
    try {
      const res = await requestSiteAccessPermission();
      if (!res.ok) {
        setErrorMessage(res.error || 'Could not request site access permission.');
        return;
      }
      if (res.granted) {
        setInfoMessage('Automatic job detection enabled.');
        await syncWithActiveTab({ forceRescan: true, silent: false });
      } else {
        setInfoMessage('Site access was not granted. You can enable it anytime in Settings.');
      }
    } finally {
      setBusy(null);
    }
  };

  const handleRescan = async () => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setInfoMessage('');
    setBusy('scan');
    try {
      const ctx = await getActivePageContext();
      setPageContext(ctx);
      const response = await runActivePageScan({ rescan: true });
      if (!response.ok) {
        setErrorMessage(response.error || 'Unable to scan this page.');
        return;
      }
      const nextTabId = response.tabId || ctx?.tabId || activeTabId || null;
      setActiveTabId(nextTabId);
      setDetection(response.result);
      setObserving(Boolean(response.observing));
      setFillResults([]);
      setAiAnswers([]);
      setLastSummary(null);
      await syncScanWithSession(response.result, nextTabId, ctx?.url);
      if (nextTabId) {
        await persistTabSnapshot(nextTabId, {
          url: ctx?.url || '',
          origin: ctx?.origin || null,
          detection: response.result,
          fillResults: [],
          aiAnswers: [],
          lastSummary: null,
        });
      }
      await refreshHistory(ctx?.url || '');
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

    const cleanPageKey = sanitizeStepUrl(pageContext?.url || detection?.stepInfo?.sanitizedUrl || '');
    const questionSig = questions
      .map((q) => `${q.fieldId}:${q.label}`)
      .sort()
      .join('|');
    const cacheKey = `${userId}::${cleanPageKey}::${questionSig}`;
    if (
      aiDraftCacheRef.current.key === cacheKey &&
      Array.isArray(aiDraftCacheRef.current.answers) &&
      aiDraftCacheRef.current.answers.length > 0
    ) {
      setAiAnswers(aiDraftCacheRef.current.answers);
      return { ok: true, answers: aiDraftCacheRef.current.answers, cached: true };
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
    aiDraftCacheRef.current = { key: cacheKey, answers };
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
        if (res.status === 401) return;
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

    const targetTabId = activeTabIdRef.current;
    if (!targetTabId) {
      setErrorMessage('Active browser tab is unavailable.');
      return;
    }

    setBusy('fill');
    setAutomationStage('Inspecting job...');
    try {
      let activeSession = await syncScanWithSession(
        detection,
        targetTabId,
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

      setAutomationStage('Matching resume & profile...');
      let effectivePlan = computedPlan;
      let latestAiAnswers = aiAnswers;
      if (aiAutoFillEnabled && selectEligibleAiQuestions(computedPlan).length > 0) {
        setAutomationStage('Reading job description & drafting answers...');
        const aiDrafts = await fetchAiDraftsForCurrentPage(computedPlan);
        if (aiDrafts.ok) {
          latestAiAnswers = aiDrafts.answers;
          effectivePlan = mergeAiAnswersIntoPlan(computedPlan, aiDrafts.answers);
        } else if (aiDrafts.status === 401) {
          return;
        } else {
          setInfoMessage(`${aiDrafts.error} Standard profile fields were still filled.`);
        }
      }

      setAutomationStage('Filling application...');
      const payload = buildDirectAutofillPayload(effectivePlan, {
        allowAiAnswers: aiAutoFillEnabled,
      });
      const res = await executeAutofillOnTab(targetTabId, payload);
      if (!res.ok) {
        setErrorMessage(res.error || 'Autofill failed.');
        return;
      }

      setAutomationStage('Checking completed fields...');
      // Guard against user switching tabs mid-execution.
      if (activeTabIdRef.current !== targetTabId) {
        return;
      }

      const results = res.results || [];
      const summary = res.summary || null;

      if (mpSessionRef.current && currentStepKey) {
        const updatedSession = recordStepFillOutcome(
          mpSessionRef.current,
          currentStepKey,
          results,
          { stoppedEarly: Boolean(summary?.stoppedEarly) }
        );
        await commitSession(updatedSession);
      }

      setFillResults(results);
      setLastSummary(summary);
      await persistTabSnapshot(targetTabId, {
        url: pageContext?.url || '',
        origin: pageContext?.origin || null,
        detection,
        fillResults: results,
        aiAnswers: latestAiAnswers,
        lastSummary: summary,
      });

      const isFinal =
        Boolean(detection?.stepInfo?.hasSubmitControl) &&
        !detection?.stepInfo?.hasNextControl;
      const appStatus = summary?.stoppedEarly
        ? APPLICATION_STATUS.PAUSED
        : results.some((r) => r.outcome === 'failed_verification' || r.outcome === 'manual_action_required')
          ? APPLICATION_STATUS.NEEDS_ATTENTION
          : isFinal || results.some((r) => r.verified)
            ? APPLICATION_STATUS.READY_TO_REVIEW
            : APPLICATION_STATUS.NEEDS_ATTENTION;
      await recordHistorySnapshot({
        planSnapshot: effectivePlan,
        resultsSnapshot: results,
        status: appStatus,
      });
    } finally {
      setAutomationStage('');
      setBusy(null);
    }
  };

  const handleApplyLastApplication = async (selectedItems) => {
    const targetTabId = activeTabIdRef.current;
    if (!targetTabId || !consentGranted || !Array.isArray(selectedItems) || selectedItems.length === 0) {
      return;
    }

    setErrorMessage('');
    setInfoMessage('');
    setBusy('fill');
    try {
      const payload = selectedItems.map((item) => ({
        fieldId: item.fieldId,
        label: item.label,
        expectedType: item.expectedType || '',
        expectedName: item.expectedName || '',
        expectedLabel: item.expectedLabel || item.label || '',
        matchSource: item.matchSource || null,
        approved: true,
        value: item.value,
        allowOverwrite: false,
        reason: 'Reused from your previous application (user confirmed).',
      }));
      const res = await executeAutofillOnTab(targetTabId, payload);
      if (!res.ok) {
        setErrorMessage(res.error || 'Could not apply reusable fields.');
        return;
      }

      if (activeTabIdRef.current !== targetTabId) {
        return;
      }

      const incoming = res.results || [];
      const mergedResults = (() => {
        const ids = new Set(incoming.map((r) => r.fieldId));
        return [...fillResults.filter((r) => !ids.has(r.fieldId)), ...incoming];
      })();
      setFillResults(mergedResults);
      setLastSummary(res.summary || null);
      setInfoMessage(`Applied ${res.summary?.filled || 0} reusable field(s) from your last application.`);

      await persistTabSnapshot(targetTabId, {
        url: pageContext?.url || '',
        origin: pageContext?.origin || null,
        detection,
        fillResults: mergedResults,
        lastSummary: res.summary || null,
      });

      if (mpSessionRef.current && currentStepKey) {
        const updatedSession = recordStepFillOutcome(
          mpSessionRef.current,
          currentStepKey,
          incoming,
          { stoppedEarly: Boolean(res.summary?.stoppedEarly) }
        );
        await commitSession(updatedSession);
      }

      await recordHistorySnapshot({
        planSnapshot: computedPlan,
        resultsSnapshot: incoming,
        status: 'in_progress',
      });
    } finally {
      setBusy(null);
    }
  };

  const handleSaveToMemory = async (questionText, answerText, source = 'user_edited') => {
    const contextParts = [
      detection?.jobTitle || mpSessionRef.current?.jobTitle || '',
      detection?.companyName || mpSessionRef.current?.companyName || '',
    ].filter(Boolean);
    const jobContextHint =
      contextParts.length === 2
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
    await refreshSavedMemories();
    setInfoMessage('Saved answer to reusable Answer Memory.');
    return true;
  };

  const handleInlineFill = async (item, value, { saveToMemory = false } = {}) => {
    const targetTabId = activeTabIdRef.current;
    if (!targetTabId) return;
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setBusyFieldId(item.fieldId);
    try {
      const res = await executeAutofillOnTab(targetTabId, [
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

      if (saveToMemory && item.allowSaveToMemory && !isBlockedFromLocalMemory(item.label)) {
        // Save locally first so even non-regulated preferences (phone, availability, duration, relocation)
        // are reused immediately across future Google Forms and ATS pages.
        await saveLocalSavedAnswer(userId, {
          questionText: item.label,
          answerText: value,
          fieldType: item.type || 'text',
        });

        // Also persist non-sensitive reusable Q&A in backend AnswerMemory when allowed.
        if (item.matchSource !== 'manual_only_question') {
          const source =
            item.aiAnswer && value.trim() === item.aiAnswer.trim()
              ? 'user_approved'
              : 'user_edited';
          const contextParts = [
            detection?.jobTitle || mpSessionRef.current?.jobTitle || '',
            detection?.companyName || mpSessionRef.current?.companyName || '',
          ].filter(Boolean);
          const jobContextHint =
            contextParts.length === 2
              ? `${contextParts[0]} @ ${contextParts[1]}`
              : contextParts[0] || '';
          const memRes = await createAnswerMemory({
            questionText: item.label,
            answerText: value,
            source,
            jobContextHint,
          });
          if (!memRes.ok && memRes.status === 401 && onUnauthorized) {
            onUnauthorized(memRes.error);
          }
        }

        await refreshSavedMemories();
        setInfoMessage('Filled and saved to memory for future applications.');
      }
    } finally {
      setBusyFieldId(null);
    }
  };

  const handleExecutePreview = async () => {
    const targetTabId = activeTabIdRef.current;
    if (!reviewPlan || !targetTabId || !consentGranted) {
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

      const res = await executeAutofillOnTab(targetTabId, payload);
      if (!res.ok) {
        setErrorMessage(res.error || 'Autofill failed.');
        return;
      }

      const results = res.results || [];
      if (mpSessionRef.current && reviewStepKey) {
        const updatedSession = recordStepFillOutcome(
          mpSessionRef.current,
          reviewStepKey,
          results,
          { stoppedEarly: Boolean(res.summary?.stoppedEarly) }
        );
        await commitSession(updatedSession);
      }

      setFillResults(results);
      setLastSummary(res.summary || null);
      setReviewPlan(null);
      setReviewStepKey(null);
      await persistTabSnapshot(targetTabId, {
        url: pageContext?.url || '',
        detection,
        fillResults: results,
        lastSummary: res.summary || null,
      });
      await recordHistorySnapshot({
        planSnapshot: reviewPlan,
        resultsSnapshot: results,
        status: res.summary?.stoppedEarly ? 'incomplete' : 'ready_to_submit',
      });
    } finally {
      setBusy(null);
    }
  };

  const handleDownloadSavedResume = async () => {
    setErrorMessage('');
    const res = await downloadResumeFile();
    if (!res.ok) {
      if (res.status === 401 && onUnauthorized) {
        onUnauthorized(res.error);
        return;
      }
      setErrorMessage(res.error || 'Could not download your saved resume.');
      return;
    }
    const url = URL.createObjectURL(res.blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = res.fileName || resume?.originalFileName || 'resume.pdf';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setInfoMessage(`Downloaded ${anchor.download} — select it in the Resume upload field on the page.`);
  };

  const handleHighlightField = async (fieldId) => {
    const targetTabId = activeTabIdRef.current;
    if (!targetTabId) return;
    const res = await focusFieldOnTab(targetTabId, fieldId);
    if (!res.ok) {
      setErrorMessage('Could not locate that field on the page. Try Rescan page.');
    }
  };

  const handleCheckNextStep = async () => {
    const targetTabId = activeTabIdRef.current;
    if (!targetTabId) return;
    setErrorMessage('');
    setInfoMessage('');
    setBusy('transition');
    try {
      const prevFingerprint = currentStepKey || '';
      const response = await waitForStepTransitionOnTab(
        targetTabId,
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
        await syncScanWithSession(response.result, targetTabId, pageContext?.url);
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
    const targetTabId = activeTabIdRef.current;
    setBusy('stop');
    try {
      await stopAutofillOnTab(targetTabId);
      await stopActivePageDetection();
      setObserving(false);
      if (mpSessionRef.current) {
        await commitSession(
          setSessionStatus(mpSessionRef.current, MULTIPAGE_SESSION_STATUS.PAUSED)
        );
      }
      setInfoMessage('Automation paused. Progress is saved for this tab.');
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
      const nextTabId = response.tabId || activeTabIdRef.current || null;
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
    const targetTabId = activeTabIdRef.current;
    setErrorMessage('');
    setInfoMessage('');
    const target = findNextAttentionTarget(mpSessionRef.current);
    if (!target) {
      const fallback = detection?.stepInfo?.hasNextControl
        ? 'next'
        : detection?.stepInfo?.hasSubmitControl
          ? 'submit'
          : null;
      if (fallback && targetTabId) {
        await focusNavigationControlOnTab(targetTabId, fallback);
      }
      return;
    }
    if (target.kind === 'field') {
      await focusFieldOnTab(targetTabId, target.fieldId);
    } else if (target.kind === 'control') {
      const res = await focusNavigationControlOnTab(targetTabId, target.controlType);
      if (res.ok) {
        setInfoMessage(`Highlighted "${target.label}". Click it manually when ready.`);
      }
    }
  };

  const handleNavigateToStep = async (stepKey) => {
    const targetTabId = activeTabIdRef.current;
    const target = findNextAttentionTarget(mpSessionRef.current, stepKey);
    if (!target || target.kind !== 'navigate_url' || !targetTabId) return;
    const navRes = await navigateTabToSavedStep(
      targetTabId,
      target.url,
      mpSessionRef.current?.origin
    );
    if (!navRes.ok) {
      setErrorMessage(navRes.error || 'Unable to navigate to that step.');
    }
  };

  const handleEndSession = async () => {
    if (activeTabIdRef.current) {
      await clearMultiPageSession(activeTabIdRef.current);
    }
    mpSessionRef.current = null;
    setMpSession(null);
    setFillResults([]);
    setLastSummary(null);
  };

  if (initializing) {
    return <LoadingState message="Checking active tab..." />;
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
          onStop={() => stopAutofillOnTab(activeTabIdRef.current)}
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
  const companyName = jobMeta?.companyName || detection?.companyName || mpSession?.companyName || null;
  const jobTitle = jobMeta?.jobTitle || detection?.jobTitle || mpSession?.jobTitle || null;
  const jobLocation = jobMeta?.location || '';
  const hasJd = Boolean(jobMeta?.hasJd);
  const cleanUrl = sanitizeStepUrl(pageContext?.url || detection?.stepInfo?.sanitizedUrl || '');
  const headline =
    jobTitle && companyName
      ? `${companyName} · ${jobTitle}`
      : jobTitle || companyName || displayDomain || 'Home';

  const isBrowserPage = pageContext?.pageType === 'browser_page';
  const isPermissionRequired = pageContext?.pageType === 'permission_required';
  const isNoTab = pageContext?.pageType === 'no_tab';
  const isUnavailableTab = pageContext?.pageType === 'unavailable';
  const hasEditableFields = Boolean(detection?.fields?.length);
  const hasUnsupportedOnly =
    !hasEditableFields && Boolean(detection?.unsupportedFields?.length);
  const hasDetectedFields = hasEditableFields || hasUnsupportedOnly;
  const readyCount = autoFillItems.length;
  const needsCount = partitioned.needsInput.length;
  const filledCount = partitioned.filled.length;
  const skippedCount = partitioned.skipped.length;
  const isFinalStep =
    Boolean(detection?.stepInfo?.hasSubmitControl) &&
    !detection?.stepInfo?.hasNextControl;
  const isJobDetected = Boolean(detection?.isApplicationPage || hasEditableFields);
  const isFillingActive = busy === 'fill' || busy === 'ai';
  const isCompletionState = Boolean(
    lastSummary && !isFillingActive && (filledCount > 0 || skippedCount > 0)
  );
  const totalTracked = Math.max(1, filledCount + needsCount + skippedCount);
  const fillProgressPct = Math.min(100, Math.round((filledCount / totalTracked) * 100));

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
            {(displayDomain || cleanUrl || jobLocation) && (
              <p className="truncate text-[10px] text-slate-500">
                {[jobLocation || null, displayDomain || cleanUrl || null].filter(Boolean).join(' · ')}
              </p>
            )}
            {hasJd && (
              <p className="text-[10px] font-medium text-emerald-700">
                Job description detected
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <StatusBadge
            label={
              isCompletionState
                ? 'Review'
                : isFillingActive
                  ? 'Filling'
                  : isJobDetected
                    ? 'Job detected'
                    : hasUnsupportedOnly
                      ? 'Manual only'
                      : 'No form'
            }
            tone={
              isCompletionState
                ? 'emerald'
                : isFillingActive
                  ? 'indigo'
                  : isJobDetected
                    ? 'emerald'
                    : hasUnsupportedOnly
                      ? 'amber'
                      : 'slate'
            }
          />
        </div>
      </div>

      {/* Duplicate Application Warning (informational only — never blocks user) */}
      {existingAppMatch && !isCompletionState && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[10px] leading-snug text-amber-900"
        >
          <span className="font-semibold">Previously visited:</span>{' '}
          {existingAppMatch.jobTitle || existingAppMatch.domain || 'This role'}
          {existingAppMatch.date ? ` (${new Date(existingAppMatch.date).toLocaleDateString()})` : ''}
          {existingAppMatch.filledCount > 0 ? ` · ${existingAppMatch.filledCount} filled` : ''}.
          Review before applying again.
        </div>
      )}

      {/* First-Run Consent Gate — strictly blocks autofill until accepted */}
      {!consentGranted && (
        <FirstRunConsentCard busy={busy !== null} onAccept={onAcceptConsent} />
      )}

      {/* State A: One-time site permission, restricted page, or no active tab */}
      {isPermissionRequired ? (
        <section className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 text-center">
          <p className="text-xs font-semibold text-slate-900">
            Enable automatic job detection
          </p>
          <p className="text-[10px] leading-snug text-slate-600">
            Allow one-time site access so Autofy detects job pages, extracts job descriptions, and autofills automatically as you browse. Revoke anytime in Settings.
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleGrantSiteAccess}
            className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
          >
            {busy === 'permission' ? 'Waiting for Chrome...' : 'Allow site access'}
          </button>
        </section>
      ) : isBrowserPage || isNoTab || isUnavailableTab ? (
        <section className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5 text-center">
          <p className="text-xs font-medium text-slate-800">
            {isBrowserPage
              ? 'No job application on this page'
              : isNoTab
                ? 'No active tab detected'
                : 'Open Autofy inside Chrome'}
          </p>
          <p className="text-[10px] leading-snug text-slate-500">
            {isBrowserPage
              ? 'Chrome restricts extensions on internal browser pages and the Chrome Web Store. Switch to a job tab.'
              : pageContext?.reason || 'Switch to a job website tab to detect application forms.'}
          </p>
        </section>
      ) : null}

      {/* State C: Application In Progress / Multi-Page Tracking */}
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

      {/* State B / C / D: Job Detected, In Progress, Nothing to Fill, or Completion / Review */}
      {!isBrowserPage && !isPermissionRequired && !isNoTab && !isUnavailableTab && (
        !hasDetectedFields ? (
          <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 text-center">
            <p className="text-xs font-medium text-slate-800">
              No job application detected
            </p>
            <p className="text-[10px] text-slate-500">
              Open a job listing or application form, then scan to detect fields.
            </p>
            <div className="flex justify-center gap-1.5 pt-0.5">
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleRescan}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {busy === 'scan' ? 'Scanning...' : 'Scan page'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('docs')}
                className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
              >
                Analyze JD
              </button>
            </div>
          </section>
        ) : hasUnsupportedOnly ? (
          <section className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-center">
            <p className="text-xs font-semibold text-amber-900">
              Nothing to fill automatically on this page
            </p>
            <p className="text-[10px] text-amber-800">
              Only custom or unsupported controls were detected. Complete them manually below.
            </p>
          </section>
        ) : (
          consentGranted && (
            <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
              {/* Compact counters */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-lg bg-emerald-50/70 py-1.5">
                  <p className="text-xs font-semibold text-emerald-700">{filledCount}</p>
                  <p className="text-[10px] text-emerald-700">Filled</p>
                </div>
                <div className="rounded-lg bg-indigo-50/70 py-1.5">
                  <p className="text-xs font-semibold text-indigo-700">
                    {lastSummary ? needsCount : readyCount + (aiAutoFillEnabled ? eligibleAiQuestions.length : 0)}
                  </p>
                  <p className="text-[10px] text-indigo-700">
                    {lastSummary ? 'Pending' : 'Ready'}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-100 py-1.5">
                  <p className="text-xs font-semibold text-slate-700">{skippedCount}</p>
                  <p className="text-[10px] text-slate-600">Skipped</p>
                </div>
              </div>

              {(isFillingActive || isCompletionState) && (
                <div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isCompletionState ? 'bg-emerald-600' : 'bg-indigo-600'
                      }`}
                      style={{ width: `${isFillingActive ? Math.max(20, fillProgressPct) : fillProgressPct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[10px] text-slate-500">
                    {isFillingActive
                      ? automationStage ||
                        (busy === 'ai'
                          ? 'Drafting grounded answers from your verified profile and resume...'
                          : 'Filling and verifying supported fields on the active tab...')
                      : isFinalStep
                        ? 'Final review — check every field on the page and click Submit manually.'
                        : `${filledCount} verified, ${skippedCount} skipped. Review remaining items below.`}
                  </p>
                </div>
              )}

              {/* Primary actions */}
              {isFillingActive ? (
                <button
                  type="button"
                  onClick={handleStopSession}
                  className="w-full rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  Stop automation
                </button>
              ) : readyCount > 0 || (aiAutoFillEnabled && eligibleAiQuestions.length > 0) ? (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={handlePrimaryAutofill}
                    className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
                  >
                    {busy === 'prepare'
                      ? 'Opening review...'
                      : effectiveMode === 'ask_first'
                        ? `Review & Fill (${readyCount})`
                        : aiAutoFillEnabled && eligibleAiQuestions.length > 0
                          ? `Fill Application (${readyCount + eligibleAiQuestions.length})`
                          : `Fill Application (${readyCount})`}
                  </button>
                </div>
              ) : (
                <p className="rounded-lg bg-emerald-50/70 px-2.5 py-2 text-[10px] font-medium text-emerald-800">
                  {needsCount === 0
                    ? 'All supported fields are filled. Review the page and submit manually.'
                    : 'Automatic fields are complete. Finish the items needing input below.'}
                </p>
              )}

              {aiOptedIn &&
                effectiveMode === 'ask_first' &&
                eligibleAiQuestions.length > 0 &&
                !isFillingActive && (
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

              {consentGranted && !aiOptedIn && eligibleAiQuestions.length > 0 && !isFillingActive && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[10px] text-amber-900">
                  <span>AI answers are turned off for {eligibleAiQuestions.length} question{eligibleAiQuestions.length === 1 ? '' : 's'}.</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('settings')}
                    className="shrink-0 font-semibold text-indigo-700 underline hover:text-indigo-800"
                  >
                    Enable in Settings
                  </button>
                </div>
              )}

              {hasCoverLetterField && !isFillingActive && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-indigo-100 bg-indigo-50/50 px-2.5 py-1.5 text-[10px] text-indigo-800">
                  <span>Cover letter field detected (attach manually if file upload).</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('docs')}
                    className="shrink-0 font-semibold underline hover:text-indigo-900"
                  >
                    Draft
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span>
                  {detection?.stepInfo?.captchaDetected
                    ? 'CAPTCHA detected — complete manually.'
                    : 'Never clicks Next or Submit.'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowHomeOverview((prev) => !prev)}
                  className="font-medium text-indigo-600 hover:text-indigo-700"
                >
                  {showHomeOverview ? 'Hide Home' : 'Recent & Ready'}
                </button>
              </div>
            </section>
          )
        )
      )}

      {/* Last Application Reuse (only when a new job form is detected and safe reusable data exists) */}
      {consentGranted && hasEditableFields && reusePreview && (
        <LastApplicationReuseCard
          preview={reusePreview}
          busy={busy !== null}
          onApplySelected={handleApplyLastApplication}
        />
      )}

      {/* Attention Queue */}
      {consentGranted && partitioned.needsInput.length > 0 && (
        <NeedsInputList
          items={partitioned.needsInput}
          hasUploadedResume={hasResume}
          busyFieldId={busyFieldId}
          onInlineFill={handleInlineFill}
          onHighlightField={handleHighlightField}
          onDownloadResume={handleDownloadSavedResume}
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

      {/* State A: HOME Overview — always shown on non-job pages or toggled on job pages */}
      {(!isJobDetected || showHomeOverview) && (
        <HomeOverviewCard
          hasResume={hasResume}
          profilePercent={completion.percent}
          recentApplications={recentApps}
          onNavigate={onNavigate}
          onDeleteApplication={handleDeleteHistory}
          onMarkSubmitted={handleMarkSubmitted}
        />
      )}
    </div>
  );
}

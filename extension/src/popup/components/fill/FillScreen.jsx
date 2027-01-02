import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EXTENSION_MESSAGES,
  FILL_LIFECYCLE_STATES,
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
  analyzeJobDescription,
  createAnswerMemory,
  createLibraryEntry,
  downloadCoverLetterPdf,
  downloadOptimizedResumePdf,
  downloadResumeFile,
  fetchAnswerMemories,
  generateApplicationAnswers,
  generateCoverLetter,
} from '../../../services/api.js';
import {
  getLocalSavedAnswers,
  isBlockedFromLocalMemory,
  saveLocalSavedAnswer,
} from '../../../services/userAnswersStore.js';
import {
  APPLICATION_STATUS,
  APPLICATION_WORKFLOWS,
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
  executeRepeatableSectionsOnTab,
  focusFieldOnTab,
  hideOverlayOnTab,
  prepareAutofillPlan,
  prepareFormScanOnTab,
  stopAutofillOnTab,
  uploadFileOnTab,
} from '../../../services/autofill.js';
import {
  getActivePageDetectionResults,
  runActivePageScan,
  stopActivePageDetection,
} from '../../../services/formDetection.js';
import { extractJobFromActiveTab } from '../../../services/jobAnalysis.js';
import {
  completeJobApplicationContext,
  createJobContextId,
} from '../../../services/jobDocumentStore.js';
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
  invalidatePersonalLibraryCache,
  loadPersonalLibrarySafe,
} from '../../../services/personalLibraryClient.js';
import {
  findDocumentFields,
  runContextCoverLetterAutomation,
  runContextResumeUpload,
} from '../../utils/documentAutomation.js';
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
import { IconDownload, IconFormDoc } from '../ui/Icons.jsx';
import LoadingState from '../ui/LoadingState.jsx';
import FirstRunConsentCard from './FirstRunConsentCard.jsx';
import HomeOverviewCard from './HomeOverviewCard.jsx';
import LastApplicationReuseCard from './LastApplicationReuseCard.jsx';
import LiveFillProgressCard from './LiveFillProgressCard.jsx';
import MissingQuestionsCard from './MissingQuestionsCard.jsx';

export default function FillScreen({
  user,
  resume,
  profile,
  preferences,
  selectedJob = null,
  fillContext = null,
  onAcceptConsent,
  onNavigate,
  onUnauthorized,
  onClearGlobalBanners,
  historyOpenSignal = 0,
}) {
  const [pageContext, setPageContext] = useState(
    fillContext?.url
      ? { tabId: fillContext.tabId || null, url: fillContext.url, pageType: 'web' }
      : null
  );
  const [detection, setDetection] = useState(fillContext?.detection || null);
  const [observing, setObserving] = useState(Boolean(fillContext?.detection));
  const [activeTabId, setActiveTabId] = useState(fillContext?.tabId || null);

  const [initializing, setInitializing] = useState(!fillContext?.detection);
  const [busy, setBusy] = useState(null); // 'scan' | 'fill' | 'ai' | 'transition' | 'stop' | 'prepare' | null
  const [automationStage, setAutomationStage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const [fillResults, setFillResults] = useState([]);
  const [aiAnswers, setAiAnswers] = useState([]);
  const [lastSummary, setLastSummary] = useState(null);
  const [repeatableSummary, setRepeatableSummary] = useState(null);
  const [liveProgress, setLiveProgress] = useState(null);
  const [reviewPlan, setReviewPlan] = useState(null);
  const [reviewStepKey, setReviewStepKey] = useState(null);

  const [mpSession, setMpSession] = useState(null);
  const [jobMeta, setJobMeta] = useState(
    fillContext?.job && (fillContext.job.title || fillContext.job.company || fillContext.extractedJd)
      ? {
          jobTitle: fillContext.job.title || '',
          companyName: fillContext.job.company || '',
          location: fillContext.job.location || '',
          hasJd: Boolean(fillContext.extractedJd && fillContext.extractedJd.length >= 40),
        }
      : null
  );
  const [recentApps, setRecentApps] = useState([]);
  const [lastApp, setLastApp] = useState(null);
  const [savedMemories, setSavedMemories] = useState([]);
  const [personalLibrary, setPersonalLibrary] = useState(null);
  const [showHomeOverview, setShowHomeOverview] = useState(false);
  const [tabLifecycleState, setTabLifecycleState] = useState(null);
  const [activeBackgroundTabCount, setActiveBackgroundTabCount] = useState(0);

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
  const autoStartKeyRef = useRef('');
  const lastResumeVersionRef = useRef(resume?.resumeVersion || resume?.updatedAt || '');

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
    // When backend AnswerMemory responds cleanly, prefer server entries so explicit server deletions
    // are respected and duplicate conflicting answers never override user edits.
    if (remoteRes?.ok && Array.isArray(remoteRes.data?.items)) {
      const remoteList = remoteRes.data.items;
      const remoteKeys = new Set(
        remoteList.map((m) => String(m?.questionText || '').trim().toLowerCase().replace(/\s+/g, ' '))
      );
      const uniqueLocal = localList.filter(
        (m) => !remoteKeys.has(String(m?.questionText || '').trim().toLowerCase().replace(/\s+/g, ' '))
      );
      setSavedMemories([...remoteList, ...uniqueLocal]);
    } else {
      setSavedMemories(localList);
    }
  }, [userId]);

  useEffect(() => {
    refreshSavedMemories();
    if (userId) {
      loadPersonalLibrarySafe({ userId }).then((snap) => setPersonalLibrary(snap));
    } else {
      setPersonalLibrary(null);
    }
  }, [refreshSavedMemories, userId]);

  // Invalidate cached AI drafts whenever the user uploads a new resume version
  // so stale facts from a previous resume can never leak into a new application.
  useEffect(() => {
    const currentVersion = resume?.resumeVersion || resume?.updatedAt || '';
    if (lastResumeVersionRef.current && currentVersion && lastResumeVersionRef.current !== currentVersion) {
      aiDraftCacheRef.current = { key: '', answers: [] };
      setAiAnswers([]);
    }
    lastResumeVersionRef.current = currentVersion;
  }, [resume?.resumeVersion, resume?.updatedAt]);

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
        const skipScan = Boolean(ctx?.site?.skipFormScan);
        if (tabChanged || ctx?.pageType !== 'web' || skipScan) {
          setDetection(null);
          setJobMeta(null);
          setObserving(false);
          setFillResults([]);
          setAiAnswers([]);
          setLastSummary(null);
          setRepeatableSummary(null);
          setLiveProgress(null);
          setReviewPlan(null);
          setReviewStepKey(null);
          setMpSession(null);
          mpSessionRef.current = null;
          setTabLifecycleState(null);
          setErrorMessage('');
          setInfoMessage('');
          setShowHomeOverview(false);
        }

        if (!nextTabId || ctx?.pageType !== 'web' || skipScan) {
          refreshHistory(ctx?.url || '').catch(() => {});
          return;
        }

        const [cached, restoredSession, savedTab, bgRes, bgListRes] = await Promise.all([
          getActivePageDetectionResults(),
          loadMultiPageSession(nextTabId, ctx.url),
          loadTabState(nextTabId, ctx.url),
          typeof chrome !== 'undefined' && chrome.runtime?.sendMessage
            ? chrome.runtime
                .sendMessage({
                  type: EXTENSION_MESSAGES.FILL_SESSION_GET,
                  tabId: nextTabId,
                  url: ctx.url,
                })
                .catch(() => null)
            : Promise.resolve(null),
          typeof chrome !== 'undefined' && chrome.runtime?.sendMessage
            ? chrome.runtime
                .sendMessage({ type: EXTENSION_MESSAGES.FILL_SESSION_LIST })
                .catch(() => null)
            : Promise.resolve(null),
        ]);
        if (requestId !== syncRequestIdRef.current) return;

        // Refresh application history in the background without blocking tab-switch rendering.
        refreshHistory(ctx?.url || '').catch(() => {});

        if (bgListRes?.ok && Array.isArray(bgListRes.sessions)) {
          const activeCount = bgListRes.sessions.filter((s) =>
            [
              FILL_LIFECYCLE_STATES.FILLING,
              FILL_LIFECYCLE_STATES.CONTINUING,
              FILL_LIFECYCLE_STATES.DETECTING_NEXT,
              FILL_LIFECYCLE_STATES.WAITING_TRANSITION,
            ].includes(s?.lifecycleState)
          ).length;
          setActiveBackgroundTabCount(activeCount);
        }

        const bgSession = bgRes?.ok ? bgRes.session : null;
        if (bgSession) {
          setTabLifecycleState(bgSession.lifecycleState || null);
          if (bgSession.detection && !cached.ok) {
            setDetection(bgSession.detection);
          }
          if (Array.isArray(bgSession.fillResults) && bgSession.fillResults.length > 0) {
            setFillResults(bgSession.fillResults);
          }
          if (Array.isArray(bgSession.aiAnswers) && bgSession.aiAnswers.length > 0) {
            setAiAnswers(bgSession.aiAnswers);
          }
          if (bgSession.lastSummary) {
            setLastSummary(bgSession.lastSummary);
          }
          if (bgSession.repeatableSummary) {
            setRepeatableSummary(bgSession.repeatableSummary);
          }
          if (bgSession.error) {
            setErrorMessage(bgSession.error);
          }
        } else {
          setTabLifecycleState(null);
        }

        setMpSession(restoredSession);
        mpSessionRef.current = restoredSession;

        const cachedResult = cached.ok ? cached.result : null;
        const bestDetection = cachedResult || bgSession?.detection || savedTab?.detection || null;
        if (savedTab?.jobMeta) {
          setJobMeta(savedTab.jobMeta);
        }
        if (bestDetection) {
          setDetection(bestDetection);
          setObserving(Boolean(cached.observing));
          if (!bgSession && savedTab && !forceRescan && (!cachedResult || savedTab.lastSummary)) {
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
            activeTabIdRef.current = resolvedTabId;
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
          activeTabIdRef.current &&
          message.tabId === activeTabIdRef.current
        ) {
          scheduleTabSync(kind !== 'activated');
          return;
        }
        if (kind === 'removed' && activeTabIdRef.current && message.tabId === activeTabIdRef.current) {
          scheduleTabSync(false);
        }
        return;
      }

      if (message?.type === EXTENSION_MESSAGES.AUTOFILL_PROGRESS) {
        const progressTabId = sender?.tab?.id ?? message?.tabId;
        if (!activeTabIdRef.current || !progressTabId || progressTabId !== activeTabIdRef.current) {
          return;
        }
        if (message.progress) {
          setLiveProgress(message.progress);
        }
        return;
      }

      if (message?.type === EXTENSION_MESSAGES.FILL_SESSION_UPDATED && message.session) {
        const s = message.session;
        if (!activeTabIdRef.current || s.tabId !== activeTabIdRef.current) {
          return;
        }
        setTabLifecycleState(s.lifecycleState || null);
        if (s.detection) setDetection(s.detection);
        if (Array.isArray(s.fillResults)) setFillResults(s.fillResults);
        if (Array.isArray(s.aiAnswers)) setAiAnswers(s.aiAnswers);
        if (s.lastSummary !== undefined) setLastSummary(s.lastSummary);
        if (s.repeatableSummary !== undefined) setRepeatableSummary(s.repeatableSummary);
        if (Array.isArray(s.docNotices) && s.docNotices.length > 0) {
          setInfoMessage(s.docNotices.join(' '));
        }
        if (s.error) {
          setErrorMessage(s.error);
        }
        if (
          [
            FILL_LIFECYCLE_STATES.FILLING,
            FILL_LIFECYCLE_STATES.CONTINUING,
            FILL_LIFECYCLE_STATES.DETECTING_NEXT,
          ].includes(s.lifecycleState)
        ) {
          setBusy('fill');
        } else if (
          [
            FILL_LIFECYCLE_STATES.WAITING_TRANSITION,
            FILL_LIFECYCLE_STATES.WAITING_USER_INPUT,
            FILL_LIFECYCLE_STATES.PAUSED,
            FILL_LIFECYCLE_STATES.COMPLETED,
            FILL_LIFECYCLE_STATES.FAILED,
          ].includes(s.lifecycleState)
        ) {
          setBusy(null);
          setLiveProgress(null);
          setAutomationStage('');
        }
        return;
      }

      if (message?.type !== EXTENSION_MESSAGES.DETECTION_UPDATED) {
        return;
      }
      const detTabId = sender?.tab?.id ?? message?.tabId;
      if (!activeTabIdRef.current || !detTabId || detTabId !== activeTabIdRef.current) {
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
      personalLibrary,
      jobContext: {
        jobTitle: jobMeta?.jobTitle || detection?.jobTitle || selectedJob?.title || '',
        companyName: jobMeta?.companyName || detection?.companyName || selectedJob?.company || '',
        jobDescription: fillContext?.extractedJd || '',
      },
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
  }, [detection, profile, savedMemories, personalLibrary, hasResume, currentStepKey, mpSession, aiAnswers, jobMeta, selectedJob, fillContext?.extractedJd]);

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

  const activeJobContextId = useMemo(
    () =>
      fillContext?.jobContextId ||
      createJobContextId({
        url: pageContext?.url || fillContext?.url || detection?.stepInfo?.sanitizedUrl || '',
        jobTitle:
          jobMeta?.jobTitle ||
          fillContext?.job?.title ||
          detection?.jobTitle ||
          selectedJob?.title ||
          '',
        companyName:
          jobMeta?.companyName ||
          fillContext?.job?.company ||
          detection?.companyName ||
          selectedJob?.company ||
          '',
        tabId: activeTabId,
      }),
    [fillContext, pageContext?.url, detection, jobMeta, selectedJob, activeTabId]
  );

  const recordHistorySnapshot = useCallback(
    async ({ planSnapshot, resultsSnapshot, status }) => {
      if (!userId || !Array.isArray(resultsSnapshot) || resultsSnapshot.length === 0) {
        return;
      }
      const record = buildApplicationRecord({
        userId,
        workflow: APPLICATION_WORKFLOWS.FILL_ASSISTED,
        url: pageContext?.url || detection?.stepInfo?.sanitizedUrl || '',
        domain: detection?.domain || pageContext?.domain || '',
        companyName: detection?.companyName || mpSessionRef.current?.companyName || '',
        jobTitle: detection?.jobTitle || mpSessionRef.current?.jobTitle || '',
        status,
        resume,
        plan: planSnapshot,
        fillResults: resultsSnapshot,
      });
      await saveApplicationRecord(userId, record, {
        workflow: APPLICATION_WORKFLOWS.FILL_ASSISTED,
      });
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
    // Clear temporary job-specific resume/cover letter association on completion
    // so the user's original resume is automatically restored as default for future jobs.
    if (activeJobContextId) {
      await completeJobApplicationContext(userId, activeJobContextId);
    }
    setInfoMessage('Marked as submitted by you. Original resume remains the default for new applications.');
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
      const freshPersonalLibrary = await loadPersonalLibrarySafe({ userId });
      setPersonalLibrary(freshPersonalLibrary);
      const planRes = await prepareAutofillPlan({
        fields: detection.fields,
        hasUploadedResume: hasResume,
        userId,
        answerMemories: savedMemories,
        personalLibrary: freshPersonalLibrary,
        jobContext: {
          jobTitle: jobMeta?.jobTitle || detection?.jobTitle || selectedJob?.title || '',
          companyName: jobMeta?.companyName || detection?.companyName || selectedJob?.company || '',
          jobDescription: fillContext?.extractedJd || '',
        },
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
    setLiveProgress({ stage: 'scanning', total: detection?.fields?.length || 0, sectionHeading: '' });
    setAutomationStage('Reading application form...');
    try {
      let currentDetection = detection;
      // Safely discover lazy/collapsed sections and re-scan the full form before filling.
      const fullScan = await prepareFormScanOnTab(targetTabId);
      if (fullScan.ok && fullScan.result?.ok) {
        currentDetection = fullScan.result;
        setDetection(fullScan.result);
        setObserving(Boolean(fullScan.observing));
      }

      let activeSession = await syncScanWithSession(
        currentDetection,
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

      setAutomationStage('Matching resume, profile & Answer Memory...');
      const hasMultiEntries = Boolean(
        (profile?.education?.length || 0) > 0 ||
        (profile?.experience?.length || 0) + (profile?.internships?.length || 0) > 0 ||
        (profile?.projects?.length || 0) > 0 ||
        (profile?.certifications?.length || 0) > 0
      );
      const freshPersonalLibrary = await loadPersonalLibrarySafe({ userId });
      setPersonalLibrary(freshPersonalLibrary);
      const refreshedBasePlan = buildAutofillPlan({
        fields: currentDetection.fields || [],
        profile,
        answerMemories: savedMemories,
        personalLibrary: freshPersonalLibrary,
        jobContext: {
          jobTitle: jobMeta?.jobTitle || currentDetection?.jobTitle || selectedJob?.title || '',
          companyName: jobMeta?.companyName || currentDetection?.companyName || selectedJob?.company || '',
          jobDescription: fillContext?.extractedJd || '',
        },
        hasUploadedResume: hasResume,
        deferRepeatableSections: hasMultiEntries,
      });
      const stepKeyNow = currentDetection?.stepInfo?.stepFingerprint || currentStepKey;
      const stepRecordNow =
        stepKeyNow && activeSession?.steps?.[stepKeyNow]
          ? activeSession.steps[stepKeyNow]
          : null;
      let effectivePlan = applySessionProgressToPlan(refreshedBasePlan, stepRecordNow);
      let latestAiAnswers = aiAnswers;
      const docFields = findDocumentFields(currentDetection.fields || []);
      const docNotices = [];

      // Automatic job-specific cover letter generation (required OR optional fields).
      let coverLetterOutcome = null;
      if (docFields.hasCoverLetterField) {
        setAutomationStage('Preparing job-specific cover letter...');
        let jdInfo = {
          jobTitle: jobMeta?.jobTitle || fillContext?.job?.title || currentDetection?.jobTitle || '',
          companyName: jobMeta?.companyName || fillContext?.job?.company || currentDetection?.companyName || '',
          location: jobMeta?.location || fillContext?.job?.location || '',
          url: pageContext?.url || fillContext?.url || '',
          jobDescription: fillContext?.extractedJd || fillContext?.job?.jobDescription || '',
          jobAnalysisId: fillContext?.jobAnalysisId || null,
        };
        if (!jdInfo.jobDescription || jdInfo.jobDescription.length < 60) {
          const extracted = await extractJobFromActiveTab().catch(() => null);
          if (extracted?.ok) {
            jdInfo = {
              ...jdInfo,
              jobTitle: extracted.jobTitle || jdInfo.jobTitle,
              companyName: extracted.companyName || jdInfo.companyName,
              location: extracted.location || jdInfo.location,
              jobDescription: extracted.jobDescription || jdInfo.jobDescription,
            };
          }
        }

        const candidateFullName =
          profile?.personal?.fullName ||
          [profile?.personal?.firstName, profile?.personal?.lastName].filter(Boolean).join(' ') ||
          resume?.parsedData?.personal?.fullName ||
          '';

        coverLetterOutcome = await runContextCoverLetterAutomation({
          userId,
          jobContextId: activeJobContextId,
          jobInfo: jdInfo,
          candidateFullName,
          originalResume: resume,
          targetTabId,
          coverLetterTextFields: docFields.coverLetterTextFields,
          coverLetterFileFields: docFields.coverLetterFileFields,
          analyzeJob: analyzeJobDescription,
          generateLetter: generateCoverLetter,
          downloadLetterPdf: downloadCoverLetterPdf,
          uploadFile: uploadFileOnTab,
        });

        if (coverLetterOutcome?.status === 401 && onUnauthorized) {
          onUnauthorized(coverLetterOutcome.error);
          return;
        }

        if (coverLetterOutcome?.ok && coverLetterOutcome.text && docFields.coverLetterTextFields.length > 0) {
          const textIds = new Set(docFields.coverLetterTextFields.map((f) => f.id));
          effectivePlan = effectivePlan.map((item) =>
            textIds.has(item.fieldId) && !String(item.currentValue || '').trim()
              ? {
                  ...item,
                  proposedValue: coverLetterOutcome.text,
                  status: MATCH_STATUS.READY,
                  matchSource: 'cover_letter',
                  confidence: 0.9,
                  approved: true,
                  reason: 'Generated cover letter for this role.',
                }
              : item
          );
        }

        if (coverLetterOutcome?.fileResult?.ok && coverLetterOutcome.fileResult.verified) {
          docNotices.push(`Cover letter attached (${coverLetterOutcome.fileResult.fileName}).`);
        } else if (coverLetterOutcome?.fileResult?.manualFallback) {
          docNotices.push(`Cover letter needs manual upload: ${coverLetterOutcome.fileResult.reason}`);
        } else if (coverLetterOutcome?.attempted && !coverLetterOutcome.ok && coverLetterOutcome.error) {
          docNotices.push(coverLetterOutcome.error);
        }
      }

      if (aiAutoFillEnabled && selectEligibleAiQuestions(effectivePlan).length > 0) {
        setAutomationStage('Reading job description & drafting answers...');
        const aiDrafts = await fetchAiDraftsForCurrentPage(effectivePlan);
        if (aiDrafts.ok) {
          latestAiAnswers = aiDrafts.answers;
          effectivePlan = mergeAiAnswersIntoPlan(effectivePlan, aiDrafts.answers);
        } else if (aiDrafts.status === 401) {
          return;
        } else {
          setInfoMessage(`${aiDrafts.error} Standard profile fields were still filled.`);
        }
      }

      setAutomationStage('Filling and verifying fields...');
      const payload = buildDirectAutofillPayload(effectivePlan, {
        allowAiAnswers: aiAutoFillEnabled,
      });
      // Delegate standard step execution to durable MV3 service worker when no cover letter
      // field needs inline popup handling so closing the side panel never aborts step 1!
      if (
        !docFields.hasCoverLetterField &&
        typeof chrome !== 'undefined' &&
        chrome.runtime?.sendMessage
      ) {
        const bgStart = await chrome.runtime
          .sendMessage({
            type: EXTENSION_MESSAGES.FILL_SESSION_START,
            tabId: targetTabId,
            userId,
            url: pageContext?.url || currentDetection?.stepInfo?.sanitizedUrl || '',
            jobContext: {
              jobTitle: jobMeta?.jobTitle || currentDetection?.jobTitle || selectedJob?.title || '',
              companyName: jobMeta?.companyName || currentDetection?.companyName || selectedJob?.company || '',
              location: jobMeta?.location || selectedJob?.location || '',
              jobDescription: fillContext?.extractedJd || '',
            },
            jobContextId: activeJobContextId,
            allowAiAnswers: aiAutoFillEnabled,
            isContinuation: false,
          })
          .catch(() => null);

        if (bgStart && !bgStart.busy) {
          if (!bgStart.ok) {
            if (activeTabIdRef.current === targetTabId) {
              setErrorMessage(bgStart.error || 'Autofill failed.');
            }
            return;
          }
          const bgResults = Array.isArray(bgStart.results) ? bgStart.results : [];
          const bgSummary = bgStart.summary || bgStart.session?.lastSummary || null;
          if (mpSessionRef.current && stepKeyNow && activeTabIdRef.current === targetTabId) {
            const updatedSession = recordStepFillOutcome(
              mpSessionRef.current,
              stepKeyNow,
              bgResults,
              { stoppedEarly: Boolean(bgSummary?.stoppedEarly) }
            );
            await commitSession(updatedSession);
          }
          if (activeTabIdRef.current === targetTabId) {
            setTabLifecycleState(bgStart.session?.lifecycleState || null);
            setFillResults(bgResults);
            setLastSummary(bgSummary);
            setRepeatableSummary(bgStart.repeatableSummary || bgStart.session?.repeatableSummary || null);
            if (Array.isArray(bgStart.session?.docNotices) && bgStart.session.docNotices.length > 0) {
              setInfoMessage(bgStart.session.docNotices.join(' '));
            }
            setLiveProgress(null);
          }
          const isFinalBg =
            Boolean(currentDetection?.stepInfo?.hasSubmitControl) &&
            !currentDetection?.stepInfo?.hasNextControl;
          const bgStatus = bgSummary?.stoppedEarly
            ? APPLICATION_STATUS.PAUSED
            : bgResults.some((r) => r.outcome === 'failed_verification' || r.outcome === 'manual_action_required')
              ? APPLICATION_STATUS.NEEDS_ATTENTION
              : isFinalBg || bgResults.some((r) => r.verified)
                ? APPLICATION_STATUS.READY_TO_REVIEW
                : APPLICATION_STATUS.NEEDS_ATTENTION;
          await recordHistorySnapshot({
            planSnapshot: effectivePlan,
            resultsSnapshot: bgResults,
            status: bgStatus,
          });
          return;
        }
      }

      // Register background Fill session BEFORE execution so switching tabs or closing
      // the side panel mid-run never drops progress or multi-step continuation.
      if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
        chrome.runtime
          .sendMessage({
            type: EXTENSION_MESSAGES.FILL_SESSION_UPDATE,
            tabId: targetTabId,
            patch: {
              userId,
              url: pageContext?.url || currentDetection?.stepInfo?.sanitizedUrl || '',
              allowAiAnswers: aiAutoFillEnabled,
              autoContinue: true,
              lifecycleState: FILL_LIFECYCLE_STATES.FILLING,
              detection: currentDetection,
              fieldsCount: currentDetection?.fields?.length || 0,
              currentStepKey: stepKeyNow,
              jobContext: {
                jobTitle: jobMeta?.jobTitle || currentDetection?.jobTitle || '',
                companyName: jobMeta?.companyName || currentDetection?.companyName || '',
                location: jobMeta?.location || '',
                url: pageContext?.url || '',
              },
              resumeVersion: resume?.resumeVersion || resume?.updatedAt || null,
              resumeFileName: resume?.originalFileName || '',
            },
          })
          .catch(() => {});
      }
      setLiveProgress({
        stage: 'filling',
        total: payload.length,
        currentIndex: 0,
        filled: 0,
        alreadyPopulated: 0,
        unresolved: 0,
        skipped: 0,
        pending: payload.length,
      });
      const res = await executeAutofillOnTab(targetTabId, payload, {
        monitorContext: {
          profile,
          answerMemories: null,
          personalLibrary: null,
          jobContext: {
            jobTitle: jobMeta?.jobTitle || fillContext?.job?.title || currentDetection?.jobTitle || '',
            companyName: jobMeta?.companyName || fillContext?.job?.company || currentDetection?.companyName || '',
            jobDescription: fillContext?.extractedJd || fillContext?.job?.jobDescription || '',
          },
          hasUploadedResume: hasResume,
        },
      });
      if (!res.ok) {
        if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
          chrome.runtime
            .sendMessage({
              type: EXTENSION_MESSAGES.FILL_SESSION_UPDATE,
              tabId: targetTabId,
              patch: {
                lifecycleState: FILL_LIFECYCLE_STATES.FAILED,
                autoContinue: false,
                error: res.error || 'Autofill failed.',
              },
            })
            .catch(() => {});
        }
        if (activeTabIdRef.current === targetTabId) {
          setErrorMessage(res.error || 'Autofill failed.');
        }
        return;
      }

      const results = res.results || [];
      let summary = res.summary ? { ...res.summary } : null;
      let repResult = null;
      const isStillFocused = () => activeTabIdRef.current === targetTabId;

      // Automatic verified resume upload (job-specific resume ONLY when bound to THIS exact
      // jobContextId; otherwise original uploaded resume).
      if (!summary?.stoppedEarly && docFields.resumeUploadFields.length > 0) {
        if (isStillFocused()) setAutomationStage('Attaching resume...');
        const resumeUploadOutcome = await runContextResumeUpload({
          userId,
          jobContextId: activeJobContextId,
          originalResume: resume,
          targetTabId,
          resumeUploadFields: docFields.resumeUploadFields,
          downloadOriginal: downloadResumeFile,
          downloadJobSpecific: downloadOptimizedResumePdf,
          uploadFile: uploadFileOnTab,
        });
        if (resumeUploadOutcome?.status === 401 && onUnauthorized) {
          onUnauthorized(resumeUploadOutcome.reason);
          return;
        }
        if (resumeUploadOutcome?.attempted) {
          if (resumeUploadOutcome.verified) {
            docNotices.push(`Resume attached (${resumeUploadOutcome.fileName}).`);
          } else if (resumeUploadOutcome.manualFallback) {
            docNotices.push(
              `Resume needs manual upload (${resumeUploadOutcome.fileName}): ${resumeUploadOutcome.results?.[0]?.reason || resumeUploadOutcome.reason || 'Select the file manually.'}`
            );
          }
        }
      }

      if (docNotices.length > 0 && isStillFocused()) {
        setInfoMessage(docNotices.join(' '));
      }

      // Dynamically add & fill remaining repeatable section entries (Education, Experience,
      // Projects, Certifications) from the user's real saved profile when not stopped early.
      if (!summary?.stoppedEarly && hasMultiEntries) {
        if (isStillFocused()) setAutomationStage("Adding your résumé's entries...");
        const repRes = await executeRepeatableSectionsOnTab(targetTabId, profile);
        if (repRes?.ok && repRes.sections?.length > 0) {
          repResult = repRes;
          summary = {
            ...summary,
            stoppedEarly: Boolean(summary?.stoppedEarly || repRes.summary?.stoppedEarly),
            repeatableEntriesAdded: Number(repRes.summary?.entriesAdded || 0),
            repeatableEntriesFilled: Number(repRes.summary?.entriesFilled || 0),
            repeatableEntriesFailed: Number(repRes.summary?.entriesFailed || 0),
          };
        }
      }

      if (mpSessionRef.current && stepKeyNow && isStillFocused()) {
        const updatedSession = recordStepFillOutcome(
          mpSessionRef.current,
          stepKeyNow,
          results,
          { stoppedEarly: Boolean(summary?.stoppedEarly) }
        );
        await commitSession(updatedSession);
      }

      const finalStepSubmit =
        Boolean(currentDetection?.stepInfo?.hasSubmitControl) &&
        !currentDetection?.stepInfo?.hasNextControl;
      const hasUnresolvedAttention = results.some(
        (r) =>
          r?.outcome === 'failed_verification' ||
          r?.outcome === 'manual_action_required'
      );
      const nextLifecycleState = summary?.stoppedEarly
        ? FILL_LIFECYCLE_STATES.PAUSED
        : finalStepSubmit
          ? hasUnresolvedAttention
            ? FILL_LIFECYCLE_STATES.WAITING_USER_INPUT
            : FILL_LIFECYCLE_STATES.COMPLETED
          : hasUnresolvedAttention
            ? FILL_LIFECYCLE_STATES.WAITING_USER_INPUT
            : FILL_LIFECYCLE_STATES.WAITING_TRANSITION;
      const nextAutoContinue = !summary?.stoppedEarly && !finalStepSubmit;

      if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
        chrome.runtime
          .sendMessage({
            type: EXTENSION_MESSAGES.FILL_SESSION_UPDATE,
            tabId: targetTabId,
            patch: {
              detection: currentDetection,
              fieldsCount: currentDetection?.fields?.length || 0,
              currentStepKey: stepKeyNow,
              processedStepFingerprints: stepKeyNow ? [stepKeyNow] : [],
              stepCount: stepKeyNow ? 1 : 0,
              fillResults: results,
              aiAnswers: latestAiAnswers,
              lastSummary: summary,
              repeatableSummary: repResult,
              docNotices,
              lifecycleState: nextLifecycleState,
              autoContinue: nextAutoContinue,
              error: '',
            },
          })
          .catch(() => {});
      }

      // Always persist tab snapshot for targetTabId even if user switched tabs mid-run.
      await persistTabSnapshot(targetTabId, {
        url: pageContext?.url || '',
        origin: pageContext?.origin || null,
        detection: currentDetection,
        fillResults: results,
        aiAnswers: latestAiAnswers,
        lastSummary: summary,
      });

      // Only update visible React UI state if user is still viewing this tab.
      if (isStillFocused()) {
        setTabLifecycleState(nextLifecycleState);
        setFillResults(results);
        setLastSummary(summary);
        setRepeatableSummary(repResult);
        setLiveProgress(null);
      }

      const isFinal =
        Boolean(currentDetection?.stepInfo?.hasSubmitControl) &&
        !currentDetection?.stepInfo?.hasNextControl;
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

  // When navigated here via "Fill Application →" on ApplicationFoundScreen,
  // start filling the detected form exactly once (after consent).
  useEffect(() => {
    if (!fillContext?.autoStartFill) return;
    if (!consentGranted || busy !== null || !activeTabId || !detection?.fields?.length) return;
    const runKey = fillContext.detectionKey || `${activeTabId}::${fillContext.url || ''}`;
    if (autoStartKeyRef.current === runKey) return;
    autoStartKeyRef.current = runKey;
    handlePrimaryAutofill();
  }, [fillContext, consentGranted, busy, activeTabId, detection]); // eslint-disable-line react-hooks/exhaustive-deps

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
      const res = await executeAutofillOnTab(targetTabId, payload, {
        monitorContext: {
          profile,
          answerMemories: null,
          personalLibrary: null,
          jobContext: {
            jobTitle: jobMeta?.jobTitle || fillContext?.job?.title || detection?.jobTitle || '',
            companyName: jobMeta?.companyName || fillContext?.job?.company || detection?.companyName || '',
            jobDescription: fillContext?.extractedJd || fillContext?.job?.jobDescription || '',
          },
          hasUploadedResume: hasResume,
        },
      });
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

      const res = await executeAutofillOnTab(targetTabId, payload, {
        monitorContext: {
          profile,
          answerMemories: null,
          personalLibrary: null,
          jobContext: {
            jobTitle: jobMeta?.jobTitle || fillContext?.job?.title || detection?.jobTitle || '',
            companyName: jobMeta?.companyName || fillContext?.job?.company || detection?.companyName || '',
            jobDescription: fillContext?.extractedJd || fillContext?.job?.jobDescription || '',
          },
          hasUploadedResume: hasResume,
        },
      });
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

  const handleFillAndRemember = async (item, value, { saveToMemory = false } = {}) => {
    const targetTabId = activeTabIdRef.current;
    if (!targetTabId || !consentGranted) {
      return { ok: false, error: 'Active browser tab is unavailable.' };
    }

    const payload = [
      {
        fieldId: item.fieldId,
        label: item.label,
        expectedType: item.expectedType || item.type || '',
        expectedName: item.expectedName || '',
        expectedLabel: item.expectedLabel || item.label || '',
        ...(item.sectionHeading ? { sectionHeading: item.sectionHeading } : {}),
        matchSource: item.matchSource || null,
        approved: true,
        value,
        allowOverwrite: item.status === MATCH_STATUS.CONFLICT_EXISTING,
        reason: 'User-confirmed answer.',
      },
    ];

    const res = await executeAutofillOnTab(targetTabId, payload);
    if (!res.ok) {
      return { ok: false, error: res.error || 'Could not fill this field.' };
    }

    const outcome = res.results?.[0] || null;
    if (!outcome || !outcome.verified) {
      return {
        ok: false,
        error: outcome?.reason || 'The webpage did not accept this value.',
      };
    }

    // Merge verified outcome into live results & session progress.
    const nextResults = [
      ...fillResults.filter((r) => r.fieldId !== item.fieldId),
      outcome,
    ];
    setFillResults(nextResults);
    if (mpSessionRef.current && currentStepKey) {
      const updatedSession = recordStepFillOutcome(
        mpSessionRef.current,
        currentStepKey,
        [outcome],
        { allowVerifiedDowngrade: false }
      );
      await commitSession(updatedSession);
    }
    await persistTabSnapshot(targetTabId, {
      url: pageContext?.url || '',
      origin: pageContext?.origin || null,
      detection,
      fillResults: nextResults,
      aiAnswers,
      lastSummary,
    });

    // Save ONLY verified, user-confirmed, non-blocked answers into persistent Answer Memory.
    // Wait for backend database save confirmation BEFORE displaying a saved message!
    if (saveToMemory && userId && !isBlockedFromLocalMemory(item.label || '')) {
      const resolvedHintTitle =
        jobMeta?.jobTitle || detection?.jobTitle || mpSessionRef.current?.jobTitle || selectedJob?.title || '';
      const resolvedHintCompany =
        jobMeta?.companyName || detection?.companyName || mpSessionRef.current?.companyName || selectedJob?.company || '';
      const jobContextHint = [resolvedHintTitle, resolvedHintCompany].filter(Boolean).join(' @ ').slice(0, 190);

      let remoteRes = null;
      try {
        remoteRes = await createAnswerMemory({
          questionText: item.label,
          answerText: value,
          source: 'user_custom',
          jobContextHint,
        });
      } catch {
        remoteRes = { ok: false, error: 'Network error while saving answer.' };
      }

      if (remoteRes?.ok) {
        // Also persist cleanly into Personal Answer Library (Question + Answer pair)
        // without blocking or failing if the question already exists (409).
        createLibraryEntry({ question: item.label, answer: value })
          .then((libRes) => {
            if (libRes?.ok) invalidatePersonalLibraryCache(userId);
          })
          .catch(() => {});
        await refreshSavedMemories();
        setInfoMessage('Filled, verified, and saved to Personal Answer Library.');
        return { ok: true, memorySaved: true };
      }

      if (remoteRes?.status === 401 && onUnauthorized) {
        onUnauthorized(remoteRes.error);
        return { ok: true, memorySaved: false, memoryError: 'Session expired. Sign in to save answers.' };
      }

      // Honest feedback: do NOT pretend a failed save succeeded in the cloud database.
      const saveErr =
        remoteRes?.error || 'Could not save to Answer Memory right now. Please check your connection and try again.';
      await saveLocalSavedAnswer(userId, {
        questionText: item.label,
        answerText: value,
        fieldType: item.type || 'text',
      }).catch(() => {});
      await refreshSavedMemories();
      setErrorMessage(`Filled on the page, but cloud save failed: ${saveErr} (kept locally for retry).`);
      return { ok: true, memorySaved: false, memoryError: saveErr };
    }

    setInfoMessage('Filled and verified on the page.');
    return { ok: true };
  };

  const handleHighlightField = async (
    fieldId,
    { attention = false, chipLabel = 'Answer it', stopMonitoring = false } = {}
  ) => {
    const targetTabId = activeTabIdRef.current;
    if (!targetTabId) return;
    const res = await focusFieldOnTab(targetTabId, fieldId, {
      attention,
      chipLabel,
      stopMonitoring,
    });
    if (stopMonitoring) {
      setTabLifecycleState(FILL_LIFECYCLE_STATES.PAUSED);
      setObserving(false);
    }
    if (!res.ok) {
      setErrorMessage('Could not locate that field on the page. Try opening the form step again.');
    }
  };

  const handleHideOnPage = async () => {
    const targetTabId = activeTabIdRef.current;
    if (!targetTabId) return;
    await hideOverlayOnTab(targetTabId);
  };

  const handleJumpToNextTarget = async (nextItem) => {
    const targetTabId = activeTabIdRef.current;
    if (!targetTabId) return;
    // Take Me There hands control cleanly back to the user: stop monitoring & filling first.
    await stopAutofillOnTab(targetTabId);
    setTabLifecycleState(FILL_LIFECYCLE_STATES.PAUSED);
    setObserving(false);
    if (nextItem?.fieldId && !nextItem.isUnsupportedWidget) {
      const chipLabel =
        nextItem.attentionKind === 'resume_upload' || nextItem.type === 'file'
          ? 'Upload file'
          : 'Answer it';
      await handleHighlightField(nextItem.fieldId, {
        attention: true,
        chipLabel,
        stopMonitoring: true,
      });
      return;
    }
    await handleTakeMeThere();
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
      if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage && targetTabId) {
        await chrome.runtime
          .sendMessage({
            type: EXTENSION_MESSAGES.FILL_SESSION_STOP,
            tabId: targetTabId,
          })
          .catch(() => {});
      }
      setTabLifecycleState(FILL_LIFECYCLE_STATES.PAUSED);
      setObserving(false);
      if (mpSessionRef.current) {
        await commitSession(
          setSessionStatus(mpSessionRef.current, MULTIPAGE_SESSION_STATUS.PAUSED)
        );
      }
      setInfoMessage('Automation paused for this tab. Other tabs are unaffected.');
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
  const companyName = jobMeta?.companyName || detection?.companyName || mpSession?.companyName || selectedJob?.company || null;
  const jobTitle = jobMeta?.jobTitle || detection?.jobTitle || mpSession?.jobTitle || selectedJob?.title || null;
  const jobLocation = jobMeta?.location || selectedJob?.location || '';
  const hasJd = Boolean(jobMeta?.hasJd);
  const resumeDisplayName = resume?.originalFileName || 'No résumé uploaded';

  const isBrowserPage = pageContext?.pageType === 'browser_page';
  const isPermissionRequired = pageContext?.pageType === 'permission_required';
  const isNoTab = pageContext?.pageType === 'no_tab';
  const isUnavailableTab = pageContext?.pageType === 'unavailable';
  const hasEditableFields = Boolean(detection?.fields?.length);
  const hasUnsupportedOnly =
    !hasEditableFields && Boolean(detection?.unsupportedFields?.length);
  const hasDetectedFields = hasEditableFields || hasUnsupportedOnly;
  const readyCount = autoFillItems.length;
  const filledCount = partitioned.filled.length;
  const unresolvedItems = partitioned.needsInput.filter((it) => it.attentionKind !== 'ready_pending');
  const unresolvedCount = unresolvedItems.length;
  const skippedCount = partitioned.skipped.length;
  const aiReviewItems = partitioned.filled.filter(
    (it) => it.matchSource === 'open_ended_question' && it.value
  );
  const countryLabel = (() => {
    const loc = `${jobLocation || ''} ${detection?.domain || ''}`.toLowerCase();
    if (/\bindia\b|\.in\b/.test(loc)) return 'India';
    if (/\bunited\s*states\b|\busa\b/.test(loc)) return 'United States';
    if (/\bunited\s*kingdom\b|\buk\b/.test(loc)) return 'United Kingdom';
    if (/\bcanada\b/.test(loc)) return 'Canada';
    return '';
  })();
  const totalDetected = detection?.fields?.length || 0;
  const isFinalStep =
    Boolean(detection?.stepInfo?.hasSubmitControl) &&
    !detection?.stepInfo?.hasNextControl;
  const isFillingActive = busy === 'fill' || busy === 'ai';
  const isCompletionState = Boolean(lastSummary && !isFillingActive);
  const showFocusedProgressView = isFillingActive || busy === 'scan' || isCompletionState;
  const pendingCount = isCompletionState
    ? 0
    : Math.max(0, totalDetected - filledCount - unresolvedCount - skippedCount);
  const primaryCount =
    effectiveMode === 'ask_first'
      ? readyCount
      : readyCount + (aiAutoFillEnabled ? eligibleAiQuestions.length : 0);

  const LIFECYCLE_LABELS = {
    [FILL_LIFECYCLE_STATES.DETECTING]: 'Detecting application',
    [FILL_LIFECYCLE_STATES.READY_TO_FILL]: 'Ready to fill',
    [FILL_LIFECYCLE_STATES.FILLING]: 'Filling current section',
    [FILL_LIFECYCLE_STATES.WAITING_TRANSITION]: 'Waiting for next section',
    [FILL_LIFECYCLE_STATES.DETECTING_NEXT]: 'Detecting next section',
    [FILL_LIFECYCLE_STATES.CONTINUING]: 'Continuing automation',
    [FILL_LIFECYCLE_STATES.WAITING_USER_INPUT]: 'Waiting for your input',
    [FILL_LIFECYCLE_STATES.PAUSED]: 'Paused',
    [FILL_LIFECYCLE_STATES.COMPLETED]: 'Completed',
    [FILL_LIFECYCLE_STATES.FAILED]: 'Failed',
  };
  const lifecycleLabel = tabLifecycleState ? LIFECYCLE_LABELS[tabLifecycleState] || '' : '';

  return (
    <div className="space-y-3">
      {(lifecycleLabel || activeBackgroundTabCount > 1) && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-2 rounded-[4px] border border-[#dfd8ca] bg-[#faf8f4] px-2.5 py-1 text-[10px] font-medium text-[#3b4441]"
        >
          <span className="truncate">{lifecycleLabel || 'Fill Application active'}</span>
          {activeBackgroundTabCount > 1 && (
            <span className="shrink-0 font-semibold text-[#114239]">
              {activeBackgroundTabCount} tabs active
            </span>
          )}
        </div>
      )}
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="info" message={infoMessage} onDismiss={() => setInfoMessage('')} />
      )}

      {/* First-Run Consent Gate — strictly blocks autofill until accepted */}
      {!consentGranted && (
        <FirstRunConsentCard busy={busy !== null} onAccept={onAcceptConsent} />
      )}

      {/* State A: One-time site permission, restricted page, or no active tab */}
      {isPermissionRequired ? (
        <section className="space-y-2.5 rounded-[2px] border border-[#dcd5c8] bg-white p-4 text-center shadow-[0_1px_3px_rgba(16,55,48,0.05)]">
          <p className="text-[14px] font-bold text-[#114239]">
            Enable automatic job detection
          </p>
          <p className="text-[12px] leading-snug text-[#4c5652]">
            Allow one-time site access so Autofy detects job pages, extracts job descriptions, and autofills automatically. Revoke anytime in Settings.
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleGrantSiteAccess}
            className="h-10 w-full rounded-[2px] bg-[#114239] px-3 text-[13px] font-semibold text-white transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/40 disabled:opacity-60"
          >
            {busy === 'permission' ? 'Waiting for Chrome...' : 'Allow site access'}
          </button>
        </section>
      ) : isBrowserPage || isNoTab || isUnavailableTab ? (
        <section className="space-y-1.5 rounded-[2px] border border-[#dcd5c8] bg-white p-4 text-center shadow-[0_1px_3px_rgba(16,55,48,0.05)]">
          <p className="text-[14px] font-bold text-[#114239]">
            {isBrowserPage
              ? 'No job application on this page'
              : isNoTab
                ? 'No active tab detected'
                : 'Open Autofy inside Chrome'}
          </p>
          <p className="text-[12px] leading-snug text-[#5c6562]">
            {isBrowserPage
              ? 'Chrome restricts extensions on internal browser pages. Switch to a job tab.'
              : pageContext?.reason || 'Switch to a job website tab to detect application forms.'}
          </p>
        </section>
      ) : showFocusedProgressView ? (
        <LiveFillProgressCard
          liveProgress={liveProgress}
          busy={busy}
          automationStage={automationStage}
          sectionsDetected={detection?.sectionsDetected || []}
          totalDetected={totalDetected}
          completedCount={filledCount}
          pendingCount={pendingCount}
          unresolvedCount={unresolvedCount}
          skippedCount={skippedCount}
          unresolvedItems={unresolvedItems}
          aiReviewItems={aiReviewItems}
          resumeFileName={hasResume ? resumeDisplayName : ''}
          countryLabel={countryLabel}
          repeatableSummary={repeatableSummary}
          isFinalStep={isFinalStep}
          isStopped={Boolean(lastSummary?.stoppedEarly)}
          onStop={handleStopSession}
          onTakeMeThere={handleJumpToNextTarget}
          onHideOnPage={handleHideOnPage}
          onHighlightField={(fieldId) => handleHighlightField(fieldId, { attention: true })}
          onReviewAiItem={(aiItem) => handleHighlightField(aiItem.fieldId, { attention: false })}
          missingQuestionsNode={
            consentGranted && unresolvedItems.length > 0 ? (
              <MissingQuestionsCard
                items={unresolvedItems}
                busy={busy !== null}
                hasResume={hasResume}
                onFillAndRemember={handleFillAndRemember}
                onHighlightField={(fieldId) => handleHighlightField(fieldId, { attention: true })}
                onDownloadResume={handleDownloadSavedResume}
              />
            ) : null
          }
        />
      ) : (
        <>
          {/* Primary Application Card (matches Screenshot 4) */}
          <section className="rounded-[2px] border border-[#dcd5c8] bg-white shadow-[0_1px_3px_rgba(16,55,48,0.05)]">
            <div className="p-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center text-[#18221f]">
                  <IconFormDoc className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[16px] font-bold leading-snug tracking-[-0.015em] text-[#114239]">
                    {hasEditableFields
                      ? 'Application form found'
                      : hasUnsupportedOnly
                        ? 'Manual form controls found'
                        : selectedJob?.title
                          ? 'Ready for application'
                          : 'No job application detected'}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#4c5652]">
                    {hasEditableFields
                      ? 'We fill it from your résumé.'
                      : hasUnsupportedOnly
                        ? 'Only custom or unsupported controls were detected.'
                        : selectedJob?.company
                          ? `Opened ${selectedJob.title} at ${selectedJob.company}.`
                          : 'Waiting for an application form to appear.'}
                  </p>

                  {(jobTitle || companyName) && (
                    <p className="mt-1 truncate text-[11px] font-medium text-[#5c6562]">
                      {[jobTitle, companyName, jobLocation].filter(Boolean).join(' · ')}
                    </p>
                  )}

                  {fillContext?.tailoredResumeTitle && (
                    <p className="mt-1 inline-block rounded-[3px] border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      Tailored copy saved · Original résumé unchanged
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => onNavigate('docs')}
                    className="mt-2.5 text-left text-[12px] font-semibold text-[#114239] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
                  >
                    {hasJd ? 'Job description ready · Tailor résumé?' : 'Tailor first? Paste the job description'}
                  </button>
                </div>
              </div>
            </div>

            {/* Resume row: "Goes in with" + Change + Download */}
            <div className="flex items-center justify-between gap-2.5 border-t border-[#ece6da] px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  aria-hidden="true"
                  className="flex h-9 w-8 shrink-0 items-center justify-center rounded-[2px] border border-[#ddd6c8] bg-[#faf8f4] text-[#5c6562]"
                >
                  <IconFormDoc className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-[#6a726f]">Goes in with</p>
                  <p className="truncate text-[12px] font-bold text-[#18221f]">
                    {resumeDisplayName}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigate('profile', { profileTab: 'resume' })}
                  className="h-8 rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 text-[11px] font-semibold text-[#1b2b27] transition hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
                >
                  {hasResume ? 'Change' : 'Upload'}
                </button>
                {hasResume && (
                  <button
                    type="button"
                    onClick={handleDownloadSavedResume}
                    aria-label="Download saved resume"
                    title="Download saved resume"
                    className="flex h-8 w-8 items-center justify-center rounded-[4px] text-[#4c5652] transition hover:bg-[#f6f2e9] hover:text-[#114239] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
                  >
                    <IconDownload className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Primary Action Button directly beneath card (matches Screenshot 4) */}
          {isFillingActive ? (
            <button
              type="button"
              onClick={handleStopSession}
              className="h-10 w-full rounded-[2px] border border-rose-300 bg-rose-50 px-3 text-[13px] font-semibold text-rose-700 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              Stop automation
            </button>
          ) : hasEditableFields && consentGranted && primaryCount > 0 ? (
            <button
              type="button"
              disabled={busy !== null}
              onClick={handlePrimaryAutofill}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-[2px] bg-[#114239] px-3 text-[13px] font-semibold text-white transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239] focus-visible:ring-offset-1 disabled:opacity-60"
            >
              <span>
                {busy === 'prepare'
                  ? 'Opening review...'
                  : effectiveMode === 'ask_first'
                    ? `Review & fill (${readyCount}) →`
                    : 'Fill application →'}
              </span>
            </button>
          ) : null}

          {!isFillingActive && !isCompletionState && (
            <p className="text-center text-[11px] text-[#5c6562]">
              {detection?.stepInfo?.captchaDetected
                ? 'CAPTCHA detected — complete manually.'
                : hasEditableFields
                  ? `${totalDetected} field${totalDetected === 1 ? '' : 's'} detected · Never clicks Next or Submit automatically.`
                  : displayDomain
                    ? `Viewing ${displayDomain}`
                    : 'Open an application form to autofill.'}
            </p>
          )}

          {existingAppMatch && !isCompletionState && (
            <div
              role="status"
              className="rounded-[4px] border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] leading-snug text-amber-900"
            >
              <span className="font-semibold">Previously visited:</span>{' '}
              {existingAppMatch.jobTitle || existingAppMatch.domain || 'This role'}
              {existingAppMatch.date ? ` (${new Date(existingAppMatch.date).toLocaleDateString()})` : ''}
              {existingAppMatch.filledCount > 0 ? ` · ${existingAppMatch.filledCount} filled` : ''}.
              Review before applying again.
            </div>
          )}

          {consentGranted && !aiOptedIn && eligibleAiQuestions.length > 0 && !isFillingActive && (
            <div className="flex items-center justify-between gap-2 rounded-[4px] border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-[10px] text-amber-900">
              <span>AI answers are turned off for {eligibleAiQuestions.length} question{eligibleAiQuestions.length === 1 ? '' : 's'}.</span>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="shrink-0 font-semibold text-[#114239] underline"
              >
                Enable in Settings
              </button>
            </div>
          )}

          {aiOptedIn &&
            effectiveMode === 'ask_first' &&
            eligibleAiQuestions.length > 0 &&
            !isFillingActive && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleDraftAiAnswersOnly}
                className="w-full rounded-[4px] border border-[#d8d1c4] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#114239] hover:bg-[#faf8f4] disabled:opacity-60"
              >
                {busy === 'ai'
                  ? 'Drafting AI answers...'
                  : `Draft AI answers for review (${eligibleAiQuestions.length})`}
              </button>
            )}

          {hasCoverLetterField && !isFillingActive && (
            <div className="flex items-center justify-between gap-2 rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 py-1.5 text-[11px] text-[#3b4441]">
              <span>Cover letter field detected (attach manually if file upload).</span>
              <button
                type="button"
                onClick={() => onNavigate('docs')}
                className="shrink-0 font-semibold text-[#114239] underline"
              >
                Draft
              </button>
            </div>
          )}
        </>
      )}

      {/* Multi-Page Tracking */}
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

      {/* Last Application Reuse */}
      {consentGranted && hasEditableFields && reusePreview && (
        <LastApplicationReuseCard
          preview={reusePreview}
          busy={busy !== null}
          onApplySelected={handleApplyLastApplication}
        />
      )}

      {/* Application History drawer only when opened from Profile Menu */}
      {showHomeOverview && (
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

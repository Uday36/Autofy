import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APP_NAME,
  AUTOFILL_MODES,
  EXTENSION_MESSAGES,
  TASK_STATUSES,
} from '../../../shared/constants.js';
import {
  fetchBackendHealth,
  fetchCurrentResume,
  fetchProfile,
  logoutCurrentSession,
  restoreSession,
  sendEmailOtp,
  verifyEmailOtp,
} from '../services/api.js';
import { AUTH_STORAGE_KEY } from '../services/authStorage.js';
import {
  DEFAULT_PREFERENCES,
  getPreferences,
  savePreferences,
} from '../services/preferences.js';
import {
  getActivePageDetectionResults,
  runActivePageScan,
} from '../services/formDetection.js';
import { extractJobFromActiveTab } from '../services/jobAnalysis.js';
import {
  buildJobContextFingerprint,
  clearJobContextForTab,
  getRetainedJobContext,
  saveJobContextForTab,
} from '../services/jobContextStore.js';
import { getActivePageContext } from '../services/pageContext.js';
import { requestSiteAccessPermission } from '../services/permissions.js';
import { invalidatePersonalLibraryCache } from '../services/personalLibraryClient.js';
import {
  closeAssistantWindow,
  isRunningInSidePanel,
  openSidePanel,
} from '../services/sidePanel.js';
import {
  DEFAULT_TAB_UI_STATE,
  clearAllTabUiStates,
  clearTabUiState,
  loadTabUiState,
  normalizeTabUiState,
  saveTabUiState,
} from '../services/tabStateStore.js';
import AgentProgressCard from './components/apply/AgentProgressCard.jsx';
import AutoApplyScreen from './components/apply/AutoApplyScreen.jsx';
import {
  findActiveAutoApplyTaskForTab,
  mapTaskToSession,
} from './components/apply/mapTaskToSession.js';
import AuthScreen from './components/auth/AuthScreen.jsx';
import DocsScreen from './components/docs/DocsScreen.jsx';
import AutoEmailScreen from './components/email/AutoEmailScreen.jsx';
import ApplicationFoundScreen from './components/fill/ApplicationFoundScreen.jsx';
import FillScreen from './components/fill/FillScreen.jsx';
import JobContextScreen from './components/fill/JobContextScreen.jsx';
import HomeScreen from './components/home/HomeScreen.jsx';
import AppHeader from './components/layout/AppHeader.jsx';
import BottomNav from './components/layout/BottomNav.jsx';
import ProfileMenu from './components/layout/ProfileMenu.jsx';
import PersonalLibraryScreen from './components/library/PersonalLibraryScreen.jsx';
import ProfileHubScreen from './components/profile/ProfileHubScreen.jsx';
import SettingsScreen from './components/settings/SettingsScreen.jsx';
import Banner from './components/ui/Banner.jsx';
import LoadingState from './components/ui/LoadingState.jsx';
import {
  AI_ANSWERS_AVAILABLE,
  isDetectedApplicationForm,
} from './utils/fillWorkflow.js';

export default function App() {
  const [authState, setAuthState] = useState({
    loading: true,
    authenticated: false,
    user: null,
  });

  const [activeView, setActiveView] = useState('fill'); // 'fill' | 'docs' | 'profile' | 'settings'
  const [homeFeature, setHomeFeature] = useState(null); // null | 'job' | 'found' | 'fill' | 'email' | 'apply'
  const [navHistory, setNavHistory] = useState([]); // Stack of { activeView, homeFeature, profileInitialTab }
  const navHistoryRef = useRef([]);
  navHistoryRef.current = navHistory;
  const [selectedJob, setSelectedJob] = useState(null);
  const [fillSessionContext, setFillSessionContext] = useState(null);
  const [activeJobContext, setActiveJobContext] = useState(null);
  const [waitingForForm, setWaitingForForm] = useState(false);
  const [dismissedDetectionKey, setDismissedDetectionKey] = useState('');
  const [pastedJd, setPastedJd] = useState('');
  const [activeTabId, setActiveTabId] = useState(null);
  const [activeTabAutoApplyTask, setActiveTabAutoApplyTask] = useState(null);
  const [reviewingTaskId, setReviewingTaskId] = useState('');
  const [tabUiHydrated, setTabUiHydrated] = useState(false);
  const autoApplySyncSeqRef = useRef(0);
  const tabUiHydratedRef = useRef(false);
  tabUiHydratedRef.current = tabUiHydrated;
  const activeTabIdRef = useRef(null);
  const activeTabUrlRef = useRef('');
  const tabUiCacheRef = useRef(new Map());
  const tabSwitchSeqRef = useRef(0);
  const authUserIdRef = useRef('');
  const inspectReqIdRef = useRef(0);
  const openFoundReqIdRef = useRef(0);
  const autoOpenedKeyRef = useRef('');
  const lastJobFpRef = useRef('');
  const detectTimerRef = useRef(null);
  const delayedDetectTimersRef = useRef([]);
  const homeFeatureRef = useRef(null);
  const activeViewRef = useRef('fill');
  const dismissedKeyRef = useRef('');
  const activeJobContextRef = useRef(null);
  const waitingForFormRef = useRef(false);
  const selectedJobRef = useRef(null);
  const fillSessionContextRef = useRef(null);
  const pastedJdRef = useRef('');
  homeFeatureRef.current = homeFeature;
  activeViewRef.current = activeView;
  dismissedKeyRef.current = dismissedDetectionKey;
  activeJobContextRef.current = activeJobContext;
  waitingForFormRef.current = waitingForForm;
  selectedJobRef.current = selectedJob;
  fillSessionContextRef.current = fillSessionContext;
  pastedJdRef.current = pastedJd;
  const [profileInitialTab, setProfileInitialTab] = useState('profile');
  const [historyOpenSignal, setHistoryOpenSignal] = useState(0);
  const profileInitialTabRef = useRef('profile');
  profileInitialTabRef.current = profileInitialTab;
  authUserIdRef.current = authState.user?.id || authState.user?._id || '';
  const inSidePanel = isRunningInSidePanel();
  const [emailStep, setEmailStep] = useState('email'); // 'email' | 'otp'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const [busyAction, setBusyAction] = useState(null); // 'google' | 'send-otp' | 'verify-otp' | 'logout' | null
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [summaryData, setSummaryData] = useState({
    loading: false,
    resume: null,
    profile: null,
  });

  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [health, setHealth] = useState({
    loading: true,
    ok: false,
    data: null,
  });

  const checkHealth = useCallback(async () => {
    setHealth((prev) => ({ ...prev, loading: true }));
    const result = await fetchBackendHealth();
    setHealth({
      loading: false,
      ok: result.ok,
      data: result.data || null,
    });
  }, []);

  const getTabUiCacheKey = useCallback((tabId, userId = authUserIdRef.current) => {
    return `${userId || 'anon'}:${tabId}`;
  }, []);

  const readCurrentUiSnapshot = useCallback(() => {
    return normalizeTabUiState({
      activeView: activeViewRef.current,
      homeFeature: homeFeatureRef.current,
      navHistory: navHistoryRef.current,
      profileInitialTab: profileInitialTabRef.current,
      selectedJob: selectedJobRef.current,
      fillSessionContext: fillSessionContextRef.current,
      waitingForForm: waitingForFormRef.current,
      dismissedDetectionKey: dismissedKeyRef.current,
      pastedJd: pastedJdRef.current,
    });
  }, []);

  const applyUiStateToView = useCallback((rawState, { tabId = activeTabIdRef.current } = {}) => {
    const next = normalizeTabUiState(rawState);
    if (Number.isInteger(tabId)) {
      activeTabIdRef.current = tabId;
      setActiveTabId(tabId);
    }
    activeViewRef.current = next.activeView;
    homeFeatureRef.current = next.homeFeature;
    navHistoryRef.current = next.navHistory;
    profileInitialTabRef.current = next.profileInitialTab;
    selectedJobRef.current = next.selectedJob;
    fillSessionContextRef.current = next.fillSessionContext;
    waitingForFormRef.current = next.waitingForForm;
    dismissedKeyRef.current = next.dismissedDetectionKey;
    pastedJdRef.current = next.pastedJd;

    setActiveView(next.activeView);
    setHomeFeature(next.homeFeature);
    setNavHistory(next.navHistory);
    setProfileInitialTab(next.profileInitialTab);
    setSelectedJob(next.selectedJob);
    setFillSessionContext(next.fillSessionContext);
    setWaitingForForm(next.waitingForForm);
    setDismissedDetectionKey(next.dismissedDetectionKey);
    setPastedJd(next.pastedJd);
  }, []);

  const commitTabUiState = useCallback(
    (tabId, patch, { persist = true, url = '', userId = authUserIdRef.current } = {}) => {
      const targetTabId = Number.isInteger(tabId) ? tabId : activeTabIdRef.current;
      const isCurrentTab = targetTabId === activeTabIdRef.current;
      const cacheKey = Number.isInteger(targetTabId) ? getTabUiCacheKey(targetTabId, userId) : '';
      const base =
        (cacheKey && tabUiCacheRef.current.get(cacheKey)) ||
        (isCurrentTab ? readCurrentUiSnapshot() : { ...DEFAULT_TAB_UI_STATE });
      const next = normalizeTabUiState({ ...base, ...patch });

      if (cacheKey) {
        tabUiCacheRef.current.set(cacheKey, next);
      }
      if (isCurrentTab) {
        applyUiStateToView(next, { tabId: targetTabId });
      }
      if (persist && Number.isInteger(targetTabId) && targetTabId > 0) {
        saveTabUiState(targetTabId, next, {
          userId,
          url: url || (isCurrentTab ? activeTabUrlRef.current : ''),
        }).catch(() => {});
      }
      return next;
    },
    [applyUiStateToView, getTabUiCacheKey, readCurrentUiSnapshot]
  );

  const syncActiveTabAutoApplyTask = useCallback(async (targetTabId) => {
    const seq = ++autoApplySyncSeqRef.current;
    if (
      !authUserIdRef.current ||
      !Number.isInteger(targetTabId) ||
      targetTabId <= 0 ||
      typeof chrome === 'undefined' ||
      !chrome.runtime?.sendMessage
    ) {
      setActiveTabAutoApplyTask(null);
      return null;
    }
    try {
      const res = await chrome.runtime.sendMessage({
        type: EXTENSION_MESSAGES.TASK_LIST,
        activeOnly: true,
      });
      if (seq !== autoApplySyncSeqRef.current || activeTabIdRef.current !== targetTabId) {
        return null;
      }
      const matched = res?.ok ? findActiveAutoApplyTaskForTab(res.tasks || [], targetTabId) : null;
      setActiveTabAutoApplyTask(matched);
      return matched;
    } catch {
      if (seq === autoApplySyncSeqRef.current && activeTabIdRef.current === targetTabId) {
        setActiveTabAutoApplyTask(null);
      }
      return null;
    }
  }, []);

  // Re-sync whenever auth finishes restoring OR activeTabId changes (covers panel reopen race).
  useEffect(() => {
    if (authState.authenticated && Number.isInteger(activeTabId) && activeTabId > 0) {
      syncActiveTabAutoApplyTask(activeTabId).catch(() => {});
    }
  }, [authState.authenticated, activeTabId, syncActiveTabAutoApplyTask]);

  const hydrateTabUi = useCallback(
    async ({ tabId = null, currentUrl = '', userId = authUserIdRef.current, instantFromCache = false } = {}) => {
      const seq = ++tabSwitchSeqRef.current;
      if (Number.isInteger(tabId) && tabId > 0 && instantFromCache) {
        const cached = tabUiCacheRef.current.get(getTabUiCacheKey(tabId, userId));
        activeTabIdRef.current = tabId;
        setActiveTabId(tabId);
        activeJobContextRef.current = null;
        setActiveJobContext(null);
        autoOpenedKeyRef.current = '';
        lastJobFpRef.current = '';
        setErrorMessage('');
        setSuccessMessage('');
        applyUiStateToView(cached || DEFAULT_TAB_UI_STATE, { tabId });
      }

      if (!Number.isInteger(tabId) || tabId <= 0) {
        setTabUiHydrated(true);
        return { tabId: null, state: DEFAULT_TAB_UI_STATE, changed: false };
      }

      const saved = await loadTabUiState(tabId, { userId, currentUrl });
      if (seq !== tabSwitchSeqRef.current) {
        return { tabId, state: null, stale: true };
      }

      const resolved = saved ? normalizeTabUiState(saved) : { ...DEFAULT_TAB_UI_STATE };
      tabUiCacheRef.current.set(getTabUiCacheKey(tabId, userId), resolved);
      activeTabIdRef.current = tabId;
      activeTabUrlRef.current = currentUrl || saved?.url || '';
      setActiveTabId(tabId);
      applyUiStateToView(resolved, { tabId });
      setTabUiHydrated(true);
      setActiveTabAutoApplyTask(null);
      syncActiveTabAutoApplyTask(tabId).catch(() => {});
      return { tabId, state: resolved, changed: false, stale: false };
    },
    [applyUiStateToView, getTabUiCacheKey, syncActiveTabAutoApplyTask]
  );

  const handleUnauthorized = useCallback((message) => {
    invalidatePersonalLibraryCache();
    tabUiCacheRef.current.clear();
    clearAllTabUiStates().catch(() => {});
    setActiveTabAutoApplyTask(null);
    setReviewingTaskId('');
    setAuthState({ loading: false, authenticated: false, user: null });
    setTabUiHydrated(false);
    applyUiStateToView(DEFAULT_TAB_UI_STATE);
    setSummaryData({ loading: false, resume: null, profile: null });
    setErrorMessage(message || 'Your session expired. Please sign in again.');
  }, [applyUiStateToView]);

  const loadWorkspaceSummary = useCallback(async () => {
    setSummaryData((prev) => ({ ...prev, loading: true }));
    const [resumeRes, profileRes] = await Promise.all([
      fetchCurrentResume(),
      fetchProfile(),
    ]);

    if (
      (!resumeRes.ok && resumeRes.status === 401) ||
      (!profileRes.ok && profileRes.status === 401)
    ) {
      handleUnauthorized(resumeRes.error || profileRes.error);
      return;
    }

    setSummaryData({
      loading: false,
      resume: resumeRes.ok ? resumeRes.data?.resume || null : null,
      profile: profileRes.ok ? profileRes.data?.profile || null : null,
    });
  }, [handleUnauthorized]);

  const loadSession = useCallback(async () => {
    setAuthState((prev) => ({ ...prev, loading: true }));
    const result = await restoreSession();
    setAuthState({
      loading: false,
      authenticated: result.authenticated,
      user: result.user,
    });
    if (result.error) {
      setErrorMessage(result.error);
    }
  }, []);

  useEffect(() => {
    loadSession();
    checkHealth();
  }, [loadSession, checkHealth]);

  useEffect(() => {
    const uid = authState.user?.id || authState.user?._id || '';
    invalidatePersonalLibraryCache();
    getPreferences({ userId: uid }).then(setPreferences);
  }, [authState.user?.id, authState.user?._id]);

  const openApplicationFound = useCallback(async ({ tabId, url, detection }) => {
    if (!isDetectedApplicationForm(detection)) return false;
    if (Number.isInteger(tabId) && activeTabIdRef.current !== null && tabId !== activeTabIdRef.current) {
      return false;
    }
    const cleanUrl = String(url || detection?.stepInfo?.sanitizedUrl || '').split('#')[0];
    const fp = String(detection?.stepInfo?.stepFingerprint || '');
    const detKey = `${tabId || 'tab'}::${cleanUrl}::${fp}`;

    // Never hijack another active workflow (Fill, Auto Apply, Auto Email, Docs, Profile, Settings).
    // Allow auto-transition from Home (null) OR from Job Context / Waiting for form ('job').
    if (
      activeViewRef.current !== 'fill' ||
      (homeFeatureRef.current !== null && homeFeatureRef.current !== 'job')
    ) {
      return false;
    }
    if (detKey === autoOpenedKeyRef.current || detKey === dismissedKeyRef.current) {
      return false;
    }

    const openReqId = ++openFoundReqIdRef.current;
    autoOpenedKeyRef.current = detKey;

    const retainedRaw = Number.isInteger(tabId) ? await getRetainedJobContext(tabId, url) : null;
    if (
      openReqId !== openFoundReqIdRef.current ||
      (Number.isInteger(tabId) && activeTabIdRef.current !== null && tabId !== activeTabIdRef.current)
    ) {
      return false;
    }
    // Strictly NEVER fall back to another tab's activeJobContextRef!
    const retained =
      retainedRaw ||
      (activeJobContextRef.current &&
      Number.isInteger(tabId) &&
      activeJobContextRef.current.tabId === tabId
        ? activeJobContextRef.current
        : null);

    let jdInfo = null;
    try {
      const res = await extractJobFromActiveTab();
      if (res?.ok) jdInfo = res;
    } catch {
      jdInfo = null;
    }
    if (
      openReqId !== openFoundReqIdRef.current ||
      (Number.isInteger(tabId) && activeTabIdRef.current !== null && tabId !== activeTabIdRef.current)
    ) {
      return false;
    }

    // Only keep JD metadata from a genuine job detail or matching same-tab context.
    const validJd =
      jdInfo && jdInfo.pageKind !== 'job_listing_page' && (jdInfo.jobDescription || '').length >= 80
        ? jdInfo.jobDescription
        : '';
    const bestTitle = jdInfo?.jobTitle || detection?.jobTitle || retained?.jobTitle || '';
    const bestCompany = jdInfo?.companyName || detection?.companyName || retained?.companyName || '';
    const bestLocation = jdInfo?.location || retained?.location || '';
    const bestJd = validJd || retained?.jobDescription || '';

    const mergedJob = {
      title: bestTitle,
      company: bestCompany,
      location: bestLocation,
      workMode: jdInfo?.workMode || retained?.workMode || '',
      country: jdInfo?.country || retained?.country || '',
      experienceRequirement: jdInfo?.experienceRequirement || retained?.experienceRequirement || '',
      url: url || detection?.stepInfo?.sanitizedUrl || retained?.sourceUrl || '',
      jobDescription: bestJd,
    };

    const ctxObj = {
      detectionKey: detKey,
      tabId: Number.isInteger(tabId) ? tabId : null,
      url: url || detection?.stepInfo?.sanitizedUrl || '',
      detection,
      job: mergedJob,
      extractedJd: bestJd,
      ...(retained?.jobContextId ? { jobContextId: retained.jobContextId } : {}),
      ...(retained?.jobAnalysisId ? { jobAnalysisId: retained.jobAnalysisId } : {}),
      ...(retained?.jobSpecificResumeId
        ? {
            jobSpecificResumeId: retained.jobSpecificResumeId,
            jobSpecificResumeFileName: retained.jobSpecificResumeFileName || '',
          }
        : {}),
    };

    if (Number.isInteger(tabId) && (bestTitle || bestJd)) {
      saveJobContextForTab(tabId, {
        ...mergedJob,
        jobTitle: bestTitle,
        companyName: bestCompany,
        sourceUrl: mergedJob.url,
        waitingForForm: false,
      }).catch(() => {});
    }

    const nextHistory = (() => {
      const current = {
        activeView: activeViewRef.current,
        homeFeature: homeFeatureRef.current,
        profileInitialTab: profileInitialTabRef.current,
      };
      const prev = navHistoryRef.current;
      const last = prev[prev.length - 1];
      if (last && last.activeView === current.activeView && last.homeFeature === current.homeFeature && last.profileInitialTab === current.profileInitialTab) {
        return prev;
      }
      return [...prev.slice(-19), current];
    })();

    setErrorMessage('');
    setSuccessMessage('');
    commitTabUiState(
      Number.isInteger(tabId) ? tabId : activeTabIdRef.current,
      {
        activeView: 'fill',
        homeFeature: 'found',
        navHistory: nextHistory,
        selectedJob: mergedJob,
        fillSessionContext: ctxObj,
        waitingForForm: false,
      },
      { url: url || mergedJob.url }
    );
    setHomeFeature('found');
    return true;
  }, [commitTabUiState]);

  const inspectForApplicationForm = useCallback(
    async ({ forceScan = false, tabSwitched = false, expectedTabId = null } = {}) => {
      if (!authState.authenticated) return;
      const reqId = ++inspectReqIdRef.current;
      try {
        const ctx = await getActivePageContext();
        if (reqId !== inspectReqIdRef.current) return;

        const nextTabId = Number.isInteger(ctx?.tabId) ? ctx.tabId : null;
        if (Number.isInteger(expectedTabId) && nextTabId !== null && nextTabId !== expectedTabId) {
          return;
        }
        const nextUrl = ctx?.url || '';
        const switchedTabs =
          tabSwitched ||
          (activeTabIdRef.current !== null && nextTabId !== activeTabIdRef.current) ||
          (activeTabIdRef.current === null && nextTabId !== null);

        if (switchedTabs) {
          openFoundReqIdRef.current += 1;
          autoOpenedKeyRef.current = '';
          lastJobFpRef.current = '';
          activeJobContextRef.current = null;
          setActiveJobContext(null);
          setErrorMessage('');
          setSuccessMessage('');
          const hydrated = await hydrateTabUi({
            tabId: nextTabId,
            currentUrl: nextUrl,
            userId: authUserIdRef.current,
            instantFromCache: false,
          });
          if (reqId !== inspectReqIdRef.current || hydrated?.stale) return;
        } else if (nextTabId !== null) {
          activeTabIdRef.current = nextTabId;
          activeTabUrlRef.current = nextUrl;
          if (!tabUiHydratedRef.current) {
            const hydrated = await hydrateTabUi({
              tabId: nextTabId,
              currentUrl: nextUrl,
              userId: authUserIdRef.current,
              instantFromCache: false,
            });
            if (reqId !== inspectReqIdRef.current || hydrated?.stale) return;
          }
        } else {
          setTabUiHydrated(true);
        }

        // Only auto-scan / auto-open 'job' or 'found' for tabs currently on Fill Home or Job Context.
        // Never hijack or waste scans on tabs showing Auto Email, Auto Apply, Fill, Docs, Library, Profile, or Settings.
        if (
          activeViewRef.current !== 'fill' ||
          (homeFeatureRef.current !== null && homeFeatureRef.current !== 'job')
        ) {
          return;
        }

        if (!ctx || ctx.pageType !== 'web' || ctx.site?.skipFormScan) {
          return;
        }

        if (ctx.status === 'loading') {
          return;
        }

        // Check retained cross-page/new-tab job context first (handles "Please Wait" redirects).
        const retained = Number.isInteger(ctx.tabId)
          ? await getRetainedJobContext(ctx.tabId, ctx.url)
          : null;
        if (reqId !== inspectReqIdRef.current) return;

        if (retained) {
          setActiveJobContext(retained);
          if (retained.waitingForForm) {
            waitingForFormRef.current = true;
            setWaitingForForm(true);
            if (activeViewRef.current === 'fill' && homeFeatureRef.current === null) {
              commitTabUiState(ctx.tabId, { homeFeature: 'job', waitingForForm: true }, { url: ctx.url });
            }
          }
        }

        const cached = await getActivePageDetectionResults();
        if (reqId !== inspectReqIdRef.current) return;

        let result = cached?.ok ? cached.result : null;
        if (forceScan || !result) {
          const scanned = await runActivePageScan({ rescan: forceScan });
          if (reqId !== inspectReqIdRef.current) return;
          if (scanned?.ok) {
            result = scanned.result;
          }
        }

        if (isDetectedApplicationForm(result)) {
          await openApplicationFound({
            tabId: ctx.tabId,
            url: ctx.url,
            detection: result,
          });
          return;
        }

        // No form yet: check whether this page is a job listing (automatic background JD capture).
        if (
          activeViewRef.current === 'fill' &&
          (homeFeatureRef.current === null || homeFeatureRef.current === 'job')
        ) {
          const extracted = await extractJobFromActiveTab();
          if (reqId !== inspectReqIdRef.current) return;

          if (
            extracted?.ok &&
            extracted.pageKind === 'job_detail'
          ) {
            const fp = buildJobContextFingerprint({
              url: ctx.url,
              jobTitle: extracted.jobTitle,
              companyName: extracted.companyName,
              jobDescription: extracted.jobDescription,
            });
            const jobKey = `job::${ctx.tabId || 'tab'}::${fp}`;
            if (fp !== lastJobFpRef.current) {
              lastJobFpRef.current = fp;
              const saved = await saveJobContextForTab(ctx.tabId, {
                ...extracted,
                url: ctx.url,
                sourceUrl: ctx.url,
                waitingForForm: Boolean(waitingForFormRef.current),
              });
              if (reqId !== inspectReqIdRef.current) return;
              setActiveJobContext(saved || { ...extracted, tabId: ctx.tabId, sourceUrl: ctx.url });
            }
            if (homeFeatureRef.current === null && jobKey !== dismissedKeyRef.current) {
              commitTabUiState(ctx.tabId, { homeFeature: 'job' }, { url: ctx.url });
            }
          }
        }
      } catch {
        setTabUiHydrated(true);
        // Non-fatal: active tab may be restricted or navigating.
      }
    },
    [authState.authenticated, commitTabUiState, hydrateTabUi, openApplicationFound]
  );

  // Centralized real-time detection: Content Script -> DETECTION_UPDATED / TAB_CONTEXT_CHANGED
  // -> automatically updates per-tab UI state and opens Application Found with zero manual Refresh/Open.
  useEffect(() => {
    if (!authState.authenticated) {
      setTabUiHydrated(false);
      return undefined;
    }

    const clearDelayed = () => {
      for (const tid of delayedDetectTimersRef.current) {
        clearTimeout(tid);
      }
      delayedDetectTimersRef.current = [];
    };

    const scheduleCheck = ({ forceScan = false, tabSwitched = false, skipDelayed = false, expectedTabId = null } = {}) => {
      if (detectTimerRef.current !== null) {
        clearTimeout(detectTimerRef.current);
      }
      detectTimerRef.current = setTimeout(() => {
        detectTimerRef.current = null;
        inspectForApplicationForm({ forceScan, tabSwitched, expectedTabId });
      }, 60);

      if (forceScan && !skipDelayed) {
        clearDelayed();
        for (const delay of [900, 2200, 4500]) {
          delayedDetectTimersRef.current.push(
            setTimeout(() => inspectForApplicationForm({ forceScan: false, tabSwitched: false }), delay)
          );
        }
      } else if (tabSwitched) {
        clearDelayed();
      }
    };

    // Initial check when extension opens or finishes restoring auth.
    scheduleCheck({ forceScan: false, tabSwitched: activeTabIdRef.current === null });

    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) {
      setTabUiHydrated(true);
      return () => {
        clearDelayed();
        if (detectTimerRef.current !== null) clearTimeout(detectTimerRef.current);
      };
    }

    const handleRuntimeMessage = (message, sender) => {
      if (message?.type === EXTENSION_MESSAGES.TAB_CONTEXT_CHANGED) {
        const kind = message.changeKind;
        if (kind === 'activated' || kind === 'permission_granted') {
          openFoundReqIdRef.current += 1;
          autoOpenedKeyRef.current = '';
          lastJobFpRef.current = '';
          if (kind === 'activated') {
            const targetTabId = Number.isInteger(message.tabId) ? message.tabId : null;
            if (targetTabId !== null) {
              // Immediately switch UI to target tab's cached state (or default Home for new tabs)
              // with zero flash of the previous tab's screen.
              hydrateTabUi({
                tabId: targetTabId,
                userId: authUserIdRef.current,
                instantFromCache: true,
              }).catch(() => {});
            }
          }
          scheduleCheck({
            forceScan: kind === 'permission_granted',
            tabSwitched: kind === 'activated',
            skipDelayed: kind === 'activated',
            expectedTabId: kind === 'activated' && Number.isInteger(message.tabId) ? message.tabId : null,
          });
          return;
        }
        if (kind === 'removed') {
          if (Number.isInteger(message.tabId)) {
            tabUiCacheRef.current.delete(getTabUiCacheKey(message.tabId));
            clearTabUiState(message.tabId).catch(() => {});
          }
          if (message.tabId && activeTabIdRef.current === message.tabId) {
            autoOpenedKeyRef.current = '';
            lastJobFpRef.current = '';
            activeJobContextRef.current = null;
            setActiveJobContext(null);
            setActiveTabAutoApplyTask(null);
            setReviewingTaskId('');
            activeTabIdRef.current = null;
            scheduleCheck({ forceScan: false, tabSwitched: true, skipDelayed: true });
          }
          return;
        }
        if (kind === 'url_changed' || kind === 'reloaded' || kind === 'spa_nav') {
          // Ignore background tab navigations so Autonomous Apply tabs never hijack UI!
          if (!activeTabIdRef.current || message.tabId !== activeTabIdRef.current) {
            return;
          }
          const nextUrl = String(message.url || '');
          const isEmailOrBrowser =
            /^chrome:|^edge:|^about:|mail\.google\.com/i.test(nextUrl);
          if (kind === 'url_changed' && nextUrl) {
            const prevUrl = activeTabUrlRef.current;
            activeTabUrlRef.current = nextUrl;
            let originChanged = false;
            try {
              originChanged = Boolean(prevUrl && new URL(prevUrl).origin !== new URL(nextUrl).origin);
            } catch {
              originChanged = false;
            }
            if (
              originChanged &&
              activeViewRef.current === 'fill' &&
              (homeFeatureRef.current === 'job' || homeFeatureRef.current === 'found')
            ) {
              commitTabUiState(
                message.tabId,
                {
                  homeFeature: null,
                  navHistory: [],
                  selectedJob: null,
                  fillSessionContext: null,
                  waitingForForm: false,
                  dismissedDetectionKey: '',
                },
                { url: nextUrl }
              );
            }
          }
          autoOpenedKeyRef.current = '';
          scheduleCheck({
            forceScan: !isEmailOrBrowser,
            tabSwitched: false,
            skipDelayed: isEmailOrBrowser,
            expectedTabId: message.tabId,
          });
        }
        return;
      }

      if (message?.type === EXTENSION_MESSAGES.TASK_UPDATED) {
        if (Number.isInteger(activeTabIdRef.current) && activeTabIdRef.current > 0) {
          syncActiveTabAutoApplyTask(activeTabIdRef.current).catch(() => {});
        }
        return;
      }

      if (message?.type !== EXTENSION_MESSAGES.DETECTION_UPDATED) return;
      const detTabId = sender?.tab?.id ?? message?.tabId;
      if (!activeTabIdRef.current || !detTabId || detTabId !== activeTabIdRef.current) {
        return;
      }
      if (!message.result?.ok) return;

      if (isDetectedApplicationForm(message.result)) {
        openApplicationFound({
          tabId: detTabId,
          url: message.tabUrl || '',
          detection: message.result,
        });
      }
    };

    chrome.runtime.onMessage.addListener(handleRuntimeMessage);
    // Direct chrome.tabs listeners clear/restore per-tab UI instantaneously even while MV3 service worker wakes from idle.
    const onDirectTabActivated = (activeInfo) => {
      if (!Number.isInteger(activeInfo?.tabId)) return;
      handleRuntimeMessage({ type: EXTENSION_MESSAGES.TAB_CONTEXT_CHANGED, changeKind: 'activated', tabId: activeInfo.tabId }, {});
    };
    const onDirectTabCreated = (tab) => {
      if (!Number.isInteger(tab?.id)) return;
      tabUiCacheRef.current.delete(getTabUiCacheKey(tab.id));
    };
    const onDirectTabUpdated = (tabId, changeInfo, tab) => {
      if (changeInfo.url || changeInfo.status === 'complete') {
        handleRuntimeMessage(
          {
            type: EXTENSION_MESSAGES.TAB_CONTEXT_CHANGED,
            changeKind: changeInfo.url ? 'url_changed' : 'reloaded',
            tabId,
            url: changeInfo.url || tab?.url || undefined,
          },
          {}
        );
      }
    };
    const onDirectTabRemoved = (tabId) => {
      handleRuntimeMessage({ type: EXTENSION_MESSAGES.TAB_CONTEXT_CHANGED, changeKind: 'removed', tabId }, {});
    };
    if (chrome.tabs?.onActivated?.addListener) chrome.tabs.onActivated.addListener(onDirectTabActivated);
    if (chrome.tabs?.onCreated?.addListener) chrome.tabs.onCreated.addListener(onDirectTabCreated);
    if (chrome.tabs?.onUpdated?.addListener) chrome.tabs.onUpdated.addListener(onDirectTabUpdated);
    if (chrome.tabs?.onRemoved?.addListener) chrome.tabs.onRemoved.addListener(onDirectTabRemoved);
    return () => {
      chrome.runtime.onMessage.removeListener(handleRuntimeMessage);
      if (chrome.tabs?.onActivated?.removeListener) chrome.tabs.onActivated.removeListener(onDirectTabActivated);
      if (chrome.tabs?.onCreated?.removeListener) chrome.tabs.onCreated.removeListener(onDirectTabCreated);
      if (chrome.tabs?.onUpdated?.removeListener) chrome.tabs.onUpdated.removeListener(onDirectTabUpdated);
      if (chrome.tabs?.onRemoved?.removeListener) chrome.tabs.onRemoved.removeListener(onDirectTabRemoved);
      inspectReqIdRef.current += 1;
      openFoundReqIdRef.current += 1;
      clearDelayed();
      if (detectTimerRef.current !== null) {
        clearTimeout(detectTimerRef.current);
      }
    };
  }, [authState.authenticated, commitTabUiState, getTabUiCacheKey, hydrateTabUi, inspectForApplicationForm, openApplicationFound]);

  useEffect(() => {
    if (authState.authenticated && (activeView === 'fill' || activeView === 'docs')) {
      loadWorkspaceSummary();
    }
  }, [authState.authenticated, activeView, loadWorkspaceSummary]);

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined;
    }

    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (
      typeof chrome === 'undefined' ||
      !chrome.storage ||
      !chrome.storage.onChanged
    ) {
      return undefined;
    }

    const handleStorageChange = (changes, areaName) => {
      if (areaName !== 'local' || !changes[AUTH_STORAGE_KEY]) {
        return;
      }

      const nextSession = changes[AUTH_STORAGE_KEY].newValue;
      if (nextSession?.user) {
        const nextUid = nextSession.user.id || nextSession.user._id || '';
        if (authUserIdRef.current && authUserIdRef.current !== nextUid) {
          tabUiCacheRef.current.clear();
          clearAllTabUiStates().catch(() => {});
          setTabUiHydrated(false);
        }
        setAuthState({
          loading: false,
          authenticated: true,
          user: nextSession.user,
        });
        setErrorMessage('');
        setBusyAction(null);
      } else {
        tabUiCacheRef.current.clear();
        clearAllTabUiStates().catch(() => {});
        setTabUiHydrated(false);
        setAuthState({
          loading: false,
          authenticated: false,
          user: null,
        });
        setSummaryData({ loading: false, resume: null, profile: null });
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, []);

  const clearGlobalBanners = useCallback(() => {
    setErrorMessage('');
    setSuccessMessage('');
  }, []);

  const buildNextHistory = useCallback(
    (view = activeViewRef.current, feature = homeFeatureRef.current, tab = profileInitialTabRef.current) => {
      const prev = navHistoryRef.current;
      const last = prev[prev.length - 1];
      if (
        last &&
        last.activeView === view &&
        last.homeFeature === feature &&
        last.profileInitialTab === tab
      ) {
        return prev;
      }
      return [...prev.slice(-19), { activeView: view, homeFeature: feature, profileInitialTab: tab }];
    },
    []
  );

  const dismissActiveDetection = useCallback(() => {
    if (fillSessionContextRef.current?.detectionKey) {
      return fillSessionContextRef.current.detectionKey;
    }
    if (activeJobContextRef.current?.fingerprint) {
      const key = `job::${activeJobContextRef.current.tabId || 'tab'}::${activeJobContextRef.current.fingerprint}`;
      if (activeJobContextRef.current.tabId) {
        clearJobContextForTab(activeJobContextRef.current.tabId).catch(() => {});
      }
      return key;
    }
    return dismissedKeyRef.current;
  }, []);

  const goHome = useCallback(() => {
    clearGlobalBanners();
    const dismissed = dismissActiveDetection();
    lastJobFpRef.current = '';
    setActiveJobContext(null);
    commitTabUiState(activeTabIdRef.current, {
      ...DEFAULT_TAB_UI_STATE,
      dismissedDetectionKey: dismissed,
    });
  }, [clearGlobalBanners, commitTabUiState, dismissActiveDetection]);

  const goBack = useCallback(() => {
    clearGlobalBanners();
    const stack = navHistoryRef.current;
    if (stack.length === 0) {
      const dismissed = dismissActiveDetection();
      setActiveJobContext(null);
      commitTabUiState(activeTabIdRef.current, {
        ...DEFAULT_TAB_UI_STATE,
        dismissedDetectionKey: dismissed,
      });
      return;
    }
    const nextStack = stack.slice(0, -1);
    const target = stack[stack.length - 1];
    const goingHome = target.activeView === 'fill' && !target.homeFeature;
    const dismissed = goingHome ? dismissActiveDetection() : dismissedKeyRef.current;
    if (goingHome) {
      setActiveJobContext(null);
    }
    commitTabUiState(activeTabIdRef.current, {
      activeView: target.activeView,
      homeFeature: target.homeFeature ?? null,
      navHistory: nextStack,
      ...(target.activeView === 'profile' && target.profileInitialTab
        ? { profileInitialTab: target.profileInitialTab }
        : {}),
      ...(goingHome
        ? {
            selectedJob: null,
            fillSessionContext: null,
            waitingForForm: false,
            dismissedDetectionKey: dismissed,
          }
        : {}),
    });
  }, [clearGlobalBanners, commitTabUiState, dismissActiveDetection]);

  const navigate = useCallback((nextView, options = {}) => {
    clearGlobalBanners();
    const targetFeature = nextView === 'fill' ? (options?.homeFeature ?? null) : null;
    const nextProfileTab =
      nextView === 'profile' && options?.profileTab
        ? options.profileTab
        : profileInitialTabRef.current;

    if (nextView === 'fill' && !targetFeature) {
      goHome();
      return;
    }

    const isDifferentRoute =
      nextView !== activeViewRef.current ||
      targetFeature !== homeFeatureRef.current ||
      (nextView === 'profile' && nextProfileTab !== profileInitialTabRef.current);

    const nextHistory = isDifferentRoute
      ? buildNextHistory(activeViewRef.current, homeFeatureRef.current, profileInitialTabRef.current)
      : navHistoryRef.current;

    commitTabUiState(activeTabIdRef.current, {
      activeView: nextView,
      ...(nextView === 'fill' ? { homeFeature: targetFeature } : { homeFeature: null }),
      navHistory: nextHistory,
      ...(nextView === 'profile' && options?.profileTab
        ? { profileInitialTab: options.profileTab }
        : {}),
      ...(nextView === 'docs' && options?.initialJobDescription !== undefined
        ? { pastedJd: options.initialJobDescription }
        : {}),
    });
  }, [buildNextHistory, clearGlobalBanners, commitTabUiState, goHome]);

  const handleUpdatePreference = async (partial) => {
    const safePartial = { ...partial };
    const nextAiOptIn =
      safePartial.aiAnswersOptIn !== undefined
        ? Boolean(safePartial.aiAnswersOptIn)
        : Boolean(preferences.aiAnswersOptIn);

    if (
      safePartial.autofillMode === AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS &&
      (!AI_ANSWERS_AVAILABLE || !nextAiOptIn)
    ) {
      safePartial.autofillMode = AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE;
    }

    const uid = authState.user?.id || authState.user?._id || '';
    const updated = await savePreferences(safePartial, { userId: uid });
    setPreferences(updated);
  };

  const handleAcceptConsent = async () => {
    const uid = authState.user?.id || authState.user?._id || '';
    const updated = await savePreferences({
      autofillConsentGranted: true,
      autofillMode: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS,
      aiAnswersOptIn: AI_ANSWERS_AVAILABLE,
    }, { userId: uid });
    setPreferences(updated);
    setSuccessMessage(
      AI_ANSWERS_AVAILABLE
        ? 'Consent saved. Auto + AI autofill is ready.'
        : 'Consent saved. High-confidence autofill is ready.'
    );
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
      setErrorMessage('Google Sign-In requires running Autofy as an unpacked Chrome extension.');
      return;
    }

    setBusyAction('google');
    try {
      const response = await chrome.runtime.sendMessage({
        type: EXTENSION_MESSAGES.GOOGLE_SIGN_IN,
      });

      if (!response) {
        setErrorMessage(
          'Background service worker did not return a response. Reload the extension and try again.'
        );
        return;
      }

      if (!response.ok) {
        setErrorMessage(response.error || 'Google sign-in could not be completed.');
        return;
      }

      setAuthState({
        loading: false,
        authenticated: true,
        user: response.user,
      });
      setActiveView('fill');
      setSuccessMessage('Signed in with Google.');
    } catch (error) {
      const safeDetail = String(error?.message || '').trim();
      setErrorMessage(
        safeDetail
          ? `Unable to start Google sign-in: ${safeDetail}`
          : 'Unable to start Google sign-in. Please reload the extension and try again.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendOtp = async (event) => {
    if (event) {
      event.preventDefault();
    }

    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      setErrorMessage('Please enter your email address.');
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');
    setBusyAction('send-otp');

    try {
      const result = await sendEmailOtp(normalized);
      if (!result.ok) {
        setErrorMessage(result.error || 'Unable to send verification code.');
        if (result.retryAfterSeconds) {
          setCooldown(result.retryAfterSeconds);
        }
        return;
      }

      setEmail(normalized);
      setOtp('');
      setEmailStep('otp');
      setCooldown(result.data?.cooldownSeconds || 60);
      setSuccessMessage(result.data?.message || 'Verification code sent.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();

    const cleanedOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setErrorMessage('Enter the 6-digit verification code from your email.');
      return;
    }

    setErrorMessage('');
    setSuccessMessage('');
    setBusyAction('verify-otp');

    try {
      const result = await verifyEmailOtp(email, cleanedOtp);
      if (!result.ok) {
        setErrorMessage(result.error || 'Invalid or expired verification code.');
        return;
      }

      setAuthState({
        loading: false,
        authenticated: true,
        user: result.data.user,
      });
      setOtp('');
      setEmailStep('email');
      setActiveView('fill');
      setSuccessMessage('Signed in successfully.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleLogout = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    setBusyAction('logout');

    try {
      await logoutCurrentSession();
      invalidatePersonalLibraryCache();
      tabUiCacheRef.current.clear();
      clearAllTabUiStates().catch(() => {});
      setTabUiHydrated(false);
      lastJobFpRef.current = '';
      autoOpenedKeyRef.current = '';
      setAuthState({
        loading: false,
        authenticated: false,
        user: null,
      });
      setSummaryData({ loading: false, resume: null, profile: null });
      setEmail('');
      setOtp('');
      setEmailStep('email');
      applyUiStateToView(DEFAULT_TAB_UI_STATE);
      setActiveJobContext(null);
      setCooldown(0);
      setSuccessMessage('You have been signed out.');
    } finally {
      setBusyAction(null);
    }
  };

  const isSignedIn = authState.authenticated && Boolean(authState.user);
  const isHomeView = isSignedIn && activeView === 'fill' && !homeFeature;
  const isJobView = isSignedIn && activeView === 'fill' && homeFeature === 'job';
  const isFoundView = isSignedIn && activeView === 'fill' && homeFeature === 'found';
  const isFillView = isSignedIn && activeView === 'fill' && homeFeature === 'fill';

  const headerBadge = authState.loading
    ? { label: 'Checking', tone: 'slate' }
    : isSignedIn
      ? null
      : { label: 'Sign in', tone: 'slate' };

  const containerClass = inSidePanel
    ? 'flex h-screen w-full min-w-[300px] flex-col bg-[#f6f2e9] text-[#18221f]'
    : 'flex h-[560px] w-[390px] flex-col bg-[#f6f2e9] text-[#18221f]';

  const handleRequestSiteAccessFromHome = async () => {
    setErrorMessage('');
    const res = await requestSiteAccessPermission();
    if (!res.ok) {
      setErrorMessage(res.error || 'Could not request site access permission.');
      return;
    }
    if (res.granted) {
      setSuccessMessage('Automatic job detection enabled.');
    }
  };

  const handleOpenSidePanel = async () => {
    const res = await openSidePanel();
    if (res.ok) {
      closeAssistantWindow();
    } else {
      setErrorMessage(res.error || 'Side panel is not supported in this browser version.');
    }
  };

  const showAuthCanvas = !authState.loading && !isSignedIn;

  return (
    <div className={containerClass}>
      {!showAuthCanvas && (
        <AppHeader
          showBack={isSignedIn && (!isHomeView || navHistory.length > 0)}
          onBack={goBack}
          onHome={isSignedIn ? goHome : null}
          badgeLabel={headerBadge?.label}
          badgeTone={headerBadge?.tone}
          inSidePanel={inSidePanel}
          onOpenSidePanel={!inSidePanel ? handleOpenSidePanel : null}
          rightSlot={
            isSignedIn ? (
              <ProfileMenu
                userEmail={authState.user?.email || ''}
                onNavigate={navigate}
                onOpenHistory={() => {
                  setHistoryOpenSignal((n) => n + 1);
                  navigate('fill', { homeFeature: 'fill' });
                }}
                onShowHelp={() => {
                  setErrorMessage('');
                  setSuccessMessage(
                    'Open any job form and click Fill Application. Autofy never clicks Submit, never guesses sensitive fields, and keeps tokens in trusted Chrome storage.'
                  );
                }}
                onLogout={handleLogout}
              />
            ) : null
          }
        />
      )}

      {showAuthCanvas ? (
        <main className="autofy-auth-grid-bg relative flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-6">
          {!inSidePanel && handleOpenSidePanel && (
            <button
              type="button"
              onClick={handleOpenSidePanel}
              title="Open persistent side panel"
              aria-label="Open persistent side panel"
              className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-[2px] border border-[#d8d1c4] bg-white/85 text-xs text-[#4c5652] transition hover:bg-white hover:text-[#114239] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
            >
              ◫
            </button>
          )}

          {(errorMessage || successMessage) && (
            <div className="mb-3 w-full max-w-[336px]">
              <Banner
                tone="error"
                message={errorMessage}
                onDismiss={() => setErrorMessage('')}
              />
              {!errorMessage && (
                <Banner
                  tone="success"
                  message={successMessage}
                  onDismiss={() => setSuccessMessage('')}
                />
              )}
            </div>
          )}

          <AuthScreen
            emailStep={emailStep}
            email={email}
            otp={otp}
            cooldown={cooldown}
            busyAction={busyAction}
            onChangeEmail={setEmail}
            onChangeOtp={setOtp}
            onChangeEmailStep={() => {
              setEmailStep('email');
              setOtp('');
              setErrorMessage('');
              setSuccessMessage('');
            }}
            onGoogleSignIn={handleGoogleSignIn}
            onSendOtp={handleSendOtp}
            onVerifyOtp={handleVerifyOtp}
          />
        </main>
      ) : (
        <main
          className={`flex-1 space-y-3 overflow-y-auto px-3.5 py-3 ${
            isJobView || isFoundView || isFillView ? 'autofy-auth-grid-bg' : 'autofy-warm-bg'
          }`}
        >
          <Banner
            tone="error"
            message={errorMessage}
            onDismiss={() => setErrorMessage('')}
          />
          {!errorMessage && (
            <Banner
              tone="success"
              message={successMessage}
              onDismiss={() => setSuccessMessage('')}
            />
          )}

          {authState.loading || (isSignedIn && !tabUiHydrated) ? (
            <LoadingState message={authState.loading ? 'Restoring your session...' : 'Syncing active tab...'} />
          ) : activeView === 'fill' &&
            homeFeature !== 'email' &&
            homeFeature !== 'apply' &&
            activeTabAutoApplyTask &&
            reviewingTaskId !== activeTabAutoApplyTask.taskId ? (
            <div key={`aa-tab-${activeTabAutoApplyTask.taskId}`} className="space-y-2.5">
              <AgentProgressCard
                session={mapTaskToSession(activeTabAutoApplyTask)}
                running={activeTabAutoApplyTask.status === TASK_STATUSES.RUNNING}
                onPause={() => {
                  chrome?.runtime?.sendMessage?.({
                    type: EXTENSION_MESSAGES.TASK_PAUSE,
                    taskId: activeTabAutoApplyTask.taskId,
                  }).then(() => syncActiveTabAutoApplyTask(activeTabIdRef.current)).catch(() => {});
                }}
                onResume={() => {
                  chrome?.runtime?.sendMessage?.({
                    type: EXTENSION_MESSAGES.TASK_RESUME,
                    taskId: activeTabAutoApplyTask.taskId,
                  }).then(() => syncActiveTabAutoApplyTask(activeTabIdRef.current)).catch(() => {});
                }}
                onStop={() => {
                  const id = activeTabAutoApplyTask.taskId;
                  setActiveTabAutoApplyTask(null);
                  chrome?.runtime?.sendMessage?.({
                    type: EXTENSION_MESSAGES.TASK_STOP,
                    taskId: id,
                  }).catch(() => {});
                }}
                onRemove={() => {
                  const id = activeTabAutoApplyTask.taskId;
                  setActiveTabAutoApplyTask(null);
                  chrome?.runtime?.sendMessage?.({
                    type: EXTENSION_MESSAGES.TASK_DELETE,
                    taskId: id,
                  }).catch(() => {});
                }}
                onCheckSubmission={() => {
                  chrome?.runtime?.sendMessage?.({
                    type: EXTENSION_MESSAGES.TASK_CHECK_SUBMISSION,
                    taskId: activeTabAutoApplyTask.taskId,
                    tabId: activeTabAutoApplyTask.tabId,
                  }).then(() => syncActiveTabAutoApplyTask(activeTabIdRef.current)).catch(() => {});
                }}
                onOpenFillReview={() => {
                  setReviewingTaskId(activeTabAutoApplyTask.taskId);
                  commitTabUiState(activeTabIdRef.current, { activeView: 'fill', homeFeature: 'fill' });
                }}
              />
            </div>
          ) : isJobView ? (
            <JobContextScreen
              key={`job-${activeTabId ?? 'none'}`}
              user={authState.user}
              resume={summaryData.resume}
              profile={summaryData.profile}
              jobContext={activeJobContext}
              waitingForForm={waitingForForm}
              formDetected={false}
              onStartFillNormal={(ctx) => {
                clearGlobalBanners();
                const targetTabId = ctx?.tabId || activeTabIdRef.current;
                commitTabUiState(targetTabId, {
                  activeView: 'fill',
                  homeFeature: 'fill',
                  navHistory: buildNextHistory(),
                  selectedJob: ctx || null,
                  fillSessionContext: {
                    tabId: targetTabId,
                    url: ctx?.sourceUrl || ctx?.url || '',
                    job: ctx,
                    extractedJd: ctx?.jobDescription || '',
                    jobContextId: ctx?.jobContextId || null,
                    jobAnalysisId: ctx?.jobAnalysisId || null,
                    jobSpecificResumeId: null,
                    jobSpecificResumeFileName: '',
                  },
                  waitingForForm: false,
                });
              }}
              onProceedWithTailored={({
                jobContextId,
                jobAnalysisId,
                jobSpecificResumeId,
                jobSpecificResumeFileName,
                jobContext: ctx,
              }) => {
                clearGlobalBanners();
                const targetTabId = ctx?.tabId || activeTabIdRef.current;
                commitTabUiState(targetTabId, {
                  activeView: 'fill',
                  homeFeature: 'fill',
                  navHistory: buildNextHistory(),
                  fillSessionContext: {
                    tabId: targetTabId,
                    url: ctx?.sourceUrl || ctx?.url || '',
                    job: ctx,
                    extractedJd: ctx?.jobDescription || '',
                    jobContextId,
                    jobAnalysisId,
                    jobSpecificResumeId,
                    jobSpecificResumeFileName,
                  },
                  waitingForForm: false,
                });
              }}
              onEnterWaitingMode={async ({
                jobContextId,
                jobAnalysisId,
                jobSpecificResumeId,
                jobSpecificResumeFileName,
              } = {}) => {
                const tabId = activeJobContext?.tabId || activeTabIdRef.current;
                commitTabUiState(tabId, { waitingForForm: true });
                if (tabId && activeJobContext) {
                  const updated = await saveJobContextForTab(tabId, {
                    ...activeJobContext,
                    waitingForForm: true,
                    ...(jobContextId ? { jobContextId } : {}),
                    ...(jobAnalysisId ? { jobAnalysisId } : {}),
                    ...(jobSpecificResumeId
                      ? { jobSpecificResumeId, jobSpecificResumeFileName }
                      : {}),
                  });
                  if (updated && tabId === activeTabIdRef.current) setActiveJobContext(updated);
                }
              }}
              onBackToHome={goHome}
              onChangeResume={() => navigate('profile', { profileTab: 'resume' })}
              onUnauthorized={handleUnauthorized}
            />
          ) : isFoundView ? (
            <ApplicationFoundScreen
              key={`found-${activeTabId ?? 'none'}`}
              resume={summaryData.resume}
              profile={summaryData.profile}
              fillContext={fillSessionContext}
              onFillApplication={(ctx) => {
                clearGlobalBanners();
                const targetTabId = ctx?.tabId || activeTabIdRef.current;
                commitTabUiState(targetTabId, {
                  activeView: 'fill',
                  homeFeature: 'fill',
                  navHistory: buildNextHistory(),
                  selectedJob: ctx?.job || selectedJobRef.current,
                  fillSessionContext: { ...ctx, tabId: targetTabId, autoStartFill: true },
                });
              }}
              onChangeResume={() => navigate('profile', { profileTab: 'resume' })}
              onTailorResume={(jdText) =>
                navigate('docs', { initialJobDescription: jdText || '' })
              }
              onUnauthorized={handleUnauthorized}
            />
          ) : isFillView ? (
            <FillScreen
              key={`fill-${activeTabId ?? 'none'}`}
              user={authState.user}
              resume={summaryData.resume}
              profile={summaryData.profile}
              preferences={preferences}
              selectedJob={selectedJob}
              fillContext={fillSessionContext}
              onAcceptConsent={handleAcceptConsent}
              onNavigate={navigate}
              onUnauthorized={handleUnauthorized}
              onClearGlobalBanners={clearGlobalBanners}
              historyOpenSignal={historyOpenSignal}
            />
          ) : activeView === 'fill' && homeFeature === 'email' ? (
            <AutoEmailScreen
              key={`email-${activeTabId ?? 'none'}`}
              user={authState.user}
              resume={summaryData.resume}
              onUnauthorized={handleUnauthorized}
              onClearGlobalBanners={clearGlobalBanners}
            />
          ) : activeView === 'fill' && homeFeature === 'apply' ? (
            <AutoApplyScreen
              key={`apply-${activeTabId ?? 'none'}`}
              user={authState.user}
              resume={summaryData.resume}
              profile={summaryData.profile}
              preferences={preferences}
              onStartFillOnNewTab={() => navigate('fill', { homeFeature: 'fill' })}
              onPasteJobDescription={(jdText) => {
                navigate('docs', { initialJobDescription: jdText || '' });
              }}
              onUnauthorized={handleUnauthorized}
              onClearGlobalBanners={clearGlobalBanners}
            />
          ) : activeView === 'fill' ? (
            <HomeScreen
              key={`home-${activeTabId ?? 'none'}`}
              resume={summaryData.resume}
              onStartTailorToFill={async () => {
                clearGlobalBanners();
                const ctx = await getActivePageContext().catch(() => null);
                const targetTabId = Number.isInteger(ctx?.tabId) ? ctx.tabId : activeTabIdRef.current;
                if (targetTabId) activeTabIdRef.current = targetTabId;
                const extracted = await extractJobFromActiveTab().catch(() => null);
                const retained =
                  ctx?.tabId && ctx?.url
                    ? await getRetainedJobContext(ctx.tabId, ctx.url).catch(() => null)
                    : null;
                const merged = {
                  ...(retained || {}),
                  ...(extracted?.ok ? extracted : {}),
                  tabId: targetTabId,
                  url: ctx?.url || retained?.sourceUrl || '',
                  sourceUrl: ctx?.url || retained?.sourceUrl || '',
                };
                if (targetTabId && (merged.jobTitle || merged.jobDescription)) {
                  const saved = await saveJobContextForTab(targetTabId, merged).catch(() => null);
                  if (targetTabId === activeTabIdRef.current) setActiveJobContext(saved || merged);
                } else if (targetTabId === activeTabIdRef.current) {
                  setActiveJobContext(merged);
                }
                commitTabUiState(
                  targetTabId,
                  {
                    activeView: 'fill',
                    homeFeature: 'job',
                    navHistory: buildNextHistory(),
                    waitingForForm: false,
                  },
                  { url: merged.url }
                );
              }}
              onStartFillApplication={async () => {
                clearGlobalBanners();
                const targetTabId = activeTabIdRef.current;
                commitTabUiState(targetTabId, {
                  activeView: 'fill',
                  homeFeature: 'fill',
                  navHistory: buildNextHistory(),
                  fillSessionContext: targetTabId ? { tabId: targetTabId, url: activeTabUrlRef.current } : null,
                  selectedJob: null,
                });
              }}
              onChangeResume={() => navigate('profile', { profileTab: 'resume' })}
              onRequestSiteAccess={handleRequestSiteAccessFromHome}
              onClearGlobalBanners={clearGlobalBanners}
            />
          ) : activeView === 'docs' ? (
            <DocsScreen
              resume={summaryData.resume}
              profile={summaryData.profile}
              initialJobDescription={pastedJd}
              onBack={goBack}
              onUnauthorized={handleUnauthorized}
              onClearGlobalBanners={clearGlobalBanners}
            />
          ) : activeView === 'library' ? (
            <PersonalLibraryScreen
              user={authState.user}
              onUnauthorized={handleUnauthorized}
              onClearGlobalBanners={clearGlobalBanners}
            />
          ) : activeView === 'profile' ? (
            <ProfileHubScreen
              user={authState.user}
              initialTab={profileInitialTab}
              onBack={goBack}
              onUnauthorized={handleUnauthorized}
              onClearGlobalBanners={clearGlobalBanners}
              onResumeChanged={() => {
                loadWorkspaceSummary();
              }}
            />
          ) : (
            <SettingsScreen
              user={authState.user}
              preferences={preferences}
              onUpdatePreference={handleUpdatePreference}
              health={health}
              onRefreshHealth={checkHealth}
              busyAction={busyAction}
              onLogout={handleLogout}
              onUnauthorized={handleUnauthorized}
              onClearGlobalBanners={clearGlobalBanners}
            />
          )}
        </main>
      )}

      {isSignedIn && (
        <BottomNav
          activeTab={
            activeView === 'fill' && (homeFeature === 'email' || homeFeature === 'apply')
              ? homeFeature
              : null
          }
          onOpenAutoEmail={() => navigate('fill', { homeFeature: 'email' })}
          onOpenAutoApply={() => navigate('fill', { homeFeature: 'apply' })}
        />
      )}
    </div>
  );
}

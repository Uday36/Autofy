import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APP_NAME,
  AUTOFILL_MODES,
  EXTENSION_MESSAGES,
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
import AutoApplyScreen from './components/apply/AutoApplyScreen.jsx';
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
  const activeTabIdRef = useRef(null);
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
  homeFeatureRef.current = homeFeature;
  activeViewRef.current = activeView;
  dismissedKeyRef.current = dismissedDetectionKey;
  activeJobContextRef.current = activeJobContext;
  waitingForFormRef.current = waitingForForm;
  const [profileInitialTab, setProfileInitialTab] = useState('profile');
  const [historyOpenSignal, setHistoryOpenSignal] = useState(0);
  const profileInitialTabRef = useRef('profile');
  profileInitialTabRef.current = profileInitialTab;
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

  const handleUnauthorized = useCallback((message) => {
    invalidatePersonalLibraryCache();
    setAuthState({ loading: false, authenticated: false, user: null });
    setActiveView('fill');
    setHomeFeature(null);
    setNavHistory([]);
    setSummaryData({ loading: false, resume: null, profile: null });
    setErrorMessage(message || 'Your session expired. Please sign in again.');
  }, []);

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

    setErrorMessage('');
    setSuccessMessage('');
    setWaitingForForm(false);
    setFillSessionContext(ctxObj);
    setSelectedJob(mergedJob);
    setNavHistory((prev) => {
      const current = {
        activeView: activeViewRef.current,
        homeFeature: homeFeatureRef.current,
        profileInitialTab: profileInitialTabRef.current,
      };
      const last = prev[prev.length - 1];
      if (last && last.activeView === current.activeView && last.homeFeature === current.homeFeature && last.profileInitialTab === current.profileInitialTab) {
        return prev;
      }
      return [...prev.slice(-19), current];
    });
    setHomeFeature('found');
    return true;
  }, []);

  const inspectForApplicationForm = useCallback(
    async ({ forceScan = false, tabSwitched = false } = {}) => {
      if (!authState.authenticated) return;
      const reqId = ++inspectReqIdRef.current;
      try {
        const ctx = await getActivePageContext();
        if (reqId !== inspectReqIdRef.current) return;

        const nextTabId = Number.isInteger(ctx?.tabId) ? ctx.tabId : null;
        const switchedTabs = tabSwitched || (activeTabIdRef.current !== null && nextTabId !== activeTabIdRef.current);
        activeTabIdRef.current = nextTabId;

        if (switchedTabs) {
          openFoundReqIdRef.current += 1;
          autoOpenedKeyRef.current = '';
          lastJobFpRef.current = '';
          activeJobContextRef.current = null;
          waitingForFormRef.current = false;
          setActiveJobContext(null);
          setWaitingForForm(false);
          if (
            activeViewRef.current === 'fill' &&
            (homeFeatureRef.current === 'job' || homeFeatureRef.current === 'found')
          ) {
            homeFeatureRef.current = null;
            setFillSessionContext(null);
            setSelectedJob(null);
            setHomeFeature(null);
          }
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
            setWaitingForForm(true);
            if (activeViewRef.current === 'fill' && homeFeatureRef.current === null) {
              setHomeFeature('job');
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
              setHomeFeature('job');
            }
          }
        }
      } catch {
        // Non-fatal: active tab may be restricted or navigating.
      }
    },
    [authState.authenticated, openApplicationFound]
  );

  // Centralized real-time detection: Content Script -> DETECTION_UPDATED / TAB_CONTEXT_CHANGED
  // -> automatically opens the dedicated Application Found screen with zero manual Refresh/Open.
  useEffect(() => {
    if (!authState.authenticated) return undefined;

    const clearDelayed = () => {
      for (const tid of delayedDetectTimersRef.current) {
        clearTimeout(tid);
      }
      delayedDetectTimersRef.current = [];
    };

    const scheduleCheck = ({ forceScan = false, tabSwitched = false, skipDelayed = false } = {}) => {
      if (detectTimerRef.current !== null) {
        clearTimeout(detectTimerRef.current);
      }
      detectTimerRef.current = setTimeout(() => {
        detectTimerRef.current = null;
        inspectForApplicationForm({ forceScan, tabSwitched });
      }, 90);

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
    scheduleCheck({ forceScan: false });

    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) {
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
          setDismissedDetectionKey('');
          if (kind === 'activated') {
            activeJobContextRef.current = null;
            waitingForFormRef.current = false;
            setActiveJobContext(null);
            setWaitingForForm(false);
            if (
              activeViewRef.current === 'fill' &&
              (homeFeatureRef.current === 'job' || homeFeatureRef.current === 'found')
            ) {
              homeFeatureRef.current = null;
              setFillSessionContext(null);
              setSelectedJob(null);
              setHomeFeature(null);
            }
          }
          scheduleCheck({
            forceScan: kind === 'permission_granted',
            tabSwitched: kind === 'activated',
            skipDelayed: kind === 'activated',
          });
          return;
        }
        if (kind === 'removed') {
          if (message.tabId && activeTabIdRef.current === message.tabId) {
            autoOpenedKeyRef.current = '';
            lastJobFpRef.current = '';
            setActiveJobContext(null);
            setFillSessionContext(null);
            setSelectedJob(null);
            if (activeViewRef.current === 'fill' && (homeFeatureRef.current === 'job' || homeFeatureRef.current === 'found')) {
              setHomeFeature(null);
            }
            scheduleCheck({ forceScan: false, tabSwitched: true, skipDelayed: true });
          }
          return;
        }
        if (kind === 'url_changed' || kind === 'reloaded' || kind === 'spa_nav') {
          // Ignore background tab navigations so Autonomous Apply tabs never hijack UI!
          if (!activeTabIdRef.current || message.tabId !== activeTabIdRef.current) {
            return;
          }
          const isEmailOrBrowser =
            /^chrome:|^edge:|^about:|mail\.google\.com/i.test(String(message.url || ''));
          autoOpenedKeyRef.current = '';
          setDismissedDetectionKey('');
          scheduleCheck({
            forceScan: !isEmailOrBrowser,
            tabSwitched: kind === 'url_changed',
            skipDelayed: isEmailOrBrowser,
          });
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
    // Direct chrome.tabs listeners clear stale UI instantaneously even while MV3 service worker wakes from idle.
    const onDirectTabActivated = (activeInfo) => {
      if (!Number.isInteger(activeInfo?.tabId)) return;
      handleRuntimeMessage({ type: EXTENSION_MESSAGES.TAB_CONTEXT_CHANGED, changeKind: 'activated', tabId: activeInfo.tabId }, {});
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
    if (chrome.tabs?.onUpdated?.addListener) chrome.tabs.onUpdated.addListener(onDirectTabUpdated);
    if (chrome.tabs?.onRemoved?.addListener) chrome.tabs.onRemoved.addListener(onDirectTabRemoved);
    return () => {
      chrome.runtime.onMessage.removeListener(handleRuntimeMessage);
      if (chrome.tabs?.onActivated?.removeListener) chrome.tabs.onActivated.removeListener(onDirectTabActivated);
      if (chrome.tabs?.onUpdated?.removeListener) chrome.tabs.onUpdated.removeListener(onDirectTabUpdated);
      if (chrome.tabs?.onRemoved?.removeListener) chrome.tabs.onRemoved.removeListener(onDirectTabRemoved);
      inspectReqIdRef.current += 1;
      openFoundReqIdRef.current += 1;
      clearDelayed();
      if (detectTimerRef.current !== null) {
        clearTimeout(detectTimerRef.current);
      }
    };
  }, [authState.authenticated, inspectForApplicationForm, openApplicationFound]);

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
        setAuthState({
          loading: false,
          authenticated: true,
          user: nextSession.user,
        });
        setErrorMessage('');
        setBusyAction(null);
      } else {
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

  const pushNavEntry = useCallback((view = activeViewRef.current, feature = homeFeatureRef.current, tab = profileInitialTabRef.current) => {
    setNavHistory((prev) => {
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
    });
  }, []);

  const dismissActiveDetection = useCallback(() => {
    if (fillSessionContext?.detectionKey) {
      setDismissedDetectionKey(fillSessionContext.detectionKey);
    } else if (activeJobContext?.fingerprint) {
      setDismissedDetectionKey(`job::${activeJobContext.tabId || 'tab'}::${activeJobContext.fingerprint}`);
      if (activeJobContext.tabId) {
        clearJobContextForTab(activeJobContext.tabId).catch(() => {});
      }
    }
  }, [fillSessionContext, activeJobContext]);

  const goHome = useCallback(() => {
    clearGlobalBanners();
    dismissActiveDetection();
    lastJobFpRef.current = '';
    setNavHistory([]);
    setActiveView('fill');
    setHomeFeature(null);
    setSelectedJob(null);
    setFillSessionContext(null);
    setActiveJobContext(null);
    setWaitingForForm(false);
  }, [clearGlobalBanners, dismissActiveDetection]);

  const goBack = useCallback(() => {
    clearGlobalBanners();
    const stack = navHistoryRef.current;
    if (stack.length === 0) {
      dismissActiveDetection();
      setNavHistory([]);
      setActiveView('fill');
      setHomeFeature(null);
      setSelectedJob(null);
      setFillSessionContext(null);
      setActiveJobContext(null);
      setWaitingForForm(false);
      return;
    }
    const nextStack = stack.slice(0, -1);
    const target = stack[stack.length - 1];
    setNavHistory(nextStack);
    if (target.activeView === 'fill' && !target.homeFeature) {
      dismissActiveDetection();
      setSelectedJob(null);
      setFillSessionContext(null);
      setActiveJobContext(null);
      setWaitingForForm(false);
    }
    if (target.activeView === 'profile' && target.profileInitialTab) {
      setProfileInitialTab(target.profileInitialTab);
    }
    setActiveView(target.activeView);
    setHomeFeature(target.homeFeature ?? null);
  }, [clearGlobalBanners, dismissActiveDetection]);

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

    if (isDifferentRoute) {
      pushNavEntry(activeViewRef.current, homeFeatureRef.current, profileInitialTabRef.current);
    }

    if (nextView === 'profile' && options?.profileTab) {
      setProfileInitialTab(options.profileTab);
    }
    if (nextView === 'fill') {
      setHomeFeature(targetFeature);
    }
    if (nextView === 'docs' && options?.initialJobDescription !== undefined) {
      setPastedJd(options.initialJobDescription);
    }
    setActiveView(nextView);
  }, [clearGlobalBanners, goHome, pushNavEntry]);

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
      setActiveView('fill');
      setHomeFeature(null);
      setNavHistory([]);
      setSelectedJob(null);
      setPastedJd('');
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

          {authState.loading ? (
            <LoadingState message="Restoring your session..." />
          ) : isJobView ? (
            <JobContextScreen
              user={authState.user}
              resume={summaryData.resume}
              profile={summaryData.profile}
              jobContext={activeJobContext}
              waitingForForm={waitingForForm}
              formDetected={false}
              onStartFillNormal={(ctx) => {
                clearGlobalBanners();
                pushNavEntry();
                setFillSessionContext({
                  tabId: ctx?.tabId || activeTabIdRef.current,
                  url: ctx?.sourceUrl || ctx?.url || '',
                  job: ctx,
                  extractedJd: ctx?.jobDescription || '',
                  jobContextId: ctx?.jobContextId || null,
                  jobAnalysisId: ctx?.jobAnalysisId || null,
                  jobSpecificResumeId: null,
                  jobSpecificResumeFileName: '',
                });
                setSelectedJob(ctx || null);
                setWaitingForForm(false);
                setHomeFeature('fill');
              }}
              onProceedWithTailored={({
                jobContextId,
                jobAnalysisId,
                jobSpecificResumeId,
                jobSpecificResumeFileName,
                jobContext: ctx,
              }) => {
                clearGlobalBanners();
                pushNavEntry();
                setFillSessionContext({
                  tabId: ctx?.tabId || activeTabIdRef.current,
                  url: ctx?.sourceUrl || ctx?.url || '',
                  job: ctx,
                  extractedJd: ctx?.jobDescription || '',
                  jobContextId,
                  jobAnalysisId,
                  jobSpecificResumeId,
                  jobSpecificResumeFileName,
                });
                setWaitingForForm(false);
                setHomeFeature('fill');
              }}
              onEnterWaitingMode={async ({
                jobContextId,
                jobAnalysisId,
                jobSpecificResumeId,
                jobSpecificResumeFileName,
              } = {}) => {
                setWaitingForForm(true);
                const tabId = activeJobContext?.tabId || activeTabIdRef.current;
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
                  if (updated) setActiveJobContext(updated);
                }
              }}
              onBackToHome={goHome}
              onChangeResume={() => navigate('profile', { profileTab: 'resume' })}
              onUnauthorized={handleUnauthorized}
            />
          ) : isFoundView ? (
            <ApplicationFoundScreen
              resume={summaryData.resume}
              profile={summaryData.profile}
              fillContext={fillSessionContext}
              onFillApplication={(ctx) => {
                clearGlobalBanners();
                pushNavEntry();
                setFillSessionContext({ ...ctx, autoStartFill: true });
                if (ctx?.job) setSelectedJob(ctx.job);
                setHomeFeature('fill');
              }}
              onChangeResume={() => navigate('profile', { profileTab: 'resume' })}
              onTailorResume={(jdText) =>
                navigate('docs', { initialJobDescription: jdText || '' })
              }
              onUnauthorized={handleUnauthorized}
            />
          ) : isFillView ? (
            <FillScreen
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
              user={authState.user}
              resume={summaryData.resume}
              onUnauthorized={handleUnauthorized}
              onClearGlobalBanners={clearGlobalBanners}
            />
          ) : activeView === 'fill' && homeFeature === 'apply' ? (
            <AutoApplyScreen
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
              resume={summaryData.resume}
              onStartTailorToFill={async () => {
                clearGlobalBanners();
                const ctx = await getActivePageContext().catch(() => null);
                if (ctx?.tabId) activeTabIdRef.current = ctx.tabId;
                const extracted = await extractJobFromActiveTab().catch(() => null);
                const retained =
                  ctx?.tabId && ctx?.url
                    ? await getRetainedJobContext(ctx.tabId, ctx.url).catch(() => null)
                    : null;
                const merged = {
                  ...(retained || {}),
                  ...(extracted?.ok ? extracted : {}),
                  tabId: ctx?.tabId || activeTabIdRef.current,
                  url: ctx?.url || retained?.sourceUrl || '',
                  sourceUrl: ctx?.url || retained?.sourceUrl || '',
                };
                if (ctx?.tabId && (merged.jobTitle || merged.jobDescription)) {
                  const saved = await saveJobContextForTab(ctx.tabId, merged).catch(() => null);
                  setActiveJobContext(saved || merged);
                } else {
                  setActiveJobContext(merged);
                }
                pushNavEntry();
                setWaitingForForm(false);
                setHomeFeature('job');
              }}
              onStartFillApplication={async () => {
                clearGlobalBanners();
                pushNavEntry();
                setFillSessionContext(null);
                setSelectedJob(null);
                setHomeFeature('fill');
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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AGENT_STAGES,
  EXTENSION_MESSAGES,
  TASK_STATUSES,
} from '../../../../../shared/constants.js';
import { BROWSER_DISCOVERY_PORTALS } from '../../../content/discovery/portalExtractor.js';
import { runAutonomousApplication } from '../../../services/agentOrchestrator.js';
import {
  clearAgentSession,
  loadAgentSession,
} from '../../../services/agentSessionStore.js';
import {
  checkJobsAvailability,
  discoverJobs,
  fetchJobActions,
  removeJobAction,
  saveJobAction,
} from '../../../services/api.js';
import {
  APPLICATION_STATUS,
  APPLICATION_WORKFLOWS,
  buildApplicationRecord,
  getApplicationHistory,
  saveApplicationRecord,
} from '../../../services/applicationHistory.js';
import {
  loadBrowserDiscoveryState,
  runBrowserDiscovery,
  saveBrowserDiscoveryState,
} from '../../../services/browserDiscoveryAgent.js';
import { getActivePageContext } from '../../../services/pageContext.js';
import {
  BUILT_IN_PORTALS,
  addCustomPortal,
  getAllPortals,
  loadPortalStatuses,
  removeCustomPortal,
} from '../../../services/portalRegistry.js';
import {
  getHiddenJobKeys,
  getSavedJobs,
  hideJob,
  isJobSaved,
  toggleSavedJob,
} from '../../../services/savedJobsStore.js';
import { canAutoFillAiAnswers } from '../../utils/fillWorkflow.js';
import {
  buildFeedFooterText,
  formatCompanySubtitle,
  getCompanyAvatarTheme,
  partitionClosingSoon,
} from '../../utils/homeFeedHelpers.js';
import { CompactJobCard, TopMatchCard } from '../home/JobCard.jsx';
import Banner from '../ui/Banner.jsx';
import {
  IconClipboard,
  IconClock,
  IconSearch,
} from '../ui/Icons.jsx';
import AgentProgressCard from './AgentProgressCard.jsx';
import AppliedJobsScreen from './AppliedJobsScreen.jsx';
import CentralActivityPanel from './CentralActivityPanel.jsx';
import PortalSelectionPanel from './PortalSelectionPanel.jsx';

const FEED_TABS = [
  { id: 'for_you', label: 'For you' },
  { id: 'closing_soon', label: 'Closing' },
  { id: 'saved', label: 'Saved' },
];

const INITIAL_FILTERS = {
  location: '',
  country: 'all',
  freshness: 'any',
  minMatchScore: 0,
  workMode: 'all',
  experienceLevel: 'all',
  jobType: 'all',
  postedWithinDays: 0,
};

/**
 * Auto Apply Screen — hosts ALL job discovery, search, filters, saved/closing feeds,
 * browser discovery resume notices, AND the autonomous application agent.
 *
 * Job listings live exclusively here (removed from Home).
 */
export default function AutoApplyScreen({
  user,
  resume = null,
  profile = null,
  preferences = null,
  onStartFillOnNewTab,
  onPasteJobDescription,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const userId = user?.id || user?._id || '';
  const allowAiAnswers = canAutoFillAiAnswers(preferences || {});

  const [activeTab, setActiveTab] = useState('for_you');
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [pausedDiscovery, setPausedDiscovery] = useState(null);
  const [resumingDiscovery, setResumingDiscovery] = useState(false);
  const [showPortalPicker, setShowPortalPicker] = useState(false);
  const [selectedPortals, setSelectedPortals] = useState(() =>
    BROWSER_DISCOVERY_PORTALS.slice(0, 3).map((p) => p.id)
  );
  const [scanningPortals, setScanningPortals] = useState(false);

  const [jobs, setJobs] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalFound, setTotalFound] = useState(0);
  const [totalAvailable, setTotalAvailable] = useState(0);
  const [categoryCounts, setCategoryCounts] = useState(null);
  const [savedJobs, setSavedJobs] = useState([]);
  const [savedStatuses, setSavedStatuses] = useState({});
  const [hiddenKeys, setHiddenKeys] = useState([]);
  const [appliedUrls, setAppliedUrls] = useState(new Set());
  const [showAllClosing, setShowAllClosing] = useState(false);

  const [agentSession, setAgentSession] = useState(null);
  const [agentRunning, setAgentRunning] = useState(false);
  const stopFlagRef = useRef(false);
  const stopReasonRef = useRef(AGENT_STAGES.STOPPED);

  // Dual-mode Auto Apply & Multi-Task Activity state
  const [showAutonomousPanel, setShowAutonomousPanel] = useState(false);
  const [showActivityPanel, setShowActivityPanel] = useState(false);
  const [showAppliedJobs, setShowAppliedJobs] = useState(false);
  const [allPortals, setAllPortals] = useState([...BUILT_IN_PORTALS]);
  const [portalStatuses, setPortalStatuses] = useState({});
  const [autonomousPortalIds, setAutonomousPortalIds] = useState(['naukri', 'unstop', 'internshala']);
  const [applicationLimit, setApplicationLimit] = useState(10);
  const [unlimitedMode, setUnlimitedMode] = useState(true);
  const [startingAssisted, setStartingAssisted] = useState(false);
  const [startingAutonomous, setStartingAutonomous] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [activeTabInfo, setActiveTabInfo] = useState({
    tabId: null,
    siteName: '',
    domain: '',
    isEmailSite: false,
  });
  const taskRefreshTimerRef = useRef(null);
  const activeTabReqIdRef = useRef(0);

  const [loadingJobs, setLoadingJobs] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const refreshTasks = useCallback(async () => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) return;
    try {
      const res = await chrome.runtime.sendMessage({
        type: EXTENSION_MESSAGES.TASK_LIST,
        userId,
      });
      if (res?.ok && Array.isArray(res.tasks)) {
        setTasks(res.tasks);
      }
    } catch {
      // Service worker may be waking up.
    }
  }, [userId]);

  const syncActiveTabInfo = useCallback(async () => {
    const reqId = ++activeTabReqIdRef.current;
    try {
      const ctx = await getActivePageContext();
      if (reqId !== activeTabReqIdRef.current) return;
      if (!ctx || ctx.pageType !== 'web') {
        setActiveTabInfo({
          tabId: Number.isInteger(ctx?.tabId) ? ctx.tabId : null,
          siteName: '',
          domain: '',
          isEmailSite: false,
        });
        return;
      }
      setActiveTabInfo({
        tabId: Number.isInteger(ctx.tabId) ? ctx.tabId : null,
        siteName: ctx.site?.name || ctx.domain || '',
        domain: ctx.domain || '',
        isEmailSite: Boolean(ctx.site?.isEmailSite),
      });
    } catch {
      if (reqId !== activeTabReqIdRef.current) return;
      setActiveTabInfo({ tabId: null, siteName: '', domain: '', isEmailSite: false });
    }
  }, []);

  useEffect(() => {
    if (!userId) return undefined;
    Promise.all([
      getAllPortals(userId),
      loadPortalStatuses(userId),
    ]).then(([list, statuses]) => {
      setAllPortals(list);
      setPortalStatuses(statuses);
    });
    refreshTasks();
    syncActiveTabInfo();

    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return undefined;
    const scheduleTaskRefresh = () => {
      if (taskRefreshTimerRef.current !== null) return;
      taskRefreshTimerRef.current = setTimeout(() => {
        taskRefreshTimerRef.current = null;
        refreshTasks();
      }, 250);
    };
    const onMsg = (msg) => {
      if (msg?.type === EXTENSION_MESSAGES.TASK_UPDATED) {
        scheduleTaskRefresh();
        return;
      }
      if (msg?.type === EXTENSION_MESSAGES.TAB_CONTEXT_CHANGED) {
        syncActiveTabInfo();
      }
    };
    chrome.runtime.onMessage.addListener(onMsg);
    return () => {
      chrome.runtime.onMessage.removeListener(onMsg);
      if (taskRefreshTimerRef.current !== null) {
        clearTimeout(taskRefreshTimerRef.current);
        taskRefreshTimerRef.current = null;
      }
    };
  }, [userId, refreshTasks, syncActiveTabInfo]);

  const handleStartAssistedApply = async () => {
    if (startingAssisted) return;
    setStartingAssisted(true);
    setErrorMessage('');
    setInfoMessage('');
    try {
      const ctx = await getActivePageContext().catch(() => null);
      if (!ctx || ctx.pageType !== 'web' || !Number.isInteger(ctx.tabId)) {
        setErrorMessage('Open a job listing or application page in Chrome first.');
        return;
      }
      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
        setErrorMessage('Assisted Apply requires running Autofy as a Chrome extension.');
        return;
      }
      const res = await chrome.runtime.sendMessage({
        type: EXTENSION_MESSAGES.TASK_START_ASSISTED,
        userId,
        tabId: ctx.tabId,
        job: { url: ctx.url || '' },
        profile,
        resume,
        allowAiAnswers,
      });
      if (!res?.ok) {
        setErrorMessage(res?.error || 'Could not start Assisted Apply.');
        return;
      }
      setInfoMessage('Assisted Apply started on this tab. It will stop before final Submit.');
      setShowActivityPanel(true);
      refreshTasks();
    } finally {
      setStartingAssisted(false);
    }
  };

  const handleStartMultiPortalAutonomous = async () => {
    if (startingAutonomous || autonomousPortalIds.length === 0) return;
    setStartingAutonomous(true);
    setErrorMessage('');
    setInfoMessage('');
    try {
      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
        setErrorMessage('Autonomous Apply requires running Autofy as a Chrome extension.');
        return;
      }
      const res = await chrome.runtime.sendMessage({
        type: EXTENSION_MESSAGES.TASK_START_AUTONOMOUS,
        userId,
        selectedPortalIds: autonomousPortalIds,
        applicationLimit: unlimitedMode ? null : applicationLimit,
        unlimited: unlimitedMode,
        profile,
        resume,
        allowAiAnswers,
      });
      if (!res?.ok) {
        setErrorMessage(res?.error || 'Could not start Autonomous Apply.');
        return;
      }
      setShowAutonomousPanel(false);
      setShowActivityPanel(true);
      setInfoMessage(
        `Autonomous Apply started across ${autonomousPortalIds.length} portal${autonomousPortalIds.length === 1 ? '' : 's'} (${unlimitedMode ? 'Unlimited' : `Limit: ${applicationLimit}`}).`
      );
      refreshTasks();
    } finally {
      setStartingAutonomous(false);
    }
  };

  const handleStartListingMultiJob = async () => {
    if (startingAutonomous) return;
    setStartingAutonomous(true);
    setErrorMessage('');
    setInfoMessage('');
    try {
      const ctx = await getActivePageContext().catch(() => null);
      if (!ctx || ctx.pageType !== 'web' || !Number.isInteger(ctx.tabId) || !/^https?:\/\//i.test(ctx.url || '')) {
        setErrorMessage('Open a job listing page (such as LinkedIn Jobs search) first.');
        return;
      }
      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
        setErrorMessage('Autonomous Apply requires running Autofy as a Chrome extension.');
        return;
      }
      const res = await chrome.runtime.sendMessage({
        type: EXTENSION_MESSAGES.TASK_START_AUTONOMOUS,
        userId,
        listingTabId: ctx.tabId,
        listingUrl: ctx.url,
        applicationLimit: unlimitedMode ? null : applicationLimit,
        unlimited: unlimitedMode,
        profile,
        resume,
        allowAiAnswers,
      });
      if (!res?.ok) {
        setErrorMessage(res?.error || 'Could not start multi-job Autonomous Apply.');
        return;
      }
      setShowActivityPanel(true);
      setInfoMessage('Extracting all eligible jobs on this listing tab and launching independent applications.');
      refreshTasks();
    } finally {
      setStartingAutonomous(false);
    }
  };

  const handleToggleAutonomousPortal = (portalId) => {
    setAutonomousPortalIds((prev) =>
      prev.includes(portalId) ? prev.filter((id) => id !== portalId) : [...prev, portalId]
    );
  };

  const handleOpenPortalLogin = async (portal) => {
    const target = portal?.loginUrl || portal?.homeUrl;
    if (!target || typeof chrome === 'undefined' || !chrome.tabs?.create) return;
    try {
      await chrome.tabs.create({ url: target, active: true });
      setInfoMessage(`Opened ${portal.name}. Sign in directly in Chrome — Autofy never asks for passwords.`);
    } catch {
      setErrorMessage(`Could not open ${portal.name}.`);
    }
  };

  const handleAddCustomPortal = async ({ name, url }) => {
    const res = await addCustomPortal(userId, { name, url });
    if (res?.ok) {
      const updated = await getAllPortals(userId);
      setAllPortals(updated);
      setAutonomousPortalIds((prev) => Array.from(new Set([...prev, res.portal.id])));
      setInfoMessage(`Added ${res.portal.name}.`);
    }
    return res;
  };

  const handleRemoveCustomPortal = async (portalId) => {
    await removeCustomPortal(userId, portalId);
    const updated = await getAllPortals(userId);
    setAllPortals(updated);
    setAutonomousPortalIds((prev) => prev.filter((id) => id !== portalId));
  };

  const handlePauseTask = async (taskId) => {
    await chrome.runtime?.sendMessage?.({ type: EXTENSION_MESSAGES.TASK_PAUSE, taskId, userId }).catch(() => {});
    refreshTasks();
  };

  const handleResumeTask = async (taskId) => {
    const res = await chrome.runtime?.sendMessage?.({ type: EXTENSION_MESSAGES.TASK_RESUME, taskId, userId }).catch(() => null);
    if (res?.status === 401 && onUnauthorized) {
      onUnauthorized(res.error);
      return;
    }
    refreshTasks();
  };

  const handleStopTask = async (taskId) => {
    await chrome.runtime?.sendMessage?.({ type: EXTENSION_MESSAGES.TASK_STOP, taskId, userId }).catch(() => {});
    refreshTasks();
  };

  const handleDeleteTask = async (taskId) => {
    await chrome.runtime?.sendMessage?.({ type: EXTENSION_MESSAGES.TASK_DELETE, taskId, userId }).catch(() => {});
    refreshTasks();
  };

  const handleStopAllTasks = async () => {
    stopReasonRef.current = AGENT_STAGES.STOPPED;
    stopFlagRef.current = true;
    await chrome.runtime?.sendMessage?.({ type: EXTENSION_MESSAGES.TASK_STOP_ALL, userId }).catch(() => {});
    setInfoMessage('Stopped and cleared active Auto Apply tasks. Applied Jobs history is preserved.');
    refreshTasks();
  };

  const handleCheckSubmission = async (task) => {
    if (!task?.taskId || !Number.isInteger(task?.tabId)) return;
    const res = await chrome.runtime?.sendMessage?.({
      type: EXTENSION_MESSAGES.TASK_CHECK_SUBMISSION,
      taskId: task.taskId,
      tabId: task.tabId,
      userId,
    }).catch(() => null);
    if (res?.confirmed) {
      setInfoMessage('Submission confirmed from page evidence.');
    } else {
      setInfoMessage('No confirmation message detected yet. Click Submit on the page first.');
    }
    refreshTasks();
  };

  const handleFocusTaskTab = async (tabId) => {
    if (!Number.isInteger(tabId) || !chrome?.tabs?.update) return;
    try {
      await chrome.tabs.update(tabId, { active: true });
    } catch {
      setErrorMessage('That tab is no longer open.');
    }
  };

  const activeTaskCount = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status === TASK_STATUSES.RUNNING ||
          t.status === TASK_STATUSES.WAITING ||
          t.status === TASK_STATUSES.PAUSED
      ).length,
    [tasks]
  );

  // Show the durable Auto Apply task matching the currently active browser tab when one exists,
  // falling back cleanly to the legacy in-memory/local agentSession.
  const activeTabTask = useMemo(() => {
    if (!Number.isInteger(activeTabInfo.tabId) || tasks.length === 0) return null;
    const matches = tasks.filter((t) => t.tabId === activeTabInfo.tabId);
    if (matches.length === 0) return null;
    return (
      matches.find((t) => t.status === TASK_STATUSES.RUNNING || t.status === TASK_STATUSES.WAITING) ||
      matches.find((t) => t.status === TASK_STATUSES.PAUSED) ||
      matches[0]
    );
  }, [activeTabInfo.tabId, tasks]);

  const effectiveAgentSession = useMemo(() => {
    if (activeTabTask) {
      return {
        taskId: activeTabTask.taskId,
        tabId: activeTabTask.tabId,
        mode: activeTabTask.mode,
        stage: activeTabTask.stage || (activeTabTask.status === TASK_STATUSES.PAUSED ? AGENT_STAGES.PAUSED : activeTabTask.status === TASK_STATUSES.STOPPED ? AGENT_STAGES.STOPPED : AGENT_STAGES.IDLE),
        job: activeTabTask.jobContext || {},
        message: activeTabTask.message || activeTabTask.pauseReason || '',
        aiDecisions: activeTabTask.aiDecisions || [],
        stepCount: activeTabTask.progress?.stepsCompleted || 0,
        filledTotal: activeTabTask.progress?.filledCount || 0,
        adapterName: activeTabTask.portalName || '',
        manualItems: activeTabTask.manualItems || [],
        ctaRetry: activeTabTask.recovery?.ctaRetry || null,
        recovery: activeTabTask.recovery || null,
        _fromTaskRegistry: true,
        _status: activeTabTask.status,
      };
    }
    return agentSession;
  }, [activeTabTask, agentSession]);

  const effectiveAgentRunning = effectiveAgentSession?._fromTaskRegistry
    ? effectiveAgentSession._status === TASK_STATUSES.RUNNING
    : agentRunning;

  const loadJobs = useCallback(
    async ({
      query = '',
      tab = 'for_you',
      activeFilters = INITIAL_FILTERS,
      nextPage = 1,
      append = false,
    } = {}) => {
      if (tab === 'saved') return;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoadingJobs(true);
      }
      setErrorMessage('');
      try {
        const res = await discoverJobs({
          query: String(query || '').trim(),
          location: activeFilters.location.trim(),
          country: activeFilters.country,
          freshness: activeFilters.freshness,
          minMatchScore: Number(activeFilters.minMatchScore) || 0,
          workMode: activeFilters.workMode,
          experienceLevel: activeFilters.experienceLevel,
          jobType: activeFilters.jobType,
          postedWithinDays: Number(activeFilters.postedWithinDays) || 0,
          tab,
          page: nextPage,
          limit: 40,
        });
        if (!res.ok) {
          if (res.status === 401 && onUnauthorized) {
            onUnauthorized(res.error);
            return;
          }
          setErrorMessage(res.error || 'Could not load jobs right now.');
          if (!append) {
            setJobs([]);
            setTotalFound(0);
            setTotalAvailable(0);
            setHasMore(false);
          }
          return;
        }
        const incoming = Array.isArray(res.data?.jobs) ? res.data.jobs : [];
        setJobs((prev) => {
          if (!append) return incoming;
          const seen = new Set(prev.map((j) => j.id || j.url));
          return [...prev, ...incoming.filter((j) => !seen.has(j.id || j.url))];
        });
        setPage(Number(res.data?.page) || nextPage);
        setHasMore(Boolean(res.data?.hasMore));
        setTotalFound(Number(res.data?.totalFound) || incoming.length);
        setTotalAvailable(
          Number(res.data?.totalAvailable) || Number(res.data?.totalFound) || incoming.length
        );
        if (res.data?.categoryCounts) {
          setCategoryCounts(res.data.categoryCounts);
        }
      } finally {
        setLoadingJobs(false);
        setLoadingMore(false);
      }
    },
    [onUnauthorized]
  );

  useEffect(() => {
    loadJobs({ query: '', tab: 'for_you', activeFilters: INITIAL_FILTERS });
    if (userId) {
      Promise.all([
        getSavedJobs(userId),
        getHiddenJobKeys(userId),
        getApplicationHistory(userId, { workflow: APPLICATION_WORKFLOWS.AUTO_APPLY }),
        loadBrowserDiscoveryState(userId),
        loadAgentSession(userId),
      ]).then(([saved, hidden, history, discoveryState, savedAgent]) => {
        setSavedJobs(saved);
        setHiddenKeys(hidden);
        const list = Array.isArray(history) ? history : [];
        setAppliedUrls(
          new Set(list.map((h) => String(h.url || '').toLowerCase()).filter(Boolean))
        );
        if (discoveryState?.status === 'paused' && discoveryState?.currentPortalId) {
          setPausedDiscovery(discoveryState);
        }
        if (savedAgent && savedAgent.stage !== AGENT_STAGES.STOPPED) {
          setAgentSession(savedAgent);
        }
      });
      fetchJobActions()
        .then((res) => {
          if (!res?.ok || !Array.isArray(res.data?.actions)) return;
          const serverHidden = [];
          const serverApplied = [];
          for (const act of res.data.actions) {
            if (act?.action === 'hidden') {
              const key = String(act.canonicalUrl || act.jobId || '').trim().toLowerCase();
              if (key) serverHidden.push(key);
            } else if (act?.action === 'applied' && act.canonicalUrl) {
              serverApplied.push(String(act.canonicalUrl).toLowerCase());
            }
          }
          if (serverHidden.length > 0) {
            setHiddenKeys((prev) => Array.from(new Set([...prev, ...serverHidden])));
          }
          if (serverApplied.length > 0) {
            setAppliedUrls((prev) => new Set([...prev, ...serverApplied]));
          }
        })
        .catch(() => {});
    }
  }, [loadJobs, userId]);

  useEffect(() => {
    if (activeTab !== 'saved' || savedJobs.length === 0) return;
    const urls = savedJobs
      .map((j) => j.url)
      .filter((u) => /^https?:\/\//i.test(u || ''))
      .slice(0, 15);
    if (urls.length === 0) return;
    checkJobsAvailability(urls)
      .then((res) => {
        if (!res?.ok || !Array.isArray(res.data?.results)) return;
        const map = {};
        for (const item of res.data.results) {
          if (item?.url && item?.status) {
            map[item.url.toLowerCase()] = item.status;
          }
        }
        setSavedStatuses(map);
      })
      .catch(() => {});
  }, [activeTab, savedJobs]);

  const handlePasteText = useCallback(
    (rawText) => {
      const cleaned = String(rawText || '').trim();
      if (!cleaned) return;
      if (cleaned.length >= 60) {
        if (onPasteJobDescription) onPasteJobDescription(cleaned);
      } else {
        setSearchText(cleaned);
        setActiveTab('for_you');
        loadJobs({ query: cleaned, tab: 'for_you', activeFilters: filters });
      }
    },
    [filters, loadJobs, onPasteJobDescription]
  );

  const handlePasteButton = useCallback(async () => {
    setErrorMessage('');
    try {
      if (navigator?.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          handlePasteText(text);
          return;
        }
      }
      if (onPasteJobDescription) onPasteJobDescription('');
    } catch {
      if (onPasteJobDescription) onPasteJobDescription('');
    }
  }, [handlePasteText, onPasteJobDescription]);

  const launchAgent = async ({ job, existingSession = null }) => {
    if (!existingSession && (!job?.url || !/^https?:\/\//i.test(job.url))) {
      setErrorMessage('Job listing does not have a valid official application URL.');
      return;
    }

    setErrorMessage('');
    setInfoMessage('');

    // Prefer durable MV3 service worker execution so closing the side panel or switching
    // tabs never kills an accepted Auto Apply task!
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      if (existingSession?.taskId) {
        const res = await chrome.runtime
          .sendMessage({
            type: EXTENSION_MESSAGES.TASK_RESUME,
            taskId: existingSession.taskId,
            userId,
          })
          .catch(() => null);
        if (res?.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        if (res?.ok) {
          setShowActivityPanel(true);
          refreshTasks();
          return;
        }
      } else {
        const res = await chrome.runtime
          .sendMessage({
            type: EXTENSION_MESSAGES.TASK_START_AUTONOMOUS,
            userId,
            selectedPortalIds: [],
            job,
            profile,
            resume,
            allowAiAnswers,
          })
          .catch(() => null);
        if (res?.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        if (res?.ok) {
          setAppliedUrls((prev) => new Set([...prev, String(job.url || '').toLowerCase()]));
          setShowActivityPanel(true);
          setInfoMessage('Auto Apply started in background. It will stop before final Submit.');
          refreshTasks();
          return;
        }
      }
    }

    stopFlagRef.current = false;
    stopReasonRef.current = AGENT_STAGES.STOPPED;
    setAgentRunning(true);

    if (!existingSession && userId) {
      let domain = '';
      try {
        domain = new URL(job.url).hostname.replace(/^www\./i, '');
      } catch {
        domain = '';
      }
      const record = buildApplicationRecord({
        userId,
        workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
        url: job.url,
        domain,
        companyName: job.company,
        jobTitle: job.title,
        location: job.location,
        status: APPLICATION_STATUS.IN_PROGRESS,
        resume,
        plan: [],
        fillResults: [],
      });
      await saveApplicationRecord(userId, record, {
        workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
      });
      setAppliedUrls((prev) => new Set([...prev, job.url.toLowerCase()]));
    }

    try {
      const finalSession = await runAutonomousApplication({
        userId,
        job: job || existingSession?.job,
        existingSession,
        profile,
        resume,
        allowAiAnswers,
        onProgress: (next) => setAgentSession(next),
        shouldStop: () => stopFlagRef.current,
        getStopReason: () => stopReasonRef.current,
      });
      setAgentSession(finalSession);
      if (finalSession?.stage === AGENT_STAGES.READY_FOR_REVIEW) {
        setInfoMessage('Application ready for your final review. Submit manually when ready.');
      }
    } finally {
      setAgentRunning(false);
    }
  };

  const handlePause = () => {
    stopReasonRef.current = AGENT_STAGES.PAUSED;
    stopFlagRef.current = true;
  };

  const handleStop = () => {
    stopReasonRef.current = AGENT_STAGES.STOPPED;
    stopFlagRef.current = true;
  };

  const handleResume = () => {
    if (!agentSession) return;
    launchAgent({ job: agentSession.job, existingSession: agentSession });
  };

  const handleDismissSession = async () => {
    if (userId) await clearAgentSession(userId);
    setAgentSession(null);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (onClearGlobalBanners) onClearGlobalBanners();
    const targetTab = activeTab === 'saved' ? 'for_you' : activeTab;
    setActiveTab(targetTab);
    loadJobs({ query: searchText, tab: targetTab, activeFilters: filters });
  };

  const handleSelectTab = (nextTab) => {
    setActiveTab(nextTab);
    if (nextTab !== 'saved') {
      loadJobs({ query: searchText, tab: nextTab, activeFilters: filters });
    }
  };

  const handleFilterChange = (patch) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    if (activeTab !== 'saved') {
      loadJobs({ query: searchText, tab: activeTab, activeFilters: next });
    }
  };

  const handleToggleSave = async (job) => {
    if (!userId) return;
    const res = await toggleSavedJob(userId, job);
    setSavedJobs(res.items);
    setInfoMessage(res.saved ? 'Job saved.' : 'Removed from saved jobs.');
    const jobId = String(job?.id || job?.url || '').trim();
    if (jobId) {
      if (res.saved) {
        saveJobAction({
          jobId,
          action: 'saved',
          canonicalUrl: job?.url || '',
          metadata: { title: job?.title || '', company: job?.company || '' },
        }).catch(() => {});
      } else {
        removeJobAction(jobId, 'saved').catch(() => {});
      }
    }
  };

  const handleHide = async (job) => {
    if (!userId) return;
    const next = await hideJob(userId, job);
    setHiddenKeys(next);
    const jobId = String(job?.id || job?.url || '').trim();
    if (jobId) {
      saveJobAction({
        jobId,
        action: 'hidden',
        canonicalUrl: job?.url || '',
      }).catch(() => {});
    }
  };

  const handleCopyLink = async (job) => {
    if (!job?.url) return;
    try {
      await navigator.clipboard.writeText(job.url);
      setInfoMessage('Job link copied.');
    } catch {
      setErrorMessage('Could not copy link.');
    }
  };

  const pausedPortalName = useMemo(() => {
    if (!pausedDiscovery?.currentPortalId) return '';
    const match = BROWSER_DISCOVERY_PORTALS.find((p) => p.id === pausedDiscovery.currentPortalId);
    return match?.name || '';
  }, [pausedDiscovery]);

  const handleResumeDiscovery = async () => {
    if (!userId || !pausedDiscovery || resumingDiscovery) return;
    setResumingDiscovery(true);
    try {
      const next = await runBrowserDiscovery({
        userId,
        selectedPortals: pausedDiscovery.selectedPortals || [],
        profile,
        resume,
        existingState: pausedDiscovery,
      });
      if (next?.status === 'paused' && next?.currentPortalId) {
        setPausedDiscovery(next);
      } else {
        setPausedDiscovery(null);
      }
      if (next?.totalSaved > 0 && activeTab !== 'saved') {
        loadJobs({ query: searchText, tab: activeTab, activeFilters: filters });
      }
    } finally {
      setResumingDiscovery(false);
    }
  };

  const handleTogglePortalSelection = (portalId) => {
    setSelectedPortals((prev) =>
      prev.includes(portalId)
        ? prev.filter((id) => id !== portalId)
        : [...prev, portalId]
    );
  };

  const handleStartPortalScan = async () => {
    if (!userId || scanningPortals || selectedPortals.length === 0) return;
    setScanningPortals(true);
    setShowPortalPicker(false);
    setErrorMessage('');
    setInfoMessage('Opening selected job sites in Chrome...');
    try {
      const next = await runBrowserDiscovery({
        userId,
        selectedPortals,
        profile,
        resume,
      });
      if (next?.status === 'paused' && next?.currentPortalId) {
        setPausedDiscovery(next);
        setInfoMessage('Sign in or complete verification in the opened tab to continue.');
      } else {
        setPausedDiscovery(null);
        setInfoMessage(
          next?.totalSaved > 0
            ? `Added ${next.totalSaved} newly discovered job${next.totalSaved === 1 ? '' : 's'}.`
            : 'Portal scan finished.'
        );
      }
      if (next?.totalSaved > 0 && activeTab !== 'saved') {
        loadJobs({ query: searchText, tab: activeTab, activeFilters: filters });
      }
    } finally {
      setScanningPortals(false);
    }
  };

  const handleDismissPausedDiscovery = async () => {
    if (!userId || !pausedDiscovery) {
      setPausedDiscovery(null);
      return;
    }
    await saveBrowserDiscoveryState(userId, { ...pausedDiscovery, status: 'stopped' });
    setPausedDiscovery(null);
  };

  const visibleJobs = useMemo(() => {
    const hiddenSet = new Set(hiddenKeys);
    return jobs.filter((job) => {
      const key = String(job.url || job.id || '').trim().toLowerCase();
      return !hiddenSet.has(key);
    });
  }, [jobs, hiddenKeys]);

  const topMatch = activeTab === 'for_you' ? visibleJobs[0] || null : null;
  const remainingJobs = activeTab === 'for_you' ? visibleJobs.slice(1) : visibleJobs;
  const closingEntries = useMemo(
    () => (activeTab === 'for_you' ? partitionClosingSoon(visibleJobs) : []),
    [activeTab, visibleJobs]
  );
  const displayedClosing = showAllClosing ? closingEntries : closingEntries.slice(0, 3);
  const footerMeta = useMemo(
    () =>
      buildFeedFooterText({
        shownCount: visibleJobs.length,
        totalFound,
        totalAvailable,
      }),
    [visibleJobs.length, totalFound, totalAvailable]
  );

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (filters.location.trim()) n += 1;
    if (filters.country !== 'all') n += 1;
    if (filters.freshness !== 'any') n += 1;
    if (Number(filters.minMatchScore) > 0) n += 1;
    if (filters.workMode !== 'all') n += 1;
    if (filters.experienceLevel !== 'all') n += 1;
    if (filters.jobType !== 'all') n += 1;
    if (filters.postedWithinDays > 0) n += 1;
    return n;
  }, [filters]);

  const hasActiveSearchOrFilter = Boolean(searchText.trim() || activeFilterCount > 0);

  if (showAppliedJobs) {
    return (
      <div className="mx-auto flex w-full max-w-[440px] flex-col gap-3">
        <AppliedJobsScreen
          userId={userId}
          onBack={() => setShowAppliedJobs(false)}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-col gap-3">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={infoMessage} onDismiss={() => setInfoMessage('')} />
      )}

      {/* Dual-Mode Auto Apply Bar (LEFT: Assisted Apply | RIGHT: Autonomous Apply) */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={startingAssisted}
          onClick={handleStartAssistedApply}
          className="h-9 flex-1 rounded-[5px] border border-[#15453b] bg-white px-2.5 text-[11.5px] font-semibold text-[#15453b] transition hover:bg-[#edf6ef] disabled:opacity-50"
        >
          {startingAssisted ? 'Starting...' : 'Assisted Apply'}
        </button>
        <button
          type="button"
          onClick={() => {
            setShowAutonomousPanel((prev) => !prev);
            setShowActivityPanel(false);
          }}
          aria-expanded={showAutonomousPanel}
          className={`h-9 flex-1 rounded-[5px] px-2.5 text-[11.5px] font-semibold transition ${
            showAutonomousPanel
              ? 'bg-[#0e2f29] text-white'
              : 'bg-[#15453b] text-white hover:bg-[#0f352d]'
          }`}
        >
          Autonomous Apply
        </button>
        <button
          type="button"
          onClick={() => {
            setShowActivityPanel((prev) => !prev);
            setShowAutonomousPanel(false);
            refreshTasks();
          }}
          aria-expanded={showActivityPanel}
          aria-label="Toggle task activity"
          className={`flex h-9 shrink-0 items-center gap-1 rounded-[5px] border px-2 text-[11px] font-semibold transition ${
            showActivityPanel || activeTaskCount > 0
              ? 'border-[#15453b] bg-[#edf6ef] text-[#15453b]'
              : 'border-[#d8d1c4] bg-white text-[#4c5652] hover:bg-[#faf8f4]'
          }`}
        >
          <span>Tasks</span>
          {activeTaskCount > 0 && (
            <span className="rounded-full bg-[#15453b] px-1.5 py-[1px] text-[10px] leading-none text-white">
              {activeTaskCount}
            </span>
          )}
        </button>
      </div>

      {/* Subtle Active Tab Indicator + simple text-style Applied Jobs link */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="truncate text-[10.5px] font-medium text-[#5c6562]">
          {activeTabInfo.siteName || activeTabInfo.domain ? (
            <>
              Active tab: <span className="font-semibold text-[#18221f]">{activeTabInfo.siteName || activeTabInfo.domain}</span>
              {activeTabInfo.isEmailSite ? ' · Use Auto Email below' : ''}
            </>
          ) : null}
        </p>
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={handleStartListingMultiJob}
            disabled={startingAutonomous}
            className="text-[11px] font-semibold text-[#15453b] hover:underline disabled:opacity-50"
          >
            Apply This Listing
          </button>
          <button
            type="button"
            onClick={() => setShowAppliedJobs(true)}
            className="text-[11px] font-semibold text-[#15453b] hover:underline"
          >
            Applied Jobs
          </button>
        </div>
      </div>

      {showAutonomousPanel && (
        <PortalSelectionPanel
          portals={allPortals}
          portalStatuses={portalStatuses}
          selectedPortalIds={autonomousPortalIds}
          applicationLimit={applicationLimit}
          unlimited={unlimitedMode}
          starting={startingAutonomous}
          onTogglePortal={handleToggleAutonomousPortal}
          onOpenPortalLogin={handleOpenPortalLogin}
          onAddCustomPortal={handleAddCustomPortal}
          onRemoveCustomPortal={handleRemoveCustomPortal}
          onChangeLimit={setApplicationLimit}
          onChangeUnlimited={setUnlimitedMode}
          onStartAutonomous={handleStartMultiPortalAutonomous}
          onClose={() => setShowAutonomousPanel(false)}
        />
      )}

      {showActivityPanel && (
        <CentralActivityPanel
          tasks={tasks}
          onPauseTask={handlePauseTask}
          onResumeTask={handleResumeTask}
          onStopTask={handleStopTask}
          onDeleteTask={handleDeleteTask}
          onStopAll={handleStopAllTasks}
          onCheckSubmission={handleCheckSubmission}
          onFocusTab={handleFocusTaskTab}
          onClose={() => setShowActivityPanel(false)}
        />
      )}

      {/* Live Autonomous Agent Progress Card */}
      <AgentProgressCard
        session={effectiveAgentSession}
        running={effectiveAgentRunning}
        onPause={() =>
          effectiveAgentSession?._fromTaskRegistry
            ? handlePauseTask(effectiveAgentSession.taskId)
            : handlePause()
        }
        onStop={() =>
          effectiveAgentSession?._fromTaskRegistry
            ? handleStopTask(effectiveAgentSession.taskId)
            : handleStop()
        }
        onResume={() =>
          effectiveAgentSession?._fromTaskRegistry
            ? handleResumeTask(effectiveAgentSession.taskId)
            : handleResume()
        }
        onCheckSubmission={
          effectiveAgentSession?.taskId && effectiveAgentSession?.tabId
            ? () => handleCheckSubmission({ taskId: effectiveAgentSession.taskId, tabId: effectiveAgentSession.tabId })
            : undefined
        }
        onOpenFillReview={() => {
          if (effectiveAgentSession?._fromTaskRegistry && Number.isInteger(effectiveAgentSession.tabId)) {
            handleFocusTaskTab(effectiveAgentSession.tabId);
          }
          if (onStartFillOnNewTab) onStartFillOnNewTab();
        }}
        onDismiss={effectiveAgentSession?._fromTaskRegistry ? undefined : handleDismissSession}
      />

      {/* Search Bar + Filter + Paste */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex h-[44px] items-center gap-1.5 rounded-[4px] border border-[#dfd8ca] bg-white pl-3 pr-1.5"
      >
        <IconSearch className="h-4 w-4 shrink-0 text-[#5c6562]" />
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder='Try "Node.js"'
          aria-label="Search jobs"
          className="h-8 min-w-0 flex-1 bg-transparent text-[13px] text-[#18221f] outline-none placeholder:text-[#8c8982]"
        />
        <button
          type="button"
          onClick={() => setShowFilters((prev) => !prev)}
          className={`h-8 shrink-0 rounded-[4px] px-2 text-[11.5px] font-semibold transition ${
            activeFilterCount > 0 || showFilters
              ? 'bg-[#edf6ef] text-[#15453b]'
              : 'text-[#5c6562] hover:bg-[#f6f2e9] hover:text-[#15453b]'
          }`}
        >
          Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </button>
        <button
          type="button"
          onClick={handlePasteButton}
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border border-[#d6cfc1] bg-white px-2.5 text-[12px] font-semibold text-[#18221f] transition hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15453b]/30"
        >
          <IconClipboard className="h-3.5 w-3.5 text-[#4c5652]" />
          Paste
        </button>
      </form>

      {showFilters && (
        <div className="grid grid-cols-2 gap-1.5 rounded-[4px] border border-[#e0d9cc] bg-white p-2.5 text-[11px]">
          <input
            type="text"
            value={filters.location}
            onChange={(e) => handleFilterChange({ location: e.target.value })}
            placeholder="Location"
            aria-label="Filter by location"
            className="col-span-2 h-8 rounded-[4px] border border-[#d7d0c3] px-2 text-[11px] outline-none focus:border-[#114239]"
          />
          <select
            value={filters.workMode}
            onChange={(e) => handleFilterChange({ workMode: e.target.value })}
            aria-label="Filter by work mode"
            className="h-8 rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] outline-none focus:border-[#114239]"
          >
            <option value="all">Any mode</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
          <select
            value={filters.experienceLevel}
            onChange={(e) => handleFilterChange({ experienceLevel: e.target.value })}
            aria-label="Filter by experience level"
            className="h-8 rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] outline-none focus:border-[#114239]"
          >
            <option value="all">Any experience</option>
            <option value="intern">Internship</option>
            <option value="fresher">Fresher</option>
            <option value="entry">Entry-level</option>
            <option value="mid">Mid-level</option>
            <option value="senior">Senior</option>
          </select>
          <select
            value={filters.jobType}
            onChange={(e) => handleFilterChange({ jobType: e.target.value })}
            aria-label="Filter by job type"
            className="h-8 rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] outline-none focus:border-[#114239]"
          >
            <option value="all">Any type</option>
            <option value="internship">Internship</option>
            <option value="full-time">Full-time</option>
            <option value="contract">Contract</option>
          </select>
          <select
            value={String(filters.postedWithinDays)}
            onChange={(e) => handleFilterChange({ postedWithinDays: Number(e.target.value) })}
            aria-label="Filter by posting date"
            className="h-8 rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] outline-none focus:border-[#114239]"
          >
            <option value="0">Any date</option>
            <option value="1">Last 24h</option>
            <option value="3">Last 3 days</option>
            <option value="7">Last 7 days</option>
          </select>
          <select
            value={filters.country}
            onChange={(e) => handleFilterChange({ country: e.target.value })}
            aria-label="Filter by country"
            className="h-8 rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] outline-none focus:border-[#114239]"
          >
            <option value="all">Any country</option>
            <option value="India">India</option>
            <option value="United States">United States</option>
            <option value="United Kingdom">United Kingdom</option>
            <option value="Canada">Canada</option>
            <option value="Germany">Germany</option>
            <option value="Australia">Australia</option>
            <option value="Remote Worldwide">Remote Worldwide</option>
          </select>
          <select
            value={filters.freshness}
            onChange={(e) => handleFilterChange({ freshness: e.target.value })}
            aria-label="Filter by verification status"
            className="h-8 rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] outline-none focus:border-[#114239]"
          >
            <option value="any">Any status</option>
            <option value="active">Verified active</option>
            <option value="unverified">Needs check</option>
          </select>
          <select
            value={String(filters.minMatchScore)}
            onChange={(e) => handleFilterChange({ minMatchScore: Number(e.target.value) })}
            aria-label="Filter by minimum match score"
            className="col-span-2 h-8 rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] outline-none focus:border-[#114239]"
          >
            <option value="0">Any match score</option>
            <option value="40">40%+ match</option>
            <option value="60">60%+ match</option>
            <option value="75">75%+ strong fit</option>
          </select>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() => handleFilterChange(INITIAL_FILTERS)}
              className="col-span-2 h-7 rounded-[4px] border border-[#d8d1c4] bg-[#faf8f4] text-[10px] font-semibold text-[#114239] hover:bg-[#f1ece2]"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Feed Tabs + Optional Browser Discovery Trigger */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Job feed tabs"
          className="inline-flex items-center rounded-full bg-[#efebe2] p-[3px]"
        >
          {FEED_TABS.map((tab) => {
            const count =
              tab.id === 'saved'
                ? savedJobs.length
                : tab.id === 'closing_soon'
                  ? categoryCounts?.closingSoon
                  : null;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold leading-none transition ${
                  selected
                    ? 'bg-white text-[#18221f] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-[#525b58] hover:text-[#18221f]'
                }`}
              >
                <span>{tab.label}</span>
                {typeof count === 'number' && (count > 0 || tab.id === 'saved') && (
                  <span className="rounded-full bg-[#e5dfd2] px-1.5 py-[2px] text-[10.5px] leading-none text-[#3d4744]">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={scanningPortals}
          onClick={() => setShowPortalPicker((prev) => !prev)}
          className="shrink-0 rounded-full border border-[#d8d1c4] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#15453b] transition hover:bg-[#faf8f4] disabled:opacity-50"
        >
          {scanningPortals ? 'Scanning...' : 'Scan sites'}
        </button>
      </div>

      {showPortalPicker && (
        <div className="rounded-[6px] border border-[#e0d9cc] bg-white p-2.5 text-[11.5px]">
          <p className="mb-2 text-[11px] text-[#5c6562]">
            Open selected job boards in Chrome to pull visible listings. Pauses automatically if sign-in is needed.
          </p>
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {BROWSER_DISCOVERY_PORTALS.map((portal) => {
              const checked = selectedPortals.includes(portal.id);
              return (
                <button
                  key={portal.id}
                  type="button"
                  onClick={() => handleTogglePortalSelection(portal.id)}
                  aria-pressed={checked}
                  className={`rounded-[4px] border px-2 py-1 text-[11px] font-medium transition ${
                    checked
                      ? 'border-[#15453b] bg-[#edf6ef] text-[#15453b]'
                      : 'border-[#dcd6ca] bg-white text-[#525b58] hover:bg-[#faf8f4]'
                  }`}
                >
                  {portal.name}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setShowPortalPicker(false)}
              className="h-7 rounded-[4px] px-2.5 text-[11px] font-medium text-[#5c6562] hover:bg-[#f6f2e9]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedPortals.length === 0 || scanningPortals}
              onClick={handleStartPortalScan}
              className="h-7 rounded-[4px] bg-[#15453b] px-3 text-[11px] font-semibold text-white transition hover:bg-[#10362e] disabled:opacity-50"
            >
              Start scan
            </button>
          </div>
        </div>
      )}

      {/* Paused Browser Discovery Notice */}
      {pausedDiscovery && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-[4px] border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900"
        >
          <span className="min-w-0 truncate font-medium">
            {pausedPortalName
              ? `Sign in on ${pausedPortalName} to continue.`
              : 'Sign in in the opened tab to continue.'}
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={resumingDiscovery}
              onClick={handleResumeDiscovery}
              className="rounded-[4px] border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"
            >
              {resumingDiscovery ? 'Working...' : 'Continue'}
            </button>
            <button
              type="button"
              onClick={handleDismissPausedDiscovery}
              aria-label="Dismiss notice"
              className="rounded px-1 text-sm leading-none text-amber-700 hover:text-amber-950"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Feed Body */}
      {activeTab === 'saved' ? (
        savedJobs.length === 0 ? (
          <div className="rounded-[6px] border border-[#e0d9cc] bg-white px-4 py-7 text-center">
            <p className="text-[12px] font-medium text-[#5c6562]">No saved jobs yet.</p>
          </div>
        ) : (
          <ul className="overflow-hidden rounded-[6px] border border-[#e0d9cc] bg-white">
            {savedJobs.map((job) => (
              <CompactJobCard
                key={job.id || job.url}
                job={job}
                saved
                opened={appliedUrls.has(String(job.url || '').toLowerCase())}
                availabilityStatus={savedStatuses[String(job.url || '').toLowerCase()] || null}
                onOpenJob={(selected) => launchAgent({ job: selected })}
                onToggleSave={handleToggleSave}
              />
            ))}
          </ul>
        )
      ) : loadingJobs ? (
        <div className="flex flex-col items-center justify-center rounded-[6px] border border-[#e0d9cc] bg-white px-4 py-8 text-center">
          <div className="mb-2 h-5 w-5 animate-spin rounded-full border-2 border-[#e5dfd3] border-t-[#114239]" />
          <p className="text-[12px] text-[#5c6662]">Finding jobs...</p>
        </div>
      ) : visibleJobs.length === 0 ? (
        <div className="rounded-[6px] border border-[#e0d9cc] bg-white px-4 py-7 text-center">
          <p className="text-[12px] font-medium text-[#5c6562]">
            {hasActiveSearchOrFilter ? 'No matching jobs found.' : 'No jobs found yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="overflow-hidden rounded-[6px] border border-[#e0d9cc] bg-white shadow-[0_1px_2px_rgba(17,66,57,0.03)]">
            {topMatch && (
              <div className={closingEntries.length > 0 || remainingJobs.length > 0 ? 'border-b border-[#ece6da]' : ''}>
                <TopMatchCard
                  job={topMatch}
                  embedded
                  saved={isJobSaved(savedJobs, topMatch)}
                  onOpenJob={(selected) => launchAgent({ job: selected })}
                  onToggleSave={handleToggleSave}
                  onHideJob={handleHide}
                  onCopyLink={handleCopyLink}
                />
              </div>
            )}

            {closingEntries.length > 0 && (
              <section className={remainingJobs.length > 0 ? 'border-b border-[#ece6da]' : ''}>
                <div className="flex items-center justify-between border-b border-[#f2ede3] px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#18221f]">
                    <IconClock className="h-4 w-4 text-[#5c6562]" />
                    <span>Closing soon</span>
                  </div>
                  <span className="text-[12px] text-[#6a726f]">
                    {closingEntries.length}
                  </span>
                </div>
                <ul>
                  {displayedClosing.map(({ job, closing }) => {
                    const av = getCompanyAvatarTheme(job.company);
                    const subtitle = formatCompanySubtitle(job.company, job.location);
                    return (
                      <li
                        key={`closing-${job.id}`}
                        className="border-t border-[#f2ede3] first:border-t-0"
                      >
                        <button
                          type="button"
                          disabled={agentRunning}
                          onClick={() => launchAgent({ job })}
                          className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-[#fcfbf8] disabled:opacity-60"
                        >
                          <div
                            aria-hidden="true"
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] text-[13px] font-bold ${av.bg} ${av.text}`}
                          >
                            {av.letter}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-bold leading-snug text-[#18221f]">
                              {job.title}
                            </p>
                            {subtitle && (
                              <p className="truncate text-[12px] text-[#636c69]">{subtitle}</p>
                            )}
                          </div>
                          <span className={`shrink-0 text-[12px] font-semibold ${closing.urgent ? 'text-[#b45309]' : 'text-[#3b4441]'}`}>
                            {closing.short}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {closingEntries.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAllClosing((prev) => !prev)}
                    className="w-full border-t border-[#f2ede3] px-3.5 py-2.5 text-left text-[12px] font-medium text-[#4c5652] hover:bg-[#faf8f4]"
                  >
                    {showAllClosing ? 'Show fewer' : `${closingEntries.length - 3} more ▾`}
                  </button>
                )}
              </section>
            )}

            {remainingJobs.length > 0 && (
              <ul>
                {remainingJobs.map((job) => (
                  <CompactJobCard
                    key={job.id || job.url}
                    job={job}
                    saved={isJobSaved(savedJobs, job)}
                    opened={appliedUrls.has(String(job.url || '').toLowerCase())}
                    onOpenJob={(selected) => launchAgent({ job: selected })}
                    onToggleSave={handleToggleSave}
                  />
                ))}
              </ul>
            )}
          </div>

          {hasMore && (
            <button
              type="button"
              disabled={loadingMore}
              onClick={() =>
                loadJobs({
                  query: searchText,
                  tab: activeTab,
                  activeFilters: filters,
                  nextPage: page + 1,
                  append: true,
                })
              }
              className="h-9 w-full rounded-[4px] border border-[#d8d1c4] bg-white px-3 text-[12px] font-semibold text-[#114239] transition hover:bg-[#faf8f4] disabled:opacity-60"
            >
              {loadingMore ? 'Loading more...' : 'Load more jobs'}
            </button>
          )}

          {footerMeta && (
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 py-1 text-[11px]">
              <span className="text-[#6a726f]">{footerMeta.primary}</span>
              {footerMeta.secondary && (
                <span className="font-medium text-[#5c6562]">{footerMeta.secondary}</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EXTENSION_MESSAGES } from '../../../../../shared/constants.js';
import { BROWSER_DISCOVERY_PORTALS } from '../../../content/discovery/portalExtractor.js';
import {
  checkJobsAvailability,
  discoverJobs,
} from '../../../services/api.js';
import {
  loadBrowserDiscoveryState,
  runBrowserDiscovery,
  saveBrowserDiscoveryState,
} from '../../../services/browserDiscoveryAgent.js';
import {
  APPLICATION_STATUS,
  APPLICATION_WORKFLOWS,
  buildApplicationRecord,
  getApplicationHistory,
  saveApplicationRecord,
} from '../../../services/applicationHistory.js';
import {
  getActivePageDetectionResults,
  runActivePageScan,
} from '../../../services/formDetection.js';
import { extractJobFromActiveTab } from '../../../services/jobAnalysis.js';
import { getActivePageContext } from '../../../services/pageContext.js';
import {
  getHiddenJobKeys,
  getSavedJobs,
  hideJob,
  isJobSaved,
  toggleSavedJob,
} from '../../../services/savedJobsStore.js';
import {
  buildFeedFooterText,
  formatCompanySubtitle,
  getCompanyAvatarTheme,
  partitionClosingSoon,
} from '../../utils/homeFeedHelpers.js';
import Banner from '../ui/Banner.jsx';
import {
  IconClipboard,
  IconClock,
  IconSearch,
} from '../ui/Icons.jsx';
import { CompactJobCard, TopMatchCard } from './JobCard.jsx';

const FEED_TABS = [
  { id: 'for_you', label: 'For you' },
  { id: 'latest', label: 'Latest' },
  { id: 'top_matches', label: 'Top' },
  { id: 'closing_soon', label: 'Closing' },
  { id: 'saved', label: 'Saved' },
];

const INITIAL_FILTERS = {
  location: '',
  workMode: 'all',
  experienceLevel: 'all',
  jobType: 'all',
  postedWithinDays: 0,
};

export default function HomeScreen({
  user,
  resume = null,
  profile = null,
  dismissedDetectionKey = '',
  onFormDetected,
  onOpenJobInFill,
  onPasteJobDescription,
  onOpenAutoApply,
  onRequestSiteAccess,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const userId = user?.id || user?._id || '';

  const [activeTab, setActiveTab] = useState('for_you');
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [pausedDiscovery, setPausedDiscovery] = useState(null);
  const [resumingDiscovery, setResumingDiscovery] = useState(false);

  const [pageStatus, setPageStatus] = useState({
    checking: true,
    hasJob: false,
    permissionRequired: false,
    title: '',
    company: '',
  });

  const [jobs, setJobs] = useState([]);
  const [totalFound, setTotalFound] = useState(0);
  const [totalAvailable, setTotalAvailable] = useState(0);
  const [categoryCounts, setCategoryCounts] = useState(null);
  const [savedJobs, setSavedJobs] = useState([]);
  const [savedStatuses, setSavedStatuses] = useState({});
  const [hiddenKeys, setHiddenKeys] = useState([]);
  const [recentApp, setRecentApp] = useState(null);
  const [openedUrls, setOpenedUrls] = useState(new Set());
  const [showAllClosing, setShowAllClosing] = useState(false);

  const [loadingJobs, setLoadingJobs] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const activeTabIdRef = useRef(null);
  const autoNavigatedKeyRef = useRef('');
  const inspectTimerRef = useRef(null);
  const delayedScanTimersRef = useRef([]);

  const clearDelayedScans = useCallback(() => {
    for (const tid of delayedScanTimersRef.current) {
      clearTimeout(tid);
    }
    delayedScanTimersRef.current = [];
  }, []);

  const buildDetectionKey = (tabId, url, result) => {
    const cleanUrl = String(url || '').split('#')[0];
    const fp = String(result?.stepInfo?.stepFingerprint || '');
    return `${tabId || 'tab'}::${cleanUrl}::${fp}`;
  };

  const maybeOpenDetectedForm = useCallback(
    async ({ tabId, url, result, extracted = null }) => {
      const hasForm = Boolean(result?.isApplicationPage && (result?.fields?.length || 0) >= 1);
      if (!hasForm || !onFormDetected) return false;

      const detKey = buildDetectionKey(tabId, url, result);
      if (detKey === autoNavigatedKeyRef.current || detKey === dismissedDetectionKey) {
        return false;
      }
      autoNavigatedKeyRef.current = detKey;

      let jdInfo = extracted;
      if (!jdInfo) {
        try {
          const res = await extractJobFromActiveTab();
          if (res?.ok) jdInfo = res;
        } catch {
          jdInfo = null;
        }
      }

      onFormDetected({
        detectionKey: detKey,
        tabId,
        url,
        detection: result,
        job: {
          title: jdInfo?.jobTitle || result?.jobTitle || '',
          company: jdInfo?.companyName || result?.companyName || '',
          location: jdInfo?.location || '',
          url: url || '',
          jobDescription: jdInfo?.jobDescription || '',
        },
        extractedJd: jdInfo?.jobDescription || '',
      });
      return true;
    },
    [dismissedDetectionKey, onFormDetected]
  );

  const inspectActiveTab = useCallback(
    async ({ forceScan = false, allowAutoNavigate = true } = {}) => {
      try {
        const ctx = await getActivePageContext();
        activeTabIdRef.current = Number.isInteger(ctx?.tabId) ? ctx.tabId : null;

        if (!ctx || ctx.pageType === 'permission_required') {
          setPageStatus({
            checking: false,
            hasJob: false,
            permissionRequired: ctx?.pageType === 'permission_required',
            title: '',
            company: '',
          });
          return;
        }
        if (ctx.pageType !== 'web') {
          setPageStatus({
            checking: false,
            hasJob: false,
            permissionRequired: false,
            title: '',
            company: '',
          });
          return;
        }

        const cached = await getActivePageDetectionResults();
        let result = cached?.ok ? cached.result : null;
        if (forceScan || !result) {
          const scanned = await runActivePageScan({ rescan: forceScan });
          if (scanned?.ok) {
            result = scanned.result;
          }
        }

        const hasJob = Boolean(result?.isApplicationPage || result?.fields?.length);
        setPageStatus({
          checking: false,
          hasJob,
          permissionRequired: false,
          title: result?.jobTitle || '',
          company: result?.companyName || result?.domain || ctx.domain || '',
        });

        if (allowAutoNavigate && hasJob) {
          await maybeOpenDetectedForm({
            tabId: ctx.tabId,
            url: ctx.url,
            result,
          });
        }
      } catch {
        setPageStatus({
          checking: false,
          hasJob: false,
          permissionRequired: false,
          title: '',
          company: '',
        });
      }
    },
    [maybeOpenDetectedForm]
  );

  const loadJobs = useCallback(
    async ({ query = '', tab = 'for_you', activeFilters = INITIAL_FILTERS } = {}) => {
      if (tab === 'saved') return;
      setLoadingJobs(true);
      setErrorMessage('');
      try {
        const res = await discoverJobs({
          query: String(query || '').trim(),
          location: activeFilters.location.trim(),
          workMode: activeFilters.workMode,
          experienceLevel: activeFilters.experienceLevel,
          jobType: activeFilters.jobType,
          postedWithinDays: Number(activeFilters.postedWithinDays) || 0,
          tab,
          limit: 40,
        });
        if (!res.ok) {
          if (res.status === 401 && onUnauthorized) {
            onUnauthorized(res.error);
            return;
          }
          setErrorMessage(res.error || 'Could not load jobs right now.');
          setJobs([]);
          setTotalFound(0);
          setTotalAvailable(0);
          return;
        }
        const incoming = Array.isArray(res.data?.jobs) ? res.data.jobs : [];
        setJobs(incoming);
        setTotalFound(Number(res.data?.totalFound) || incoming.length);
        setTotalAvailable(
          Number(res.data?.totalAvailable) || Number(res.data?.totalFound) || incoming.length
        );
        if (res.data?.categoryCounts) {
          setCategoryCounts(res.data.categoryCounts);
        }
      } finally {
        setLoadingJobs(false);
      }
    },
    [onUnauthorized]
  );

  useEffect(() => {
    inspectActiveTab({ forceScan: false, allowAutoNavigate: true });
    loadJobs({ query: '', tab: 'for_you', activeFilters: INITIAL_FILTERS });
    if (userId) {
      Promise.all([
        getSavedJobs(userId),
        getHiddenJobKeys(userId),
        getApplicationHistory(userId, { workflow: APPLICATION_WORKFLOWS.FILL_ASSISTED }),
        loadBrowserDiscoveryState(userId),
      ]).then(([saved, hidden, history, discoveryState]) => {
        setSavedJobs(saved);
        setHiddenKeys(hidden);
        const list = Array.isArray(history) ? history : [];
        setRecentApp(list[0] || null);
        setOpenedUrls(
          new Set(list.map((h) => String(h.url || '').toLowerCase()).filter(Boolean))
        );
        if (discoveryState?.status === 'paused' && discoveryState?.currentPortalId) {
          setPausedDiscovery(discoveryState);
        }
      });
    }
    return () => {
      clearDelayedScans();
      if (inspectTimerRef.current !== null) {
        clearTimeout(inspectTimerRef.current);
      }
    };
  }, [clearDelayedScans, inspectActiveTab, loadJobs, userId]);

  // Real-time form detection across tab switches, reloads, SPA route changes,
  // and dynamic DOM updates — opens Fill Application automatically with zero manual refresh.
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) {
      return undefined;
    }

    const scheduleInspect = (forceScan = false) => {
      if (inspectTimerRef.current !== null) {
        clearTimeout(inspectTimerRef.current);
      }
      inspectTimerRef.current = setTimeout(() => {
        inspectTimerRef.current = null;
        inspectActiveTab({ forceScan, allowAutoNavigate: true });
      }, 150);

      // Re-check briefly afterward for delayed React/Workday/SPA form mounts.
      if (forceScan) {
        clearDelayedScans();
        for (const delay of [900, 2200]) {
          const tid = setTimeout(() => {
            inspectActiveTab({ forceScan: false, allowAutoNavigate: true });
          }, delay);
          delayedScanTimersRef.current.push(tid);
        }
      }
    };

    const handleRuntimeMessage = (message, sender) => {
      if (message?.type === EXTENSION_MESSAGES.TAB_CONTEXT_CHANGED) {
        const kind = message.changeKind;
        if (kind === 'activated' || kind === 'permission_granted') {
          autoNavigatedKeyRef.current = '';
          scheduleInspect(kind === 'permission_granted');
          return;
        }
        if (kind === 'url_changed' || kind === 'reloaded' || kind === 'spa_nav') {
          if (!activeTabIdRef.current || message.tabId === activeTabIdRef.current) {
            autoNavigatedKeyRef.current = '';
            scheduleInspect(true);
          }
        }
        return;
      }

      if (message?.type !== EXTENSION_MESSAGES.DETECTION_UPDATED) return;
      if (activeTabIdRef.current && sender?.tab?.id && sender.tab.id !== activeTabIdRef.current) {
        return;
      }
      if (!message.result?.ok) return;

      const hasJob = Boolean(message.result?.isApplicationPage || message.result?.fields?.length);
      setPageStatus({
        checking: false,
        hasJob,
        permissionRequired: false,
        title: message.result?.jobTitle || '',
        company: message.result?.companyName || message.result?.domain || '',
      });

      if (hasJob) {
        maybeOpenDetectedForm({
          tabId: sender?.tab?.id || activeTabIdRef.current,
          url: message.tabUrl || '',
          result: message.result,
        });
      }
    };

    chrome.runtime.onMessage.addListener(handleRuntimeMessage);
    return () => chrome.runtime.onMessage.removeListener(handleRuntimeMessage);
  }, [clearDelayedScans, inspectActiveTab, maybeOpenDetectedForm]);

  // Check real availability of Saved Jobs when user opens the Saved tab.
  useEffect(() => {
    if (activeTab !== 'saved' || savedJobs.length === 0) return;
    const urls = savedJobs.map((j) => j.url).filter((u) => /^https?:\/\//i.test(u || '')).slice(0, 15);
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
        if (onPasteJobDescription) {
          onPasteJobDescription(cleaned);
        }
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
      if (onPasteJobDescription) {
        onPasteJobDescription('');
      }
    } catch {
      if (onPasteJobDescription) {
        onPasteJobDescription('');
      }
    }
  }, [handlePasteText, onPasteJobDescription]);

  useEffect(() => {
    const onKeyPaste = (event) => {
      const tag = String(event.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || event.target?.isContentEditable) {
        return;
      }
      const pasted = event.clipboardData?.getData?.('text/plain');
      if (pasted && pasted.trim()) {
        event.preventDefault();
        handlePasteText(pasted);
      }
    };
    window.addEventListener('paste', onKeyPaste);
    return () => window.removeEventListener('paste', onKeyPaste);
  }, [handlePasteText]);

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
    if (filters.workMode !== 'all') n += 1;
    if (filters.experienceLevel !== 'all') n += 1;
    if (filters.jobType !== 'all') n += 1;
    if (filters.postedWithinDays > 0) n += 1;
    return n;
  }, [filters]);

  const hasActiveSearchOrFilter = Boolean(searchText.trim() || activeFilterCount > 0);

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

  const handleDismissPausedDiscovery = async () => {
    if (!userId || !pausedDiscovery) {
      setPausedDiscovery(null);
      return;
    }
    await saveBrowserDiscoveryState(userId, { ...pausedDiscovery, status: 'stopped' });
    setPausedDiscovery(null);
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

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (onClearGlobalBanners) onClearGlobalBanners();
    const targetTab = activeTab === 'saved' ? 'for_you' : activeTab;
    setActiveTab(targetTab);
    loadJobs({ query: searchText, tab: targetTab, activeFilters: filters });
  };

  const handleToggleSave = async (job) => {
    if (!userId) return;
    const res = await toggleSavedJob(userId, job);
    setSavedJobs(res.items);
    setInfoMessage(res.saved ? 'Job saved.' : 'Removed from saved jobs.');
  };

  const handleHide = async (job) => {
    if (!userId) return;
    const next = await hideJob(userId, job);
    setHiddenKeys(next);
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

  const handleOpenJob = async (job) => {
    if (!job?.url || !/^https?:\/\//i.test(job.url)) {
      setErrorMessage('This listing does not have a valid official application URL.');
      return;
    }

    if (userId) {
      let domain = '';
      try {
        domain = new URL(job.url).hostname.replace(/^www\./i, '');
      } catch {
        domain = job.source || '';
      }
      const record = buildApplicationRecord({
        userId,
        workflow: APPLICATION_WORKFLOWS.FILL_ASSISTED,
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
        workflow: APPLICATION_WORKFLOWS.FILL_ASSISTED,
      });
      setRecentApp(record);
      setOpenedUrls((prev) => new Set([...prev, job.url.toLowerCase()]));
    }

    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      await chrome.tabs.create({ url: job.url, active: true });
    } else if (typeof window !== 'undefined') {
      window.open(job.url, '_blank', 'noopener,noreferrer');
    }

    if (onOpenJobInFill) {
      onOpenJobInFill(job);
    }
  };

  const handleOpenRecent = async () => {
    if (!recentApp) return;
    if (recentApp.url && /^https?:\/\//i.test(recentApp.url)) {
      if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
        await chrome.tabs.create({ url: recentApp.url, active: true });
      } else if (typeof window !== 'undefined') {
        window.open(recentApp.url, '_blank', 'noopener,noreferrer');
      }
    }
    if (onOpenJobInFill) {
      onOpenJobInFill({
        title: recentApp.jobTitle || '',
        company: recentApp.companyName || '',
        location: recentApp.location || '',
        url: recentApp.url || '',
      });
    }
  };

  const recentAvatar = recentApp
    ? getCompanyAvatarTheme(recentApp.companyName || recentApp.domain || 'J')
    : null;

  return (
    <div className="flex flex-col gap-2.5">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={infoMessage} onDismiss={() => setInfoMessage('')} />
      )}

      {/* Top Page Status + Recently Viewed */}
      <section
        aria-label="Current page status"
        className="rounded-[4px] border border-dashed border-[#d5cdbe] bg-[#faf7f0] px-3 py-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            {pageStatus.hasJob ? (
              <p className="truncate text-[12px] font-semibold text-[#114239]">
                {pageStatus.title || 'Application form detected'}
                {pageStatus.company ? (
                  <span className="font-normal text-[#5c6662]"> · {pageStatus.company}</span>
                ) : null}
              </p>
            ) : (
              <p className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[12px]">
                <span className="font-semibold text-[#18221f]">
                  {pageStatus.checking ? 'Checking this page...' : 'No job found on this page'}
                </span>
                <span className="text-[11px] font-medium text-[#5c6562]">
                  Ctrl+V <span className="font-normal">pastes one</span>
                </span>
              </p>
            )}
          </div>

          {pageStatus.permissionRequired && onRequestSiteAccess && (
            <button
              type="button"
              onClick={onRequestSiteAccess}
              className="shrink-0 rounded-[4px] border border-[#114239]/40 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#114239] hover:bg-[#f2ede2]"
            >
              Allow
            </button>
          )}
        </div>

        {recentApp && (
          <div className="mt-2 flex items-center gap-2.5 border-t border-dashed border-[#e1d9cb] pt-2">
            <div
              aria-hidden="true"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-xs font-bold ${recentAvatar.bg} ${recentAvatar.text}`}
            >
              {recentAvatar.letter}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-medium text-[#727b77]">Recently viewed</p>
              <p className="truncate text-[12px] font-semibold text-[#18221f]">
                {recentApp.jobTitle || recentApp.domain || 'Recent application'}
              </p>
              {recentApp.companyName && (
                <p className="truncate text-[11px] text-[#5c6562]">{recentApp.companyName}</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleOpenRecent}
              className="shrink-0 rounded-[4px] border border-[#d6cfc1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1b2b27] transition hover:border-[#bfb6a5] hover:bg-[#faf8f4]"
            >
              Open
            </button>
          </div>
        )}
      </section>

      {/* Search Bar + Paste + Filters */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex items-center gap-1 rounded-[4px] border border-[#dfd8ca] bg-white p-1"
      >
        <div className="flex min-w-0 flex-1 items-center gap-1.5 px-1.5">
          <IconSearch className="h-3.5 w-3.5 shrink-0 text-[#727b77]" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder='Try "Node.js"'
            aria-label="Search live jobs"
            className="h-8 w-full bg-transparent text-[12px] text-[#18221f] outline-none placeholder:text-[#8c8982]"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((prev) => !prev)}
          className={`h-8 shrink-0 rounded-[4px] border px-2 text-[11px] font-semibold transition ${
            activeFilterCount > 0 || showFilters
              ? 'border-[#114239] bg-[#edf7f0] text-[#114239]'
              : 'border-[#d8d1c4] bg-white text-[#4c5652] hover:bg-[#faf8f4]'
          }`}
        >
          Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </button>
        <button
          type="button"
          onClick={handlePasteButton}
          className="flex h-8 shrink-0 items-center gap-1 rounded-[4px] border border-[#d8d1c4] bg-white px-2 text-[11px] font-semibold text-[#1b2b27] transition hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
        >
          <IconClipboard className="h-3.5 w-3.5 text-[#4c5652]" />
          Paste
        </button>
      </form>

      {/* Expandable Filter Panel */}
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

      {/* Feed Tabs: For you / Latest / Top / Closing / Saved */}
      <div
        role="tablist"
        aria-label="Job feed tabs"
        className="flex w-full items-center gap-0.5 overflow-x-auto rounded-full bg-[#ece7dc] p-0.5"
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
              className={`inline-flex flex-1 shrink-0 items-center justify-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold transition ${
                selected
                  ? 'bg-white text-[#18221f] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'text-[#525b58] hover:text-[#18221f]'
              }`}
            >
              <span>{tab.label}</span>
              {typeof count === 'number' && count > 0 && (
                <span className="rounded-full bg-[#e5dfd2] px-1.5 py-0.5 text-[10px] leading-none text-[#3d4744]">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Single actionable prompt only when background discovery genuinely needs user input */}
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
                opened={openedUrls.has(String(job.url || '').toLowerCase())}
                availabilityStatus={savedStatuses[String(job.url || '').toLowerCase()] || null}
                onOpenJob={handleOpenJob}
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
        <div className="space-y-3">
          {topMatch && (
            <TopMatchCard
              job={topMatch}
              saved={isJobSaved(savedJobs, topMatch)}
              onOpenJob={handleOpenJob}
              onToggleSave={handleToggleSave}
              onHideJob={handleHide}
              onCopyLink={handleCopyLink}
            />
          )}

          {closingEntries.length > 0 && (
            <section className="overflow-hidden rounded-[6px] border border-[#e0d9cc] bg-white">
              <div className="flex items-center justify-between border-b border-[#ece6da] px-3 py-2">
                <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#18221f]">
                  <IconClock className="h-3.5 w-3.5 text-[#b45309]" />
                  <span>Closing soon</span>
                </div>
                <span className="text-[11px] font-medium text-[#636c69]">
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
                      className="border-b border-[#f0ebe0] last:border-b-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenJob(job)}
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition hover:bg-[#fcfbf8]"
                      >
                        <div
                          aria-hidden="true"
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-xs font-bold ${av.bg} ${av.text}`}
                        >
                          {av.letter}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-semibold text-[#18221f]">
                            {job.title}
                          </p>
                          {subtitle && (
                            <p className="truncate text-[11px] text-[#636c69]">{subtitle}</p>
                          )}
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-[#b45309]">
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
                  className="w-full border-t border-[#ece6da] px-3 py-1.5 text-left text-[11px] font-medium text-[#114239] hover:bg-[#faf8f4]"
                >
                  {showAllClosing ? 'Show fewer' : `${closingEntries.length - 3} more ▾`}
                </button>
              )}
            </section>
          )}

          {remainingJobs.length > 0 && (
            <ul className="overflow-hidden rounded-[6px] border border-[#e0d9cc] bg-white">
              {remainingJobs.map((job) => (
                <CompactJobCard
                  key={job.id || job.url}
                  job={job}
                  saved={isJobSaved(savedJobs, job)}
                  opened={openedUrls.has(String(job.url || '').toLowerCase())}
                  onOpenJob={handleOpenJob}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </ul>
          )}

          {footerMeta && (
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 py-1 text-[11px]">
              <span className="text-[#6a726f]">{footerMeta.primary}</span>
              {footerMeta.secondary && (
                <button
                  type="button"
                  onClick={onOpenAutoApply}
                  className="font-semibold text-[#114239] underline-offset-2 hover:underline"
                >
                  {footerMeta.secondary} ↗
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

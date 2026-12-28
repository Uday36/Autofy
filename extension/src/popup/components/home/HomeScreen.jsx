import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  checkJobsAvailability,
  discoverJobs,
} from '../../../services/api.js';
import {
  APPLICATION_STATUS,
  buildApplicationRecord,
  getApplicationHistory,
  saveApplicationRecord,
} from '../../../services/applicationHistory.js';
import {
  getActivePageDetectionResults,
  runActivePageScan,
} from '../../../services/formDetection.js';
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
  getCompanyAvatarTheme,
  partitionClosingSoon,
} from '../../utils/homeFeedHelpers.js';
import Banner from '../ui/Banner.jsx';
import {
  IconClipboard,
  IconClock,
  IconRefresh,
  IconSearch,
} from '../ui/Icons.jsx';
import BrowserDiscoveryCard from './BrowserDiscoveryCard.jsx';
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
  source: 'all',
};

export default function HomeScreen({
  user,
  resume = null,
  profile = null,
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
  const [showSources, setShowSources] = useState(false);
  const [showBrowserAgent, setShowBrowserAgent] = useState(false);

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
  const [sourceRegistry, setSourceRegistry] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [savedStatuses, setSavedStatuses] = useState({});
  const [hiddenKeys, setHiddenKeys] = useState([]);
  const [recentApp, setRecentApp] = useState(null);
  const [openedUrls, setOpenedUrls] = useState(new Set());
  const [showAllClosing, setShowAllClosing] = useState(false);

  const [loadingJobs, setLoadingJobs] = useState(true);
  const [rescanning, setRescanning] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const inspectActiveTab = useCallback(async ({ forceScan = false } = {}) => {
    setRescanning(forceScan);
    try {
      const ctx = await getActivePageContext();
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
    } catch {
      setPageStatus({
        checking: false,
        hasJob: false,
        permissionRequired: false,
        title: '',
        company: '',
      });
    } finally {
      setRescanning(false);
    }
  }, []);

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
          source: activeFilters.source,
          tab,
          limit: 40,
        });
        if (!res.ok) {
          if (res.status === 401 && onUnauthorized) {
            onUnauthorized(res.error);
            return;
          }
          setErrorMessage(res.error || 'Could not load live job listings.');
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
        if (Array.isArray(res.data?.sourceRegistry)) {
          setSourceRegistry(res.data.sourceRegistry);
        }
      } finally {
        setLoadingJobs(false);
      }
    },
    [onUnauthorized]
  );

  useEffect(() => {
    inspectActiveTab({ forceScan: false });
    loadJobs({ query: '', tab: 'for_you', activeFilters: INITIAL_FILTERS });
    if (userId) {
      Promise.all([
        getSavedJobs(userId),
        getHiddenJobKeys(userId),
        getApplicationHistory(userId),
      ]).then(([saved, hidden, history]) => {
        setSavedJobs(saved);
        setHiddenKeys(hidden);
        const list = Array.isArray(history) ? history : [];
        setRecentApp(list[0] || null);
        setOpenedUrls(
          new Set(list.map((h) => String(h.url || '').toLowerCase()).filter(Boolean))
        );
      });
    }
  }, [inspectActiveTab, loadJobs, userId]);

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
    if (filters.source !== 'all') n += 1;
    return n;
  }, [filters]);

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
      await saveApplicationRecord(userId, record);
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

          <div className="flex shrink-0 items-center gap-1.5">
            {pageStatus.hasJob ? (
              <button
                type="button"
                onClick={() => onOpenJobInFill && onOpenJobInFill(null)}
                className="rounded-[4px] border border-[#114239] bg-[#114239] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#0d332c]"
              >
                Open
              </button>
            ) : pageStatus.permissionRequired && onRequestSiteAccess ? (
              <button
                type="button"
                onClick={onRequestSiteAccess}
                className="rounded-[4px] border border-[#114239]/40 bg-white px-2 py-0.5 text-[11px] font-medium text-[#114239] hover:bg-[#f2ede2]"
              >
                Allow
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => inspectActiveTab({ forceScan: true })}
              disabled={rescanning}
              aria-label="Rescan active page"
              title="Rescan active page"
              className="flex h-7 w-7 items-center justify-center rounded-[4px] text-[#5c6662] transition hover:bg-white hover:text-[#114239] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30 disabled:opacity-50"
            >
              <IconRefresh className={`h-3.5 w-3.5 ${rescanning ? 'animate-spin' : ''}`} />
            </button>
          </div>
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
            placeholder="Location (e.g. India)"
            aria-label="Filter by location"
            className="h-8 rounded-[4px] border border-[#d7d0c3] px-2 text-[11px] outline-none focus:border-[#114239]"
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
            value={filters.source}
            onChange={(e) => handleFilterChange({ source: e.target.value })}
            aria-label="Filter by source platform"
            className="h-8 rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] outline-none focus:border-[#114239]"
          >
            <option value="all">All sources</option>
            <option value="amazon">Amazon Careers</option>
            <option value="ibm">IBM Careers</option>
            <option value="oracle">Oracle Careers</option>
            <option value="workday">Workday ATS</option>
            <option value="greenhouse">Greenhouse ATS</option>
            <option value="ashby">Ashby ATS</option>
            <option value="lever">Lever ATS</option>
            <option value="smartrecruiters">SmartRecruiters</option>
            <option value="himalayas">Himalayas</option>
            <option value="remoteok">RemoteOK</option>
            <option value="workingnomads">Working Nomads</option>
            <option value="weworkremotely">We Work Remotely</option>
            <option value="adzuna_india">Adzuna India</option>
            <option value="remotive">Remotive</option>
            <option value="arbeitnow">Arbeitnow</option>
            <option value="jobicy">Jobicy</option>
            <option value="unstop">Unstop (Browser)</option>
            <option value="internshala">Internshala (Browser)</option>
            <option value="naukri">Naukri (Browser)</option>
            <option value="indeed">Indeed (Browser)</option>
            <option value="apna">Apna (Browser)</option>
            <option value="linkedin">LinkedIn (Browser)</option>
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
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Job feed tabs"
          className="flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-full bg-[#ece7dc] p-0.5"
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
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  selected
                    ? 'bg-white text-[#18221f] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-[#525b58] hover:text-[#18221f]'
                }`}
              >
                <span>{tab.label}</span>
                {typeof count === 'number' && (count > 0 || tab.id === 'saved') && (
                  <span className="rounded-full bg-[#e5dfd2] px-1.5 py-0.5 text-[10px] leading-none text-[#3d4744]">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBrowserAgent((prev) => !prev)}
            className="text-[10px] font-semibold text-[#114239] hover:underline"
          >
            Portals
          </button>
          <button
            type="button"
            onClick={() => setShowSources((prev) => !prev)}
            className="text-[10px] font-semibold text-[#5c6562] hover:text-[#114239] hover:underline"
          >
            Sources
          </button>
        </div>
      </div>

      {/* Browser Discovery Agent (works alongside the 15 live API sources) */}
      {showBrowserAgent && (
        <BrowserDiscoveryCard
          userId={userId}
          profile={profile}
          resume={resume}
          onJobsDiscovered={() =>
            loadJobs({ query: searchText, tab: activeTab === 'saved' ? 'for_you' : activeTab, activeFilters: filters })
          }
          onClose={() => setShowBrowserAgent(false)}
        />
      )}

      {/* Honest Source Coverage Registry */}
      {showSources && (
        <section className="rounded-[6px] border border-[#e0d9cc] bg-white p-3 text-[10px]">
          <div className="mb-1.5 flex items-center justify-between">
            <h3 className="font-bold text-[#114239]">Source integration status</h3>
            <button
              type="button"
              onClick={() => setShowSources(false)}
              aria-label="Close source status"
              className="px-1 text-sm text-[#6c7572] hover:text-[#114239]"
            >
              ×
            </button>
          </div>
          {sourceRegistry.length === 0 ? (
            <p className="text-[#6a726f]">Loading live source status...</p>
          ) : (
            <ul className="max-h-44 space-y-1.5 overflow-y-auto">
              {sourceRegistry.map((src) => (
                <li key={src.id} className="border-b border-[#f1ece2] pb-1 last:border-b-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#18221f]">{src.name}</span>
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 font-medium ${
                        src.status === 'integrated'
                          ? 'bg-[#edf7f0] text-[#14532d]'
                          : src.status === 'temporarily_unavailable'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-[#f1ede2] text-[#5c6562]'
                      }`}
                    >
                      {src.status === 'integrated'
                        ? 'Live'
                        : src.status === 'requires_credentials'
                          ? 'Needs API key'
                          : src.status === 'temporarily_unavailable'
                            ? 'Rate-limited'
                            : src.status === 'partner_required'
                              ? 'Partner API'
                              : src.status === 'blocked'
                                ? 'Blocked (403)'
                                : 'Not supported'}
                    </span>
                  </div>
                  {src.note && <p className="text-[#6a726f]">{src.note}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Feed Body */}
      {activeTab === 'saved' ? (
        savedJobs.length === 0 ? (
          <div className="rounded-[6px] border border-[#e0d9cc] bg-white px-4 py-7 text-center">
            <p className="text-[13px] font-semibold text-[#18221f]">No saved jobs yet</p>
            <p className="mt-1 text-[11px] text-[#636c69]">
              Tap the bookmark icon on any job card to save it here and track whether it stays open.
            </p>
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
          <p className="text-[12px] text-[#5c6662]">Finding verified active jobs...</p>
        </div>
      ) : visibleJobs.length === 0 ? (
        <div className="rounded-[6px] border border-[#e0d9cc] bg-white px-4 py-7 text-center">
          <p className="text-[13px] font-semibold text-[#18221f]">
            {activeTab === 'closing_soon'
              ? 'No verified closing deadlines right now'
              : 'No live matching jobs found'}
          </p>
          <p className="mt-1 text-[11px] text-[#636c69]">
            {activeTab === 'closing_soon'
              ? 'Autofy only lists jobs here when the source publishes a real future application deadline.'
              : 'Try broadening your filters or keyword. Autofy displays only real active listings.'}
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
                <span className="text-[11px] text-[#636c69]">
                  {closingEntries.length} verified
                </span>
              </div>
              <ul>
                {displayedClosing.map(({ job, closing }) => {
                  const av = getCompanyAvatarTheme(job.company);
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
                          <p className="truncate text-[11px] text-[#636c69]">
                            {job.company} · on {job.source}
                          </p>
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

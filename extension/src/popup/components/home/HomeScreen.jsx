import { useCallback, useEffect, useMemo, useState } from 'react';
import { discoverJobs } from '../../../services/api.js';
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
import { CompactJobCard, TopMatchCard } from './JobCard.jsx';

export default function HomeScreen({
  user,
  resume = null,
  onOpenJobInFill,
  onPasteJobDescription,
  onOpenAutoApply,
  onRequestSiteAccess,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const userId = user?.id || user?._id || '';

  const [activeTab, setActiveTab] = useState('for_you'); // 'for_you' | 'saved'
  const [searchText, setSearchText] = useState('');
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
  const [savedJobs, setSavedJobs] = useState([]);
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
    async (query = '') => {
      setLoadingJobs(true);
      setErrorMessage('');
      try {
        const res = await discoverJobs({ query: String(query || '').trim(), limit: 40 });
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
      } finally {
        setLoadingJobs(false);
      }
    },
    [onUnauthorized]
  );

  useEffect(() => {
    inspectActiveTab({ forceScan: false });
    loadJobs('');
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
        loadJobs(cleaned);
      }
    },
    [loadJobs, onPasteJobDescription]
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

  // Support Ctrl+V / Cmd+V shortcut anywhere outside an input/textarea.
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

  const topMatch = visibleJobs[0] || null;
  const remainingJobs = visibleJobs.slice(1);
  const closingEntries = useMemo(
    () => partitionClosingSoon(visibleJobs),
    [visibleJobs]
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

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (onClearGlobalBanners) onClearGlobalBanners();
    setActiveTab('for_you');
    loadJobs(searchText);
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
    <div className="flex flex-col gap-3">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={infoMessage} onDismiss={() => setInfoMessage('')} />
      )}

      {/* Top Page Status + Recently Viewed (dashed warm box matching reference) */}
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
          <div className="mt-2.5 flex items-center gap-2.5 border-t border-dashed border-[#e1d9cb] pt-2.5">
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

      {/* Search Bar + Paste */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex items-center gap-1.5 rounded-[4px] border border-[#dfd8ca] bg-white p-1"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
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
          onClick={handlePasteButton}
          className="flex h-8 shrink-0 items-center gap-1.5 rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 text-[11px] font-semibold text-[#1b2b27] transition hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
        >
          <IconClipboard className="h-3.5 w-3.5 text-[#4c5652]" />
          Paste
        </button>
      </form>

      {/* For you / Saved tabs */}
      <div
        role="tablist"
        aria-label="Job feed tabs"
        className="inline-flex w-fit items-center gap-1 rounded-full bg-[#ece7dc] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'for_you'}
          onClick={() => setActiveTab('for_you')}
          className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${
            activeTab === 'for_you'
              ? 'bg-white text-[#18221f] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
              : 'text-[#525b58] hover:text-[#18221f]'
          }`}
        >
          For you
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'saved'}
          onClick={() => setActiveTab('saved')}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold transition ${
            activeTab === 'saved'
              ? 'bg-white text-[#18221f] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
              : 'text-[#525b58] hover:text-[#18221f]'
          }`}
        >
          <span>Saved</span>
          <span className="rounded-full bg-[#e5dfd2] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#3d4744]">
            {savedJobs.length}
          </span>
        </button>
      </div>

      {/* Feed Body */}
      {activeTab === 'saved' ? (
        savedJobs.length === 0 ? (
          <div className="rounded-[6px] border border-[#e0d9cc] bg-white px-4 py-7 text-center">
            <p className="text-[13px] font-semibold text-[#18221f]">No saved jobs yet</p>
            <p className="mt-1 text-[11px] text-[#636c69]">
              Tap the bookmark icon on any job card to save it here.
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
                onOpenJob={handleOpenJob}
                onToggleSave={handleToggleSave}
              />
            ))}
          </ul>
        )
      ) : loadingJobs ? (
        <div className="flex flex-col items-center justify-center rounded-[6px] border border-[#e0d9cc] bg-white px-4 py-8 text-center">
          <div className="mb-2 h-5 w-5 animate-spin rounded-full border-2 border-[#e5dfd3] border-t-[#114239]" />
          <p className="text-[12px] text-[#5c6662]">Finding live jobs matching your resume...</p>
        </div>
      ) : visibleJobs.length === 0 ? (
        <div className="rounded-[6px] border border-[#e0d9cc] bg-white px-4 py-7 text-center">
          <p className="text-[13px] font-semibold text-[#18221f]">No live matching jobs found</p>
          <p className="mt-1 text-[11px] text-[#636c69]">
            Try another keyword or refresh. Autofy shows only real listings from live job sources.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Top match card */}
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

          {/* Closing soon section — ONLY rendered when verified closing dates exist */}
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

          {/* Compact ranked job list */}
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

          {/* Real count footer (never hardcoded) */}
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

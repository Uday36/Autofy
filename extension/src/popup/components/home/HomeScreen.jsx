import { useCallback, useEffect, useRef, useState } from 'react';
import { EXTENSION_MESSAGES } from '../../../../../shared/constants.js';
import { getActivePageDetectionResults, runActivePageScan } from '../../../services/formDetection.js';
import { extractJobFromActiveTab } from '../../../services/jobAnalysis.js';
import { getActivePageContext } from '../../../services/pageContext.js';
import { loadTabState } from '../../../services/tabStateStore.js';
import { isDetectedApplicationForm } from '../../utils/fillWorkflow.js';
import Banner from '../ui/Banner.jsx';
import { IconFormDoc, IconSparkles } from '../ui/Icons.jsx';

/**
 * Default Home Screen = Fill Application.
 *
 * Strictly focused on starting a job application in one of two clear modes:
 * 1. Tailor to Fill — analyzes the current job description and lets the user choose
 *    between optimizing a separate job-specific resume or continuing without optimization.
 * 2. Fill Application — fills using the original uploaded resume, profile, and Answer Memory.
 *
 * All job discovery & job listings live exclusively inside Auto Apply.
 */
export default function HomeScreen({
  resume = null,
  onStartTailorToFill,
  onStartFillApplication,
  onChangeResume,
  onRequestSiteAccess,
  onClearGlobalBanners,
}) {
  const [pageStatus, setPageStatus] = useState({
    checking: true,
    permissionRequired: false,
    hasForm: false,
    hasJob: false,
    siteId: '',
    siteName: '',
    hostname: '',
    isEmailSite: false,
    title: '',
    company: '',
    location: '',
    workMode: '',
  });
  const [busyMode, setBusyMode] = useState(null); // 'tailor' | 'fill' | null
  const [errorMessage, setErrorMessage] = useState('');
  const reqIdRef = useRef(0);
  const activeTabIdRef = useRef(null);
  const syncTimerRef = useRef(null);

  const inspectCurrentPage = useCallback(async ({ clearFirst = false } = {}) => {
    const reqId = ++reqIdRef.current;
    if (clearFirst) {
      setPageStatus({
        checking: true,
        permissionRequired: false,
        hasForm: false,
        hasJob: false,
        siteId: '',
        siteName: '',
        hostname: '',
        isEmailSite: false,
        title: '',
        company: '',
        location: '',
        workMode: '',
      });
    }
    try {
      const ctx = await getActivePageContext();
      if (reqId !== reqIdRef.current) return;

      const nextTabId = Number.isInteger(ctx?.tabId) ? ctx.tabId : null;
      activeTabIdRef.current = nextTabId;
      const site = ctx?.site || {};

      if (!ctx || ctx.pageType === 'permission_required') {
        setPageStatus({
          checking: false,
          permissionRequired: ctx?.pageType === 'permission_required',
          hasForm: false,
          hasJob: false,
          siteId: '',
          siteName: '',
          hostname: '',
          isEmailSite: false,
          title: '',
          company: '',
          location: '',
          workMode: '',
        });
        return;
      }

      if (ctx.pageType !== 'web') {
        setPageStatus({
          checking: false,
          permissionRequired: false,
          hasForm: false,
          hasJob: false,
          siteId: site.id || 'browser_page',
          siteName: site.name || 'Browser page',
          hostname: '',
          isEmailSite: false,
          title: 'Open a job listing or application form',
          company: '',
          location: '',
          workMode: '',
        });
        return;
      }

      // Honest fast path for email sites (e.g. Gmail) and loading tabs — never run job scan on Gmail!
      if (site.skipFormScan) {
        setPageStatus({
          checking: false,
          permissionRequired: false,
          hasForm: false,
          hasJob: false,
          siteId: site.id || 'web',
          siteName: site.name || ctx.domain || '',
          hostname: ctx.domain || '',
          isEmailSite: Boolean(site.isEmailSite),
          title: site.isEmailSite ? `${site.name} open` : (ctx.title || ctx.domain || 'Web page'),
          company: site.isEmailSite ? 'Use Auto Email below for email outreach.' : '',
          location: '',
          workMode: '',
        });
        return;
      }

      if (ctx.status === 'loading') {
        setPageStatus({
          checking: true,
          permissionRequired: false,
          hasForm: false,
          hasJob: false,
          siteId: site.id || 'web',
          siteName: site.name || ctx.domain || '',
          hostname: ctx.domain || '',
          isEmailSite: false,
          title: `Loading ${site.name || ctx.domain || 'page'}...`,
          company: '',
          location: '',
          workMode: '',
        });
        return;
      }

      // Show cached per-tab state immediately while checking live content script.
      const savedTab = nextTabId ? await loadTabState(nextTabId, ctx.url).catch(() => null) : null;
      if (reqId !== reqIdRef.current) return;

      const [detRes, jobRes] = await Promise.all([
        getActivePageDetectionResults().catch(() => null),
        extractJobFromActiveTab().catch(() => null),
      ]);
      if (reqId !== reqIdRef.current) return;

      const detected = (detRes?.ok ? detRes.result : null) || savedTab?.detection || null;
      const hasForm = isDetectedApplicationForm(detected);
      const hasJob = Boolean(jobRes?.ok && jobRes.pageKind === 'job_detail');
      const isListingPage = Boolean(
        jobRes?.ok &&
          (jobRes.pageKind === 'job_listing_page' || jobRes.pageKind === 'career_page')
      );

      setPageStatus({
        checking: false,
        permissionRequired: false,
        hasForm,
        hasJob,
        siteId: site.id || 'web',
        siteName: site.name || ctx.domain || '',
        hostname: ctx.domain || '',
        isEmailSite: false,
        title:
          (hasForm || hasJob
            ? jobRes?.jobTitle || detected?.jobTitle || savedTab?.jobMeta?.jobTitle
            : '') ||
          (isListingPage ? 'Open a specific job posting or form' : '') ||
          (ctx.title ? ctx.title.slice(0, 90) : '') ||
          '',
        company:
          (hasForm || hasJob
            ? jobRes?.companyName || detected?.companyName || savedTab?.jobMeta?.companyName
            : '') ||
          site.name ||
          ctx.domain ||
          '',
        location: hasForm || hasJob ? jobRes?.location || savedTab?.jobMeta?.location || '' : '',
        workMode: hasForm || hasJob ? jobRes?.workMode || '' : '',
      });
    } catch {
      if (reqId !== reqIdRef.current) return;
      setPageStatus({
        checking: false,
        permissionRequired: false,
        hasForm: false,
        hasJob: false,
        siteId: '',
        siteName: '',
        hostname: '',
        isEmailSite: false,
        title: '',
        company: '',
        location: '',
        workMode: '',
      });
    }
  }, []);

  useEffect(() => {
    inspectCurrentPage({ clearFirst: false });

    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) {
      return undefined;
    }

    const scheduleInspect = (clearFirst = false) => {
      if (syncTimerRef.current !== null) {
        clearTimeout(syncTimerRef.current);
      }
      syncTimerRef.current = setTimeout(() => {
        syncTimerRef.current = null;
        inspectCurrentPage({ clearFirst });
      }, 60);
    };

    const handleMessage = (message, sender) => {
      if (message?.type === EXTENSION_MESSAGES.TAB_CONTEXT_CHANGED) {
        const kind = message.changeKind;
        if (kind === 'activated' || kind === 'permission_granted' || kind === 'permission_revoked') {
          scheduleInspect(true);
          return;
        }
        if (kind === 'removed') {
          if (message.tabId && activeTabIdRef.current === message.tabId) {
            scheduleInspect(true);
          }
          return;
        }
        if (kind === 'url_changed' || kind === 'reloaded' || kind === 'spa_nav') {
          if (activeTabIdRef.current && message.tabId === activeTabIdRef.current) {
            scheduleInspect(kind === 'url_changed');
          }
        }
        return;
      }

      if (message?.type === EXTENSION_MESSAGES.DETECTION_UPDATED) {
        if (activeTabIdRef.current && sender?.tab?.id && sender.tab.id !== activeTabIdRef.current) {
          return;
        }
        scheduleInspect(false);
      }
    };

    chrome.runtime.onMessage.addListener(handleMessage);
    const onTabActivated = () => scheduleInspect(true);
    const onTabUpdated = (tabId, changeInfo) => {
      if (activeTabIdRef.current && tabId === activeTabIdRef.current && (changeInfo.url || changeInfo.status === 'complete')) {
        scheduleInspect(Boolean(changeInfo.url));
      }
    };
    const onTabRemoved = (tabId) => {
      if (activeTabIdRef.current && tabId === activeTabIdRef.current) {
        scheduleInspect(true);
      }
    };
    if (chrome.tabs?.onActivated?.addListener) chrome.tabs.onActivated.addListener(onTabActivated);
    if (chrome.tabs?.onUpdated?.addListener) chrome.tabs.onUpdated.addListener(onTabUpdated);
    if (chrome.tabs?.onRemoved?.addListener) chrome.tabs.onRemoved.addListener(onTabRemoved);
    return () => {
      chrome.runtime.onMessage.removeListener(handleMessage);
      if (chrome.tabs?.onActivated?.removeListener) chrome.tabs.onActivated.removeListener(onTabActivated);
      if (chrome.tabs?.onUpdated?.removeListener) chrome.tabs.onUpdated.removeListener(onTabUpdated);
      if (chrome.tabs?.onRemoved?.removeListener) chrome.tabs.onRemoved.removeListener(onTabRemoved);
      reqIdRef.current += 1;
      if (syncTimerRef.current !== null) {
        clearTimeout(syncTimerRef.current);
      }
    };
  }, [inspectCurrentPage]);

  const handleTailorClick = async () => {
    if (busyMode) return;
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setBusyMode('tailor');
    try {
      await onStartTailorToFill?.();
    } catch {
      setErrorMessage('Could not inspect the current page for job details.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleFillClick = async () => {
    if (busyMode) return;
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setBusyMode('fill');
    try {
      // Trigger a quick background scan when starting directly on a fresh page.
      if (!pageStatus.hasForm && !pageStatus.permissionRequired) {
        await runActivePageScan({ rescan: false }).catch(() => null);
      }
      await onStartFillApplication?.();
    } catch {
      setErrorMessage('Could not start Fill Application on this page.');
    } finally {
      setBusyMode(null);
    }
  };

  const hasResume = Boolean(resume);
  const resumeName = resume?.originalFileName || 'No resume uploaded';
  const metaLine = [pageStatus.company, pageStatus.location, pageStatus.workMode]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-col gap-3">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />

      {/* Current Page Status */}
      <section
        aria-label="Current page status"
        className="rounded-[4px] border border-[#dcd5c8] bg-white px-3.5 py-3 shadow-[0_1px_3px_rgba(16,55,48,0.04)]"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${
                  pageStatus.hasForm || pageStatus.hasJob
                    ? 'bg-[#16a34a]'
                    : pageStatus.permissionRequired
                      ? 'bg-amber-500'
                      : 'bg-[#9aa39f]'
                }`}
              />
              <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#5c6562]">
                {pageStatus.checking
                  ? 'Checking page'
                  : pageStatus.permissionRequired
                    ? 'Site access needed'
                    : pageStatus.isEmailSite
                      ? pageStatus.siteName || 'Email'
                      : pageStatus.hasForm
                        ? `Application form ready${pageStatus.siteName ? ` · ${pageStatus.siteName}` : ''}`
                        : pageStatus.hasJob
                          ? `Job posting detected${pageStatus.siteName ? ` · ${pageStatus.siteName}` : ''}`
                          : pageStatus.hostname
                            ? `No job on ${pageStatus.siteName || pageStatus.hostname}`
                            : 'Fill Application'}
              </p>
            </div>
            <p className="mt-1 text-[13px] font-bold leading-snug text-[#18221f]">
              {pageStatus.title || 'Open a job listing or application form'}
            </p>
            {metaLine && (
              <p className="mt-0.5 truncate text-[11px] text-[#5c6562]">{metaLine}</p>
            )}
          </div>

          {pageStatus.permissionRequired && onRequestSiteAccess && (
            <button
              type="button"
              onClick={onRequestSiteAccess}
              className="shrink-0 rounded-[4px] border border-[#114239] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#114239] transition hover:bg-[#f2ede2]"
            >
              Allow
            </button>
          )}
        </div>
      </section>

      {/* Two Clear Starting Modes */}
      <section aria-label="Application modes" className="space-y-2.5">
        <button
          type="button"
          disabled={busyMode !== null}
          onClick={handleTailorClick}
          className="flex w-full items-start gap-3 rounded-[4px] border border-[#114239] bg-[#114239] p-3.5 text-left text-white shadow-[0_1px_3px_rgba(16,55,48,0.1)] transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/40 disabled:opacity-60"
        >
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] bg-white/15">
            <IconSparkles className="h-4 w-4 text-white" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold leading-tight">
              {busyMode === 'tailor' ? 'Analyzing job...' : 'Tailor to Fill'}
            </span>
            <span className="mt-1 block text-[11px] leading-snug text-white/85">
              Analyze the job description and prepare a job-specific application.
            </span>
          </span>
        </button>

        <button
          type="button"
          disabled={busyMode !== null}
          onClick={handleFillClick}
          className="flex w-full items-start gap-3 rounded-[4px] border border-[#d8d1c4] bg-white p-3.5 text-left text-[#18221f] shadow-[0_1px_2px_rgba(16,55,48,0.04)] transition hover:border-[#bfb6a5] hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30 disabled:opacity-60"
        >
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[#e3dcd0] bg-[#faf8f4] text-[#114239]">
            <IconFormDoc className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold leading-tight text-[#114239]">
              {busyMode === 'fill' ? 'Opening form...' : 'Fill Application'}
            </span>
            <span className="mt-1 block text-[11px] leading-snug text-[#5c6562]">
              Fill using your original resume, profile, and saved answers.
            </span>
          </span>
        </button>
      </section>

      {/* Active Original Resume Summary */}
      <section className="flex items-center justify-between gap-2.5 rounded-[4px] border border-[#dcd5c8] bg-white px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-7 shrink-0 items-center justify-center rounded-[2px] border border-[#ddd6c8] bg-[#faf8f4] text-[#5c6562]">
            <IconFormDoc className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-[#6a726f]">Original resume</p>
            <p className="truncate text-[12px] font-semibold text-[#18221f]">{resumeName}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onChangeResume}
          className="h-8 shrink-0 rounded-[4px] border border-[#d8d1c4] bg-white px-2.5 text-[11px] font-semibold text-[#1b2b27] transition hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
        >
          {hasResume ? 'Change' : 'Upload'}
        </button>
      </section>
    </div>
  );
}

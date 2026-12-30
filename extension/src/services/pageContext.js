import {
  hasSiteAccessPermission,
  isRestrictedBrowserUrl,
} from './permissions.js';
import { classifyWebsite } from './siteClassifier.js';

function isOwnExtensionUrl(rawUrl, api) {
  if (!rawUrl || !rawUrl.startsWith('chrome-extension://')) return false;
  const ownId = api?.runtime?.id;
  if (!ownId) return true;
  return rawUrl.startsWith(`chrome-extension://${ownId}/`);
}

export async function queryActiveBrowserTab(api) {
  const [currentTab] = await api.tabs.query({ active: true, currentWindow: true });
  // When running in a standalone extension tab/window, fall back to the active tab
  // inside the most recently focused normal browser window so tab context stays accurate.
  if (currentTab && isOwnExtensionUrl(currentTab.url || currentTab.pendingUrl || '', api)) {
    try {
      const normalTabs = await api.tabs.query({ active: true, windowType: 'normal' });
      const candidate =
        normalTabs.find((t) => t?.url && !isOwnExtensionUrl(t.url, api)) ||
        normalTabs.find((t) => !isOwnExtensionUrl(t?.pendingUrl || '', api));
      if (candidate && Number.isInteger(candidate.id)) {
        return candidate;
      }
    } catch {
      // Fall back to currentTab.
    }
  }
  return currentTab || null;
}

/**
 * Inspects the active browser tab accurately, distinguishing:
 * - `unavailable` (outside Chrome extension)
 * - `no_tab` (no active tab found)
 * - `permission_required` (tab exists, but Chrome withheld URL under activeTab-only mode)
 * - `browser_page` (chrome://, edge://, Web Store, etc.)
 * - `web` (accessible http/https page)
 */
export async function getActivePageContext({ chromeApi } = {}) {
  const api = chromeApi || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
  if (!api?.tabs || typeof api.tabs.query !== 'function') {
    return {
      tabId: null,
      domain: null,
      pageType: 'unavailable',
      code: 'NO_CHROME_TABS',
      site: classifyWebsite(''),
      companyName: null,
      jobTitle: null,
      isApplicationPage: null,
      hasSiteAccess: false,
      reason: 'Active tab inspection is available when running as a Chrome extension.',
    };
  }

  try {
    const tab = await queryActiveBrowserTab(api);
    if (!tab || !Number.isInteger(tab.id)) {
      return {
        tabId: null,
        domain: null,
        pageType: 'no_tab',
        code: 'NO_TAB',
        site: classifyWebsite(''),
        companyName: null,
        jobTitle: null,
        isApplicationPage: null,
        hasSiteAccess: await hasSiteAccessPermission({ chromeApi: api }),
        reason: 'No active browser tab found.',
      };
    }

    const rawUrl = tab.url || tab.pendingUrl || '';
    const hasSiteAccess = await hasSiteAccessPermission({ chromeApi: api });

    if (!rawUrl) {
      return {
        tabId: tab.id,
        url: '',
        origin: null,
        domain: null,
        title: String(tab.title || '').trim() || null,
        status: tab.status || null,
        pageType: 'permission_required',
        code: 'PERMISSION_REQUIRED',
        site: classifyWebsite(''),
        companyName: null,
        jobTitle: null,
        isApplicationPage: null,
        hasSiteAccess,
        reason: hasSiteAccess
          ? 'This page is restricted by Chrome or still loading.'
          : 'Allow one-time site access so Autofy can detect job pages automatically.',
      };
    }

    if (isRestrictedBrowserUrl(rawUrl)) {
      return {
        tabId: tab.id,
        url: rawUrl,
        origin: null,
        domain: null,
        title: String(tab.title || '').trim() || null,
        status: tab.status || null,
        pageType: 'browser_page',
        code: 'RESTRICTED_PAGE',
        site: classifyWebsite(rawUrl),
        companyName: null,
        jobTitle: null,
        isApplicationPage: false,
        hasSiteAccess,
        reason: 'Browser system pages and the Chrome Web Store cannot be inspected.',
      };
    }

    const parsed = new URL(rawUrl);
    const site = classifyWebsite(rawUrl);
    return {
      tabId: tab.id,
      url: rawUrl,
      origin: parsed.origin,
      domain: site.hostname || parsed.hostname.replace(/^www\./i, ''),
      site,
      title: String(tab.title || '').trim() || null,
      status: tab.status || null,
      pageType: 'web',
      code: null,
      companyName: null,
      jobTitle: null,
      isApplicationPage: null,
      hasSiteAccess,
      reason: '',
    };
  } catch {
    return {
      tabId: null,
      domain: null,
      pageType: 'unavailable',
      code: 'TAB_QUERY_FAILED',
      site: classifyWebsite(''),
      companyName: null,
      jobTitle: null,
      isApplicationPage: null,
      hasSiteAccess: false,
      reason: 'Unable to read active tab details.',
    };
  }
}

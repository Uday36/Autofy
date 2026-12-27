import {
  hasSiteAccessPermission,
  isRestrictedBrowserUrl,
} from './permissions.js';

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
      companyName: null,
      jobTitle: null,
      isApplicationPage: null,
      hasSiteAccess: false,
      reason: 'Active tab inspection is available when running as a Chrome extension.',
    };
  }

  try {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    if (!tab || !Number.isInteger(tab.id)) {
      return {
        tabId: null,
        domain: null,
        pageType: 'no_tab',
        code: 'NO_TAB',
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
        pageType: 'permission_required',
        code: 'PERMISSION_REQUIRED',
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
        pageType: 'browser_page',
        code: 'RESTRICTED_PAGE',
        companyName: null,
        jobTitle: null,
        isApplicationPage: false,
        hasSiteAccess,
        reason: 'Browser system pages and the Chrome Web Store cannot be inspected.',
      };
    }

    const parsed = new URL(rawUrl);
    return {
      tabId: tab.id,
      url: rawUrl,
      origin: parsed.origin,
      domain: parsed.hostname.replace(/^www\./i, ''),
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
      companyName: null,
      jobTitle: null,
      isApplicationPage: null,
      hasSiteAccess: false,
      reason: 'Unable to read active tab details.',
    };
  }
}

/**
 * Reads only the active tab's hostname using the existing `activeTab` permission.
 * Does NOT inject scripts or pretend to detect company names, job titles, or
 * application forms — page/form detection is deferred to Phase 6.
 */
export async function getActivePageContext() {
  if (
    typeof chrome === 'undefined' ||
    !chrome.tabs ||
    typeof chrome.tabs.query !== 'function'
  ) {
    return {
      domain: null,
      pageType: 'unavailable',
      companyName: null,
      jobTitle: null,
      isApplicationPage: null,
      reason: 'Active tab inspection is available when running as a Chrome extension.',
    };
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const rawUrl = tab?.url || '';

    if (!rawUrl) {
      return {
        domain: null,
        pageType: 'unavailable',
        companyName: null,
        jobTitle: null,
        isApplicationPage: null,
        reason: 'Open a website tab and reopen Autofy to inspect the current domain.',
      };
    }

    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        domain: null,
        pageType: 'browser_page',
        companyName: null,
        jobTitle: null,
        isApplicationPage: false,
        reason: 'Browser system pages cannot be analyzed as job applications.',
      };
    }

    return {
      tabId: tab?.id ?? null,
      url: rawUrl,
      origin: parsed.origin,
      domain: parsed.hostname.replace(/^www\./i, ''),
      pageType: 'web',
      companyName: null,
      jobTitle: null,
      isApplicationPage: null,
      reason: 'Use Scan page to inspect forms and multi-step progress on this tab.',
    };
  } catch {
    return {
      domain: null,
      pageType: 'unavailable',
      companyName: null,
      jobTitle: null,
      isApplicationPage: null,
      reason: 'Unable to read active tab details.',
    };
  }
}

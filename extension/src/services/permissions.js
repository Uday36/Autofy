export const OPTIONAL_SITE_ORIGINS = Object.freeze(['https://*/*', 'http://*/*']);

const RESTRICTED_URL_PREFIXES = [
  'chrome://',
  'chrome-extension://',
  'edge://',
  'about:',
  'devtools://',
  'view-source:',
  'moz-extension://',
  'chrome-search://',
  'chrome-untrusted://',
  'data:',
  'blob:',
];

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

/**
 * Returns true when a URL belongs to Chrome internal pages or the Chrome Web Store,
 * where MV3 forbids extension script injection regardless of permissions.
 */
export function isRestrictedBrowserUrl(rawUrl = '') {
  const url = String(rawUrl || '').trim().toLowerCase();
  if (!url) return false;
  if (RESTRICTED_URL_PREFIXES.some((prefix) => url.startsWith(prefix))) {
    return true;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return true;
    }
    const host = parsed.hostname.toLowerCase();
    if (host === 'chromewebstore.google.com') return true;
    if (host === 'chrome.google.com' && parsed.pathname.startsWith('/webstore')) return true;
    if (host === 'microsoftedge.microsoft.com' && parsed.pathname.startsWith('/addons')) return true;
  } catch {
    return true;
  }
  return false;
}

export async function hasSiteAccessPermission({ chromeApi = getChromeApi() } = {}) {
  if (!chromeApi?.permissions || typeof chromeApi.permissions.contains !== 'function') {
    return false;
  }
  try {
    return Boolean(await chromeApi.permissions.contains({ origins: [...OPTIONAL_SITE_ORIGINS] }));
  } catch {
    return false;
  }
}

export async function hasOriginAccessPermission(rawUrl = '', { chromeApi = getChromeApi() } = {}) {
  if (!rawUrl || !chromeApi?.permissions || typeof chromeApi.permissions.contains !== 'function') {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    return Boolean(await chromeApi.permissions.contains({ origins: [`${parsed.origin}/*`] }));
  } catch {
    return false;
  }
}

/**
 * Requests optional website host permissions strictly inside a user gesture
 * (one-time prompt; never requested silently on install).
 */
export async function requestSiteAccessPermission({ chromeApi = getChromeApi() } = {}) {
  if (!chromeApi?.permissions || typeof chromeApi.permissions.request !== 'function') {
    return { ok: false, granted: false, error: 'Permission API is unavailable in this browser context.' };
  }
  try {
    const granted = Boolean(await chromeApi.permissions.request({ origins: [...OPTIONAL_SITE_ORIGINS] }));
    return { ok: true, granted };
  } catch (error) {
    return {
      ok: false,
      granted: false,
      error: String(error?.message || 'Unable to request site access permission.'),
    };
  }
}

export async function revokeSiteAccessPermission({ chromeApi = getChromeApi() } = {}) {
  if (!chromeApi?.permissions || typeof chromeApi.permissions.remove !== 'function') {
    return { ok: false, removed: false };
  }
  try {
    const removed = Boolean(await chromeApi.permissions.remove({ origins: [...OPTIONAL_SITE_ORIGINS] }));
    return { ok: true, removed };
  } catch {
    return { ok: false, removed: false };
  }
}

/**
 * Maps Chrome scripting/tab error messages into clear, actionable error codes
 * without leaking raw internal traces.
 */
export function classifyTabAccessError(rawMessage = '') {
  const msg = String(rawMessage || '').toLowerCase();
  if (
    msg.includes('cannot access a chrome://') ||
    msg.includes('extensions gallery cannot be scripted') ||
    msg.includes('cannot access contents of url "chrome') ||
    msg.includes('restricted') ||
    msg.includes('chrome web store')
  ) {
    return {
      code: 'RESTRICTED_PAGE',
      message: 'Chrome restricts extensions on browser system pages and the Chrome Web Store.',
    };
  }
  if (
    msg.includes('cannot access contents of the page') ||
    msg.includes('cannot access contents of url') ||
    msg.includes('extension manifest must request permission') ||
    msg.includes('must request permission to access') ||
    msg.includes('permission')
  ) {
    return {
      code: 'PERMISSION_REQUIRED',
      message: 'Autofy needs one-time site access permission to inspect this page automatically.',
    };
  }
  if (msg.includes('frame') || msg.includes('no tab with id') || msg.includes('tab was closed')) {
    return {
      code: 'PAGE_UNAVAILABLE',
      message: 'This tab changed or closed while inspecting. Please switch to an open job tab.',
    };
  }
  if (msg.includes('loading') || msg.includes('receiving end does not exist')) {
    return {
      code: 'PAGE_LOADING',
      message: 'Page is still loading. Wait a moment and Autofy will retry automatically.',
    };
  }
  return {
    code: 'SCRIPT_ERROR',
    message: 'Unable to inspect this webpage right now.',
  };
}

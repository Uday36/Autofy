const CUSTOM_PORTALS_PREFIX = 'autofy_custom_portals:';
const PORTAL_STATUS_PREFIX = 'autofy_portal_status:';
const memoryCustomPortals = new Map();
const memoryPortalStatuses = new Map();

function getChromeApi(override) {
  return override || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

/**
 * Capability-aware portal registry for Autonomous Apply.
 * Honest metadata: each portal declares whether parallel tabs are safe,
 * whether sign-in is commonly required, and its real automation support tier.
 */
export const BUILT_IN_PORTALS = Object.freeze([
  {
    id: 'naukri',
    name: 'Naukri',
    shortCode: 'NK',
    iconColor: '#275DF5',
    category: 'portal',
    homeUrl: 'https://www.naukri.com/mnjuser/homepage',
    loginUrl: 'https://www.naukri.com/nlogin/login',
    hostPattern: /(?:^|\.)naukri\.com$/i,
    supportTier: 'browser_assisted',
    supportsSearch: true,
    supportsParallel: false, // Serialize to reduce rate-limit/OTP prompts
    maxConcurrency: 1,
    requiresLoginLikely: true,
    note: 'Uses your signed-in browser session. Serialized safely to avoid OTP interruptions.',
  },
  {
    id: 'unstop',
    name: 'Unstop',
    shortCode: 'UN',
    iconColor: '#1C4980',
    category: 'portal',
    homeUrl: 'https://unstop.com/jobs',
    loginUrl: 'https://unstop.com/auth/login',
    hostPattern: /(?:^|\.)unstop\.com$/i,
    supportTier: 'browser_assisted',
    supportsSearch: true,
    supportsParallel: true,
    maxConcurrency: 2,
    requiresLoginLikely: false,
    note: 'Public job search works directly; pauses cleanly if registration needs login.',
  },
  {
    id: 'internshala',
    name: 'Internshala',
    shortCode: 'IS',
    iconColor: '#008BDC',
    category: 'portal',
    homeUrl: 'https://internshala.com/internships/',
    loginUrl: 'https://internshala.com/login/user',
    hostPattern: /(?:^|\.)internshala\.com$/i,
    supportTier: 'browser_assisted',
    supportsSearch: true,
    supportsParallel: true,
    maxConcurrency: 2,
    requiresLoginLikely: true,
    note: 'Searches internships/jobs in your session; pauses if sign-in is required.',
  },
  {
    id: 'indeed',
    name: 'Indeed',
    shortCode: 'IN',
    iconColor: '#2164F3',
    category: 'portal',
    homeUrl: 'https://in.indeed.com/',
    loginUrl: 'https://secure.indeed.com/auth',
    hostPattern: /(?:^|\.)indeed\.(?:com|co\.in|co\.uk|ca)$/i,
    supportTier: 'manual_access_required',
    supportsSearch: true,
    supportsParallel: false, // Frequent anti-bot checks — never spam tabs
    maxConcurrency: 1,
    requiresLoginLikely: true,
    note: 'Often triggers verification checks; Autofy pauses cleanly for manual completion.',
  },
  {
    id: 'apna',
    name: 'Apna',
    shortCode: 'AP',
    iconColor: '#0E7C66',
    category: 'portal',
    homeUrl: 'https://apna.co/jobs',
    loginUrl: 'https://apna.co/',
    hostPattern: /(?:^|\.)apna\.co$/i,
    supportTier: 'browser_assisted',
    supportsSearch: true,
    supportsParallel: false,
    maxConcurrency: 1,
    requiresLoginLikely: true,
    note: 'Uses OTP/account login in Chrome; pauses cleanly whenever sign-in is required.',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    shortCode: 'LI',
    iconColor: '#0A66C2',
    category: 'portal',
    homeUrl: 'https://www.linkedin.com/jobs/',
    loginUrl: 'https://www.linkedin.com/login',
    hostPattern: /(?:^|\.)linkedin\.com$/i,
    supportTier: 'browser_assisted',
    supportsSearch: true,
    supportsParallel: false, // Strict session limits — always serialize
    maxConcurrency: 1,
    requiresLoginLikely: true,
    note: 'Reads visible jobs strictly inside your signed-in session; serialized conservatively.',
  },
  {
    id: 'greenhouse',
    name: 'Greenhouse ATS',
    shortCode: 'GH',
    iconColor: '#24A47F',
    category: 'ats',
    homeUrl: 'https://boards.greenhouse.io/',
    loginUrl: 'https://boards.greenhouse.io/',
    hostPattern: /(?:^|\.)greenhouse\.io$/i,
    supportTier: 'supported_generic',
    supportsSearch: false,
    supportsParallel: true,
    maxConcurrency: 2,
    requiresLoginLikely: false,
    note: 'Direct ATS forms supported with verified multi-step filling.',
  },
  {
    id: 'lever',
    name: 'Lever ATS',
    shortCode: 'LV',
    iconColor: '#374151',
    category: 'ats',
    homeUrl: 'https://jobs.lever.co/',
    loginUrl: 'https://jobs.lever.co/',
    hostPattern: /(?:^|\.)lever\.co$/i,
    supportTier: 'supported_generic',
    supportsSearch: false,
    supportsParallel: true,
    maxConcurrency: 2,
    requiresLoginLikely: false,
    note: 'Direct ATS forms supported with verified autofill.',
  },
  {
    id: 'workday',
    name: 'Workday ATS',
    shortCode: 'WD',
    iconColor: '#0875E1',
    category: 'ats',
    homeUrl: 'https://www.myworkdayjobs.com/',
    loginUrl: 'https://www.myworkdayjobs.com/',
    hostPattern: /myworkdayjobs\.com$|workday\.com$/i,
    supportTier: 'supported_generic',
    supportsSearch: false,
    supportsParallel: false,
    maxConcurrency: 1,
    requiresLoginLikely: true,
    note: 'Multi-step ATS supported; pauses when account login or custom widget needs you.',
  },
  {
    id: 'ashby',
    name: 'Ashby ATS',
    shortCode: 'AS',
    iconColor: '#4F46E5',
    category: 'ats',
    homeUrl: 'https://jobs.ashbyhq.com/',
    loginUrl: 'https://jobs.ashbyhq.com/',
    hostPattern: /ashbyhq\.com$/i,
    supportTier: 'supported_generic',
    supportsSearch: false,
    supportsParallel: true,
    maxConcurrency: 2,
    requiresLoginLikely: false,
    note: 'Direct ATS forms supported with verified autofill.',
  },
]);

export function sanitizePortalUrl(rawUrl = '') {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)
    ) {
      return null;
    }
    return u;
  } catch {
    return null;
  }
}

export async function loadCustomPortals(userId, { chromeApi = getChromeApi() } = {}) {
  const key = `${CUSTOM_PORTALS_PREFIX}${String(userId || 'default')}`;
  if (!chromeApi?.storage?.local) return [...(memoryCustomPortals.get(key) || [])];
  try {
    const res = await chromeApi.storage.local.get(key);
    return Array.isArray(res?.[key]) ? res[key] : [];
  } catch {
    return [];
  }
}

export async function addCustomPortal(
  userId,
  { name, url },
  { chromeApi = getChromeApi() } = {}
) {
  const parsed = sanitizePortalUrl(url);
  if (!parsed) {
    return { ok: false, error: 'Enter a valid public https:// portal or career page URL.' };
  }
  const cleanName = String(name || parsed.hostname.replace(/^www\./i, '')).trim().slice(0, 48);
  const host = parsed.hostname.toLowerCase().replace(/^www\./i, '');
  const id = `custom_${host.replace(/[^a-z0-9]+/g, '_')}`.slice(0, 56);

  const existing = await loadCustomPortals(userId, { chromeApi });
  if (existing.some((p) => p.id === id)) {
    return { ok: false, error: 'This portal is already added.' };
  }

  const portal = {
    id,
    name: cleanName,
    shortCode: cleanName.slice(0, 2).toUpperCase(),
    iconColor: '#15453b',
    category: 'custom',
    homeUrl: parsed.toString(),
    loginUrl: parsed.toString(),
    host,
    supportTier: 'supported_generic',
    supportsSearch: true,
    supportsParallel: false,
    maxConcurrency: 1,
    requiresLoginLikely: false,
    isCustom: true,
    note: 'Custom company career page or job board using semantic extraction and autofill.',
  };

  const next = [...existing, portal].slice(-20);
  const key = `${CUSTOM_PORTALS_PREFIX}${String(userId || 'default')}`;
  memoryCustomPortals.set(key, next);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.set({ [key]: next });
    } catch {
      // Ignore storage write errors.
    }
  }
  return { ok: true, portal, portals: next };
}

export async function removeCustomPortal(userId, portalId, { chromeApi = getChromeApi() } = {}) {
  const existing = await loadCustomPortals(userId, { chromeApi });
  const next = existing.filter((p) => p.id !== portalId);
  const key = `${CUSTOM_PORTALS_PREFIX}${String(userId || 'default')}`;
  memoryCustomPortals.set(key, next);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.set({ [key]: next });
    } catch {
      // Ignore storage write errors.
    }
  }
  return next;
}

export async function getAllPortals(userId, { chromeApi = getChromeApi() } = {}) {
  const custom = await loadCustomPortals(userId, { chromeApi });
  return [...BUILT_IN_PORTALS, ...custom];
}

export function findPortalById(portalId, portals = BUILT_IN_PORTALS) {
  return portals.find((p) => p.id === portalId) || BUILT_IN_PORTALS.find((p) => p.id === portalId) || null;
}

export async function loadPortalStatuses(userId, { chromeApi = getChromeApi() } = {}) {
  const key = `${PORTAL_STATUS_PREFIX}${String(userId || 'default')}`;
  if (!chromeApi?.storage?.local) return { ...(memoryPortalStatuses.get(key) || {}) };
  try {
    const res = await chromeApi.storage.local.get(key);
    return res?.[key] && typeof res[key] === 'object' ? res[key] : {};
  } catch {
    return {};
  }
}

export async function savePortalStatus(
  userId,
  portalId,
  statusPatch = {},
  { chromeApi = getChromeApi() } = {}
) {
  if (!portalId) return {};
  const current = await loadPortalStatuses(userId, { chromeApi });
  const next = {
    ...current,
    [portalId]: {
      ...(current[portalId] || {}),
      ...statusPatch,
      updatedAt: new Date().toISOString(),
    },
  };
  const key = `${PORTAL_STATUS_PREFIX}${String(userId || 'default')}`;
  memoryPortalStatuses.set(key, next);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.set({ [key]: next });
    } catch {
      // Ignore storage errors.
    }
  }
  return next;
}

export function __resetPortalRegistryForTests() {
  memoryCustomPortals.clear();
  memoryPortalStatuses.clear();
}

import { EXTENSION_MESSAGES, SKILL_CATEGORIES } from '../../../shared/constants.js';
import {
  BROWSER_DISCOVERY_PORTALS,
  buildPortalSearchUrl,
} from '../content/discovery/portalExtractor.js';
import { ingestBrowserJobs } from './api.js';
import { ensureContentScript } from './formDetection.js';
import { safeTabsCreate, safeTabsUpdate } from './tabOperationHelper.js';

const STORAGE_KEY_PREFIX = 'autofy_browser_discovery:';
const TAB_LOAD_TIMEOUT_MS = 18000;
const memoryState = new Map();

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function keyFor(userId) {
  const safe = String(userId || '').trim();
  return safe ? `${STORAGE_KEY_PREFIX}${safe}` : null;
}

const ROLE_VARIATION_MAP = Object.freeze([
  {
    re: /\b(?:react(?:\.?js)?|front[\s-]?end|ui)\b/i,
    titles: [
      'React Developer',
      'Junior React Developer',
      'Jr. React Developer',
      'React.js Developer',
      'Frontend Developer',
      'Junior Frontend Developer',
      'UI Developer',
      'React Developer Intern',
      'React Trainee',
      'Associate Frontend Engineer',
      'Senior React Developer',
    ],
  },
  {
    re: /\b(?:node(?:\.?js)?|express(?:\.?js)?|back[\s-]?end)\b/i,
    titles: [
      'Node.js Developer',
      'Junior Node.js Developer',
      'Backend Developer',
      'Backend Engineer',
      'Node.js Trainee',
      'Associate Backend Developer',
      'Express.js Developer',
    ],
  },
  {
    re: /\bjava\b(?!script)/i,
    titles: [
      'Java Developer',
      'Junior Java Developer',
      'Java Backend Developer',
      'Java Software Engineer',
      'Java Trainee',
      'Associate Java Developer',
    ],
  },
  {
    re: /\b(?:full[\s-]?stack|mern|mean|software\s+(?:developer|engineer))\b/i,
    titles: [
      'Full Stack Developer',
      'MERN Stack Developer',
      'Software Developer',
      'Software Engineer',
      'Associate Software Engineer',
      'Junior Software Developer',
      'Software Engineer Intern',
    ],
  },
]);

/**
 * Expands core technology and role signals into broad title variations
 * (including Junior, Associate, Trainee, Intern, and Senior modifiers).
 */
export function expandRoleKeywords({ skills = [], roles = [], customKeywords = [] } = {}) {
  const probe = [...roles, ...skills, ...customKeywords].join(' ');
  const out = new Set();
  for (const kw of customKeywords || []) {
    const clean = String(kw || '').trim();
    if (clean) out.add(clean);
  }
  for (const entry of ROLE_VARIATION_MAP) {
    if (entry.re.test(probe)) {
      for (const t of entry.titles) out.add(t);
    }
  }
  if (out.size === 0) {
    for (const t of ['Software Developer', 'Software Engineer', 'Full Stack Developer', 'Junior Software Developer']) {
      out.add(t);
    }
  }
  return Array.from(out).slice(0, 40);
}

export function deriveSearchFromProfile(profile = null, resume = null, { globalSearch = true, customKeywords = [] } = {}) {
  const roles = [
    profile?.experience?.[0]?.jobTitle || '',
    profile?.internships?.[0]?.jobTitle || '',
  ].filter(Boolean);
  const skills = [];
  for (const cat of SKILL_CATEGORIES) {
    for (const s of profile?.skills?.[cat] || []) {
      const clean = String(s || '').trim();
      if (clean && !skills.includes(clean)) skills.push(clean);
    }
  }
  for (const s of resume?.parsedData?.skills || []) {
    const clean = String(s || '').trim();
    if (clean && !skills.includes(clean)) skills.push(clean);
  }
  const roleVariations = expandRoleKeywords({ skills, roles, customKeywords });
  const query = String(roles[0] || skills.slice(0, 2).join(' ') || roleVariations[0] || 'software developer').trim();
  // Default to global/worldwide search when enabled (never restrict to India only).
  const location = globalSearch
    ? 'Worldwide'
    : String(profile?.personal?.city || profile?.personal?.location || 'Worldwide')
        .split(',')[0]
        .trim() || 'Worldwide';
  return { query, location, roleVariations };
}

export async function loadBrowserDiscoveryState(userId, { chromeApi = getChromeApi() } = {}) {
  const key = keyFor(userId);
  if (!key) return null;
  if (!chromeApi?.storage?.local) return memoryState.get(key) || null;
  try {
    const res = await chromeApi.storage.local.get(key);
    return res?.[key] || null;
  } catch {
    return null;
  }
}

export async function saveBrowserDiscoveryState(userId, state, { chromeApi = getChromeApi() } = {}) {
  const key = keyFor(userId);
  if (!key || !state) return null;
  const next = { ...state, updatedAt: new Date().toISOString() };
  memoryState.set(key, next);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.set({ [key]: next });
    } catch {
      // Ignore storage write errors.
    }
  }
  return next;
}

export function createInitialDiscoveryState({ selectedPortals = [], query = '', location = '' } = {}) {
  const portalStatuses = {};
  for (const p of BROWSER_DISCOVERY_PORTALS) {
    portalStatuses[p.id] = {
      status: p.defaultStatus,
      found: 0,
      saved: 0,
      message: p.note,
    };
  }
  return {
    status: 'running', // 'running' | 'paused' | 'stopped' | 'completed'
    selectedPortals: [...selectedPortals],
    currentIndex: 0,
    currentPortalId: selectedPortals[0] || null,
    tabId: null,
    query,
    location,
    totalFound: 0,
    totalSaved: 0,
    message: 'Starting browser discovery...',
    portalStatuses,
  };
}

async function waitForTabLoad(tabId, chromeApi, timeoutMs = TAB_LOAD_TIMEOUT_MS) {
  if (!chromeApi?.tabs?.get) return null;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const tab = await chromeApi.tabs.get(tabId);
      if (tab?.status === 'complete' && /^https?:\/\//i.test(tab.url || '')) {
        return tab;
      }
    } catch {
      return null;
    }
    await sleep(400);
  }
  return null;
}

/**
 * Visits user-selected job portals sequentially using normal Chrome UI navigation.
 * Pauses cleanly whenever login, OTP, or CAPTCHA requires manual completion.
 * Deduplicates and saves genuine accessible jobs into the existing DiscoveredJob catalog.
 */
export async function runBrowserDiscovery(
  {
    userId,
    selectedPortals,
    profile = null,
    resume = null,
    existingState = null,
    onProgress = () => {},
    shouldStop = () => false,
    getStopMode = () => 'stopped', // 'paused' | 'stopped'
  },
  deps = {}
) {
  const chromeApi = getChromeApi(deps.chromeApi);
  const ingestFn = deps.ingestJobs || ingestBrowserJobs;
  const waitTabFn = deps.waitForTabLoad || ((tid) => waitForTabLoad(tid, chromeApi));
  const sleepFn = deps.sleepFn || sleep;
  const saveFn = deps.saveState || ((s) => saveBrowserDiscoveryState(userId, s, { chromeApi }));
  const extractFn = deps.extractFromTab || (async (tabId, portalId) => {
    const injected = await ensureContentScript(tabId, { chromeApi });
    if (!injected.ok) {
      return { ok: false, status: 'manual_access_required', reason: injected.error || 'Grant site access first.' };
    }
    try {
      const res = await chromeApi.tabs.sendMessage(tabId, {
        type: EXTENSION_MESSAGES.DISCOVERY_EXTRACT_PORTAL,
        portalId,
      });
      return res || { ok: false, status: 'temporarily_unavailable', reason: 'No response from portal tab.' };
    } catch {
      return { ok: false, status: 'temporarily_unavailable', reason: 'Lost connection to portal tab.' };
    }
  });

  const search = existingState?.query
    ? { query: existingState.query, location: existingState.location || 'India' }
    : deriveSearchFromProfile(profile, resume);

  let state = existingState
    ? { ...existingState, status: 'running' }
    : createInitialDiscoveryState({
        selectedPortals,
        query: search.query,
        location: search.location,
      });

  const emit = async (patch = {}) => {
    state = { ...state, ...patch };
    await saveFn(state);
    onProgress(state);
    return state;
  };

  if (!chromeApi?.tabs?.create) {
    return emit({
      status: 'stopped',
      message: 'Browser discovery requires running Autofy as a Chrome extension.',
    });
  }

  let tabId = state.tabId;
  const seenKeys = new Set();

  for (let i = state.currentIndex; i < state.selectedPortals.length; i += 1) {
    if (shouldStop()) {
      const mode = getStopMode() === 'paused' ? 'paused' : 'stopped';
      return emit({
        status: mode,
        currentIndex: i,
        currentPortalId: state.selectedPortals[i],
        tabId,
        message: mode === 'paused' ? 'Discovery paused. Click Resume to continue.' : 'Discovery stopped.',
      });
    }

    const portalId = state.selectedPortals[i];
    const meta = BROWSER_DISCOVERY_PORTALS.find((p) => p.id === portalId);
    const searchUrl = buildPortalSearchUrl(portalId, search);
    if (!meta || !searchUrl) {
      await emit({
        portalStatuses: {
          ...state.portalStatuses,
          [portalId]: { status: 'unsupported', found: 0, saved: 0, message: 'Portal unsupported.' },
        },
      });
      continue;
    }

    const resumingSameTab = Boolean(existingState && i === existingState.currentIndex && tabId);

    await emit({
      currentIndex: i,
      currentPortalId: portalId,
      message: resumingSameTab
        ? `Reading ${meta.name} results...`
        : `Opening ${meta.name} for "${search.query}"...`,
    });

    if (!resumingSameTab) {
      if (!tabId) {
        const created = await safeTabsCreate(chromeApi, { url: searchUrl, active: true });
        tabId = created?.id || null;
      } else if (chromeApi.tabs.update) {
        await safeTabsUpdate(chromeApi, tabId, { url: searchUrl, active: true });
      }
      if (!tabId) {
        return emit({
          status: 'stopped',
          message: 'Could not open browser tab for discovery.',
        });
      }
      await emit({ tabId });
      await waitTabFn(tabId);
      await sleepFn(900);
    }

    if (shouldStop()) {
      const mode = getStopMode() === 'paused' ? 'paused' : 'stopped';
      return emit({
        status: mode,
        currentIndex: i,
        currentPortalId: portalId,
        tabId,
        message: mode === 'paused' ? 'Discovery paused. Click Resume to continue.' : 'Discovery stopped.',
      });
    }

    const extracted = await extractFn(tabId, portalId);

    if (extracted?.status === 'login_required' || extracted?.status === 'manual_access_required') {
      return emit({
        status: 'paused',
        currentIndex: i,
        currentPortalId: portalId,
        tabId,
        message: extracted.reason || `Complete verification on ${meta.name}, then click Resume.`,
        portalStatuses: {
          ...state.portalStatuses,
          [portalId]: {
            status: extracted.status,
            found: state.portalStatuses[portalId]?.found || 0,
            saved: state.portalStatuses[portalId]?.saved || 0,
            message: extracted.reason || 'Manual action required.',
          },
        },
      });
    }

    const rawJobs = Array.isArray(extracted?.jobs) ? extracted.jobs : [];
    const deduped = [];
    for (const job of rawJobs) {
      const k = `${String(job.company || '').toLowerCase()}::${String(job.title || '').toLowerCase()}`;
      if (!k || seenKeys.has(k)) continue;
      seenKeys.add(k);
      deduped.push(job);
    }

    let savedCount = 0;
    if (deduped.length > 0) {
      const ingestRes = await ingestFn(deduped);
      if (ingestRes?.ok) {
        savedCount = Number(ingestRes.saved) || 0;
      }
    }

    await emit({
      totalFound: state.totalFound + deduped.length,
      totalSaved: state.totalSaved + savedCount,
      portalStatuses: {
        ...state.portalStatuses,
        [portalId]: {
          status: extracted?.status || (deduped.length > 0 ? 'supported' : 'temporarily_unavailable'),
          found: deduped.length,
          saved: savedCount,
          message:
            deduped.length > 0
              ? `Found ${deduped.length}, saved ${savedCount} to catalog.`
              : extracted?.reason || 'No accessible jobs found.',
        },
      },
    });
  }

  return emit({
    status: 'completed',
    currentPortalId: null,
    currentIndex: state.selectedPortals.length,
    message:
      state.totalSaved > 0
        ? `Discovery complete — found ${state.totalFound}, saved ${state.totalSaved} new jobs into your feed.`
        : `Discovery complete — found ${state.totalFound} jobs.`,
  });
}

export function __resetBrowserDiscoveryMemoryForTests() {
  memoryState.clear();
}

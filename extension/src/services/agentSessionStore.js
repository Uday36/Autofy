import { AGENT_STAGES } from '../../../shared/constants.js';

const AGENT_SESSION_KEY_PREFIX = 'autofy_agent_session:';
const AGENT_TAB_SESSIONS_KEY_PREFIX = 'autofy_agent_tab_sessions:';
const MAX_TAB_AGENT_SESSIONS = 20;
const memorySessions = new Map();

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function getKey(userId) {
  const safe = String(userId || '').trim();
  return safe ? `${AGENT_SESSION_KEY_PREFIX}${safe}` : null;
}

function getTabMapKey(userId) {
  const safe = String(userId || '').trim();
  return safe ? `${AGENT_TAB_SESSIONS_KEY_PREFIX}${safe}` : null;
}

export function createAgentSession({ userId, job = {}, tabId = null, taskId = null, mode = 'autonomous', portalId = '' } = {}) {
  const now = new Date().toISOString();
  return {
    id: taskId || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    taskId: taskId || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    workflow: 'auto_apply',
    mode: mode === 'assisted' ? 'assisted' : 'autonomous',
    portalId: String(portalId || ''),
    userId: String(userId || ''),
    tabId: Number.isInteger(tabId) ? tabId : null,
    job: {
      id: job.id || '',
      title: String(job.title || '').trim(),
      company: String(job.company || '').trim(),
      location: String(job.location || '').trim(),
      url: String(job.url || '').trim(),
      source: String(job.source || '').trim(),
      jobDescription: String(job.descriptionExcerpt || job.jobDescription || '').slice(0, 12000),
    },
    currentUrl: String(job.url || '').trim(),
    stage: AGENT_STAGES.OPENING_JOB,
    message: 'Opening job page...',
    adapterName: '',
    supportTier: 'generic',
    stepCount: 0,
    entryHops: 0,
    filledTotal: 0,
    clickedNextFingerprints: [],
    actionSignatures: [],
    completedSteps: [],
    filledValues: [],
    aiDecisions: [],
    manualItems: [],
    pauseReason: '',
    verificationStatus: 'pending',
    requiresFileUpload: false,
    submissionEvidence: {
      confirmed: false,
      confirmationText: '',
      confirmedAt: null,
      url: '',
    },
    startedAt: now,
    updatedAt: now,
  };
}

export async function loadAgentSession(userId, { chromeApi = getChromeApi() } = {}) {
  const key = getKey(userId);
  if (!key) return null;
  if (!chromeApi?.storage?.local) {
    return memorySessions.get(key) || null;
  }
  try {
    const res = await chromeApi.storage.local.get(key);
    return res?.[key] || null;
  } catch {
    return null;
  }
}

export async function saveAgentSession(session, { chromeApi = getChromeApi() } = {}) {
  const key = getKey(session?.userId);
  if (!key || !session) return null;
  const next = { ...session, updatedAt: new Date().toISOString() };
  memorySessions.set(key, next);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.set({ [key]: next });
    } catch {
      // Ignore transient storage errors.
    }
  }
  // Mirror into per-task map so concurrent multi-tab runs never overwrite each other.
  await saveAgentSessionByTask(next, { chromeApi });
  return next;
}

export async function saveAgentSessionByTask(session, { chromeApi = getChromeApi() } = {}) {
  const mapKey = getTabMapKey(session?.userId);
  const taskKey = session?.taskId || session?.id;
  if (!mapKey || !taskKey) return null;

  let current = memorySessions.get(mapKey) || {};
  if (chromeApi?.storage?.local) {
    try {
      const res = await chromeApi.storage.local.get(mapKey);
      if (res?.[mapKey] && typeof res[mapKey] === 'object') {
        current = res[mapKey];
      }
    } catch {
      // Use in-memory snapshot.
    }
  }

  const next = { ...session, updatedAt: new Date().toISOString() };
  const merged = { ...current, [taskKey]: next };
  const entries = Object.entries(merged)
    .sort((a, b) => Date.parse(b[1]?.updatedAt || 0) - Date.parse(a[1]?.updatedAt || 0))
    .slice(0, MAX_TAB_AGENT_SESSIONS);
  const pruned = Object.fromEntries(entries);
  memorySessions.set(mapKey, pruned);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.set({ [mapKey]: pruned });
    } catch {
      // Ignore storage write errors.
    }
  }
  return next;
}

export async function listAgentSessions(userId, { chromeApi = getChromeApi() } = {}) {
  const mapKey = getTabMapKey(userId);
  if (!mapKey) return [];
  let map = memorySessions.get(mapKey) || {};
  if (chromeApi?.storage?.local) {
    try {
      const res = await chromeApi.storage.local.get(mapKey);
      if (res?.[mapKey] && typeof res[mapKey] === 'object') {
        map = res[mapKey];
      }
    } catch {
      // Fallback to memory.
    }
  }
  return Object.values(map).sort(
    (a, b) => Date.parse(b?.updatedAt || 0) - Date.parse(a?.updatedAt || 0)
  );
}

export async function clearAgentSession(userId, { chromeApi = getChromeApi() } = {}) {
  const key = getKey(userId);
  if (!key) return;
  memorySessions.delete(key);
  if (chromeApi?.storage?.local) {
    try {
      await chromeApi.storage.local.remove(key);
    } catch {
      // Ignore storage errors.
    }
  }
}

export function __resetAgentSessionMemoryForTests() {
  memorySessions.clear();
}

import { AGENT_STAGES } from '../../../shared/constants.js';

const AGENT_SESSION_KEY_PREFIX = 'autofy_agent_session:';
const memorySessions = new Map();

function getChromeApi(overrideChrome) {
  return overrideChrome || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function getKey(userId) {
  const safe = String(userId || '').trim();
  return safe ? `${AGENT_SESSION_KEY_PREFIX}${safe}` : null;
}

export function createAgentSession({ userId, job = {}, tabId = null } = {}) {
  const now = new Date().toISOString();
  return {
    id: `agent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    workflow: 'auto_apply',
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
  return next;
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

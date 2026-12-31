/**
 * Controlled, strictly non-PII ATS pattern learning store.
 *
 * Learns reusable structural signals per ATS host/adapter from verified outcomes:
 * - Successful CTA / Next / Submit labels
 * - Recognized confirmation phrases
 * - Failed CTA discovery strategies
 * - Aggregate success/failure counts
 *
 * Strictly NEVER stores personal data (names, emails, phones, resume text,
 * answers, URLs with query tokens, or credentials).
 */

const STORAGE_KEY = 'autofy_ats_patterns_v1';
const MAX_HOSTS = 60;
const MAX_LABELS_PER_KEY = 10;

const PII_LIKE_RE =
  /[@]|(?:\+?\d[\d\s()-]{6,}\d)|(?:https?:\/\/)|(?:bearer\s+)|(?:password|secret|token|ssn|aadhaar|pan\b)/i;

function getChromeApi(override) {
  return override || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function normalizeHostKey(rawUrl = '', adapterName = '') {
  if (rawUrl) {
    try {
      const host = new URL(String(rawUrl)).hostname.toLowerCase().replace(/^www\./, '');
      if (host && host.length <= 120) return host;
    } catch {
      // Fall through to adapter name.
    }
  }
  const cleanAdapter = String(adapterName || '').toLowerCase().replace(/[^a-z0-9_.-]+/g, '').slice(0, 60);
  return cleanAdapter || '';
}

function sanitizeLabel(raw = '') {
  const clean = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!clean || clean.length < 2 || clean.length > 60) return '';
  if (PII_LIKE_RE.test(clean)) return '';
  return clean;
}

function mergeUniqueLabels(existing = [], addition = '') {
  const clean = sanitizeLabel(addition);
  if (!clean) return Array.isArray(existing) ? existing.slice(0, MAX_LABELS_PER_KEY) : [];
  const next = [clean];
  const lower = clean.toLowerCase();
  for (const item of Array.isArray(existing) ? existing : []) {
    if (String(item || '').toLowerCase() === lower) continue;
    next.push(item);
    if (next.length >= MAX_LABELS_PER_KEY) break;
  }
  return next;
}

async function readStore(chromeApi) {
  if (!chromeApi?.storage?.local?.get) return {};
  try {
    const res = await chromeApi.storage.local.get(STORAGE_KEY);
    const data = res?.[STORAGE_KEY];
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

async function writeStore(store, chromeApi) {
  if (!chromeApi?.storage?.local?.set) return;
  try {
    // Keep only the most recently updated MAX_HOSTS records.
    const entries = Object.entries(store || {})
      .sort((a, b) => Number(b[1]?.updatedAtMs || 0) - Number(a[1]?.updatedAtMs || 0))
      .slice(0, MAX_HOSTS);
    await chromeApi.storage.local.set({ [STORAGE_KEY]: Object.fromEntries(entries) });
  } catch {
    // Best-effort learning store — never break automation.
  }
}

export async function recordAtsOutcome(
  {
    url = '',
    adapterName = '',
    ctaLabel = '',
    nextLabel = '',
    submitLabel = '',
    confirmationPhrase = '',
    failedStrategy = '',
    fieldsFilledCount = 0,
    success = false,
  } = {},
  { chromeApi = getChromeApi(), nowMs = Date.now() } = {}
) {
  const hostKey = normalizeHostKey(url, adapterName);
  if (!hostKey) return null;

  const store = await readStore(chromeApi);
  const prev = store[hostKey] || {
    host: hostKey,
    adapterName: String(adapterName || '').slice(0, 40),
    successfulCtaLabels: [],
    successfulNextLabels: [],
    successfulSubmitLabels: [],
    confirmationPhrases: [],
    failedStrategies: {},
    successCount: 0,
    failCount: 0,
    avgFieldsFilled: 0,
    updatedAtMs: 0,
  };

  const nextSuccess = prev.successCount + (success ? 1 : 0);
  const nextFail = prev.failCount + (success ? 0 : 1);
  const filled = Math.max(0, Number(fieldsFilledCount) || 0);
  const avgFields = success && filled > 0
    ? Math.round(((prev.avgFieldsFilled * prev.successCount) + filled) / Math.max(1, nextSuccess))
    : prev.avgFieldsFilled;

  const nextFailedStrategies = { ...(prev.failedStrategies || {}) };
  if (failedStrategy) {
    const sk = String(failedStrategy).replace(/[^a-z0-9_]+/gi, '').slice(0, 40);
    if (sk) nextFailedStrategies[sk] = (Number(nextFailedStrategies[sk]) || 0) + 1;
  }

  const updated = {
    host: hostKey,
    adapterName: String(adapterName || prev.adapterName || '').slice(0, 40),
    successfulCtaLabels: success
      ? mergeUniqueLabels(prev.successfulCtaLabels, ctaLabel)
      : prev.successfulCtaLabels,
    successfulNextLabels: mergeUniqueLabels(prev.successfulNextLabels, nextLabel),
    successfulSubmitLabels: success
      ? mergeUniqueLabels(prev.successfulSubmitLabels, submitLabel)
      : prev.successfulSubmitLabels,
    confirmationPhrases: success
      ? mergeUniqueLabels(prev.confirmationPhrases, confirmationPhrase)
      : prev.confirmationPhrases,
    failedStrategies: nextFailedStrategies,
    successCount: nextSuccess,
    failCount: nextFail,
    avgFieldsFilled: avgFields,
    updatedAtMs: nowMs,
  };

  store[hostKey] = updated;
  await writeStore(store, chromeApi);
  return updated;
}

export async function getAtsHints(
  { url = '', adapterName = '' } = {},
  { chromeApi = getChromeApi() } = {}
) {
  const hostKey = normalizeHostKey(url, adapterName);
  if (!hostKey) return null;
  const store = await readStore(chromeApi);
  return store[hostKey] || null;
}

export async function listAtsPatterns({ chromeApi = getChromeApi() } = {}) {
  const store = await readStore(chromeApi);
  return Object.values(store).sort(
    (a, b) => Number(b?.updatedAtMs || 0) - Number(a?.updatedAtMs || 0)
  );
}

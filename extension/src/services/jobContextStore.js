/**
 * Cross-page & new-tab Job Context Store strictly for the Fill Application workflow.
 *
 * Enables seamless continuity across the real job-application journey:
 *   Job Listing -> (user clicks Quick Apply / Apply) -> Loading / Redirect / New Tab -> Application Form
 *
 * Uses `chrome.storage.session` (with in-memory fallback for tests and `storage.local`
 * fallback only when session storage is unavailable). Never stores passwords, tokens,
 * or full resume binaries. Auto-prunes after TTL to avoid stale leakage.
 *
 * NOTE: Strictly separate from Auto Apply (`agentSessionStore`) and Auto Email.
 */

import { SKILL_CATEGORIES } from '../../../shared/constants.js';

export const JOB_CONTEXT_STORAGE_KEY = 'autofy_fill_job_contexts_v1';
const CONTEXT_TTL_MS = 30 * 60 * 1000; // 30 minutes (same tab/origin)
const INHERITED_CROSS_ORIGIN_TTL_MS = 90 * 1000; // 90 seconds max for new-tab Apply redirects
const MAX_CONTEXTS = 12;

let memoryStore = { byTab: {}, openerLinks: {} };

function getChromeApi(override) {
  return override || (typeof globalThis.chrome !== 'undefined' ? globalThis.chrome : undefined);
}

function getStorageArea(chromeApi) {
  if (chromeApi?.storage?.session && typeof chromeApi.storage.session.get === 'function') {
    return chromeApi.storage.session;
  }
  if (chromeApi?.storage?.local && typeof chromeApi.storage.local.get === 'function') {
    return chromeApi.storage.local;
  }
  return null;
}

function safeOrigin(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    const u = new URL(rawUrl);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.origin : '';
  } catch {
    return '';
  }
}

function extractJobSlugId(rawUrl = '') {
  try {
    const u = new URL(rawUrl);
    const idMatch = u.pathname.match(/(\d{5,15})/);
    if (idMatch) return idMatch[1];
  } catch {
    // Ignore malformed URL.
  }
  return '';
}

function pruneStore(raw, nowMs = Date.now()) {
  const byTab = {};
  const entries = Object.entries(raw?.byTab || {}).filter(([, ctx]) => {
    if (!ctx || typeof ctx !== 'object') return false;
    const updated = Number(ctx.updatedAtMs || 0);
    return updated > 0 && nowMs - updated <= CONTEXT_TTL_MS;
  });
  entries.sort((a, b) => Number(b[1].updatedAtMs || 0) - Number(a[1].updatedAtMs || 0));
  for (const [key, val] of entries.slice(0, MAX_CONTEXTS)) {
    byTab[key] = val;
  }

  const openerLinks = {};
  for (const [childId, info] of Object.entries(raw?.openerLinks || {})) {
    if (info && nowMs - Number(info.createdAtMs || 0) <= CONTEXT_TTL_MS) {
      openerLinks[childId] = info;
    }
  }
  return { byTab, openerLinks };
}

async function readStore(chromeApi = getChromeApi(), nowMs = Date.now()) {
  const area = getStorageArea(chromeApi);
  if (!area) return pruneStore(memoryStore, nowMs);
  try {
    const res = await area.get(JOB_CONTEXT_STORAGE_KEY);
    return pruneStore(res?.[JOB_CONTEXT_STORAGE_KEY] || { byTab: {}, openerLinks: {} }, nowMs);
  } catch {
    return pruneStore(memoryStore, nowMs);
  }
}

async function writeStore(data, chromeApi = getChromeApi(), nowMs = Date.now()) {
  const pruned = pruneStore(data, nowMs);
  memoryStore = pruned;
  const area = getStorageArea(chromeApi);
  if (area) {
    try {
      await area.set({ [JOB_CONTEXT_STORAGE_KEY]: pruned });
    } catch {
      // Non-fatal storage failure.
    }
  }
  return pruned;
}

export function buildJobContextFingerprint({ url = '', jobTitle = '', companyName = '', jobDescription = '' } = {}) {
  const cleanUrl = String(url || '').split('#')[0].split('?')[0].trim().toLowerCase();
  const title = String(jobTitle || '').trim().toLowerCase();
  const company = String(companyName || '').trim().toLowerCase();
  const jdBucket = Math.floor(String(jobDescription || '').length / 100);
  return `${cleanUrl}::${title}::${company}::${jdBucket}`;
}

export async function saveJobContextForTab(tabId, context, { chromeApi, nowMs = Date.now() } = {}) {
  if (!Number.isInteger(tabId) || tabId <= 0 || !context) return null;
  const store = await readStore(chromeApi, nowMs);
  const key = String(tabId);
  const prev = store.byTab[key] || {};
  const sourceUrl = context.sourceUrl || context.url || prev.sourceUrl || '';
  const record = {
    ...prev,
    ...context,
    tabId,
    sourceUrl,
    origin: safeOrigin(sourceUrl) || prev.origin || '',
    jobSlugId: extractJobSlugId(sourceUrl) || prev.jobSlugId || '',
    fingerprint: buildJobContextFingerprint({
      url: sourceUrl,
      jobTitle: context.jobTitle ?? prev.jobTitle,
      companyName: context.companyName ?? prev.companyName,
      jobDescription: context.jobDescription ?? prev.jobDescription,
    }),
    updatedAtMs: nowMs,
    updatedAt: new Date(nowMs).toISOString(),
  };
  store.byTab[key] = record;
  await writeStore(store, chromeApi, nowMs);
  return record;
}

/**
 * Records a parent->child tab handoff when a user clicks Apply / Quick Apply
 * and the application opens in a brand-new browser tab.
 */
export async function linkOpenerTabContext(newTabId, openerTabId, { chromeApi, nowMs = Date.now() } = {}) {
  if (!Number.isInteger(newTabId) || !Number.isInteger(openerTabId) || newTabId <= 0 || openerTabId <= 0) {
    return null;
  }
  const store = await readStore(chromeApi, nowMs);
  const parentCtx = store.byTab[String(openerTabId)] || null;
  store.openerLinks[String(newTabId)] = { openerTabId, createdAtMs: nowMs };
  const parentFresh = parentCtx && nowMs - Number(parentCtx.updatedAtMs || 0) <= INHERITED_CROSS_ORIGIN_TTL_MS;
  const canInherit =
    parentFresh &&
    (Boolean(parentCtx.waitingForForm) || parentCtx.pageKind === 'job_detail');
  if (canInherit) {
    // Inherit ONLY from an active single-job detail page (or explicit waiting-for-form flow),
    // never from search listings like naukri.com/*-jobs-in-*.
    store.byTab[String(newTabId)] = {
      ...parentCtx,
      tabId: newTabId,
      inheritedFromTabId: openerTabId,
      inheritedAtMs: nowMs,
      updatedAtMs: nowMs,
    };
  }
  await writeStore(store, chromeApi, nowMs);
  return canInherit ? parentCtx : null;
}

/**
 * Safely retrieves the retained job context for `tabId` ONLY when genuinely related:
 * - Same tab & same origin, OR
 * - Same tab while explicitly marked `waitingForForm: true` (covers external ATS redirects!), OR
 * - Inherited from recorded `openerTabId` when Apply opened a new tab, OR
 * - Matching job slug ID across routes on the same origin (e.g. Unstop `/internships/...-1871975` -> `/competitions/1871975/register`).
 *
 * Never attaches an unrelated job context to a random page.
 */
export async function getRetainedJobContext(tabId, currentUrl = '', { chromeApi, nowMs = Date.now() } = {}) {
  if (!Number.isInteger(tabId) || tabId <= 0) return null;
  const store = await readStore(chromeApi, nowMs);
  const direct = store.byTab[String(tabId)] || null;
  if (!direct) return null;

  if (nowMs - Number(direct.updatedAtMs || 0) > CONTEXT_TTL_MS) {
    return null;
  }

  if (!currentUrl) {
    return direct;
  }

  const curOrigin = safeOrigin(currentUrl);
  if (!curOrigin) return null;

  // Same origin: retain cleanly (handles SPA route changes & `/register` redirects).
  if (direct.origin && curOrigin === direct.origin) {
    const curSlug = extractJobSlugId(currentUrl);
    if (direct.jobSlugId && curSlug && direct.jobSlugId !== curSlug && !direct.waitingForForm) {
      return null;
    }
    return direct;
  }

  // External ATS redirect ONLY when user explicitly initiated Fill/Tailor from a job listing
  // or when this tab was just opened directly from a single-job detail tab (<= 90s).
  if (direct.waitingForForm) {
    return direct;
  }
  if (
    Number.isInteger(direct.inheritedFromTabId) &&
    direct.pageKind === 'job_detail' &&
    nowMs - Number(direct.inheritedAtMs || 0) <= INHERITED_CROSS_ORIGIN_TTL_MS
  ) {
    return direct;
  }

  return null;
}

export async function clearJobContextForTab(tabId, { chromeApi } = {}) {
  if (!Number.isInteger(tabId) || tabId <= 0) return;
  const store = await readStore(chromeApi);
  delete store.byTab[String(tabId)];
  delete store.openerLinks[String(tabId)];
  await writeStore(store, chromeApi);
}

export function __resetJobContextStoreForTests() {
  memoryStore = { byTab: {}, openerLinks: {} };
}

// Ordered most-specific first so JavaScript never triggers Java and React Native never triggers React.
const KNOWN_SKILLS = [
  { label: 'React Native', regex: /\breact[\s-]*native\b/i },
  { label: 'Next.js', regex: /\bnext\.?js\b/i },
  { label: 'Node.js', regex: /\bnode\.?js\b/i },
  { label: 'Express.js', regex: /\bexpress\.?js\b|\bexpress\b/i },
  { label: 'Spring Boot', regex: /\bspring[\s-]*boot\b/i },
  { label: 'TypeScript', regex: /\btypescript\b/i },
  { label: 'JavaScript', regex: /\bjavascript\b/i },
  { label: 'React', regex: /\breact(?:\.?js)?\b/i },
  { label: 'Angular', regex: /\bangular(?:\.?js)?\b/i },
  { label: 'Vue.js', regex: /\bvue(?:\.?js)?\b/i },
  { label: 'Java', regex: /\bjava\b(?!\s*script)/i },
  { label: 'Python', regex: /\bpython\b/i },
  { label: 'Golang', regex: /\bgolang\b/i },
  { label: 'C++', regex: /\bc\+\+/i },
  { label: 'C#', regex: /\bc#|\.net\b/i },
  { label: 'REST APIs', regex: /\brest(?:ful)?\s*apis?\b/i },
  { label: 'GraphQL', regex: /\bgraphql\b/i },
  { label: 'PostgreSQL', regex: /\bpostgres(?:ql)?\b/i },
  { label: 'MySQL', regex: /\bmysql\b/i },
  { label: 'SQL', regex: /\bsql\b/i },
  { label: 'MongoDB', regex: /\bmongodb\b/i },
  { label: 'Redis', regex: /\bredis\b/i },
  { label: 'Docker', regex: /\bdocker\b/i },
  { label: 'Kubernetes', regex: /\bkubernetes\b|\bk8s\b/i },
  { label: 'AWS', regex: /\baws\b|\bamazon\s*web\s*services\b/i },
  { label: 'GCP', regex: /\bgcp\b|\bgoogle\s*cloud\b/i },
  { label: 'Azure', regex: /\bazure\b/i },
  { label: 'Git', regex: /\bgit\b(?!\s*hub|\s*lab)/i },
  { label: 'GitHub', regex: /\bgithub\b/i },
  { label: 'HTML', regex: /\bhtml5?\b/i },
  { label: 'CSS', regex: /\bcss3?\b/i },
  { label: 'Tailwind CSS', regex: /\btailwind(?:\s*css)?\b/i },
  { label: 'DSA', regex: /\bdata[\s-]*structures?\b|\balgorithms?\b|\bdsa\b/i },
];

function collectCandidateSkillSet(profile = null, resume = null) {
  const skills = new Set();
  const add = (raw) => {
    const clean = String(raw || '').trim().toLowerCase().replace(/\.js$/, 'js');
    if (clean) skills.add(clean);
  };
  for (const cat of SKILL_CATEGORIES) {
    for (const s of profile?.skills?.[cat] || []) add(s);
  }
  for (const s of resume?.parsedData?.skills || []) add(s);
  for (const p of profile?.projects || []) {
    for (const t of p?.technologies || []) add(t);
  }
  return skills;
}

function candidateHasSkill(skillLabel, skillSet) {
  const norm = skillLabel.toLowerCase().replace(/\.js$/, 'js');
  if (skillSet.has(norm) || skillSet.has(skillLabel.toLowerCase())) return true;
  if (norm === 'react') return skillSet.has('reactjs') || skillSet.has('react.js');
  if (norm === 'nodejs') return skillSet.has('node') || skillSet.has('node.js');
  if (norm === 'expressjs') return skillSet.has('express') || skillSet.has('express.js');
  if (norm === 'rest apis') return skillSet.has('rest api') || skillSet.has('restful api') || skillSet.has('rest');
  if (norm === 'tailwind css') return skillSet.has('tailwind');
  if (norm === 'dsa') return skillSet.has('data structures') || skillSet.has('algorithms');
  if (norm === 'c++') return skillSet.has('cpp');
  return false;
}

/**
 * Deterministic, zero-AI local skill matcher used strictly for instant Job Context
 * display on detected job listings. Never fabricates skills or inflates counts.
 */
export function computeLocalSkillMatch(jdText = '', profile = null, resume = null) {
  const text = String(jdText || '');
  if (text.trim().length < 20) {
    return { matched: [], missing: [], total: 0, ratio: 0, label: 'Unknown' };
  }

  const candidateSkills = collectCandidateSkillSet(profile, resume);
  const matched = [];
  const missing = [];
  const seen = new Set();

  for (const spec of KNOWN_SKILLS) {
    if (seen.has(spec.label)) continue;
    // Prevent "React" from falsely firing if only "React Native" appears without standalone "React".
    if (spec.label === 'React') {
      const stripped = text.replace(/\breact[\s-]*native\b/gi, ' ');
      if (!spec.regex.test(stripped)) continue;
    } else if (spec.label === 'SQL') {
      const stripped = text.replace(/\b(?:my|postgre)sql\b/gi, ' ');
      if (!spec.regex.test(stripped)) continue;
    } else if (!spec.regex.test(text)) {
      continue;
    }
    seen.add(spec.label);
    if (candidateHasSkill(spec.label, candidateSkills)) {
      matched.push(spec.label);
    } else {
      missing.push(spec.label);
    }
  }

  const total = matched.length + missing.length;
  const ratio = total > 0 ? matched.length / total : 0;
  const label =
    total === 0
      ? 'No skills listed'
      : ratio >= 0.65
        ? 'Strong'
        : ratio >= 0.35
          ? 'Good'
          : 'Fair';

  return { matched, missing, total, ratio, label };
}

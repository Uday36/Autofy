/**
 * Multi-job Document Isolation Store for Fill Application.
 *
 * Strictly isolates every job's temporary job-specific resume and cover letter
 * under `(userId, jobContextId)` so:
 * - Job A's resume/cover letter can NEVER leak into Job B.
 * - A job-specific resume NEVER becomes the global default resume.
 * - The user's original uploaded resume is NEVER overwritten or deleted.
 * - Completing an application clears its active temporary association and
 *   restores the original resume as the default for future applications.
 *
 * Stores only lightweight non-secret IDs and metadata in `chrome.storage.local`
 * (restricted to TRUSTED_CONTEXTS by serviceWorker.js). Never stores tokens or binaries.
 */

export const JOB_DOCUMENT_STORAGE_PREFIX = 'autofy_job_documents_v1';
const MAX_BINDINGS = 30;
const FORBIDDEN_FILE_TOKENS = new Set([
  'autofy',
  'ai',
  'optimized',
  'optimised',
  'tailored',
  'customized',
  'customised',
  'generated',
  'fillo',
]);

const memoryByUser = new Map();

function getStorageArea(override) {
  if (override) return override;
  if (typeof chrome !== 'undefined' && chrome.storage?.local?.get) {
    return chrome.storage.local;
  }
  return null;
}

function getStorageKey(userId = '') {
  const clean = String(userId || '').trim();
  return clean ? `${JOB_DOCUMENT_STORAGE_PREFIX}:${clean}` : JOB_DOCUMENT_STORAGE_PREFIX;
}

function cleanFileSegment(raw = '', maxLen = 36) {
  return String(raw || '')
    .replace(/[^a-zA-Z0-9\s_-]/g, ' ')
    .split(/[\s_-]+/)
    .filter((token) => token && !FORBIDDEN_FILE_TOKENS.has(token.toLowerCase()))
    .join('_')
    .slice(0, maxLen)
    .replace(/^_+|_+$/g, '');
}

/**
 * Formats a natural, employer-facing PDF filename with NO AI, tailoring,
 * optimization, or Autofy labels.
 *
 * Examples:
 * - ('Uday Sahu', 'Frontend Developer', 'resume') -> 'Uday_Sahu_Frontend_Developer.pdf'
 * - ('Uday Sahu', 'Java Developer', 'cover_letter') -> 'Uday_Sahu_Cover_Letter_Java_Developer.pdf'
 */
export function buildCleanDocumentFileName({
  fullName = '',
  jobTitle = '',
  kind = 'resume',
} = {}) {
  const namePart = cleanFileSegment(fullName, 36);
  const rolePart = cleanFileSegment(jobTitle, 36);

  if (kind === 'cover_letter') {
    const stem = [namePart, 'Cover_Letter', rolePart].filter(Boolean).join('_').slice(0, 80);
    return `${stem || 'Cover_Letter'}.pdf`;
  }
  const stem = [namePart, rolePart || 'Resume'].filter(Boolean).join('_').slice(0, 80);
  return `${stem || 'Resume'}.pdf`;
}

/**
 * Produces a deterministic, unique-per-job context identifier so the same job
 * retains its binding across SPA navigation / redirects while distinct jobs remain isolated.
 */
export function createJobContextId({
  url = '',
  jobTitle = '',
  companyName = '',
  tabId = null,
} = {}) {
  let hostPath = '';
  try {
    const u = new URL(String(url || ''));
    const host = u.hostname.replace(/^www\./i, '').toLowerCase();
    const idMatch = u.pathname.match(/(\d{5,15}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    if (idMatch) {
      hostPath = `${host}:${idMatch[1].toLowerCase()}`;
    } else {
      hostPath = `${host}:${u.pathname.replace(/\/+$/, '').toLowerCase().slice(0, 90)}`;
    }
  } catch {
    hostPath = '';
  }

  const company = String(companyName || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  const title = String(jobTitle || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);

  if (hostPath && (company || title)) {
    return `job_${hostPath}_${company || 'role'}_${title || 'open'}`.slice(0, 160);
  }
  if (hostPath) {
    return `job_${hostPath}`.slice(0, 160);
  }
  if (company || title) {
    return `job_${company || 'org'}_${title || 'role'}`.slice(0, 160);
  }
  return `job_tab_${Number.isInteger(tabId) ? tabId : 'current'}`;
}

async function readMap(userId, storageArea) {
  const key = getStorageKey(userId);
  const area = getStorageArea(storageArea);
  if (!area) {
    return { ...(memoryByUser.get(key) || {}) };
  }
  try {
    const res = await area.get(key);
    const data = res?.[key];
    return data && typeof data === 'object' ? { ...data } : {};
  } catch {
    return { ...(memoryByUser.get(key) || {}) };
  }
}

async function writeMap(userId, map, storageArea) {
  const key = getStorageKey(userId);
  const entries = Object.entries(map || {})
    .filter(([, rec]) => rec && typeof rec === 'object')
    .sort((a, b) => Number(b[1].updatedAt || 0) - Number(a[1].updatedAt || 0))
    .slice(0, MAX_BINDINGS);
  const pruned = Object.fromEntries(entries);
  memoryByUser.set(key, pruned);

  const area = getStorageArea(storageArea);
  if (area) {
    try {
      await area.set({ [key]: pruned });
    } catch {
      // Non-fatal
    }
  }
  return pruned;
}

export async function saveJobDocumentBinding(
  userId = '',
  binding = {},
  { storageArea } = {}
) {
  const cleanUserId = String(userId || '').trim();
  const jobContextId = String(binding.jobContextId || '').trim();
  if (!cleanUserId || !jobContextId) return null;

  const map = await readMap(cleanUserId, storageArea);
  const prev = map[jobContextId] || {};

  const record = {
    userId: cleanUserId,
    jobContextId,
    applicationSessionId:
      binding.applicationSessionId || prev.applicationSessionId || `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    tabId: Number.isInteger(binding.tabId) ? binding.tabId : prev.tabId ?? null,
    sourceUrl: String(binding.sourceUrl ?? prev.sourceUrl ?? ''),
    companyName: String(binding.companyName ?? prev.companyName ?? ''),
    jobTitle: String(binding.jobTitle ?? prev.jobTitle ?? ''),
    jobAnalysisId: binding.jobAnalysisId ?? prev.jobAnalysisId ?? null,
    originalResumeId: binding.originalResumeId ?? prev.originalResumeId ?? null,
    originalResumeFileName: binding.originalResumeFileName ?? prev.originalResumeFileName ?? null,
    useJobSpecificResume:
      binding.useJobSpecificResume !== undefined
        ? Boolean(binding.useJobSpecificResume)
        : Boolean(prev.useJobSpecificResume),
    jobSpecificResumeId:
      binding.jobSpecificResumeId !== undefined
        ? binding.jobSpecificResumeId
        : prev.jobSpecificResumeId ?? null,
    jobSpecificResumeFileName:
      binding.jobSpecificResumeFileName !== undefined
        ? binding.jobSpecificResumeFileName
        : prev.jobSpecificResumeFileName ?? null,
    coverLetterId:
      binding.coverLetterId !== undefined ? binding.coverLetterId : prev.coverLetterId ?? null,
    coverLetterText:
      binding.coverLetterText !== undefined ? binding.coverLetterText : prev.coverLetterText ?? '',
    coverLetterFileName:
      binding.coverLetterFileName !== undefined
        ? binding.coverLetterFileName
        : prev.coverLetterFileName ?? null,
    coverLetterStatus:
      binding.coverLetterStatus !== undefined
        ? binding.coverLetterStatus
        : prev.coverLetterStatus || 'none',
    status: binding.status || prev.status || 'active',
    updatedAt: Date.now(),
  };

  map[jobContextId] = record;
  await writeMap(cleanUserId, map, storageArea);
  return record;
}

export async function getJobDocumentBinding(
  userId = '',
  jobContextId = '',
  { storageArea } = {}
) {
  const cleanUserId = String(userId || '').trim();
  const cleanJobId = String(jobContextId || '').trim();
  if (!cleanUserId || !cleanJobId) return null;

  const map = await readMap(cleanUserId, storageArea);
  const record = map[cleanJobId] || null;
  if (!record || record.userId !== cleanUserId || record.jobContextId !== cleanJobId) {
    return null;
  }
  return record;
}

/**
 * Resolves the active resume strictly for a single `(userId, jobContextId)`.
 * Never returns another job's tailored resume and always falls back to the original resume.
 */
export async function resolveActiveResumeForContext(
  userId = '',
  jobContextId = '',
  originalResume = null,
  { storageArea } = {}
) {
  const fallback = {
    mode: 'original',
    jobContextId: jobContextId || '',
    resumeId: originalResume?.id || originalResume?._id || null,
    fileName: originalResume?.originalFileName || 'Resume.pdf',
    optimizedResumeId: null,
    isJobSpecific: false,
  };

  if (!userId || !jobContextId) {
    return fallback;
  }

  const binding = await getJobDocumentBinding(userId, jobContextId, { storageArea });
  if (
    !binding ||
    binding.status !== 'active' ||
    !binding.useJobSpecificResume ||
    !binding.jobSpecificResumeId
  ) {
    return fallback;
  }

  return {
    mode: 'job_specific',
    jobContextId: binding.jobContextId,
    resumeId: binding.jobSpecificResumeId,
    optimizedResumeId: binding.jobSpecificResumeId,
    originalResumeId: binding.originalResumeId || fallback.resumeId,
    fileName: binding.jobSpecificResumeFileName || fallback.fileName,
    isJobSpecific: true,
  };
}

/**
 * Validates that a candidate document actually belongs to this exact `(userId, jobContextId)`
 * before performing an automated resume upload.
 */
export async function verifyDocumentForContext(
  userId = '',
  { jobContextId = '', optimizedResumeId = null } = {},
  { storageArea } = {}
) {
  if (!optimizedResumeId) {
    return { ok: true, mode: 'original' };
  }
  const binding = await getJobDocumentBinding(userId, jobContextId, { storageArea });
  if (
    !binding ||
    binding.userId !== String(userId || '').trim() ||
    binding.jobContextId !== String(jobContextId || '').trim() ||
    binding.status !== 'active' ||
    !binding.useJobSpecificResume ||
    binding.jobSpecificResumeId !== optimizedResumeId
  ) {
    return {
      ok: false,
      error: 'Selected document does not match this active job context. Upload aborted to prevent cross-job leakage.',
    };
  }
  return { ok: true, mode: 'job_specific', binding };
}

/**
 * Completes an application context: clears its temporary active resume and cover letter
 * pointers so future applications automatically default back to the original resume.
 * Never deletes the user's original resume or affects other jobs' bindings.
 */
export async function completeJobApplicationContext(
  userId = '',
  jobContextId = '',
  { storageArea } = {}
) {
  const cleanUserId = String(userId || '').trim();
  const cleanJobId = String(jobContextId || '').trim();
  if (!cleanUserId || !cleanJobId) return null;

  const map = await readMap(cleanUserId, storageArea);
  const prev = map[cleanJobId];
  if (!prev) return null;

  const updated = {
    ...prev,
    useJobSpecificResume: false,
    jobSpecificResumeId: null,
    jobSpecificResumeFileName: null,
    coverLetterText: '',
    coverLetterFileName: null,
    coverLetterStatus: prev.coverLetterStatus === 'none' ? 'none' : 'cleared_on_complete',
    status: 'completed',
    completedAt: Date.now(),
    updatedAt: Date.now(),
  };

  map[cleanJobId] = updated;
  await writeMap(cleanUserId, map, storageArea);
  return updated;
}

export function __resetJobDocumentStoreForTests() {
  memoryByUser.clear();
}

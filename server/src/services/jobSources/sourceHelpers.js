export const FETCH_TIMEOUT_MS = 9000;

export function stripHtml(raw = '') {
  return String(raw || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeHttpUrl(rawUrl = '') {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject invalid/unsafe URLs.
  }
  return '';
}

export function parseValidDate(raw) {
  if (!raw) return null;
  const ts = typeof raw === 'number' ? raw : Date.parse(String(raw));
  if (Number.isNaN(ts)) return null;
  return new Date(ts).toISOString();
}

export function extractClosingDate(item = {}) {
  const candidates = [
    item.deadline,
    item.closing_date,
    item.closingDate,
    item.expiration_date,
    item.expires_at,
    item.valid_through,
    item.validThrough,
    item.applicationDeadline,
  ];
  for (const raw of candidates) {
    const iso = parseValidDate(raw);
    if (iso) return iso;
  }
  return null;
}

export function inferWorkMode({ location = '', title = '', remote = false, workplaceType = '' } = {}) {
  const probe = `${workplaceType} ${location} ${title}`.toLowerCase();
  if (remote === true || /\b(remote|work from home|wfh|anywhere|distributed)\b/.test(probe)) {
    if (/\bhybrid\b/.test(probe)) return 'hybrid';
    return 'remote';
  }
  if (/\bhybrid\b/.test(probe)) return 'hybrid';
  if (/\b(on-?site|in[- ]office|in[- ]person)\b/.test(probe)) return 'onsite';
  return 'unknown';
}

export function inferJobType({ jobType = '', title = '' } = {}) {
  const probe = `${jobType} ${title}`.toLowerCase();
  if (/\b(intern|internship|trainee|apprentice|co-?op)\b/.test(probe)) return 'internship';
  if (/\b(contract|freelance|temporary|temp)\b/.test(probe)) return 'contract';
  if (/\b(part[- ]?time)\b/.test(probe)) return 'part-time';
  if (/\b(full[- ]?time|permanent|fte)\b/.test(probe)) return 'full-time';
  return '';
}

export function inferExperienceLevel({ title = '', jobType = '', description = '' } = {}) {
  const titleLower = String(title || '').toLowerCase();
  const typeLower = String(jobType || '').toLowerCase();
  if (/\b(intern|internship|trainee|apprentice|co-?op)\b/.test(`${titleLower} ${typeLower}`)) {
    return 'intern';
  }
  if (/\b(fresher|graduate|new grad|campus|university grad|early career)\b/.test(titleLower)) {
    return 'fresher';
  }
  if (/\b(principal|staff|director|vp|vice president|head of|distinguished|architect|lead|manager|senior|sr\.?)\b/.test(titleLower)) {
    return 'senior';
  }
  if (/\b(junior|jr\.?|entry[- ]?level|associate|l1|sde[- ]?1|engineer i\b)\b/.test(titleLower)) {
    return 'entry';
  }
  const descLower = String(description || '').toLowerCase();
  if (/\b(0[- ]1|0[- ]2|fresher|entry[- ]level|no prior experience)\b/.test(descLower)) {
    return 'entry';
  }
  if (/\b([5-9]|1[0-9])\+?\s*years?\b/.test(descLower)) {
    return 'senior';
  }
  if (/\b([2-4])\+?\s*years?\b/.test(descLower)) {
    return 'mid';
  }
  return 'unknown';
}

export function buildDedupeKey(company = '', title = '') {
  const c = String(company || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const t = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return `${c}::${t}`.slice(0, 300);
}

export async function fetchJsonWithTimeout(url, fetchImpl = globalThis.fetch, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AutofyJobDiscovery/1.0',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const contentType = String(res.headers?.get?.('content-type') || '');
    if (contentType && !contentType.toLowerCase().includes('json')) {
      throw new Error('Non-JSON response');
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

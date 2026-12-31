/**
 * Shared pure contact normalization, URL cleanup, plain-text email cleanup,
 * and email quality/factual verification helpers (zero dependencies).
 * Used identically across server Auto Email generation and extension preview/storage.
 */

const ZERO_WIDTH_REGEX = /[\u200B-\u200D\uFEFF]/g;
const NBSP_REGEX = /[\u00A0\u202F\u2007]/g;
const TRACKING_PARAM_KEYS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'fbclid',
  'gclid',
  'ref_src',
]);

const KNOWN_DIAL_CODES = ['971', '966', '353', '91', '44', '61', '65', '49', '33', '31', '81', '86', '55', '52', '1'];

/**
 * Normalizes a phone number conservatively without inventing missing digits.
 * Collapses duplicate "+91 +91", "9191...", "0091...", non-breaking spaces, and
 * formats clean 10-digit Indian mobile numbers as "+91 XXXXXXXXXX".
 */
export function normalizePhoneNumber(raw = '') {
  const cleanedInput = String(raw || '')
    .replace(ZERO_WIDTH_REGEX, '')
    .replace(NBSP_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanedInput) {
    return { formatted: '', warning: '' };
  }

  let hasPlus = /^\+/.test(cleanedInput);
  let digits = cleanedInput.replace(/\D/g, '');
  if (!digits) {
    return { formatted: '', warning: '' };
  }

  // Convert leading international exit prefix "00" (e.g. "0091...") into "+".
  if (!hasPlus && digits.startsWith('00') && digits.length >= 12) {
    digits = digits.slice(2);
    hasPlus = true;
  }

  // Collapse duplicated country code "+91 +91 8982174979" or "91918982174979".
  if (digits.startsWith('9191') && digits.length === 14) {
    digits = digits.slice(2);
    hasPlus = true;
  }
  while (/^9191\d{10}$/.test(digits)) {
    digits = digits.slice(2);
    hasPlus = true;
  }

  // Indian mobile canonical formatting: "+91 XXXXXXXXXX"
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    return { formatted: `+91 ${digits.slice(2)}`, warning: '' };
  }
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]/.test(digits.slice(1))) {
    return { formatted: `+91 ${digits.slice(1)}`, warning: '' };
  }
  if (!hasPlus && digits.length === 10 && /^[6-9]/.test(digits)) {
    return { formatted: `+91 ${digits}`, warning: '' };
  }

  // Flag clearly truncated numbers honestly without inventing missing digits.
  if (hasPlus && digits.startsWith('91') && digits.length < 12) {
    return {
      formatted: cleanedInput,
      warning: `Phone number "${cleanedInput}" appears to be missing digits (expected 10 digits after +91).`,
    };
  }
  if (digits.length < 7) {
    return {
      formatted: cleanedInput,
      warning: `Phone number "${cleanedInput}" appears incomplete — verify before sending.`,
    };
  }

  // General international formatting: preserve original valid dial code cleanly.
  if (hasPlus) {
    for (const code of KNOWN_DIAL_CODES) {
      if (digits.startsWith(code) && digits.length >= code.length + 7 && digits.length <= code.length + 12) {
        return { formatted: `+${code} ${digits.slice(code.length)}`, warning: '' };
      }
    }
    return { formatted: `+${digits}`, warning: '' };
  }

  return { formatted: cleanedInput, warning: '' };
}

/**
 * Normalizes a profile/portfolio URL: fixes duplicate "https://https://", strips
 * non-breaking spaces, trailing punctuation, and tracking query parameters (e.g. utm_source).
 */
export function normalizeProfileUrl(raw = '') {
  let cleaned = String(raw || '')
    .replace(ZERO_WIDTH_REGEX, '')
    .replace(NBSP_REGEX, ' ')
    .trim()
    .replace(/[.,;:!?)\]]+$/, '');

  if (!cleaned) return '';

  // Fix accidentally doubled schemes like "https://https://linkedin.com/in/foo"
  cleaned = cleaned.replace(/^(https?:\/\/)+/i, (m) => (/^https/i.test(m) ? 'https://' : 'http://'));
  if (!/^https?:\/\//i.test(cleaned)) {
    if (/^(?:www\.)?(?:linkedin\.com|github\.com|[a-z0-9-]+\.[a-z]{2,})(?:\/|$)/i.test(cleaned)) {
      cleaned = `https://${cleaned}`;
    } else {
      return '';
    }
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (TRACKING_PARAM_KEYS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    const qs = parsed.searchParams.toString();
    const pathPart = parsed.pathname === '/' ? '/' : parsed.pathname;
    return `${parsed.origin}${pathPart}${qs ? `?${qs}` : ''}`;
  } catch {
    return '';
  }
}

/**
 * Normalizes inline URLs inside plain-text email bodies and removes duplicate
 * verbatim appearances of the same normalized URL.
 */
function normalizeAndDedupeUrlsInText(text = '') {
  const seen = new Set();
  const warnings = [];
  const urlRe = /(?:https?:\/\/){1,3}[^\s<>"')\]]+/gi;

  const cleaned = String(text || '').replace(urlRe, (match) => {
    const trailingPunct = /[.,;:!?)]+$/.exec(match)?.[0] || '';
    const candidate = trailingPunct ? match.slice(0, -trailingPunct.length) : match;
    const normalized = normalizeProfileUrl(candidate);
    if (!normalized) return match;
    const key = normalized.replace(/\/+$/, '').toLowerCase();
    if (seen.has(key)) {
      warnings.push(`Removed duplicate URL: ${normalized}`);
      return '';
    }
    seen.add(key);
    return `${normalized}${trailingPunct}`;
  });

  return { text: cleaned, warnings };
}

/**
 * Normalizes embedded Indian phone patterns inside plain-text emails so outputs
 * never contain "+91 +91 8982174979", "91918982174979", or missing space "+918982174979".
 */
function normalizePhonesInText(text = '') {
  const warnings = [];
  const phoneRe = /(?:\+\s*91[\s.-]*){1,3}([6-9]\d{9})\b|\b(?:00)?9191([6-9]\d{9})\b|\b91([6-9]\d{9})\b/g;
  const normalized = String(text || '').replace(phoneRe, (full, g1, g2, g3) => {
    const national = g1 || g2 || g3;
    if (!national) return full;
    return `+91 ${national}`;
  });
  return { text: normalized, warnings };
}

/**
 * Cleans an email subject and body into crisp, human-ready plain text suitable
 * for direct Gmail delivery (no markdown, NBSP, broken spacing, stray Subject:, or duplicate URLs).
 */
export function cleanPlainTextEmail({ subject = '', body = '' } = {}) {
  const cleanSubject = String(subject || '')
    .replace(ZERO_WIDTH_REGEX, '')
    .replace(NBSP_REGEX, ' ')
    .replace(/^subject\s*:\s*/i, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();

  let workingBody = String(body || '')
    .replace(ZERO_WIDTH_REGEX, '')
    .replace(NBSP_REGEX, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  // Remove accidental "Subject: ..." line at the start of the body.
  workingBody = workingBody.replace(/^\s*subject\s*:[^\n]*\n+/i, '');

  // Strip stray markdown bold/bullet formatting artifacts.
  workingBody = workingBody
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/__([^_\n]+)__/g, '$1')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1: $2');

  const urlRes = normalizeAndDedupeUrlsInText(workingBody);
  const phoneRes = normalizePhonesInText(urlRes.text);
  workingBody = phoneRes.text;

  // Clean whitespace per line while preserving intentional paragraph breaks.
  const lines = workingBody.split('\n').map((line) =>
    line
      .replace(/[ \t]+/g, ' ')
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/([,;:]){2,}/g, '$1')
      .replace(/:\s*$/g, (m, _off) => m)
      .trim()
  );

  // Drop empty orphaned label lines left behind after removing a duplicate URL (e.g. "Portfolio:")
  const filteredLines = lines.filter((line) => !/^(?:portfolio|linkedin|github|website)\s*:\s*$/i.test(line));

  const collapsedBody = filteredLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    subject: cleanSubject,
    body: collapsedBody,
    cleanupWarnings: [...urlRes.warnings, ...phoneRes.warnings],
  };
}

const BANNED_AI_PHRASES = [
  'i am reaching out regarding',
  'i am writing to express my interest',
  'placement update and opportunities',
  'i look forward to the possibility',
  'how my technical background aligns with your team',
  'aligns with your team',
  'i am thrilled',
  'i am passionate',
  'dynamic environment',
  'esteemed organization',
  'attached please find',
  'please find attached my resume for your perusal',
  'leverage my skills',
  'proven track record',
  'testament to',
  'delve into',
  'exciting opportunity',
  'perfect fit',
  'results-driven',
  'honed my skills',
  'eager to contribute',
  'would be honored',
  'synergy',
  'seamless integration',
  'cutting-edge',
];

function escapeRegExp(val = '') {
  return String(val || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeCompanyToken(name = '') {
  return String(name || '')
    .toLowerCase()
    .replace(/\b(?:pvt\.?|ltd\.?|private|limited|inc\.?|llc|corp\.?|technologies|solutions|innovation|innovations)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Inspects a generated email for AI clichés, stale excluded project names,
 * contradicted current-employment wording, excessive skill dumps, invented vacancies,
 * duplicate sentences, and formatting issues.
 *
 * Returns { issues: string[], critical: boolean } — never invents numeric quality scores.
 */
export function verifyGeneratedEmailQuality({
  subject = '',
  body = '',
  intent = 'job_application',
  pretendVacancyExists = true,
  experienceEntries = [],
  excludedStaleProjects = [],
  verifiedPhone = '',
} = {}) {
  const issues = [];
  const criticalIssues = [];
  const lowerBody = String(body || '').toLowerCase();
  const lowerSubject = String(subject || '').toLowerCase();
  const combined = `${lowerSubject}\n${lowerBody}`;

  // 1. Banned AI-sounding clichés
  for (const phrase of BANNED_AI_PHRASES) {
    if (combined.includes(phrase)) {
      const msg = `Sounds artificial or overly formal (contains "${phrase}"). Rewrite in plain, natural English.`;
      issues.push(msg);
      criticalIssues.push(msg);
    }
  }

  // 2. Stale excluded projects (e.g. old resume projects absent from latest uploaded resume)
  for (const staleName of excludedStaleProjects) {
    const cleanName = String(staleName || '').trim();
    if (cleanName.length < 4) continue;
    const re = new RegExp(`\\b${escapeRegExp(cleanName)}\\b`, 'i');
    if (re.test(body)) {
      const msg = `Mentions outdated project "${cleanName}" which is not in the latest uploaded resume. Remove it and use only latest verified projects.`;
      issues.push(msg);
      criticalIssues.push(msg);
    }
  }

  // 3. Contradicted employment status (previous/ended role described as current!)
  for (const exp of experienceEntries) {
    if (!exp || exp.current !== false || !exp.endDate) continue;
    const companyShort = normalizeCompanyToken(exp.company);
    const primaryWord = companyShort.split(/\s+/).find((w) => w.length >= 4);
    if (!primaryWord) continue;
    const currentClaimRe = new RegExp(
      `\\b(?:currently\\s+(?:working|employed|interning|at)|am\\s+(?:working|employed|a\\s+\\w+\\s+at)|presently\\s+(?:working|at)|working\\s+as\\s+[^.\\n]{0,45}\\s+at)\\b[^.\\n]{0,60}\\b${escapeRegExp(primaryWord)}\\b`,
      'i'
    );
    const altOrderRe = new RegExp(
      `\\b${escapeRegExp(primaryWord)}\\b[^.\\n]{0,40}\\b(?:present|currently|till\\s+date|to\\s+date)\\b`,
      'i'
    );
    if (currentClaimRe.test(body) || altOrderRe.test(body)) {
      const msg = `Employment at "${exp.company}" is previous experience (${exp.startDate || ''} - ${exp.endDate}), not current employment. Describe it in past tense.`;
      issues.push(msg);
      criticalIssues.push(msg);
    }
  }

  // 4. General/placement enquiry must not pretend a specific open vacancy exists
  if (
    !pretendVacancyExists &&
    (intent === 'general_enquiry' || intent === 'placement_enquiry') &&
    /\bapplying\s+for\s+the\s+(?:open\s+)?[a-z][a-z\s/-]{2,35}\s+(?:position|role|opening|vacancy)\b/i.test(body)
  ) {
    const msg = 'No specific vacancy was provided — phrase this as a general enquiry instead of claiming to apply for a specific open position.';
    issues.push(msg);
    criticalIssues.push(msg);
  }

  // 5. Excessive comma-separated skill dump in one sentence (>= 9 items)
  const sentences = String(body || '').split(/(?<=[.!?])\s+|\n+/);
  for (const s of sentences) {
    const commas = (s.match(/,/g) || []).length;
    if (commas >= 8 && !/^dear\b|^hi\b|^hello\b/i.test(s.trim())) {
      const msg = 'Lists too many skills in one sentence. Mention only 4-7 relevant skills naturally.';
      issues.push(msg);
      criticalIssues.push(msg);
      break;
    }
  }

  // 6. Duplicate sentences
  const seenSentences = new Set();
  for (const raw of sentences) {
    const norm = raw.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (norm.length < 30) continue;
    if (seenSentences.has(norm)) {
      issues.push('Contains a repeated sentence.');
      break;
    }
    seenSentences.add(norm);
  }

  // 7. Phone formatting warning if body includes a truncated verified phone
  if (verifiedPhone) {
    const phoneCheck = normalizePhoneNumber(verifiedPhone);
    if (phoneCheck.warning) {
      issues.push(phoneCheck.warning);
    }
  }

  // Prioritize factual/accuracy issues ahead of style issues so revision never drops a factual fix.
  const factualFirst = (list) => [
    ...list.filter((m) => /outdated project|previous experience|no specific vacancy/i.test(m)),
    ...list.filter((m) => !/outdated project|previous experience|no specific vacancy/i.test(m)),
  ];
  const uniqueIssues = Array.from(new Set(factualFirst(issues))).slice(0, 12);
  const uniqueCritical = Array.from(new Set(factualFirst(criticalIssues))).slice(0, 10);

  return {
    issues: uniqueIssues,
    criticalIssues: uniqueCritical,
    critical: uniqueCritical.length > 0,
  };
}

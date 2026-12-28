const EMAIL_EXTRACT_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g;
const HIRING_EMAIL_PRIORITY_RE = /^(hr|hiring|careers?|jobs?|talent|recruit(er|ing|ment)?|people|apply|team|hello|contact|founder|ceo|cto)@/i;
const IGNORED_EMAIL_RE = /^(noreply|no-reply|donotreply|do-not-reply|privacy|legal|abuse|security|billing)/i;
const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmailAddress(value = '') {
  return VALID_EMAIL_RE.test(String(value || '').trim());
}

/**
 * Extracts deduplicated real contact email addresses literally present in pasted job text.
 * Ranks hiring/recruiter addresses first and never invents or guesses email addresses.
 */
export function extractContactEmails(text = '') {
  const matches = String(text || '').match(EMAIL_EXTRACT_REGEX) || [];
  const seen = new Set();
  const ranked = [];

  for (const raw of matches) {
    const cleaned = raw.trim().replace(/[.,;:!?)]+$/, '');
    const lower = cleaned.toLowerCase();
    if (!lower || seen.has(lower) || IGNORED_EMAIL_RE.test(lower)) continue;
    if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.svg')) continue;
    seen.add(lower);
    ranked.push({
      email: lower,
      priority: HIRING_EMAIL_PRIORITY_RE.test(lower) ? 0 : 1,
    });
  }

  return ranked
    .sort((a, b) => a.priority - b.priority)
    .map((entry) => entry.email)
    .slice(0, 10);
}

/**
 * Resolves final recipients cleanly: manually entered valid emails take priority;
 * otherwise falls back to user-selected emails detected inside pasted job Data.
 */
export function resolveRecipientList({ manualEmails = [], selectedDetectedEmails = [] } = {}) {
  const cleanManual = Array.from(
    new Set(
      (Array.isArray(manualEmails) ? manualEmails : [])
        .map((e) => String(e || '').trim().toLowerCase())
        .filter(isValidEmailAddress)
    )
  );
  if (cleanManual.length > 0) {
    return cleanManual.slice(0, 10);
  }
  return Array.from(
    new Set(
      (Array.isArray(selectedDetectedEmails) ? selectedDetectedEmails : [])
        .map((e) => String(e || '').trim().toLowerCase())
        .filter(isValidEmailAddress)
    )
  ).slice(0, 10);
}

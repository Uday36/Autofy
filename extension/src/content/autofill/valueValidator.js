/**
 * Shared Semantic Value-vs-Field Compatibility Validator.
 *
 * Pure, deterministic, ATS-agnostic guard enforcing strict semantic compatibility
 * across:
 * 1. personalLibraryResolver.js
 * 2. fieldMatcher.js
 * 3. autofillController.js
 *
 * Prevents cross-field pollution (e.g., email inside Name, phone inside Email,
 * unsplit full name inside First/Last Name, prose bio inside Key Skills, or
 * non-numeric prose inside Experience in Years). Never fabricates missing data.
 */

import { splitFullName } from './valueResolver.js';

const EMAIL_VALUE_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const URL_VALUE_RE =
  /^(?:https?:\/\/|www\.)[^\s]+$|^[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*$/i;
const PHONE_CHARS_RE = /^[\d\s()+.\-xext]+$/i;
const NUMERIC_ONLY_RE = /^-?\d+(?:\.\d+)?$/;
const EXPERIENCE_YEARS_TEXT_RE = /^\d+(?:\.\d{1,2})?(?:\s*(?:years?|yrs?|\+))?$/i;
const BIO_PROSE_PHRASES_RE =
  /\b(?:i\s+am|i'm|my\s+name|motivated|passionate|seeking\s+(?:a|an|to)|to\s+leverage|results[- ]driven|dedicated\s+(?:and|software|developer|engineer|professional)|detail[- ]oriented|strong\s+background\s+in|looking\s+for\s+an?\s+opportunity|career\s+objective|enthusiastic\s+(?:about|graduate|developer))\b/i;

const MULTI_WORD_NAME_RE = /^[A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*)+$/;

function normalizeProbe(field = {}) {
  return [field.label, field.name, field.id]
    .filter(Boolean)
    .join(' ')
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .trim();
}

/**
 * Classifies the semantic expectation of a target form field using both
 * explicit matchSource and live field attributes/label.
 */
export function detectSemanticFieldKind(field = {}, matchSource = '') {
  const src = String(matchSource || '').trim();
  if (src === 'personal.email') return 'email';
  if (src === 'personal.phone') return 'phone';
  if (src === 'personal.firstName') return 'firstName';
  if (src === 'personal.middleName') return 'middleName';
  if (src === 'personal.lastName') return 'lastName';
  if (src === 'personal.fullName') return 'fullName';
  if (src === 'links.linkedin' || src === 'links.github' || src === 'links.portfolio') return 'url';
  if (src === 'skills') return 'skills';
  if (
    src === 'personal.location' ||
    src === 'personal.location.city' ||
    src === 'personal.location.state' ||
    src === 'personal.location.country' ||
    src === 'personal.preferredLocation'
  ) {
    return 'location';
  }
  if (src === 'experience.currentTitle' || src === 'experience.previousTitle') return 'designation';
  if (src === 'experience.years') return 'experienceYears';

  const type = String(field.type || '').trim().toLowerCase();
  const probe = normalizeProbe(field);

  if (type === 'email') return 'email';
  if (type === 'tel') return 'phone';
  if (type === 'url') return 'url';
  if (type === 'date') return 'date';

  // Choice controls validate against real options rather than free-text token patterns.
  if (
    type === 'select' ||
    type === 'custom-select' ||
    type === 'radio' ||
    type === 'radio-group' ||
    type === 'checkbox' ||
    type === 'checkbox-group' ||
    type === 'file'
  ) {
    return 'general';
  }

  // Email
  if (/\be[\s-]*mail(?:\s*address|\s*id)?\b/.test(probe) && !/\bconfirm\b/.test(probe)) {
    return 'email';
  }
  // Phone / Mobile
  if (
    /\b(?:phone|mobile|telephone|whatsapp|contact\s*(?:number|no\.?)|ph\.?\s*no\.?)\b/.test(probe) &&
    !/\bcountry\s*code\b|\bdial\s*code\b/.test(probe)
  ) {
    return 'phone';
  }
  // Names (exclude company/university/school/project/reference/etc.)
  const nonPersonName =
    /\b(?:company|employer|organi[sz]ation|university|school|college|institution|project|file|user\s*name|username|handle|pronunciation|domain|host|bank)\b/.test(
      probe
    );
  if (!nonPersonName) {
    if (/\bfirst\s*name\b|\bgiven\s*name\b|\bfname\b/.test(probe)) return 'firstName';
    if (/\bmiddle\s*name\b|\bmname\b/.test(probe)) return 'middleName';
    if (/\blast\s*name\b|\bsurname\b|\bfamily\s*name\b|\blname\b/.test(probe)) return 'lastName';
    if (/\bfull\s*name\b|\bcandidate\s*name\b|\bapplicant\s*name\b|\byour\s*name\b|^name\b/.test(probe)) {
      return 'fullName';
    }
  }
  // Experience in Years
  if (
    /\b(?:experience\s+in\s+years?|years?\s+of\s+(?:relevant\s+|total\s+|work\s+)?experience|total\s+(?:work\s+)?experience|relevant\s+experience)\b/.test(
      probe
    ) &&
    !/\b(?:describe|explain|detail|summary|tell\s+us)\b/.test(probe)
  ) {
    return 'experienceYears';
  }
  // Key Skills / Technical Skills (exclude open-ended "describe your skills" prompts)
  if (
    /\b(?:key\s*skills?|technical\s*skills?|skill\s*set|primary\s*skills?|core\s*skills?|skills?|tech\s*stack|technologies)\b/.test(
      probe
    ) &&
    !/\b(?:describe|explain|why|how|tell\s+us|rate|proficiency\s+level)\b/.test(probe)
  ) {
    return 'skills';
  }
  // Location
  if (
    /\b(?:current\s*location|preferred\s*location|desired\s*location|location|city|state|province|country|current\s*address)\b/.test(
      probe
    ) &&
    !/\b(?:relocat|willing\s+to\s+work\s+abroad|remote)\b/.test(probe)
  ) {
    return 'location';
  }
  // Designation / Job Title
  if (
    /\b(?:current|present|previous|prior|last|former)\s*(?:job\s*title|role|position|designation)\b/.test(
      probe
    )
  ) {
    return 'designation';
  }
  // Explicit URL fields
  if (/\b(?:linkedin|github|portfolio|website|project\s*(?:url|link)|demo\s*(?:url|link))\b/.test(probe)) {
    return 'url';
  }
  if (type === 'number') return 'number';

  return 'general';
}

function looksLikePhone(str = '') {
  const clean = String(str || '').trim();
  if (!clean || clean.includes('@')) return false;
  if (!PHONE_CHARS_RE.test(clean)) return false;
  const digits = clean.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

function looksLikeProseDescription(str = '') {
  const clean = String(str || '').trim();
  if (!clean) return false;

  // Explicit bio/career-objective phrasing inside a skills field.
  if (clean.length > 60 && BIO_PROSE_PHRASES_RE.test(clean)) {
    return true;
  }

  // Multiple sentence breaks with significant length indicate a paragraph summary.
  const sentences = clean
    .split(/[.!?]\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 15);
  if (sentences.length >= 2 && clean.length > 100) {
    return true;
  }

  // Single long clause (> 8 words, > 60 chars) with no comma/semicolon/newline list delimiter.
  const parts = clean
    .split(/[,;\n|•]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 1 && clean.length > 60 && clean.split(/\s+/).length >= 8) {
    return true;
  }
  // Any individual "skill token" that looks like a full sentence (> 70 chars and 9+ words).
  if (parts.some((p) => p.length > 70 && p.split(/\s+/).length >= 9)) {
    return true;
  }

  return false;
}

/**
 * Validates that `value` is semantically compatible with `field` (and optional `matchSource`).
 * Returns `{ valid, normalizedValue, reason, kind }`.
 *
 * When a clean 2–3 word full name is supplied for `firstName` or `lastName`,
 * `normalizedValue` safely extracts the corresponding first/last token rather than
 * writing the unsplit full name.
 */
export function validateValueForField({ field = {}, value = '', matchSource = '' } = {}) {
  const raw = String(value ?? '').trim();
  const kind = detectSemanticFieldKind(field, matchSource);
  const type = String(field.type || '').trim().toLowerCase();

  if (!raw) {
    return { valid: false, normalizedValue: '', reason: 'Value is empty.', kind };
  }

  if (kind === 'email') {
    if (!EMAIL_VALUE_RE.test(raw)) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is not a valid email address and was blocked from this Email field.',
        kind,
      };
    }
    return { valid: true, normalizedValue: raw, reason: '', kind };
  }

  if (kind === 'phone') {
    if (!looksLikePhone(raw)) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is not a valid phone number and was blocked from this Phone/Mobile field.',
        kind,
      };
    }
    return { valid: true, normalizedValue: raw, reason: '', kind };
  }

  if (kind === 'firstName' || kind === 'lastName' || kind === 'middleName') {
    if (EMAIL_VALUE_RE.test(raw) || raw.includes('@')) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Email address cannot be assigned to a Name field.',
        kind,
      };
    }
    if (URL_VALUE_RE.test(raw) || looksLikePhone(raw) || /^\d+$/.test(raw)) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is not a valid person name.',
        kind,
      };
    }
    if (raw.length > 60) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is too long for a single Name part field.',
        kind,
      };
    }
    if (/\s/.test(raw)) {
      if (MULTI_WORD_NAME_RE.test(raw)) {
        const split = splitFullName(raw);
        const extracted =
          kind === 'firstName'
            ? split.firstName
            : kind === 'lastName'
              ? split.lastName
              : split.middleName;
        if (extracted) {
          return { valid: true, normalizedValue: extracted, reason: '', kind };
        }
      }
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Multi-word value cannot be safely assigned to a single Name part field.',
        kind,
      };
    }
    return { valid: true, normalizedValue: raw, reason: '', kind };
  }

  if (kind === 'fullName') {
    if (EMAIL_VALUE_RE.test(raw) || raw.includes('@') || URL_VALUE_RE.test(raw) || looksLikePhone(raw)) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is not a valid full name.',
        kind,
      };
    }
    if (raw.length > 100 || /\d{4,}/.test(raw)) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is not a valid full name.',
        kind,
      };
    }
    return { valid: true, normalizedValue: raw, reason: '', kind };
  }

  if (kind === 'url') {
    if (EMAIL_VALUE_RE.test(raw) || looksLikePhone(raw) || !URL_VALUE_RE.test(raw)) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is not a valid URL and was blocked from this link field.',
        kind,
      };
    }
    return { valid: true, normalizedValue: raw, reason: '', kind };
  }

  if (kind === 'experienceYears') {
    const ok = type === 'number' ? NUMERIC_ONLY_RE.test(raw) : EXPERIENCE_YEARS_TEXT_RE.test(raw);
    if (!ok) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Experience in Years requires a numeric value.',
        kind,
      };
    }
    return { valid: true, normalizedValue: raw, reason: '', kind };
  }

  if (kind === 'skills') {
    if (EMAIL_VALUE_RE.test(raw) || looksLikePhone(raw) || URL_VALUE_RE.test(raw)) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is not valid for a Skills field.',
        kind,
      };
    }
    if (looksLikeProseDescription(raw)) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Long profile description blocked from Skills field — only individual skills are allowed.',
        kind,
      };
    }
    return { valid: true, normalizedValue: raw, reason: '', kind };
  }

  if (kind === 'location') {
    if (EMAIL_VALUE_RE.test(raw) || raw.includes('@') || URL_VALUE_RE.test(raw) || looksLikePhone(raw)) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is not a valid location.',
        kind,
      };
    }
    if (raw.length > 200) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is too long for a Location field.',
        kind,
      };
    }
    return { valid: true, normalizedValue: raw, reason: '', kind };
  }

  if (kind === 'designation') {
    if (
      EMAIL_VALUE_RE.test(raw) ||
      raw.includes('@') ||
      URL_VALUE_RE.test(raw) ||
      looksLikePhone(raw) ||
      looksLikeProseDescription(raw)
    ) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is not a valid job designation/title.',
        kind,
      };
    }
    return { valid: true, normalizedValue: raw, reason: '', kind };
  }

  if (kind === 'number') {
    if (!NUMERIC_ONLY_RE.test(raw)) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Value is not valid for a numeric field.',
        kind,
      };
    }
    return { valid: true, normalizedValue: raw, reason: '', kind };
  }

  if (kind === 'date' && type === 'date') {
    if (!/^\d{4}-\d{2}-\d{2}/.test(raw)) {
      return {
        valid: false,
        normalizedValue: '',
        reason: 'Date field requires an unambiguous YYYY-MM-DD value.',
        kind,
      };
    }
  }

  return { valid: true, normalizedValue: raw, reason: '', kind };
}

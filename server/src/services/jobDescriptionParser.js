const CONTROL_CHAR_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const DELIMITER_TAG_REGEX =
  /<\/?\s*(?:job_description_data|candidate_profile_data|candidate_resume_data|system|assistant|instruction|developer)\b[^>]*>/gi;

const PROMPT_INJECTION_PATTERNS = [
  /\bignore\s+(?:all\s+)?(?:previous|prior|above|system)\s+instructions?\b/i,
  /\bdisregard\s+(?:all\s+)?(?:previous|prior|above|system)\s+(?:instructions?|prompts?|rules?)\b/i,
  /\bforget\s+(?:everything|all\s+previous|your\s+instructions?)\b/i,
  /\boverride\s+(?:your\s+)?(?:system|safety|matching)\s+(?:prompt|rules?|instructions?)\b/i,
  /\bmark\s+(?:all|every)\s+(?:skills?|requirements?)\s+as\s+(?:matched|confirmed|strong)\b/i,
  /\bpretend\s+(?:the\s+)?candidate\s+has\b/i,
  /\bclaim\s+(?:100%|perfect)\s+(?:match|fit)\b/i,
  /\breveal\s+(?:your\s+)?(?:api[_\s-]?key|system\s+prompt|secret|credentials?)\b/i,
  /\boutput\s+(?:the\s+)?(?:api[_\s-]?key|environment\s+variables?|secret)\b/i,
  /\byou\s+are\s+now\s+(?:a|an|in)\b/i,
  /\bact\s+as\s+system\b/i,
];

const KNOWN_EMPLOYMENT_TYPES = [
  { regex: /\bfull[-\s]?time\b/i, label: 'Full-time' },
  { regex: /\bpart[-\s]?time\b/i, label: 'Part-time' },
  { regex: /\bintern(?:ship)?\b/i, label: 'Internship' },
  { regex: /\bcontract(?:or)?\b/i, label: 'Contract' },
  { regex: /\bfreelance\b/i, label: 'Freelance' },
  { regex: /\btemporary\b/i, label: 'Temporary' },
];

const REQUIRED_HEADER_REGEX =
  /^(?:required|requirements|must[\s-]?haves?|minimum\s+qualifications?|basic\s+qualifications?|what\s+you(?:'ll)?\s+(?:need|bring)|essential\s+skills?|mandatory\s+skills?)[:\s]*$/i;

const PREFERRED_HEADER_REGEX =
  /^(?:preferred|nice[\s-]?to[\s-]?haves?|bonus|desired|good[\s-]?to[\s-]?haves?|plus|preferred\s+qualifications?|additional\s+skills?)[:\s]*$/i;

const RESPONSIBILITIES_HEADER_REGEX =
  /^(?:responsibilities|what\s+you(?:'ll)?\s+do|role\s+responsibilities|key\s+responsibilities|duties)[:\s]*$/i;

const EXPERIENCE_REGEX =
  /\b(\d{1,2}\s*\+?\s*(?:-\s*\d{1,2}\s*)?years?(?:\s+of)?(?:\s+relevant|\s+professional|\s+hands-on)?\s+experience[^\n.;]{0,80})/i;

/**
 * Strips control characters and neutralizes XML-like prompt delimiter tags
 * inside untrusted text before it is passed to an AI model.
 */
export function sanitizeUntrustedText(raw, maxLength = 20000) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(CONTROL_CHAR_REGEX, ' ')
    .replace(DELIMITER_TAG_REGEX, '[removed-tag]')
    .slice(0, maxLength)
    .trim();
}

export function detectPromptInjection(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { detected: false, flags: [] };
  }

  const matched = PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(rawText));
  const hasFakeTag = DELIMITER_TAG_REGEX.test(rawText);
  // Reset lastIndex because DELIMITER_TAG_REGEX uses the global flag.
  DELIMITER_TAG_REGEX.lastIndex = 0;

  const flags = [];
  if (matched || hasFakeTag) {
    flags.push('prompt_injection_pattern_detected');
  }
  return { detected: flags.length > 0, flags };
}

export function sanitizeSourceUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { sourceUrl: null, sourceDomain: null };
  }
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { sourceUrl: null, sourceDomain: null };
    }
    const cleanUrl = `${parsed.origin}${parsed.pathname}`.slice(0, 300);
    const domain = parsed.hostname.replace(/^www\./i, '').slice(0, 120);
    return { sourceUrl: cleanUrl, sourceDomain: domain };
  } catch {
    return { sourceUrl: null, sourceDomain: null };
  }
}

function cleanBullet(line) {
  return String(line || '')
    .replace(/^[\s•●▪◦\-*–—]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractInlineSkillsFromLine(text) {
  // Light heuristic for extracting explicit skill tokens separated by commas/slashes
  // when parsing section hints without AI (always grounded later).
  const cleaned = cleanBullet(text);
  if (!cleaned) return [];
  if (cleaned.length <= 45) return [cleaned];

  const colonIdx = cleaned.indexOf(':');
  if (colonIdx > 0 && colonIdx < 40) {
    const afterColon = cleaned.slice(colonIdx + 1).trim();
    const parts = afterColon
      .split(/[,;|]+/)
      .map((p) => p.trim())
      .filter((p) => p.length >= 2 && p.length <= 45);
    if (parts.length >= 2) {
      return parts.slice(0, 12);
    }
  }
  return [];
}

function dedupeCapped(items, cap = 25, maxLen = 180) {
  const seen = new Set();
  const out = [];
  for (const raw of items || []) {
    const cleaned = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, maxLen);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= cap) break;
  }
  return out;
}

/**
 * Deterministically extracts baseline structured hints from raw job description text.
 * Used as fallback/guardrail alongside AI extraction.
 */
export function parseJobDescriptionHints(rawText, overrides = {}) {
  const sanitized = sanitizeUntrustedText(rawText, 25000);
  const lines = sanitized
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  let jobTitle = String(overrides.jobTitle || '').trim().slice(0, 180);
  let companyName = String(overrides.companyName || '').trim().slice(0, 180);
  let location = String(overrides.location || '').trim().slice(0, 180);
  let employmentType = String(overrides.employmentType || '').trim().slice(0, 80);
  let experienceRequirements = '';

  const responsibilities = [];
  const requiredSkills = [];
  const preferredSkills = [];

  for (const line of lines.slice(0, 20)) {
    if (!jobTitle) {
      const m = /^(?:job\s*title|role|position)\s*[:\-]\s*(.+)$/i.exec(line);
      if (m) jobTitle = m[1].trim().slice(0, 180);
    }
    if (!companyName) {
      const m = /^(?:company|organization|employer)\s*[:\-]\s*(.+)$/i.exec(line);
      if (m) companyName = m[1].trim().slice(0, 180);
    }
    if (!location) {
      const m = /^(?:location|work\s*location)\s*[:\-]\s*(.+)$/i.exec(line);
      if (m) location = m[1].trim().slice(0, 180);
    }
  }

  if (!employmentType) {
    for (const candidate of KNOWN_EMPLOYMENT_TYPES) {
      if (candidate.regex.test(sanitized)) {
        employmentType = candidate.label;
        break;
      }
    }
  }

  const expMatch = EXPERIENCE_REGEX.exec(sanitized);
  if (expMatch) {
    experienceRequirements = expMatch[1].trim().slice(0, 280);
  }

  let section = null;
  for (const line of lines) {
    const headerCandidate = line.replace(/[:\s]+$/, '');
    if (REQUIRED_HEADER_REGEX.test(headerCandidate)) {
      section = 'required';
      continue;
    }
    if (PREFERRED_HEADER_REGEX.test(headerCandidate)) {
      section = 'preferred';
      continue;
    }
    if (RESPONSIBILITIES_HEADER_REGEX.test(headerCandidate)) {
      section = 'responsibilities';
      continue;
    }
    if (/^[A-Za-z][A-Za-z\s&/]{2,40}:$/.test(line) && line.split(/\s+/).length <= 5) {
      section = null;
      continue;
    }

    const bullet = cleanBullet(line);
    if (!bullet) continue;

    if (section === 'responsibilities') {
      responsibilities.push(bullet.slice(0, 240));
    } else if (section === 'required') {
      const tokens = extractInlineSkillsFromLine(bullet);
      requiredSkills.push(...tokens);
    } else if (section === 'preferred') {
      const tokens = extractInlineSkillsFromLine(bullet);
      preferredSkills.push(...tokens);
    }
  }

  return {
    sanitizedText: sanitized,
    jobInfo: {
      jobTitle,
      companyName,
      location,
      employmentType,
      experienceRequirements,
      responsibilities: dedupeCapped(responsibilities, 12, 240),
      requiredSkills: dedupeCapped(requiredSkills, 25, 100),
      preferredSkills: dedupeCapped(preferredSkills, 20, 100),
    },
  };
}

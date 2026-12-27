const SECTION_HEADINGS = Object.freeze({
  summary: [
    'summary',
    'professional summary',
    'executive summary',
    'career summary',
    'objective',
    'career objective',
    'profile',
    'career profile',
    'work summary',
    'about',
    'about me',
  ],
  skills: [
    'skills',
    'technical skills',
    'core skills',
    'key skills',
    'core competencies',
    'technologies',
    'tech stack',
    'technical expertise',
    'core technologies',
    'tools and technologies',
    'tools & technologies',
    'programming languages',
  ],
  education: [
    'education',
    'academic background',
    'academics',
    'academic qualifications',
    'educational background',
    'qualifications',
  ],
  experience: [
    'experience',
    'work experience',
    'professional experience',
    'employment',
    'employment history',
    'work history',
    'career history',
    'internships',
    'internship experience',
    'relevant experience',
  ],
  projects: [
    'projects',
    'personal projects',
    'academic projects',
    'key projects',
    'notable projects',
    'selected projects',
    'projects & internships',
    'projects and internships',
  ],
  certifications: [
    'certifications',
    'certificates',
    'licenses & certifications',
    'licenses and certifications',
    'courses & certifications',
    'courses and certifications',
  ],
  achievements: [
    'achievements',
    'awards',
    'honors',
    'honours',
    'honors & awards',
    'honors and awards',
    'accomplishments',
    'awards & achievements',
  ],
  languages: [
    'languages',
    'spoken languages',
    'language proficiency',
    'known languages',
  ],
});

const HEADING_LOOKUP = new Map();
for (const [sectionKey, aliases] of Object.entries(SECTION_HEADINGS)) {
  for (const alias of aliases) {
    HEADING_LOOKUP.set(alias, sectionKey);
  }
}

const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}(?:[\s.-]?\d{2,4})?/;
const LINKEDIN_REGEX = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:in|pub)\/[A-Za-z0-9\-_%]+/i;
const GITHUB_REGEX = /(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9\-_.]+/i;
const URL_REGEX = /https?:\/\/[^\s,|<>()]+/gi;
const BULLET_PREFIX_REGEX = /^[\s•·▪◦‣*\-–—]+/;

function normalizeHeadingCandidate(line) {
  return line
    .trim()
    .replace(/[:\-–—|]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function detectSectionHeading(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 50 || EMAIL_REGEX.test(trimmed)) {
    return null;
  }

  const normalized = normalizeHeadingCandidate(trimmed);
  return HEADING_LOOKUP.get(normalized) || null;
}

function ensureHttps(rawUrl) {
  const cleaned = rawUrl.trim().replace(/[.,;)]+$/, '');
  if (!cleaned) {
    return '';
  }
  return /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
}

function extractPhone(text) {
  const lines = text.split('\n').slice(0, 15);
  for (const line of lines) {
    const matches = line.match(new RegExp(PHONE_REGEX.source, 'g')) || [];
    for (const candidate of matches) {
      const digitsOnly = candidate.replace(/\D/g, '');
      // Ignore short year ranges like "2020-2024" and overly long numeric strings.
      if (digitsOnly.length >= 7 && digitsOnly.length <= 15) {
        if (/^(?:19|20)\d{2}[\s.-]+(?:19|20)\d{2}$/.test(candidate.trim())) {
          continue;
        }
        return candidate.trim().slice(0, 40);
      }
    }
  }
  return '';
}

function extractLinks(text) {
  const linkedinMatch = LINKEDIN_REGEX.exec(text);
  const githubMatch = GITHUB_REGEX.exec(text);

  const linkedin = linkedinMatch ? ensureHttps(linkedinMatch[0]).slice(0, 300) : '';
  const github = githubMatch ? ensureHttps(githubMatch[0]).slice(0, 300) : '';

  let portfolio = '';
  const urls = text.match(URL_REGEX) || [];
  for (const rawUrl of urls) {
    const normalized = ensureHttps(rawUrl);
    const lower = normalized.toLowerCase();
    if (
      lower.includes('linkedin.com') ||
      lower.includes('github.com') ||
      lower.includes('mailto:')
    ) {
      continue;
    }
    portfolio = normalized.slice(0, 300);
    break;
  }

  return { linkedin, github, portfolio };
}

function extractFullName(headerLines) {
  for (const rawLine of headerLines.slice(0, 6)) {
    const line = rawLine.trim();
    if (!line || line.length < 2 || line.length > 60) {
      continue;
    }
    if (
      detectSectionHeading(line) ||
      EMAIL_REGEX.test(line) ||
      /https?:\/\/|www\.|linkedin\.com|github\.com/i.test(line) ||
      /\d{3}/.test(line) ||
      line.includes('|') ||
      line.includes('@') ||
      line.includes(':')
    ) {
      continue;
    }

    const words = line.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 5 && /^[A-Za-z][A-Za-z.'\- ]+$/.test(line)) {
      return line.slice(0, 120);
    }
  }

  return '';
}

function extractLocation(headerLines, fullName) {
  const explicitRegex = /\b(?:location|address)\s*:\s*(.+)$/i;

  for (const rawLine of headerLines.slice(0, 10)) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }

    const explicitMatch = explicitRegex.exec(line);
    if (explicitMatch) {
      return explicitMatch[1].trim().slice(0, 160);
    }

    if (line === fullName) {
      continue;
    }

    const segments = line.split(/[|•·]/).map((part) => part.trim()).filter(Boolean);
    for (const seg of segments) {
      if (
        EMAIL_REGEX.test(seg) ||
        /https?:\/\/|www\.|linkedin\.com|github\.com/i.test(seg) ||
        /\d{7,}/.test(seg.replace(/\D/g, ''))
      ) {
        continue;
      }

      // Conservative "City, State" / "City, Country" match.
      if (
        /^[A-Za-z][A-Za-z .'-]{1,40},\s*[A-Za-z][A-Za-z .'-]{1,40}(?:,\s*[A-Za-z][A-Za-z .'-]{1,40})?$/.test(
          seg
        )
      ) {
        return seg.slice(0, 160);
      }
    }
  }

  return '';
}

function dedupeStrings(items, maxItems = 60, maxLength = 80) {
  const seen = new Set();
  const result = [];

  for (const item of items) {
    const cleaned = String(item || '').trim().replace(/\s+/g, ' ');
    if (!cleaned || cleaned.length > maxLength) {
      continue;
    }
    const key = cleaned.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(cleaned);
    if (result.length >= maxItems) {
      break;
    }
  }

  return result;
}

function parseListItems(lines, maxItems = 60) {
  const tokens = [];

  for (const rawLine of lines) {
    const line = rawLine.replace(BULLET_PREFIX_REGEX, '').trim();
    if (!line) {
      continue;
    }

    // Strip category prefix such as "Languages:" or "Frameworks:".
    const colonIndex = line.indexOf(':');
    const content =
      colonIndex > 0 && colonIndex < 30 ? line.slice(colonIndex + 1).trim() : line;

    const parts = content.split(/[,;|•·]/);
    for (const part of parts) {
      const cleaned = part.trim();
      if (cleaned) {
        tokens.push(cleaned);
      }
    }
  }

  return dedupeStrings(tokens, maxItems, 80);
}

function parseEntries(lines, maxEntries = 20) {
  const entries = [];
  let buffer = [];

  const flush = () => {
    const joined = buffer.join(' ').replace(/\s+/g, ' ').trim();
    if (joined) {
      entries.push(joined.slice(0, 400));
    }
    buffer = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flush();
      continue;
    }

    if (BULLET_PREFIX_REGEX.test(trimmed)) {
      flush();
      const cleaned = trimmed.replace(BULLET_PREFIX_REGEX, '').trim();
      if (cleaned) {
        entries.push(cleaned.slice(0, 400));
      }
      continue;
    }

    buffer.push(trimmed);
  }

  flush();
  return entries.slice(0, maxEntries);
}

function computeMissingFields(parsed) {
  const missing = [];
  if (!parsed.fullName) missing.push('fullName');
  if (!parsed.email) missing.push('email');
  if (!parsed.phone) missing.push('phone');
  if (!parsed.location) missing.push('location');
  if (!parsed.links.linkedin) missing.push('linkedin');
  if (!parsed.links.github) missing.push('github');
  if (!parsed.links.portfolio) missing.push('portfolio');
  if (!parsed.summary) missing.push('summary');
  if (parsed.skills.length === 0) missing.push('skills');
  if (parsed.education.length === 0) missing.push('education');
  if (parsed.experience.length === 0) missing.push('experience');
  if (parsed.projects.length === 0) missing.push('projects');
  if (parsed.certifications.length === 0) missing.push('certifications');
  if (parsed.achievements.length === 0) missing.push('achievements');
  if (parsed.languages.length === 0) missing.push('languages');
  return missing;
}

/**
 * Deterministic, rule-based resume parser.
 * Extracts only information actually present in the text — never invents missing fields.
 */
export function parseResumeText(rawText) {
  const normalized = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
  const allLines = normalized.split('\n');

  const headerLines = [];
  const sections = {
    summary: [],
    skills: [],
    education: [],
    experience: [],
    projects: [],
    certifications: [],
    achievements: [],
    languages: [],
  };

  let activeSection = null;

  for (const line of allLines) {
    const detected = detectSectionHeading(line);
    if (detected) {
      activeSection = detected;
      continue;
    }

    if (activeSection) {
      sections[activeSection].push(line);
    } else if (line.trim()) {
      headerLines.push(line.trim());
    }
  }

  const emailMatch = EMAIL_REGEX.exec(normalized);
  const fullName = extractFullName(headerLines);
  const email = emailMatch ? emailMatch[0].trim().toLowerCase().slice(0, 254) : '';
  const phone = extractPhone(normalized);
  const location = extractLocation(headerLines, fullName);
  const links = extractLinks(normalized);

  const summary = sections.summary
    .map((line) => line.replace(BULLET_PREFIX_REGEX, '').trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .slice(0, 2500);

  const parsedData = {
    fullName,
    email,
    phone,
    location,
    links,
    summary,
    skills: parseListItems(sections.skills, 60),
    education: parseEntries(sections.education, 15),
    experience: parseEntries(sections.experience, 20),
    projects: parseEntries(sections.projects, 15),
    certifications: parseEntries(sections.certifications, 15),
    achievements: parseEntries(sections.achievements, 15),
    languages: parseListItems(sections.languages, 20),
  };

  return {
    parsedData,
    missingFields: computeMissingFields(parsedData),
  };
}

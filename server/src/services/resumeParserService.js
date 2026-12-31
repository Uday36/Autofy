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
    'certifications & achievements',
    'certifications and achievements',
    'certificates & achievements',
    'certificates and achievements',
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
  // Recognized section boundaries whose content should terminate the previous section
  // without polluting skills, certifications, or experience.
  _ignored: [
    'activities',
    'extracurricular',
    'extracurricular activities',
    'interests',
    'hobbies',
    'references',
    'declaration',
  ],
});

const HEADING_LOOKUP = new Map();
const COMPACT_HEADING_LOOKUP = new Map();
for (const [sectionKey, aliases] of Object.entries(SECTION_HEADINGS)) {
  for (const alias of aliases) {
    HEADING_LOOKUP.set(alias, sectionKey);
    COMPACT_HEADING_LOOKUP.set(alias.replace(/[^a-z0-9&]/g, ''), sectionKey);
  }
}

const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}(?:[\s.-]?\d{2,4})?/;
const LINKEDIN_REGEX = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:in|pub)\/[A-Za-z0-9\-_%]+/i;
const GITHUB_REGEX = /(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9\-_.]+/i;
const URL_REGEX = /https?:\/\/[^\s,|<>()]+/gi;
const BULLET_PREFIX_REGEX = /^[\s•·▪◦‣*\-–—]+/;
// Matches spaced-letter PDF headings like "E D U C A T I O N", "T E C H N I C A L S K I L L S",
// or "C E R T I F I C A T I O N S & A C H I E V E M E N T S" without matching normal prose.
const SPACED_LETTER_HEADING_RE = /^(?:[A-Za-z&/\-:|]\s+){3,}[A-Za-z&/\-:|]$/;

function normalizeHeadingCandidate(line) {
  return line
    .trim()
    .replace(/[:\-–—|]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function detectSectionHeading(line) {
  const trimmed = line.trim();
  if (!trimmed || EMAIL_REGEX.test(trimmed)) {
    return null;
  }

  // Handle spaced-letter headings safely (allow up to 80 chars solely for spaced-letter lines).
  const strippedTrailing = trimmed.replace(/[:\-–—|]+$/g, '').trim();
  if (strippedTrailing.length <= 80 && SPACED_LETTER_HEADING_RE.test(strippedTrailing)) {
    const compact = strippedTrailing.replace(/\s+/g, '').toLowerCase();
    return COMPACT_HEADING_LOOKUP.get(compact) || null;
  }

  if (trimmed.length > 50) {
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
      const cleaned = part.trim().replace(/\.+$/, '');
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
      activeSection = detected === '_ignored' ? null : detected;
      continue;
    }

    if (activeSection) {
      sections[activeSection].push(line);
    } else if (line.trim() && headerLines.length < 15 && Object.values(sections).every((arr) => arr.length === 0)) {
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

const MONTH_DATE_RANGE_RE =
  /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s*(?:19|20)\d{2}|(?:19|20)\d{2})\s*(?:[-–—]|\bto\b)\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s*(?:19|20)\d{2}|(?:19|20)\d{2}|Present|Current)\b/i;

const DEGREE_PATTERN_RE =
  /\b(B\.?\s?Tech|M\.?\s?Tech|B\.?\s?E\.?|M\.?\s?E\.?|B\.?\s?Sc\.?|M\.?\s?Sc\.?|BCA|MCA|BBA|MBA|Ph\.?\s?D\.?|Bachelor\s+of\s+[A-Za-z &]+|Master\s+of\s+[A-Za-z &]+|Associate\s+Degree|Diploma)\b/i;

const GRADE_PATTERN_RE =
  /\b(?:CGPA|GPA|Percentage|Grade)\s*[:\-]?\s*(\d(?:\.\d{1,2})?(?:\s*\/\s*(?:4|5|10|100))?|\d{2}(?:\.\d{1,2})?\s*%)/i;

const INSTITUTION_KEYWORD_RE =
  /\b(University|Institute|College|School|Academy|Polytechnic|IIT|NIT|IIIT|BITS|VIT)\b/i;

const ROLE_TITLE_KEYWORD_RE =
  /\b(Engineer|Developer|Intern|Internship|Trainee|Analyst|Designer|Manager|Architect|Scientist|Consultant|Lead|Associate|Specialist|Administrator|Tester|QA|SDET|SWE|SDE|Fellow|Assistant|Coordinator|Executive|Officer)\b/i;

/**
 * Conservatively parses a single education text entry into structured fields
 * without inventing missing degree, field, year, or CGPA values.
 */
export function parseEducationEntry(rawEntry = '') {
  const text = String(rawEntry || '').replace(/\s+/g, ' ').trim();
  if (!text) return null;

  let startYear = '';
  let endYear = '';
  const dateMatch = /\b((?:19|20)\d{2})\s*(?:[-–—]|\bto\b)\s*((?:19|20)\d{2}|Present|Current)\b/i.exec(text);
  if (dateMatch) {
    startYear = dateMatch[1];
    endYear = dateMatch[2];
  } else {
    const singleYear = /\b((?:19|20)\d{2})\b/.exec(text);
    if (singleYear) {
      endYear = singleYear[1];
    }
  }

  let grade = '';
  const gradeMatch = GRADE_PATTERN_RE.exec(text);
  if (gradeMatch) {
    grade = gradeMatch[1].trim();
  }

  // Split by common separators to locate institution vs degree/field accurately.
  const segments = text
    .split(/\s*(?:\||—|–|\s-\s|,)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  let degree = '';
  let field = '';
  let institution = '';

  for (const seg of segments) {
    if (!institution && INSTITUTION_KEYWORD_RE.test(seg) && !DEGREE_PATTERN_RE.test(seg)) {
      institution = seg.replace(MONTH_DATE_RANGE_RE, '').replace(GRADE_PATTERN_RE, '').trim();
      continue;
    }
    const degMatch = DEGREE_PATTERN_RE.exec(seg);
    if (degMatch && !degree) {
      degree = degMatch[1].trim();
      const remainder = seg.slice(degMatch.index + degMatch[0].length).replace(/^\s*(?:in|of|[-–—:,])\s*/i, '').trim();
      if (remainder && !/^\d{4}/.test(remainder) && !GRADE_PATTERN_RE.test(remainder) && !INSTITUTION_KEYWORD_RE.test(remainder)) {
        field = remainder.replace(/\s*\(.*$/, '').slice(0, 120).trim();
      }
      if (!institution && INSTITUTION_KEYWORD_RE.test(seg)) {
        institution = seg.replace(DEGREE_PATTERN_RE, '').replace(/^\s*(?:from|at|,|-|–|—)\s*/i, '').trim();
      }
    }
  }

  if (!degree) {
    const degMatch = DEGREE_PATTERN_RE.exec(text);
    if (degMatch) degree = degMatch[1].trim();
  }
  if (!institution) {
    institution = text.slice(0, 200);
  }

  return {
    institution: institution.slice(0, 200),
    degree: degree.slice(0, 160),
    field: field.slice(0, 160),
    startYear,
    endYear,
    grade: grade.slice(0, 40),
  };
}

/**
 * Conservatively identifies whether an experience entry is an internship.
 */
export function isInternshipEntry(rawEntry = '') {
  return /\bintern(?:ship)?\b|\bsummer\s+analyst\b|\bindustrial\s+training\b|\bco-?op\b/i.test(
    String(rawEntry || '')
  );
}

/**
 * Conservatively parses a single experience/internship entry into company, title,
 * dates, and responsibilities — leaving uncertain fields empty instead of guessing.
 */
export function parseExperienceEntry(rawEntry = '') {
  const text = String(rawEntry || '').replace(/\s+/g, ' ').trim();
  if (!text) return null;

  const isInternship = isInternshipEntry(text);
  let startDate = '';
  let endDate = '';
  let current = false;

  const dateMatch = MONTH_DATE_RANGE_RE.exec(text);
  if (dateMatch) {
    startDate = dateMatch[1].trim();
    endDate = dateMatch[2].trim();
    current = /^(?:present|current)$/i.test(endDate);
    if (current) endDate = '';
  } else {
    current = /\b(?:present|current)\b/i.test(text);
  }

  // Strip the matched date range before separating title / company / description.
  const withoutDate = dateMatch
    ? text.replace(dateMatch[0], '').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim()
    : text;

  const colonIdx = withoutDate.indexOf(':');
  let headerPart = withoutDate;
  let detailPart = '';
  if (colonIdx > 0 && colonIdx < 120) {
    headerPart = withoutDate.slice(0, colonIdx).trim();
    detailPart = withoutDate.slice(colonIdx + 1).trim();
  }

  let company = '';
  let jobTitle = '';

  const atMatch = /^(.{2,80}?)\s+(?:at|@)\s+(.{2,80})$/i.exec(headerPart);
  if (atMatch) {
    jobTitle = atMatch[1].trim();
    company = atMatch[2].replace(/[.,|;]+$/, '').trim();
  } else {
    const parts = headerPart
      .split(/\s*(?:\||—|–|\s-\s)\s*/)
      .map((p) => p.replace(/^[.,|;\s]+|[.,|;\s]+$/g, '').trim())
      .filter(Boolean);

    if (parts.length >= 2) {
      const firstLooksRole = ROLE_TITLE_KEYWORD_RE.test(parts[0]);
      const secondLooksRole = ROLE_TITLE_KEYWORD_RE.test(parts[1]);
      if (firstLooksRole && !secondLooksRole) {
        jobTitle = parts[0];
        company = parts[1];
      } else if (secondLooksRole && !firstLooksRole) {
        company = parts[0];
        jobTitle = parts[1];
      } else {
        // Ambiguous: preserve first part as title without falsely inventing company.
        jobTitle = parts[0];
        company = '';
      }
      if (!detailPart && parts.length > 2) {
        detailPart = parts.slice(2).join(' — ');
      }
    } else {
      jobTitle = headerPart.slice(0, 160);
      company = '';
    }
  }

  // Never classify project-only headers into company names.
  return {
    company: company.slice(0, 200),
    jobTitle: jobTitle.slice(0, 160),
    employmentType: isInternship ? 'Internship' : '',
    startDate: startDate.slice(0, 40),
    endDate: endDate.slice(0, 40),
    current,
    isInternship,
    responsibilities: [detailPart || text].filter(Boolean).map((s) => s.slice(0, 400)),
  };
}

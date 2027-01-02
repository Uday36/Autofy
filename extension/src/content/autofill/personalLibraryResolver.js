/**
 * Shared Field-Aware Personal Answer Library Resolver & Formatter.
 *
 * Used identically across:
 * - Fill Application
 * - Auto Apply
 * - Tailor & Apply
 *
 * Zero duplicate copies of the library. Strictly optional: if the library is
 * empty or unavailable, returns null so existing Profile / Answer Memory / AI
 * resolution proceeds uninterrupted.
 */

import { formatPhoneForElement, parsePhoneParts } from './phoneHelper.js';
import { validateValueForField } from './valueValidator.js';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'your', 'you', 'this', 'that', 'are', 'our', 'about',
  'what', 'why', 'how', 'please', 'enter', 'provide', 'share', 'write', 'select',
  'choose', 'give', 'have', 'from', 'into', 'would', 'will', 'can', 'does', 'here',
  'tell', 'describe', 'explain', 'list',
  'is', 'was', 'were', 'do', 'did', 'my', 'in', 'on', 'at', 'to', 'of', 'as', 'an', 'many',
]);

const FULL_ADDRESS_INTENT_RE =
  /\b(?:full\s+address|street\s+address|street|complete\s+address|permanent\s+address|current\s+address|mailing\s+address|residential\s+address|postal\s+address|home\s+address|address\s+line)\b/i;

const CITY_STATE_INTENT_RE =
  /\b(?:city|state|based|located|location|hometown|reside|live|region)\b/i;

const PLACEHOLDER_RE = /\[(?:JOB_TITLE|COMPANY|COMPANY_NAME|RELEVANT_SKILLS|SKILLS|PROJECT|NAME|ROLE|DATE|URL)\]/i;

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const EDUCATION_DEGREE_ALIASES = [
  'bachelor of technology',
  'b.tech',
  'b.tech.',
  'btech',
  'b tech',
  "bachelor's degree",
  'bachelors degree',
  'bachelor degree',
  'undergraduate',
];

function normalizeText(raw = '') {
  return String(raw || '')
    .toLowerCase()
    .replace(/[_/\\]+/g, ' ')
    .replace(/[^a-z0-9.+#\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text = '') {
  return new Set(
    normalizeText(text)
      .split(' ')
      .filter((t) => t.length >= 2 && !STOP_WORDS.has(t))
  );
}

export function scoreLibraryQuestionMatch(fieldLabel = '', libraryQuestion = '') {
  const fNorm = normalizeText(fieldLabel);
  const qNorm = normalizeText(libraryQuestion);
  if (!fNorm || !qNorm) return 0;
  if (fNorm === qNorm) return 1;

  const setA = tokenize(fNorm);
  const setB = tokenize(qNorm);
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const tok of setA) {
    if (setB.has(tok)) inter += 1;
  }
  if (inter === 0) return 0;

  const jaccard = inter / (setA.size + setB.size - inter);
  if (jaccard === 1) return 0.96;

  // Allow substring bonus only when all meaningful tokens of the shorter side match
  // AND there are no differing qualifier tokens (prevents "Company phone number" matching "Phone number?").
  if ((fNorm.includes(qNorm) || qNorm.includes(fNorm)) && jaccard >= 0.72) {
    const ratio = Math.min(fNorm.length, qNorm.length) / Math.max(fNorm.length, qNorm.length);
    if (ratio >= 0.55) return Math.max(0.82, ratio);
  }

  return jaccard;
}

export function containsPlaceholder(text = '') {
  return PLACEHOLDER_RE.test(String(text || ''));
}

function clampToMaxLength(text = '', maxLength = 0) {
  const clean = String(text || '').trim();
  if (!maxLength || maxLength <= 0 || clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength);
  const lastSentence = Math.max(sliced.lastIndexOf('. '), sliced.lastIndexOf('! '), sliced.lastIndexOf('? '));
  if (lastSentence >= Math.floor(maxLength * 0.55)) {
    return sliced.slice(0, lastSentence + 1).trim();
  }
  const lastSpace = sliced.lastIndexOf(' ');
  if (lastSpace >= Math.floor(maxLength * 0.6)) {
    return sliced.slice(0, lastSpace).trim();
  }
  return sliced.trim();
}

/**
 * Parses common unambiguous calendar dates into { year, month, day, monthName }.
 * Handles "20 July 2004", "30 June 2026", "2004-07-20", and "20/07/2004" (DMY default for India).
 */
export function parseCanonicalDate(raw = '') {
  const text = String(raw || '').trim();
  if (!text) return null;

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (iso) {
    const mIdx = Number(iso[2]) - 1;
    return {
      year: iso[1],
      month: iso[2],
      day: iso[3],
      monthName: MONTH_NAMES[mIdx] || '',
    };
  }

  const dmyWord = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(text);
  if (dmyWord) {
    const mIdx = MONTH_NAMES.findIndex((m) => m.toLowerCase().startsWith(dmyWord[2].toLowerCase().slice(0, 3)));
    if (mIdx >= 0) {
      return {
        year: dmyWord[3],
        month: String(mIdx + 1).padStart(2, '0'),
        day: String(dmyWord[1]).padStart(2, '0'),
        monthName: MONTH_NAMES[mIdx],
      };
    }
  }

  const dmySlash = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(text);
  if (dmySlash) {
    const a = Number(dmySlash[1]);
    const b = Number(dmySlash[2]);
    // Only interpret unambiguously: if first > 12 it must be DD/MM/YYYY; default DMY for canonical answers.
    const day = a > 12 ? dmySlash[1] : b > 12 ? dmySlash[2] : dmySlash[1];
    const month = a > 12 ? dmySlash[2] : b > 12 ? dmySlash[1] : dmySlash[2];
    const mIdx = Number(month) - 1;
    return {
      year: dmySlash[3],
      month,
      day,
      monthName: MONTH_NAMES[mIdx] || '',
    };
  }

  const yearOnly = /^(19|20)\d{2}$/.exec(text);
  if (yearOnly) {
    return { year: yearOnly[0], month: '', day: '', monthName: '' };
  }

  const monthOnlyIdx = MONTH_NAMES.findIndex((m) => {
    const lower = m.toLowerCase();
    const cand = text.toLowerCase().replace(/\.$/, '');
    return cand === lower || cand === lower.slice(0, 3) || (m === 'September' && cand === 'sept');
  });
  if (monthOnlyIdx >= 0) {
    return {
      year: '',
      month: String(monthOnlyIdx + 1).padStart(2, '0'),
      day: '',
      monthName: MONTH_NAMES[monthOnlyIdx],
    };
  }

  return null;
}

/**
 * Formats a date value specifically for the target field type, label, and placeholder.
 */
export function formatDateForField(rawDate = '', field = {}) {
  const parts = parseCanonicalDate(rawDate);
  if (!parts) return String(rawDate || '').trim();

  const probe = `${field.label || ''} ${field.name || ''} ${field.placeholder || ''}`.toLowerCase();
  if (field.type === 'date' && parts.year && parts.month && parts.day) {
    return `${parts.year}-${parts.month}-${parts.day}`;
  }
  if (/\b(?:year|passing\s*year|grad\s*year)\b/.test(probe) && !/\bdate\b/.test(probe)) {
    return parts.year;
  }
  if (/\bmonth\b/.test(probe) && !/\b(?:year|date|day)\b/.test(probe)) {
    return parts.monthName || parts.month;
  }
  if (/\bmm\s*\/\s*dd\s*\/\s*yyyy\b/.test(probe) && parts.month && parts.day) {
    return `${parts.month}/${parts.day}/${parts.year}`;
  }
  if (/\byyyy\s*-\s*mm\s*-\s*dd\b/.test(probe) && parts.month && parts.day) {
    return `${parts.year}-${parts.month}-${parts.day}`;
  }
  if (/\bdd\s*-\s*mm\s*-\s*yyyy\b/.test(probe) && parts.month && parts.day) {
    return `${parts.day}-${parts.month}-${parts.year}`;
  }
  if (/\bdd\s*\/\s*mm\s*\/\s*yyyy\b/.test(probe) && parts.month && parts.day) {
    return `${parts.day}/${parts.month}/${parts.year}`;
  }
  if (parts.day && parts.month && parts.year) {
    return `${parts.day}/${parts.month}/${parts.year}`;
  }
  return parts.year || String(rawDate || '').trim();
}

/**
 * Selects the exact phone answer format matching the target field's constraints
 * without ever duplicating a country dial code or exceeding maxLength.
 */
export function formatPhoneVariant(variants = [], field = {}) {
  const texts = variants
    .map((v) => String(v?.answerText || v || '').trim())
    .filter(Boolean);
  if (texts.length === 0) return '';

  const maxLen = Number(field.maxLength || field.maxlength || 0);
  const digitsOnly = texts.map((t) => ({ raw: t, digits: t.replace(/\D/g, '') }));
  const national10 = digitsOnly.find((x) => x.digits.length === 10);
  const compactPlus = texts.find((t) => /^\+\d+$/.test(t));
  const canonicalIntl = texts.find((t) => /^\+\d+\s+\d+$/.test(t));
  const compactDigits = digitsOnly.find((x) => /^\d{11,15}$/.test(x.raw));
  const mockEl = {
    maxLength: maxLen > 0 ? maxLen : -1,
    pattern: field.pattern || '',
    getAttribute(attr) {
      if (attr === 'maxlength') return maxLen > 0 ? String(maxLen) : null;
      if (attr === 'inputmode') return field.inputMode || '';
      if (attr === 'pattern') return field.pattern || '';
      return null;
    },
  };

  let picked = '';
  if (field.hasCountryCodeSibling) {
    picked = national10?.raw || parsePhoneParts(canonicalIntl || texts[0]).nationalDigits || '';
  } else if (maxLen === 10) {
    picked = national10?.raw || parsePhoneParts(canonicalIntl || texts[0]).nationalDigits || '';
  } else if (maxLen > 0 && maxLen < 14) {
    picked = national10?.raw || parsePhoneParts(canonicalIntl || texts[0]).nationalDigits || '';
  } else if (field.inputMode === 'numeric') {
    picked = national10?.raw || parsePhoneParts(canonicalIntl || texts[0]).nationalDigits || '';
  } else if (field.type === 'tel' && canonicalIntl && (!maxLen || canonicalIntl.length <= maxLen)) {
    picked = canonicalIntl;
  } else {
    picked = canonicalIntl || compactPlus || national10?.raw || compactDigits?.raw || texts[0];
  }

  const formatted = formatPhoneForElement(picked, mockEl, {
    hasCountryCodeSibling: Boolean(field.hasCountryCodeSibling),
  });
  if (maxLen > 0 && formatted.length > maxLen) {
    return '';
  }
  return formatted;
}

const GENDER_SYNONYM_GROUPS = [
  ['male', 'man'],
  ['female', 'woman'],
  ['non-binary', 'nonbinary', 'non binary'],
  ['prefer not to say', 'decline to answer', 'decline to self-identify'],
];

function getOptionLabels(field = {}) {
  const raw = Array.isArray(field.options) ? field.options : [];
  return raw
    .filter((opt) => !(opt && typeof opt === 'object' && opt.disabled === true))
    .map((opt) => (typeof opt === 'string' ? opt : opt?.label || opt?.text || opt?.value || ''))
    .map((s) => String(s || '').trim())
    .filter(Boolean);
}

function normalizeSynKey(val = '') {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[.,()]+/g, '')
    .replace(/\s+/g, ' ');
}

function isYesNoOptionMatch(candLower = '', optLower = '') {
  if (candLower === 'yes') return /^yes(?:[,:;\s-]|$)/i.test(optLower);
  if (candLower === 'no') return /^no(?:[,:;\s-]|$)/i.test(optLower);
  return false;
}

/**
 * Picks the exact best valid dropdown/radio option for a library answer (strictly
 * never choosing an arbitrary unrelated option or disabled option).
 */
export function matchOptionForLibraryAnswer(candidateValue = '', field = {}) {
  const options = getOptionLabels(field);
  if (options.length === 0) return candidateValue;

  const candLower = String(candidateValue || '').trim().toLowerCase();
  if (!candLower) return '';

  // 1. Exact match
  const exact = options.find((o) => o.toLowerCase() === candLower);
  if (exact) return exact;

  // 2. Gender synonym equivalence (unambiguous single hit; never matches "man" inside "woman")
  const candSyn = normalizeSynKey(candLower);
  for (const group of GENDER_SYNONYM_GROUPS) {
    if (group.includes(candSyn)) {
      const hits = options.filter((o) => group.includes(normalizeSynKey(o)));
      if (hits.length === 1) return hits[0];
    }
  }

  // 3. Strict Yes/No phrase boundary (e.g. "Yes" -> "Yes, I agree", never "Yesterday" or "None")
  if (candLower === 'yes' || candLower === 'no') {
    const ynHits = options.filter((o) => isYesNoOptionMatch(candLower, o.toLowerCase()));
    if (ynHits.length === 1) return ynHits[0];
  }

  // 4. Month name <-> abbreviation equivalence (e.g. "June" <-> "Jun", "September" <-> "Sep"/"Sept")
  const candMonthIdx = MONTH_NAMES.findIndex((m) => {
    const ml = m.toLowerCase();
    const cleaned = candLower.replace(/\.$/, '');
    return cleaned === ml || cleaned === ml.slice(0, 3) || (m === 'September' && cleaned === 'sept');
  });
  if (candMonthIdx >= 0) {
    const fullName = MONTH_NAMES[candMonthIdx].toLowerCase();
    const abbrev3 = fullName.slice(0, 3);
    const monthHit = options.find((o) => {
      const ol = o.toLowerCase().replace(/\.$/, '').trim();
      return ol === fullName || ol === abbrev3 || (fullName === 'september' && ol === 'sept');
    });
    if (monthHit) return monthHit;
  }

  // 5. Education degree equivalence (never maps specialization into degree!)
  if (EDUCATION_DEGREE_ALIASES.some((a) => candLower.includes(a))) {
    for (const alias of EDUCATION_DEGREE_ALIASES) {
      const hit = options.find((o) => o.toLowerCase() === alias || o.toLowerCase().includes(alias));
      if (hit) return hit;
    }
  }

  // 6. Whole-word / startsWith unambiguous match
  const partialHits = options.filter((o) => {
    const oLow = o.toLowerCase();
    return oLow.startsWith(`${candLower} `) || oLow.includes(`(${candLower})`);
  });
  if (partialHits.length === 1) return partialHits[0];

  return '';
}

/**
 * Matches comma/semicolon/newline-separated multi-select checkbox answers strictly
 * against real enabled options (zero weak similarity matching).
 */
export function matchMultiOptionsForCheckboxGroup(rawAnswer = '', field = {}) {
  const options = getOptionLabels(field);
  if (options.length === 0) return '';
  const parts = String(rawAnswer || '')
    .split(/[,;\n|•]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return '';
  const matched = [];
  const seen = new Set();
  for (const part of parts) {
    const hit = matchOptionForLibraryAnswer(part, { ...field, options });
    if (hit && !seen.has(hit.toLowerCase())) {
      seen.add(hit.toLowerCase());
      matched.push(hit);
    }
  }
  return matched.join(', ');
}

function buildDateOptionCandidates(rawDate = '', field = {}) {
  const candidates = [];
  const push = (val) => {
    const clean = String(val || '').trim();
    if (clean && !candidates.includes(clean)) candidates.push(clean);
  };

  push(formatDateForField(rawDate, field));
  const parts = parseCanonicalDate(rawDate);
  if (parts) {
    const probe = `${field.label || ''} ${field.name || ''} ${field.placeholder || ''}`.toLowerCase();
    const asksMonthOnly = /\bmonth\b/.test(probe) && !/\b(?:year|date|day)\b/.test(probe);
    const asksYearOnly = /\b(?:year|passing\s*year|grad\s*year)\b/.test(probe) && !/\bdate\b/.test(probe);

    if (asksYearOnly && parts.year) {
      push(parts.year);
      return candidates;
    }
    if (asksMonthOnly && parts.monthName) {
      push(parts.monthName);
      push(parts.monthName.slice(0, 3));
      if (parts.month) {
        push(parts.month);
        push(String(Number(parts.month)));
      }
      return candidates;
    }
    if (parts.monthName && !parts.day && !parts.year) {
      push(parts.monthName);
      push(parts.monthName.slice(0, 3));
      if (parts.month) {
        push(parts.month);
        push(String(Number(parts.month)));
      }
      return candidates;
    }
    if (parts.day && parts.month && parts.year) {
      push(`${parts.year}-${parts.month}-${parts.day}`);
      push(`${parts.day}/${parts.month}/${parts.year}`);
      push(`${parts.day}-${parts.month}-${parts.year}`);
      push(`${parts.month}/${parts.day}/${parts.year}`);
      push(`${Number(parts.day)} ${parts.monthName} ${parts.year}`);
      push(`${Number(parts.day)} ${parts.monthName.slice(0, 3)} ${parts.year}`);
    } else if (parts.year) {
      push(parts.year);
    }
  }
  push(rawDate);
  return candidates;
}

/**
 * Matches ONLY verified library skills present in a multi-select checkbox group.
 */
export function matchVerifiedSkillsForCheckboxGroup(skillAnswers = [], field = {}) {
  const options = getOptionLabels(field);
  if (options.length === 0) return '';

  const skillTokens = new Set();
  for (const ans of skillAnswers) {
    const parts = String(ans?.answerText || ans || '').split(/[,;|•]+/);
    for (const p of parts) {
      const clean = p.trim().toLowerCase();
      if (clean && clean.length >= 2) {
        skillTokens.add(clean);
        // Strip trailing ".js" alias safely (e.g. "React.js" <-> "React").
        if (clean.endsWith('.js')) skillTokens.add(clean.slice(0, -3));
      }
    }
  }

  const matched = [];
  for (const opt of options) {
    const optLow = opt.trim().toLowerCase();
    const base = optLow.endsWith('.js') ? optLow.slice(0, -3) : optLow;
    if (skillTokens.has(optLow) || skillTokens.has(base)) {
      matched.push(opt);
    }
  }
  return matched.join(', ');
}

/**
 * Resolves the single best formatted value from a Personal Answer Library snapshot
 * (`{ questions, answers, links }`) for a detected application field.
 *
 * Returns `{ value, confidence, source: 'personal_library', answerId, matchedQuestion, matchType, reason }`
 * or `null` when no confident approved match exists.
 */
export function resolveFieldFromPersonalLibrary({
  field,
  librarySnapshot = null,
  jobContext = {},
} = {}) {
  if (!field || !librarySnapshot) return null;
  const { questions = [], answers = [], links = [] } = librarySnapshot;
  if (!Array.isArray(questions) || !Array.isArray(answers) || !Array.isArray(links)) return null;
  if (questions.length === 0 || answers.length === 0 || links.length === 0) return null;

  const fieldLabel = String(field.label || '').trim();
  if (!fieldLabel) return null;
  const probe = `${fieldLabel} ${field.name || ''}`.toLowerCase();

  // Strict degree vs specialization guard!
  const asksSpecializationOnly =
    /\b(?:specialization|specialisation|major|branch|field\s+of\s+study|stream)\b/.test(probe) &&
    !/\bdegree\b/.test(probe);
  const asksDegreeOnly =
    /\b(?:degree|qualification|education\s+level)\b/.test(probe) &&
    !/\b(?:specialization|major|branch|field\s+of\s+study)\b/.test(probe);

  // Build lookup maps (approved & active only!).
  const approvedAnswerMap = new Map();
  for (const a of answers) {
    if (a?.id && a.active !== false && a.approved !== false && a.answerText) {
      approvedAnswerMap.set(String(a.id), a);
    }
  }
  const linksByQ = new Map();
  for (const l of links) {
    if (!l?.questionId || !l?.answerId) continue;
    if (!approvedAnswerMap.has(String(l.answerId))) continue;
    const qk = String(l.questionId);
    if (!linksByQ.has(qk)) linksByQ.set(qk, []);
    linksByQ.get(qk).push(l);
  }

  // Handle verified checkbox-group skill matching cleanly across all skills answers.
  const isOptionGroup = field.type === 'select' || field.type === 'custom-select' || field.type === 'radio-group' || field.type === 'checkbox-group';
  if (field.type === 'checkbox-group' && /\bskill|technolog|tool|language|framework|stack\b/.test(probe)) {
    const skillAnswers = Array.from(approvedAnswerMap.values()).filter((a) => a.category === 'skills' || a.answerType === 'skills');
    const selected = matchVerifiedSkillsForCheckboxGroup(skillAnswers, field);
    if (selected) {
      return {
        value: selected,
        confidence: 0.9,
        source: 'personal_library',
        matchType: 'verified_skills',
        reason: 'Selected verified skills from your Personal Answer Library.',
      };
    }
  }

  // Score project-link / portfolio routing explicitly (Part 12 confirmed live URLs).
  if (/\b(?:portfolio|personal\s+website)\b/.test(probe)) {
    const portfolioAns = Array.from(approvedAnswerMap.values()).find(
      (a) => a.key === 'portfolio_url' || a.context === 'personal_portfolio'
    );
    if (portfolioAns && !containsPlaceholder(portfolioAns.answerText)) {
      return {
        value: portfolioAns.answerText,
        confidence: 0.97,
        source: 'personal_library',
        answerId: portfolioAns.id,
        matchType: 'exact_key',
        reason: 'Matched your confirmed Personal Portfolio URL.',
      };
    }
  }

  if (/\b(?:project\s+(?:url|link)|demo\s+(?:url|link)|live\s+(?:url|link))\b/.test(probe)) {
    const ctxText = `${probe} ${jobContext.jobTitle || ''} ${jobContext.jobDescription || ''}`.toLowerCase();
    const projectUrlCandidates = [
      { test: /\bsettle\s*up\b|expense|settlement/, key: 'project_settleup_url', label: 'SettleUp' },
      { test: /\biraya\b|e-?commerce|shopping|fashion/, key: 'project_iraya_url', label: 'IRAYA' },
      { test: /\breffto\b|robotics|education/, key: 'project_reffto_url', label: 'Reffto' },
    ];
    for (const rule of projectUrlCandidates) {
      if (rule.test.test(probe)) {
        const hit = Array.from(approvedAnswerMap.values()).find((a) => a.key === rule.key);
        if (hit && !containsPlaceholder(hit.answerText)) {
          return {
            value: hit.answerText,
            confidence: 0.96,
            source: 'personal_library',
            answerId: hit.id,
            matchType: 'project_url',
            reason: `Matched confirmed ${rule.label} project URL.`,
          };
        }
      }
    }
    // General project link: choose most relevant project matching active JD context.
    for (const rule of projectUrlCandidates) {
      if (rule.test.test(ctxText)) {
        const hit = Array.from(approvedAnswerMap.values()).find((a) => a.key === rule.key);
        if (hit && !containsPlaceholder(hit.answerText)) {
          return {
            value: hit.answerText,
            confidence: 0.88,
            source: 'personal_library',
            answerId: hit.id,
            matchType: 'contextual_project_url',
            reason: `Selected ${rule.label} project URL matching this role.`,
          };
        }
      }
    }
  }

  // Score all active library questions against the detected field label.
  const scoredQuestions = [];
  for (const q of questions) {
    if (q.active === false) continue;
    const qLinks = linksByQ.get(String(q.id));
    if (!qLinks || qLinks.length === 0) continue;
    const sim = scoreLibraryQuestionMatch(fieldLabel, q.questionText);
    if (sim >= 0.72) {
      scoredQuestions.push({ question: q, similarity: sim, links: qLinks });
    }
  }
  if (scoredQuestions.length === 0) return null;
  scoredQuestions.sort((a, b) => b.similarity - a.similarity);

  const best = scoredQuestions[0];
  const candidateAnswers = best.links
    .map((l) => ({
      answer: approvedAnswerMap.get(String(l.answerId)),
      linkPriority: Number(l.priority || 5),
      contextOverride: l.contextOverride || '',
    }))
    .filter((entry) => entry.answer && !containsPlaceholder(entry.answer.answerText));

  if (candidateAnswers.length === 0) return null;

  // Guard degree vs specialization separation.
  const filteredAnswers = candidateAnswers.filter(({ answer }) => {
    if (asksSpecializationOnly && answer.context?.startsWith('degree')) return false;
    if (asksDegreeOnly && answer.context === 'specialization_only') return false;
    return true;
  });
  if (filteredAnswers.length === 0) return null;

  const roleLower = String(jobContext.jobTitle || '').toLowerCase();
  const maxLen = Number(field.maxLength || field.maxlength || 0);
  const asksFullAddress = FULL_ADDRESS_INTENT_RE.test(probe);
  const asksCityState = !asksFullAddress && CITY_STATE_INTENT_RE.test(probe);
  const hasCityStateVariant = filteredAnswers.some(
    ({ answer }) => answer.key === 'location_city_state' || answer.context === 'city_state'
  );
  const hasFullAddressVariant = filteredAnswers.some(
    ({ answer }) => answer.key === 'location_full' || answer.context === 'full_address'
  );

  // Sort ALL candidates FIRST by role fit, location intent, field compatibility,
  // link priority, and answer priority before selecting firstAns / type handlers.
  filteredAnswers.sort((a, b) => {
    const aRoleHit = roleLower && (a.answer.applicableRoles || []).some((r) => roleLower.includes(String(r).toLowerCase())) ? 1 : 0;
    const bRoleHit = roleLower && (b.answer.applicableRoles || []).some((r) => roleLower.includes(String(r).toLowerCase())) ? 1 : 0;
    if (bRoleHit !== aRoleHit) return bRoleHit - aRoleHit;

    // Location intent: choose city/state for "Where are you based?" / city-state prompts;
    // choose full_address ONLY when complete/street/current/permanent address is explicitly requested.
    if (hasCityStateVariant && hasFullAddressVariant) {
      if (asksFullAddress) {
        const aFull = a.answer.key === 'location_full' || a.answer.context === 'full_address' ? 1 : 0;
        const bFull = b.answer.key === 'location_full' || b.answer.context === 'full_address' ? 1 : 0;
        if (bFull !== aFull) return bFull - aFull;
      } else if (asksCityState) {
        const aCity = a.answer.key === 'location_city_state' || a.answer.context === 'city_state' ? 1 : 0;
        const bCity = b.answer.key === 'location_city_state' || b.answer.context === 'city_state' ? 1 : 0;
        if (bCity !== aCity) return bCity - aCity;
      }
    }

    // Field compatibility before raw priority
    if (field.type === 'tel') {
      const aPh = a.answer.answerType === 'phone' ? 1 : 0;
      const bPh = b.answer.answerType === 'phone' ? 1 : 0;
      if (bPh !== aPh) return bPh - aPh;
    } else if (field.type === 'date') {
      const aDt = a.answer.answerType === 'date' ? 1 : 0;
      const bDt = b.answer.answerType === 'date' ? 1 : 0;
      if (bDt !== aDt) return bDt - aDt;
    } else if (isOptionGroup) {
      const aSel = a.answer.answerType === 'select' ? 1 : 0;
      const bSel = b.answer.answerType === 'select' ? 1 : 0;
      if (bSel !== aSel) return bSel - aSel;
    }

    // Prefer short/skills variants for Key Skills / compact single-line inputs or tight maxLength.
    // Prevents `<textarea>` Key Skills fields (e.g. Zoho Recruit) from selecting a long bio paragraph.
    const asksSkillsList =
      /\b(?:key\s*skills?|technical\s*skills?|skill\s*set|primary\s*skills?|core\s*skills?|skills?|tech\s*stack|technologies)\b/.test(
        probe
      ) && !/\b(?:describe|explain|why|how|tell\s+us)\b/.test(probe);
    const wantShort = field.type === 'text' || asksSkillsList || (maxLen > 0 && maxLen <= 220);
    if (asksSkillsList) {
      const aSk = a.answer.answerType === 'skills' ? 2 : a.answer.answerType === 'short' ? 1 : 0;
      const bSk = b.answer.answerType === 'skills' ? 2 : b.answer.answerType === 'short' ? 1 : 0;
      if (bSk !== aSk) return bSk - aSk;
    } else if (wantShort) {
      const aShort = a.answer.answerType === 'short' ? 1 : 0;
      const bShort = b.answer.answerType === 'short' ? 1 : 0;
      if (bShort !== aShort) return bShort - aShort;
    } else if (field.type === 'textarea') {
      const aDet = a.answer.answerType === 'detailed' ? 2 : a.answer.answerType === 'medium' ? 1 : 0;
      const bDet = b.answer.answerType === 'detailed' ? 2 : b.answer.answerType === 'medium' ? 1 : 0;
      if (bDet !== aDet) return bDet - aDet;
    }

    if (b.linkPriority !== a.linkPriority) return b.linkPriority - a.linkPriority;
    return Number(b.answer.priority || 5) - Number(a.answer.priority || 5);
  });

  const firstAns = filteredAnswers[0].answer;
  if (firstAns.answerType === 'phone' || field.type === 'tel') {
    const phoneCandidates = filteredAnswers.filter((e) => e.answer.answerType === 'phone');
    const sourceVariants = phoneCandidates.length > 0 ? phoneCandidates : filteredAnswers;
    const formatted = formatPhoneVariant(sourceVariants.map((e) => e.answer), field);
    if (formatted) {
      return {
        value: formatted,
        confidence: Number(Math.min(0.96, best.similarity).toFixed(2)),
        source: 'personal_library',
        answerId: sourceVariants[0].answer.id,
        matchedQuestion: best.question.questionText,
        matchType: best.similarity === 1 ? 'exact' : 'semantic',
        reason: 'Formatted phone number from your Personal Answer Library.',
      };
    }
    if (maxLen > 0) return null;
  }

  if (firstAns.answerType === 'date' || field.type === 'date') {
    if (isOptionGroup) {
      for (const entry of filteredAnswers) {
        const candidates = buildDateOptionCandidates(entry.answer.answerText, field);
        for (const cand of candidates) {
          const matchedOpt = matchOptionForLibraryAnswer(cand, field);
          if (matchedOpt) {
            return {
              value: matchedOpt,
              confidence: Number(Math.min(0.95, best.similarity).toFixed(2)),
              source: 'personal_library',
              answerId: entry.answer.id,
              matchedQuestion: best.question.questionText,
              matchType: best.similarity === 1 ? 'exact' : 'semantic',
              reason: 'Matched date dropdown/choice option from your Personal Answer Library.',
            };
          }
        }
      }
      return null;
    }
    const formatted = formatDateForField(firstAns.answerText, field);
    if (formatted && (!maxLen || formatted.length <= maxLen)) {
      return {
        value: formatted,
        confidence: Number(Math.min(0.95, best.similarity).toFixed(2)),
        source: 'personal_library',
        answerId: firstAns.id,
        matchedQuestion: best.question.questionText,
        matchType: best.similarity === 1 ? 'exact' : 'semantic',
        reason: 'Formatted date from your Personal Answer Library.',
      };
    }
    if (maxLen > 0 && formatted.length > maxLen) return null;
  }

  if (isOptionGroup) {
    if (field.type === 'checkbox-group') {
      for (const entry of filteredAnswers) {
        const matchedMulti = matchMultiOptionsForCheckboxGroup(entry.answer.answerText, field);
        if (matchedMulti) {
          return {
            value: matchedMulti,
            confidence: Number(Math.min(0.95, best.similarity).toFixed(2)),
            source: 'personal_library',
            answerId: entry.answer.id,
            matchedQuestion: best.question.questionText,
            matchType: best.similarity === 1 ? 'exact' : 'semantic',
            reason: 'Matched checkbox options from your Personal Answer Library.',
          };
        }
      }
      return null;
    }
    for (const entry of filteredAnswers) {
      const matchedOpt = matchOptionForLibraryAnswer(entry.answer.answerText, field);
      if (matchedOpt) {
        return {
          value: matchedOpt,
          confidence: Number(Math.min(0.95, best.similarity).toFixed(2)),
          source: 'personal_library',
          answerId: entry.answer.id,
          matchedQuestion: best.question.questionText,
          matchType: best.similarity === 1 ? 'exact' : 'semantic',
          reason: 'Matched dropdown/choice option from your Personal Answer Library.',
        };
      }
    }
    return null;
  }

  // Pick the first candidate that passes strict semantic value-vs-field validation.
  // Prevents wrong types (e.g., email in Name, phone in Email, prose paragraph in Key Skills).
  for (const entry of filteredAnswers) {
    const candidate = entry.answer;
    const rawValue = clampToMaxLength(candidate.answerText, maxLen);
    if (!rawValue || containsPlaceholder(rawValue)) continue;
    const check = validateValueForField({ field, value: rawValue, matchSource: 'personal_library' });
    if (!check.valid) continue;
    return {
      value: check.normalizedValue,
      confidence: Number(Math.min(0.95, best.similarity).toFixed(2)),
      source: 'personal_library',
      answerId: candidate.id,
      matchedQuestion: best.question.questionText,
      matchType: best.similarity === 1 ? 'exact' : 'semantic',
      reason: 'Reused from your approved Personal Answer Library.',
    };
  }
  return null;
}

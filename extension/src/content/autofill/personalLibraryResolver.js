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

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'your', 'you', 'this', 'that', 'are', 'our', 'about',
  'what', 'why', 'how', 'please', 'enter', 'provide', 'share', 'write', 'select',
  'choose', 'give', 'have', 'from', 'into', 'would', 'will', 'can', 'does', 'here',
  'tell', 'describe', 'explain', 'list',
]);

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

  // Reject weak single-word overlaps that cause false positives (e.g. "company" vs "internship company").
  if (fNorm.includes(qNorm) || qNorm.includes(fNorm)) {
    const ratio = Math.min(fNorm.length, qNorm.length) / Math.max(fNorm.length, qNorm.length);
    if (ratio >= 0.55) return Math.max(0.82, ratio);
  }

  const setA = tokenize(fNorm);
  const setB = tokenize(qNorm);
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const tok of setA) {
    if (setB.has(tok)) inter += 1;
  }
  if (inter === 0) return 0;
  return inter / (setA.size + setB.size - inter);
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
 * without ever duplicating a country dial code.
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

  if (field.hasCountryCodeSibling && national10) {
    return national10.raw;
  }
  if (maxLen === 10 && national10) {
    return national10.raw;
  }
  if (maxLen > 0 && maxLen < 14 && national10) {
    return national10.raw;
  }
  if (field.inputMode === 'numeric' && national10) {
    return national10.raw;
  }
  if (field.type === 'tel' && canonicalIntl && (!maxLen || canonicalIntl.length <= maxLen)) {
    return canonicalIntl;
  }
  return canonicalIntl || compactPlus || national10?.raw || compactDigits?.raw || texts[0];
}

function getOptionLabels(field = {}) {
  const raw = Array.isArray(field.options) ? field.options : [];
  return raw
    .map((opt) => (typeof opt === 'string' ? opt : opt?.label || opt?.text || opt?.value || ''))
    .map((s) => String(s || '').trim())
    .filter(Boolean);
}

/**
 * Picks the exact best valid dropdown/radio option for a library answer (strictly
 * never choosing an arbitrary unrelated option).
 */
export function matchOptionForLibraryAnswer(candidateValue = '', field = {}) {
  const options = getOptionLabels(field);
  if (options.length === 0) return candidateValue;

  const candLower = String(candidateValue || '').trim().toLowerCase();
  if (!candLower) return '';

  // 1. Exact match
  const exact = options.find((o) => o.toLowerCase() === candLower);
  if (exact) return exact;

  // 2. Education degree equivalence (never maps specialization into degree!)
  if (EDUCATION_DEGREE_ALIASES.some((a) => candLower.includes(a))) {
    for (const alias of EDUCATION_DEGREE_ALIASES) {
      const hit = options.find((o) => o.toLowerCase() === alias || o.toLowerCase().includes(alias));
      if (hit) return hit;
    }
  }

  // 3. Whole-word / startsWith unambiguous match
  const partialHits = options.filter((o) => {
    const oLow = o.toLowerCase();
    return oLow.startsWith(`${candLower} `) || oLow.includes(`(${candLower})`);
  });
  if (partialHits.length === 1) return partialHits[0];

  return '';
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

  // Choose the best format/length variant for THIS field!
  const firstAns = filteredAnswers[0].answer;
  if (firstAns.answerType === 'phone' || field.type === 'tel') {
    const formatted = formatPhoneVariant(filteredAnswers.map((e) => e.answer), field);
    if (formatted) {
      return {
        value: formatted,
        confidence: Number(Math.min(0.96, best.similarity).toFixed(2)),
        source: 'personal_library',
        answerId: firstAns.id,
        matchedQuestion: best.question.questionText,
        matchType: best.similarity === 1 ? 'exact' : 'semantic',
        reason: 'Formatted phone number from your Personal Answer Library.',
      };
    }
  }

  if (firstAns.answerType === 'date' || field.type === 'date') {
    const formatted = formatDateForField(firstAns.answerText, field);
    if (formatted) {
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
  }

  // Sort remaining candidates by role fit, length preference, link priority, answer priority.
  filteredAnswers.sort((a, b) => {
    const aRoleHit = roleLower && (a.answer.applicableRoles || []).some((r) => roleLower.includes(String(r).toLowerCase())) ? 1 : 0;
    const bRoleHit = roleLower && (b.answer.applicableRoles || []).some((r) => roleLower.includes(String(r).toLowerCase())) ? 1 : 0;
    if (bRoleHit !== aRoleHit) return bRoleHit - aRoleHit;

    // Prefer short/medium variants for compact single-line inputs or tight maxLength.
    const wantShort = field.type === 'text' || (maxLen > 0 && maxLen <= 220);
    if (wantShort) {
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

  if (isOptionGroup) {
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

  const chosen = filteredAnswers[0].answer;
  const finalValue = clampToMaxLength(chosen.answerText, maxLen);
  if (!finalValue || containsPlaceholder(finalValue)) return null;

  return {
    value: finalValue,
    confidence: Number(Math.min(0.95, best.similarity).toFixed(2)),
    source: 'personal_library',
    answerId: chosen.id,
    matchedQuestion: best.question.questionText,
    matchType: best.similarity === 1 ? 'exact' : 'semantic',
    reason: 'Reused from your approved Personal Answer Library.',
  };
}

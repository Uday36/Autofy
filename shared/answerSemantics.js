/**
 * Shared deterministic semantic question analyzer and Answer Memory matcher.
 * Reused by both the Express backend (AnswerMemory) and the Chrome extension
 * (local saved answers + fieldMatcher) with zero duplication.
 *
 * Guarantees context separation so unrelated questions never cross-contaminate:
 * - "authorized to work in India" !== "authorized to work in United States"
 * - "work authorization" !== "visa sponsorship"
 * - "expected salary" !== "current salary"
 * - "current company" !== "previous company"
 * - "years of experience in Java" !== "years of experience in JavaScript" !== "total experience"
 */

import { ANSWER_MEMORY_CATEGORIES } from './constants.js';

const COUNTRY_RULES = [
  { key: 'india', regex: /\b(?:india|indian|in)\b/i },
  { key: 'us', regex: /\b(?:united\s*states|u\.?s\.?a?\.?|america)\b/i },
  { key: 'uk', regex: /\b(?:united\s*kingdom|u\.?k\.?|britain|england)\b/i },
  { key: 'canada', regex: /\b(?:canada|canadian)\b/i },
  { key: 'australia', regex: /\b(?:australia|australian)\b/i },
  { key: 'germany', regex: /\b(?:germany|german)\b/i },
  { key: 'singapore', regex: /\b(?:singapore)\b/i },
  { key: 'europe', regex: /\b(?:europe|european\s*union|\beu\b)\b/i },
  { key: 'uae', regex: /\b(?:uae|united\s*arab\s*emirates|dubai)\b/i },
  { key: 'ireland', regex: /\b(?:ireland|irish)\b/i },
  { key: 'netherlands', regex: /\b(?:netherlands|dutch|holland)\b/i },
];

// Ordered most-specific first so "javascript" wins over "java", "react native" over "react",
// "typescript" over "script", "node.js" over "node", "c++" / "c#" over "c".
const TECH_RULES = [
  { key: 'javascript', regex: /\bjavascript\b|\bjs\b/i },
  { key: 'typescript', regex: /\btypescript\b|\bts\b/i },
  { key: 'react_native', regex: /\breact[\s-]*native\b/i },
  { key: 'nextjs', regex: /\bnext\.?js\b/i },
  { key: 'nodejs', regex: /\bnode\.?js\b|\bnode\b/i },
  { key: 'expressjs', regex: /\bexpress\.?js\b|\bexpress\b/i },
  { key: 'springboot', regex: /\bspring[\s-]*boot\b/i },
  { key: 'react', regex: /\breact(?:\.?js)?\b/i },
  { key: 'angular', regex: /\bangular(?:\.?js)?\b/i },
  { key: 'vue', regex: /\bvue(?:\.?js)?\b/i },
  { key: 'java', regex: /\bjava\b(?!\s*script)/i },
  { key: 'python', regex: /\bpython\b/i },
  { key: 'golang', regex: /\bgolang\b|\bgo\s+(?:lang|programming|development|experience)\b/i },
  { key: 'cpp', regex: /\bc\+\+|\bcpp\b/i },
  { key: 'csharp', regex: /\bc#|\bc\s*sharp\b|\.net\b/i },
  { key: 'rust', regex: /\brust\b/i },
  { key: 'kotlin', regex: /\bkotlin\b/i },
  { key: 'swift', regex: /\bswift\b/i },
  { key: 'php', regex: /\bphp\b/i },
  { key: 'ruby', regex: /\bruby\b|\brails\b/i },
  { key: 'sql', regex: /\b(?:my)?sql\b|\bpostgres(?:ql)?\b/i },
  { key: 'mongodb', regex: /\bmongodb\b|\bmongo\b/i },
  { key: 'redis', regex: /\bredis\b/i },
  { key: 'aws', regex: /\baws\b|\bamazon\s*web\s*services\b/i },
  { key: 'gcp', regex: /\bgcp\b|\bgoogle\s*cloud\b/i },
  { key: 'azure', regex: /\bazure\b/i },
  { key: 'docker', regex: /\bdocker\b/i },
  { key: 'kubernetes', regex: /\bkubernetes\b|\bk8s\b/i },
  { key: 'graphql', regex: /\bgraphql\b/i },
];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'your', 'you', 'this', 'that', 'are', 'our', 'about',
  'what', 'why', 'how', 'please', 'enter', 'provide', 'share', 'write', 'select',
  'choose', 'give', 'have', 'from', 'into', 'would', 'will', 'can', 'does', 'here',
  'tell', 'describe', 'explain', 'more', 'most', 'role', 'job', 'position', 'any',
  'do', 'is', 'in', 'to', 'of', 'on', 'at', 'as', 'be', 'or', 'if', 'an', 'a',
  'currently', 'legally', 'valid', 'require', 'need', 'eligible', 'able', 'willing',
]);

const TOPIC_DEFINITIONS = [
  {
    topic: 'visa_sponsorship',
    category: ANSWER_MEMORY_CATEGORIES.SPONSORSHIP,
    meaning: 'visa_sponsorship_required',
    test: (t) => /\bsponsorship\b|\bvisa\s+sponsor|\brequire\s+(?:a\s+)?visa\b|\bneed\s+(?:a\s+)?visa\b/.test(t),
  },
  {
    topic: 'work_authorization',
    category: ANSWER_MEMORY_CATEGORIES.WORK_AUTHORIZATION,
    meaning: 'work_authorization_status',
    test: (t) =>
      /\bwork\s*authori[sz]ation\b|\bauthori[sz]ed\s*to\s*work\b|\bright\s*to\s*work\b|\beligible\s*to\s*work\b|\bpermitted\s*to\s*work\b/.test(t),
  },
  {
    topic: 'expected_salary',
    category: ANSWER_MEMORY_CATEGORIES.SALARY,
    meaning: 'expected_compensation',
    test: (t) => /\bexpected\s*(?:salary|ctc|compensation|pay|package|stipend)\b|\bdesired\s*(?:salary|ctc|compensation|pay|package)\b|\bsalary\s*expectation/.test(t),
  },
  {
    topic: 'current_salary',
    category: ANSWER_MEMORY_CATEGORIES.SALARY,
    meaning: 'current_compensation',
    test: (t) => /\bcurrent\s*(?:salary|ctc|compensation|pay|package|stipend)\b|\bpresent\s*(?:salary|ctc|compensation)\b/.test(t),
  },
  {
    topic: 'notice_period',
    category: ANSWER_MEMORY_CATEGORIES.AVAILABILITY,
    meaning: 'notice_period_duration',
    test: (t) => /\bnotice\s*period\b|\bhow\s+soon\s+can\s+you\s+(?:join|start)\b|\bjoining\s+(?:time|timeline|date)\b/.test(t),
  },
  {
    topic: 'availability',
    category: ANSWER_MEMORY_CATEGORIES.AVAILABILITY,
    meaning: 'start_date_availability',
    test: (t) => /\bavailable\s*to\s*start\b|\bavailability\b|\bearliest\s+start\s+date\b|\bpreferred\s+start\s+date\b/.test(t),
  },
  {
    topic: 'relocation',
    category: ANSWER_MEMORY_CATEGORIES.RELOCATION,
    meaning: 'willingness_to_relocate',
    test: (t) => /\brelocat/.test(t),
  },
  {
    topic: 'current_company',
    category: ANSWER_MEMORY_CATEGORIES.EXPERIENCE,
    meaning: 'current_employer_name',
    test: (t) => /\bcurrent\s*(?:company|employer|organi[sz]ation)\b|\bpresent\s*(?:company|employer)\b/.test(t),
  },
  {
    topic: 'previous_company',
    category: ANSWER_MEMORY_CATEGORIES.EXPERIENCE,
    meaning: 'previous_employer_name',
    test: (t) => /\b(?:previous|prior|last|former)\s*(?:company|employer|organi[sz]ation)\b/.test(t),
  },
  {
    topic: 'years_experience',
    category: ANSWER_MEMORY_CATEGORIES.EXPERIENCE,
    meaning: 'years_of_experience',
    test: (t) =>
      /\byears?\s*(?:of\s*)?(?:relevant\s*|total\s*|professional\s*|work\s*)?experience\b|\btotal\s*experience\b|\bexperience\s+in\s+years\b/.test(t),
  },
  {
    topic: 'why_hire_me',
    category: ANSWER_MEMORY_CATEGORIES.COMMON,
    meaning: 'why_should_we_hire_you',
    test: (t) => /\bwhy\s+should\s+we\s+hire\b|\bwhy\s+hire\s+you\b/.test(t),
  },
  {
    topic: 'tell_me_about_yourself',
    category: ANSWER_MEMORY_CATEGORIES.COMMON,
    meaning: 'candidate_introduction',
    test: (t) => /\btell\s+(?:me|us)\s+about\s+yourself\b|\babout\s+yourself\b/.test(t),
  },
  {
    topic: 'why_company',
    category: ANSWER_MEMORY_CATEGORIES.EMPLOYER_SPECIFIC,
    meaning: 'motivation_for_company',
    test: (t) =>
      /\bwhy\s+(?:do\s+you\s+want\s+to\s+(?:join|work)|this\s+company|interested\s+in\s+(?:our|this)\s+company)\b|\bwhat\s+excites\s+you\s+about\b/.test(t),
  },
  {
    topic: 'role_suitability',
    category: ANSWER_MEMORY_CATEGORIES.EMPLOYER_SPECIFIC,
    meaning: 'suitability_for_role',
    test: (t) =>
      /\bwhat\s+makes\s+you\s+(?:suitable|unique|stand\s+out|a\s+good\s+fit|a\s+great\s+candidate|the\s+best)\b|\bgood\s+fit\b|\bwhy\s+this\s+role\b/.test(t),
  },
  {
    topic: 'relevant_experience',
    category: ANSWER_MEMORY_CATEGORIES.EXPERIENCE,
    meaning: 'relevant_experience_summary',
    test: (t) =>
      /\brelevant\s+experience\b|\bwalk\s+(?:me|us)\s+through\s+(?:your|a)\b|\bdescribe\s+(?:your\s+)?experience\b/.test(t),
  },
  {
    topic: 'projects_contributions',
    category: ANSWER_MEMORY_CATEGORIES.EXPERIENCE,
    meaning: 'projects_and_contributions',
    test: (t) => /\bprojects?\b|\bcontributions?\b|\bdescribe\s+a\s+challenge\b/.test(t),
  },
  {
    topic: 'strengths',
    category: ANSWER_MEMORY_CATEGORIES.COMMON,
    meaning: 'key_strengths',
    test: (t) => /\bstrengths?\b|\bgreatest\s+strength\b/.test(t),
  },
  {
    topic: 'weaknesses',
    category: ANSWER_MEMORY_CATEGORIES.COMMON,
    meaning: 'areas_for_improvement',
    test: (t) => /\bweaknesses?\b|\barea\s+for\s+improvement\b/.test(t),
  },
  {
    topic: 'technical_skills',
    category: ANSWER_MEMORY_CATEGORIES.SKILLS,
    meaning: 'technical_skills_summary',
    test: (t) => /\bskills?\b|\btech\s*stack\b|\btechnologies\b|\bproficienc/.test(t),
  },
  {
    topic: 'education',
    category: ANSWER_MEMORY_CATEGORIES.EDUCATION,
    meaning: 'education_details',
    test: (t) => /\buniversity\b|\bcollege\b|\bdegree\b|\beducation\b|\bgpa\b|\bcgpa\b|\bgraduation\b/.test(t),
  },
  {
    topic: 'links',
    category: ANSWER_MEMORY_CATEGORIES.LINKS,
    meaning: 'professional_links',
    test: (t) => /\blinkedin\b|\bgithub\b|\bportfolio\b|\bwebsite\b/.test(t),
  },
];

export function normalizeQuestionText(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/\s*\*+\s*$/g, '')
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractCountryContext(text = '') {
  const cleaned = String(text || '').replace(/[_-]+/g, ' ');
  for (const rule of COUNTRY_RULES) {
    // Avoid treating English preposition "in" as India! Only match standalone "IN" when uppercase or explicit "India".
    if (rule.key === 'india') {
      if (/\bindia\b|\bindian\b/i.test(cleaned) || /\bIN\b/.test(cleaned)) {
        return 'india';
      }
      continue;
    }
    if (rule.regex.test(cleaned)) {
      return rule.key;
    }
  }
  return '';
}

export function extractTechContext(text = '') {
  const cleaned = String(text || '').replace(/[_]+/g, ' ');
  for (const rule of TECH_RULES) {
    if (rule.regex.test(cleaned)) {
      return rule.key;
    }
  }
  return '';
}

/**
 * Extracts deterministic semantic metadata for any application question.
 */
export function analyzeQuestionSemantics(questionText = '', jobContextHint = '') {
  const normalized = normalizeQuestionText(questionText).replace(/[_-]+/g, ' ');
  const combinedHint = String(jobContextHint || '').trim();

  let matched = null;
  for (const def of TOPIC_DEFINITIONS) {
    if (def.test(normalized)) {
      matched = def;
      break;
    }
  }

  const topic = matched?.topic || 'general_question';
  const category = matched?.category || ANSWER_MEMORY_CATEGORIES.COMMON;
  let meaning = matched?.meaning || 'general_application_question';

  const country = extractCountryContext(normalized);
  const tech = extractTechContext(normalized);
  let contextKey = '';

  if (topic === 'work_authorization' || topic === 'visa_sponsorship') {
    contextKey = country ? `country:${country}` : 'country:unspecified';
    meaning = `${topic}:${contextKey}`;
  } else if (topic === 'expected_salary') {
    contextKey = 'salary:expected';
  } else if (topic === 'current_salary') {
    contextKey = 'salary:current';
  } else if (topic === 'current_company') {
    contextKey = 'employer:current';
  } else if (topic === 'previous_company') {
    contextKey = 'employer:previous';
  } else if (topic === 'years_experience') {
    contextKey = tech ? `tech:${tech}` : 'exp:total';
    meaning = tech ? `years_experience:${tech}` : 'years_experience:total';
  } else if (tech) {
    contextKey = `tech:${tech}`;
  } else if (country) {
    contextKey = `country:${country}`;
  } else if (combinedHint) {
    const companyMatch = /@\s*([^,\-|]+)$/i.exec(combinedHint);
    if (companyMatch?.[1]) {
      contextKey = `company:${companyMatch[1].trim().toLowerCase().slice(0, 40)}`;
    }
  }

  return {
    normalizedTopic: topic,
    category,
    normalizedMeaning: meaning,
    contextKey,
    country,
    tech,
  };
}

export function tokenizeForMatching(text = '') {
  const normalized = String(text || '')
    .toLowerCase()
    .replace(/\bc\+\+/g, 'cpp')
    .replace(/\bc#/g, 'csharp')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return new Set(
    normalized
      .split(' ')
      .filter((word) => word.length >= 2 && !STOP_WORDS.has(word))
  );
}

/**
 * Hard semantic separation guard: returns false if two questions MUST NOT share
 * the same saved answer even if they share surface words.
 */
export function areQuestionSemanticsCompatible(qSem, mSem) {
  if (!qSem || !mSem) return false;

  // Never cross-match authorization vs sponsorship
  if (
    (qSem.normalizedTopic === 'work_authorization' && mSem.normalizedTopic === 'visa_sponsorship') ||
    (qSem.normalizedTopic === 'visa_sponsorship' && mSem.normalizedTopic === 'work_authorization')
  ) {
    return false;
  }

  // Never cross-match expected salary vs current salary
  if (
    (qSem.normalizedTopic === 'expected_salary' && mSem.normalizedTopic === 'current_salary') ||
    (qSem.normalizedTopic === 'current_salary' && mSem.normalizedTopic === 'expected_salary')
  ) {
    return false;
  }

  // Never cross-match current company vs previous company
  if (
    (qSem.normalizedTopic === 'current_company' && mSem.normalizedTopic === 'previous_company') ||
    (qSem.normalizedTopic === 'previous_company' && mSem.normalizedTopic === 'current_company')
  ) {
    return false;
  }

  // Work auth / sponsorship MUST match country context when either specifies one.
  if (
    qSem.normalizedTopic === 'work_authorization' ||
    qSem.normalizedTopic === 'visa_sponsorship' ||
    mSem.normalizedTopic === 'work_authorization' ||
    mSem.normalizedTopic === 'visa_sponsorship'
  ) {
    const qC = qSem.country || (qSem.contextKey?.startsWith('country:') && qSem.contextKey !== 'country:unspecified' ? qSem.contextKey.slice(8) : '');
    const mC = mSem.country || (mSem.contextKey?.startsWith('country:') && mSem.contextKey !== 'country:unspecified' ? mSem.contextKey.slice(8) : '');
    if (qC !== mC) {
      return false;
    }
  } else if (qSem.country && mSem.country && qSem.country !== mSem.country) {
    return false;
  }

  // Never confuse different technologies (Java vs JavaScript, React vs React Native)
  // or total experience vs technology-specific experience.
  const qTech = qSem.tech || (qSem.contextKey?.startsWith('tech:') ? qSem.contextKey.slice(5) : '');
  const mTech = mSem.tech || (mSem.contextKey?.startsWith('tech:') ? mSem.contextKey.slice(5) : '');
  if (qTech !== mTech) {
    if (qSem.normalizedTopic === 'years_experience' || mSem.normalizedTopic === 'years_experience') {
      return false;
    }
    if (qTech && mTech) {
      return false;
    }
  }

  return true;
}

/**
 * Matches a form question against saved Answer Memory items semantically while
 * respecting strict context separation.
 *
 * Returns sorted array of `{ entry, score, exact, semantics }`.
 */
export function findSemanticMemoryMatches(
  questionText = '',
  memories = [],
  { minScore = 0.72, allowTopicMatch = false, limit = 5, isBlockedFn = null } = {}
) {
  const qNorm = normalizeQuestionText(questionText);
  if (!qNorm || qNorm.length < 3) return [];
  if (typeof isBlockedFn === 'function' && isBlockedFn(questionText)) return [];

  const qSem = analyzeQuestionSemantics(questionText);
  const qTokens = tokenizeForMatching(questionText);
  const matches = [];

  for (const entry of Array.isArray(memories) ? memories : []) {
    const entryQ = entry?.questionText || '';
    const entryA = String(entry?.answerText || '').trim();
    if (!entryQ || !entryA) continue;
    if (typeof isBlockedFn === 'function' && isBlockedFn(entryQ)) continue;

    const mNorm = normalizeQuestionText(entryQ);
    if (!mNorm) continue;

    const mSem = analyzeQuestionSemantics(entryQ, entry.jobContextHint || '');
    if (entry.normalizedTopic && entry.normalizedTopic !== 'general_question' && mSem.normalizedTopic === 'general_question') {
      mSem.normalizedTopic = entry.normalizedTopic;
    }
    if (entry.contextKey && !mSem.contextKey) {
      mSem.contextKey = entry.contextKey;
    }

    if (!areQuestionSemanticsCompatible(qSem, mSem)) {
      continue;
    }

    if (mNorm === qNorm) {
      matches.push({ entry, score: 1.0, exact: true, semantics: mSem });
      continue;
    }

    // Exact semantic meaning + compatible context (e.g., "legally authorized to work in India"
    // === "valid work authorization for India")
    if (
      qSem.normalizedTopic !== 'general_question' &&
      qSem.normalizedTopic === mSem.normalizedTopic &&
      qSem.normalizedMeaning === mSem.normalizedMeaning &&
      (qSem.contextKey || '') === (mSem.contextKey || '')
    ) {
      const hasTopicOnlyRisk =
        qSem.normalizedTopic === 'projects_contributions' ||
        qSem.normalizedTopic === 'technical_skills' ||
        qSem.normalizedTopic === 'education' ||
        qSem.normalizedTopic === 'links';
      if (!hasTopicOnlyRisk) {
        matches.push({
          entry,
          score: allowTopicMatch ? 0.94 : 0.92,
          exact: false,
          semantics: mSem,
        });
        continue;
      }
    }

    const mTokens = tokenizeForMatching(entryQ);
    if (qTokens.size === 0 || mTokens.size === 0) continue;

    let overlap = 0;
    for (const token of qTokens) {
      if (mTokens.has(token)) overlap += 1;
    }
    if (overlap === 0) {
      if (
        allowTopicMatch &&
        qSem.normalizedTopic !== 'general_question' &&
        qSem.normalizedTopic === mSem.normalizedTopic
      ) {
        matches.push({ entry, score: 0.76, exact: false, semantics: mSem });
      }
      continue;
    }

    const union = qTokens.size + mTokens.size - overlap;
    const jaccard = union > 0 ? overlap / union : 0;
    const containment = overlap / Math.min(qTokens.size, mTokens.size);
    const topicBonus =
      qSem.normalizedTopic !== 'general_question' && qSem.normalizedTopic === mSem.normalizedTopic
        ? 0.12
        : 0;
    const rawScore = Math.max(
      jaccard + topicBonus,
      overlap >= 2 && containment >= 0.8 ? 0.88 : 0
    );
    const score = Math.min(0.97, Number(rawScore.toFixed(3)));

    if (score >= minScore) {
      matches.push({ entry, score, exact: false, semantics: mSem });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, limit);
}

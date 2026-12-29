import { ANSWER_STATUS, SKILL_CATEGORIES } from '../../../shared/constants.js';
import {
  analyzeQuestionSemantics,
  findSemanticMemoryMatches,
} from '../../../shared/answerSemantics.js';
import { sanitizeUntrustedText } from './jobDescriptionParser.js';

const SENSITIVE_QUESTION_REGEX = new RegExp(
  [
    '\\bsalary\\b',
    '\\bexpected\\s*(?:salary|ctc|compensation|pay)\\b',
    '\\bdesired\\s*(?:salary|ctc|compensation|pay)\\b',
    '\\bcurrent\\s*(?:salary|ctc|compensation|pay|company|employer)\\b',
    '\\bctc\\b',
    '\\bcompensation\\b',
    '\\bnotice\\s*period\\b',
    '\\bavailability\\b',
    '\\bavailable\\s*to\\s*start\\b',
    '\\bstart\\s*date\\b',
    '\\bwork\\s*authori[sz]ation\\b',
    '\\bauthori[sz]ed\\s*to\\s*work\\b',
    '\\bright\\s*to\\s*work\\b',
    '\\bsponsorship\\b',
    '\\bvisa\\b',
    '\\beligible\\s*to\\s*work\\b',
    '\\bcitizenship\\b',
    '\\bnationality\\b',
    '\\brelocat',
    '\\bdate\\s*of\\s*birth\\b',
    '\\bdob\\b',
    '\\bage\\b',
    '\\bgender\\b',
    '\\bpronouns\\b',
    '\\brace\\b',
    '\\bethnicity\\b',
    '\\bdisability\\b',
    '\\bveteran\\b',
    '\\beeo\\b',
    '\\bdemographic\\b',
    '\\bmarital\\s*status\\b',
    '\\bbackground\\s*check\\b',
    '\\bcriminal\\b',
    '\\blegal(?:ly)?\\s*(?:agree|declare|certify|bound)\\b',
    '\\bconsent\\b',
    '\\bprivacy\\s*policy\\b',
    '\\bterms\\s*(?:and|&)\\s*conditions\\b',
    '\\bhear\\s*about\\s*(?:us|this|the)\\b',
    '\\breferr(?:ed|al)\\b',
    '\\byears?\\s*of\\s*experience\\b',
    '\\btotal\\s*experience\\b',
    '\\bpassport\\b',
    '\\bssn\\b',
    '\\baadhaar\\b',
    '\\bpan\\s*(?:card|number)\\b',
  ].join('|'),
  'i'
);

const TOPIC_RULES = [
  { topic: 'why_hire_me', test: (t) => /\bwhy\s+should\s+we\s+hire\b|\bwhy\s+hire\s+you\b/.test(t) },
  { topic: 'tell_me_about_yourself', test: (t) => /\btell\s+(?:me|us)\s+about\s+yourself\b|\babout\s+yourself\b/.test(t) },
  { topic: 'why_company', test: (t) => /\bwhy\s+(?:do\s+you\s+want\s+to\s+(?:join|work)|this\s+company|interested\s+in\s+(?:our|this)\s+company)\b|\bwhat\s+excites\s+you\s+about\b/.test(t) },
  { topic: 'role_suitability', test: (t) => /\bwhat\s+makes\s+you\s+(?:suitable|unique|stand\s+out|a\s+good\s+fit|a\s+great\s+candidate|the\s+best)\b|\bgood\s+fit\b|\bwhy\s+this\s+role\b/.test(t) },
  { topic: 'relevant_experience', test: (t) => /\brelevant\s+experience\b|\bwalk\s+(?:me|us)\s+through\s+(?:your|a)\b|\bdescribe\s+(?:your\s+)?experience\b/.test(t) },
  { topic: 'projects_contributions', test: (t) => /\bprojects?\b|\bcontributions?\b|\bdescribe\s+a\s+challenge\b/.test(t) },
  { topic: 'strengths', test: (t) => /\bstrengths?\b|\bgreatest\s+strength\b/.test(t) },
  { topic: 'weaknesses', test: (t) => /\bweaknesses?\b|\barea\s+for\s+improvement\b/.test(t) },
];

const METRIC_TOKEN_REGEX =
  /(?:\$\s?\d[\d,.]*\s*[kKmMbB]?|\b\d[\d,.]*\s*(?:%|x\b|\+|ms\b|s\b|k\b|m\b|users?\b|requests?\b|clients?\b))/gi;

const LEARNING_QUALIFIER_REGEX =
  /\b(?:eager to learn|excited to learn|looking forward to learning|willing to learn|currently learning|keen to develop|not yet|no prior|gain experience|expand my skills)\b/i;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'your', 'you', 'this', 'that', 'are', 'our', 'about', 'what', 'why', 'how', 'tell', 'describe', 'explain', 'give', 'have', 'from', 'into', 'would', 'will', 'can', 'does', 'more', 'most', 'role', 'job', 'position',
]);

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractNormalizedMetrics(text) {
  const matches = String(text || '').match(METRIC_TOKEN_REGEX) || [];
  return new Set(matches.map((m) => m.toLowerCase().replace(/\s+/g, '')));
}

function tokenize(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  );
}

/**
 * Checks whether a question asks for sensitive, personal, compensation,
 * work-authorization, demographic, or legal information that Autofy must never guess.
 */
export function isSensitiveQuestion(questionText = '') {
  const cleaned = String(questionText || '').replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return false;
  return SENSITIVE_QUESTION_REGEX.test(cleaned);
}

/**
 * Deterministically classifies an open-ended question into a reusable topic key.
 */
export function classifyQuestionTopic(questionText = '') {
  const sem = analyzeQuestionSemantics(questionText);
  if (sem.normalizedTopic && sem.normalizedTopic !== 'general_question') {
    return sem.normalizedTopic;
  }
  const normalized = String(questionText || '').toLowerCase().replace(/[_-]+/g, ' ').trim();
  for (const rule of TOPIC_RULES) {
    if (rule.test(normalized)) {
      return rule.topic;
    }
  }
  return 'general_question';
}

/**
 * Builds a strictly factual candidate snapshot from MongoDB ProfessionalProfile
 * and original Resume.parsedData. Never fabricates missing entries.
 */
export function buildVerifiedCandidateSnapshot(profile = null, resumeParsedData = null) {
  const skillsSet = new Set();
  const skills = [];
  const addSkill = (raw) => {
    const cleaned = sanitizeUntrustedText(String(raw || ''), 80).trim();
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (skillsSet.has(key)) return;
    skillsSet.add(key);
    skills.push(cleaned);
  };

  for (const cat of SKILL_CATEGORIES) {
    for (const item of profile?.skills?.[cat] || []) {
      addSkill(item);
    }
  }
  for (const item of resumeParsedData?.skills || []) {
    addSkill(item);
  }

  const experience = [
    ...(profile?.experience || []).map((e) => ({
      company: e.company || '',
      jobTitle: e.jobTitle || '',
      startDate: e.startDate || '',
      endDate: e.current ? 'Present' : e.endDate || '',
      responsibilities: Array.isArray(e.responsibilities) ? e.responsibilities : [],
      source: 'profile.experience',
    })),
    ...(profile?.internships || []).map((e) => ({
      company: e.company || '',
      jobTitle: e.jobTitle || '',
      startDate: e.startDate || '',
      endDate: e.current ? 'Present' : e.endDate || '',
      responsibilities: Array.isArray(e.responsibilities) ? e.responsibilities : [],
      source: 'profile.internships',
    })),
  ];

  const resumeExperience = Array.isArray(resumeParsedData?.experience)
    ? resumeParsedData.experience.slice(0, 12)
    : [];

  const projects = (profile?.projects || []).map((p) => ({
    name: p.name || '',
    description: p.description || '',
    technologies: Array.isArray(p.technologies) ? p.technologies : [],
    source: 'profile.projects',
  }));

  const resumeProjects = Array.isArray(resumeParsedData?.projects)
    ? resumeParsedData.projects.slice(0, 12)
    : [];

  const education = (profile?.education || []).map((e) => ({
    institution: e.institution || '',
    degree: e.degree || '',
    field: e.field || '',
    startYear: e.startYear || '',
    endYear: e.endYear || '',
    grade: e.grade || '',
  }));

  const summary = sanitizeUntrustedText(
    profile?.summary || resumeParsedData?.summary || '',
    1800
  );

  const certifications = (profile?.certifications || []).map((c) =>
    [c.name, c.issuer, c.date].filter(Boolean).join(' - ')
  );
  const achievements = (profile?.achievements || []).map((a) =>
    [a.title, a.description].filter(Boolean).join(' - ')
  );

  const languages = (profile?.languages || [])
    .map((l) => [l.name, l.proficiency].filter(Boolean).join(' (' ) + (l.proficiency ? ')' : ''))
    .filter((s) => s && s !== ')');

  const email = sanitizeUntrustedText(profile?.personal?.email || resumeParsedData?.email || '', 254).trim();
  const phone = sanitizeUntrustedText(profile?.personal?.phone || resumeParsedData?.phone || '', 40).trim();
  const links = {
    linkedin: sanitizeUntrustedText(
      profile?.links?.linkedin || resumeParsedData?.links?.linkedin || resumeParsedData?.linkedin || '',
      300
    ).trim(),
    github: sanitizeUntrustedText(
      profile?.links?.github || resumeParsedData?.links?.github || resumeParsedData?.github || '',
      300
    ).trim(),
    portfolio: sanitizeUntrustedText(
      profile?.links?.portfolio ||
        profile?.links?.otherWebsite ||
        resumeParsedData?.links?.portfolio ||
        resumeParsedData?.portfolio ||
        '',
      300
    ).trim(),
  };

  const hasEvidence = Boolean(
    summary ||
      email ||
      phone ||
      links.linkedin ||
      links.github ||
      links.portfolio ||
      skills.length > 0 ||
      experience.length > 0 ||
      resumeExperience.length > 0 ||
      projects.length > 0 ||
      resumeProjects.length > 0 ||
      education.length > 0 ||
      certifications.length > 0 ||
      achievements.length > 0 ||
      languages.length > 0
  );

  const verifiedCorpus = [
    summary,
    email,
    phone,
    links.linkedin,
    links.github,
    links.portfolio,
    ...skills,
    ...experience.flatMap((e) => [e.company, e.jobTitle, ...e.responsibilities]),
    ...resumeExperience,
    ...projects.flatMap((p) => [p.name, p.description, ...p.technologies]),
    ...resumeProjects,
    ...education.flatMap((e) => [e.institution, e.degree, e.field, e.grade]),
    ...certifications,
    ...achievements,
    ...languages,
    ...(resumeParsedData?.certifications || []),
    ...(resumeParsedData?.achievements || []),
    ...(resumeParsedData?.education || []),
  ]
    .filter(Boolean)
    .join(' ');

  return {
    fullName: profile?.personal?.fullName || resumeParsedData?.fullName || '',
    email,
    phone,
    location: profile?.personal?.location || resumeParsedData?.location || '',
    links,
    summary,
    skills: skills.slice(0, 60),
    experience: experience.slice(0, 12),
    resumeExperience,
    projects: projects.slice(0, 12),
    resumeProjects,
    education: education.slice(0, 6),
    certifications: certifications.slice(0, 12),
    achievements: achievements.slice(0, 12),
    languages: languages.slice(0, 12),
    hasEvidence,
    allowedMetrics: extractNormalizedMetrics(verifiedCorpus),
  };
}

/**
 * Selects up to 3 most relevant saved AnswerMemory items for a question using
 * meaning- and context-aware matching. Never attaches sensitive items or
 * incompatible contexts (e.g., Java vs JavaScript, auth vs sponsorship, India vs US).
 */
export function findRelevantMemoryEntries(questionText = '', memoryDocs = []) {
  const semanticHits = findSemanticMemoryMatches(questionText, memoryDocs, {
    minScore: 0.45,
    allowTopicMatch: true,
    limit: 3,
    isBlockedFn: isSensitiveQuestion,
  });

  return semanticHits.map((hit) => ({
    id: String(hit.entry._id || hit.entry.id),
    questionText: hit.entry.questionText,
    normalizedTopic: hit.entry.normalizedTopic || hit.semantics?.normalizedTopic || 'general_question',
    category: hit.entry.category || hit.semantics?.category || 'common',
    contextKey: hit.entry.contextKey || hit.semantics?.contextKey || '',
    answerText: hit.entry.answerText,
    jobContextHint: hit.entry.jobContextHint || '',
    score: hit.score,
  }));
}

function extractHintCompany(jobContextHint = '') {
  const match = /@\s*([^,\-|]+)$/i.exec(String(jobContextHint || '').trim());
  return match ? match[1].trim() : '';
}

function clampTextToLimit(text, maxLength) {
  const cleaned = sanitizeUntrustedText(String(text || ''), 2500)
    .replace(/\s+/g, ' ')
    .trim();
  if (!maxLength || cleaned.length <= maxLength) {
    return cleaned;
  }
  const sliced = cleaned.slice(0, maxLength);
  const lastPeriod = sliced.lastIndexOf('.');
  if (lastPeriod >= Math.floor(maxLength * 0.6)) {
    return sliced.slice(0, lastPeriod + 1).trim();
  }
  return sliced.trim();
}

/**
 * Grounds a single AI-generated answer against verified candidate data,
 * missing JD skills, unverified metrics, and cross-job AnswerMemory contamination.
 */
export function guardApplicationAnswer({
  questionItem,
  aiAnswer = null,
  snapshot,
  jobContext = {},
  jobAnalysis = null,
  relevantMemories = [],
}) {
  const fieldId = questionItem.fieldId;
  const questionLabel = questionItem.label || '';

  if (isSensitiveQuestion(questionLabel)) {
    return {
      fieldId,
      status: ANSWER_STATUS.SENSITIVE,
      answer: '',
      confidence: 0,
      evidenceSources: [],
      missingInformation: ['Sensitive or personal question — please answer manually.'],
      warnings: [],
      usedMemoryId: null,
      memoryReevaluated: false,
      topic: classifyQuestionTopic(questionLabel),
    };
  }

  if (!snapshot?.hasEvidence) {
    return {
      fieldId,
      status: ANSWER_STATUS.NEEDS_INPUT,
      answer: '',
      confidence: 0,
      evidenceSources: [],
      missingInformation: ['Upload a resume or complete your profile so Autofy has verified facts to cite.'],
      warnings: [],
      usedMemoryId: null,
      memoryReevaluated: false,
      topic: classifyQuestionTopic(questionLabel),
    };
  }

  if (!aiAnswer || aiAnswer.status !== ANSWER_STATUS.READY || !String(aiAnswer.answer || '').trim()) {
    return {
      fieldId,
      status: ANSWER_STATUS.NEEDS_INPUT,
      answer: '',
      confidence: 0,
      evidenceSources: [],
      missingInformation: Array.isArray(aiAnswer?.missingInformation) && aiAnswer.missingInformation.length > 0
        ? aiAnswer.missingInformation.slice(0, 6).map((m) => sanitizeUntrustedText(String(m), 220))
        : ['Not enough verified information in your profile or resume to answer confidently.'],
      warnings: [],
      usedMemoryId: null,
      memoryReevaluated: false,
      topic: classifyQuestionTopic(questionLabel),
    };
  }

  const maxLen =
    questionItem.maxLength && Number.isInteger(questionItem.maxLength) && questionItem.maxLength >= 20
      ? Math.min(2500, questionItem.maxLength)
      : questionItem.fieldType === 'text'
        ? 400
        : 1800;

  let answerText = clampTextToLimit(aiAnswer.answer, maxLen);
  if (!answerText) {
    return {
      fieldId,
      status: ANSWER_STATUS.NEEDS_INPUT,
      answer: '',
      confidence: 0,
      evidenceSources: [],
      missingInformation: ['Generated answer was empty after sanitization.'],
      warnings: [],
      usedMemoryId: null,
      memoryReevaluated: false,
      topic: classifyQuestionTopic(questionLabel),
    };
  }

  // Strictly validate option-based controls against real page options so AI never hallucinates an option.
  const optionTypes = new Set(['select', 'custom-select', 'radio-group', 'checkbox-group']);
  if (optionTypes.has(questionItem.fieldType) && Array.isArray(questionItem.options) && questionItem.options.length > 0) {
    const optionMap = new Map(
      questionItem.options.map((opt) => [String(opt).trim().toLowerCase(), String(opt).trim()])
    );
    if (questionItem.fieldType === 'checkbox-group') {
      const picked = answerText
        .split(/[\n,;]+/)
        .map((part) => optionMap.get(part.trim().toLowerCase()))
        .filter(Boolean);
      if (picked.length === 0) {
        return {
          fieldId,
          status: ANSWER_STATUS.NEEDS_INPUT,
          answer: '',
          confidence: 0,
          evidenceSources: [],
          missingInformation: ['No matching option could be verified from your profile or resume.'],
          warnings: [],
          usedMemoryId: null,
          memoryReevaluated: false,
          topic: classifyQuestionTopic(questionLabel),
        };
      }
      answerText = Array.from(new Set(picked)).join(', ');
    } else {
      const matchedOpt = optionMap.get(answerText.trim().toLowerCase());
      if (!matchedOpt) {
        return {
          fieldId,
          status: ANSWER_STATUS.NEEDS_INPUT,
          answer: '',
          confidence: 0,
          evidenceSources: [],
          missingInformation: ['AI answer did not match any available option on the form.'],
          warnings: [],
          usedMemoryId: null,
          memoryReevaluated: false,
          topic: classifyQuestionTopic(questionLabel),
        };
      }
      answerText = matchedOpt;
    }
  }

  const warnings = [];
  let confidence = Math.max(0, Math.min(1, Number(aiAnswer.confidence ?? 0)));

  // 1. Check for unverified numeric metrics.
  const metrics = extractNormalizedMetrics(answerText);
  for (const metric of metrics) {
    if (!snapshot.allowedMetrics.has(metric)) {
      warnings.push(
        `Metric "${metric}" was not found in your verified profile or resume — review before filling.`
      );
      confidence = Math.min(confidence, 0.65);
    }
  }

  // 2. Check for known missing JD skills claimed without honest framing.
  const missingSkillNames = (jobAnalysis?.matching?.missingSkills || [])
    .map((item) => String(item.skill || '').trim())
    .filter((s) => s.length >= 2);
  for (const missingSkill of missingSkillNames) {
    const skillRegex = new RegExp(
      `(?:^|[\\s,/()\\-])${escapeRegex(missingSkill)}(?=$|[\\s,/()\\-.])`,
      'i'
    );
    if (skillRegex.test(answerText) && !LEARNING_QUALIFIER_REGEX.test(answerText)) {
      warnings.push(
        `Mentions "${missingSkill}", which is not evidenced in your profile/resume.`
      );
      confidence = Math.min(confidence, 0.65);
    }
  }

  // 3. Validate cited AnswerMemory & guard against stale company-name leakage.
  const memoryLookup = new Map((relevantMemories || []).map((m) => [String(m.id), m]));
  const rawMemoryId = aiAnswer.usedMemoryId ? String(aiAnswer.usedMemoryId) : null;
  const usedMemory = rawMemoryId && memoryLookup.has(rawMemoryId) ? memoryLookup.get(rawMemoryId) : null;
  const currentCompany = String(jobContext?.companyName || jobAnalysis?.jobInfo?.companyName || '').trim();

  if (usedMemory) {
    const hintCompany = extractHintCompany(usedMemory.jobContextHint);
    if (
      hintCompany &&
      hintCompany.length >= 3 &&
      (!currentCompany || hintCompany.toLowerCase() !== currentCompany.toLowerCase()) &&
      new RegExp(`\\b${escapeRegex(hintCompany)}\\b`, 'i').test(answerText)
    ) {
      warnings.push(
        `Draft still mentions "${hintCompany}" from a previous job answer. Edit it before filling.`
      );
      confidence = Math.min(confidence, 0.6);
    }
  }

  const evidenceSources = (Array.isArray(aiAnswer.evidenceSources) ? aiAnswer.evidenceSources : [])
    .map((s) => sanitizeUntrustedText(String(s || ''), 120).trim())
    .filter(Boolean)
    .slice(0, 6);

  const missingInformation = (Array.isArray(aiAnswer.missingInformation) ? aiAnswer.missingInformation : [])
    .map((m) => sanitizeUntrustedText(String(m || ''), 220).trim())
    .filter(Boolean)
    .slice(0, 6);

  // If confidence drops below 0.5 or zero evidence was cited, leave blank for manual input.
  if (confidence < 0.5 || evidenceSources.length === 0) {
    return {
      fieldId,
      status: ANSWER_STATUS.NEEDS_INPUT,
      answer: '',
      confidence: Number(confidence.toFixed(2)),
      evidenceSources,
      missingInformation: missingInformation.length > 0
        ? missingInformation
        : ['Insufficient verified evidence to generate a reliable answer.'],
      warnings,
      usedMemoryId: usedMemory ? usedMemory.id : null,
      memoryReevaluated: Boolean(usedMemory),
      topic: classifyQuestionTopic(questionLabel),
    };
  }

  return {
    fieldId,
    status: ANSWER_STATUS.READY,
    answer: answerText,
    confidence: Number(confidence.toFixed(2)),
    evidenceSources,
    missingInformation,
    warnings,
    usedMemoryId: usedMemory ? usedMemory.id : null,
    memoryReevaluated: Boolean(usedMemory),
    topic: classifyQuestionTopic(questionLabel),
  };
}

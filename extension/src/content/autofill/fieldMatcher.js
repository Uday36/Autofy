import { FIELD_CATEGORIES } from '../../../../shared/constants.js';
import {
  CONFIDENCE_THRESHOLDS,
  LEGAL_CHECKBOX_PATTERNS,
  MANUAL_ONLY_PATTERNS,
  MATCH_STATUS,
  NON_CANDIDATE_NAME_PATTERNS,
  OPEN_ENDED_QUESTION_PATTERNS,
  REPEATABLE_SECONDARY_INDEX_PATTERN,
} from './autofillConstants.js';
import { findBestSavedAnswerMatch, isBlockedFromLocalMemory } from '../../services/userAnswersStore.js';
import { resolveFieldFromPersonalLibrary, matchOptionForLibraryAnswer } from './personalLibraryResolver.js';
import { isDobOnlyField, isGenderOnlyField, isNationalityOnlyField, isPassportStatusOnlyField } from '../engine/sensitivityFilter.js';

// Regulated demographic, legal, criminal, and gov-ID attributes that remain strictly
// manual-only even when Personal Answer Library contains text.
// NOTE: Nationality and Passport Status (Yes/No ONLY — never number/expiry!) are handled
// explicitly via approved Personal Answer Library answers only.
const HARD_BLOCKED_LIBRARY_PATTERNS = new RegExp(
  [
    '\\bsex\\b',
    '\\bsexual\\s*orientation\\b',
    '\\blgbtq\\+?\\b',
    '\\btransgender\\b',
    '\\bmarital\\s*status\\b',
    '\\bcivil\\s*status\\b',
    '\\brace\\b',
    '\\bethnicity\\b',
    '\\bhispanic\\b',
    '\\blatin[oax]\\b',
    '\\bveteran\\b',
    '\\bdisability\\b',
    '\\beeo\\b',
    '\\bdemographic\\b',
    '\\bnational\\s*(?:id|identifier|insurance|number)\\b',
    '\\btax\\s*(?:id|identification|number)\\b',
    '\\btin\\b',
    '\\bein\\b',
    '\\bsin\\b',
    '\\bsocial\\s*insurance\\b',
    '\\bssn\\b',
    '\\baadhaar\\b',
    '\\bpan\\s*(?:card|number|no|id)\\b',
    '\\bpassport\\s*(?:number|no\\.?|id|expir(?:y|ation)|issue|copy|scan|file|upload)\\b',
    '\\bbvn\\b',
    '\\bnin\\b',
    '\\bcriminal\\b',
    '\\bfelony\\b',
    '\\bmisdemeanor\\b',
    '\\bconviction\\b',
    '\\barrest\\s*(?:history|record)\\b',
  ].join('|'),
  'i'
);

const SKILL_ALIAS_GROUPS = [
  ['javascript', 'js', 'ecmascript'],
  ['typescript', 'ts'],
  ['react.js', 'reactjs', 'react'],
  ['next.js', 'nextjs'],
  ['node.js', 'nodejs', 'node'],
  ['express.js', 'expressjs', 'express'],
  ['tailwind css', 'tailwindcss', 'tailwind'],
  ['restful api development', 'rest api', 'rest apis', 'restful api', 'restful apis', 'api development'],
  ['jwt authentication', 'jwt', 'json web token'],
  ['data structures and algorithms', 'dsa', 'data structures'],
  ['spring boot', 'springboot'],
  ['react native', 'reactnative'],
  ['socket.io', 'socketio'],
  ['mongodb', 'mongo'],
  ['mysql', 'my sql'],
  ['sql', 'structured query language'],
  ['responsive web design', 'responsive design'],
  ['reusable components', 'component architecture'],
  ['crud operations', 'crud'],
  ['agile workflows', 'agile', 'scrum'],
];

function skillMatchesJobDescription(skill, jdLower) {
  const sLow = String(skill || '').trim().toLowerCase();
  if (!sLow || !jdLower) return false;
  const candidates = new Set([sLow]);
  for (const group of SKILL_ALIAS_GROUPS) {
    if (group.includes(sLow)) {
      for (const alias of group) candidates.add(alias);
    }
  }
  for (const cand of candidates) {
    const escaped = cand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Require non-dot prefix so ".js" inside "Node.js"/"React.js" never falsely matches "JavaScript".
    const re = new RegExp(`(?:^|[^a-z0-9.])${escaped}(?:$|[^a-z0-9])`, 'i');
    if (re.test(jdLower)) return true;
  }
  return false;
}

/**
 * Prioritizes verified skills matching the active Job Description first, followed
 * by other relevant verified skills. NEVER invents unverified JD skills.
 */
export function prioritizeSkillsForJobDescription({
  verifiedSkills = [],
  jobDescription = '',
  maxCount = 25,
} = {}) {
  const unique = [];
  const seen = new Set();
  for (const raw of verifiedSkills) {
    const clean = String(raw || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(clean);
  }
  if (unique.length === 0) return '';

  const jdLower = String(jobDescription || '').trim().toLowerCase();
  if (!jdLower) {
    return unique.slice(0, maxCount).join(', ');
  }

  const jdMatched = [];
  const rest = [];
  for (const skill of unique) {
    if (skillMatchesJobDescription(skill, jdLower)) {
      jdMatched.push(skill);
    } else {
      rest.push(skill);
    }
  }
  return [...jdMatched, ...rest].slice(0, maxCount).join(', ');
}
import { buildProfileValueMap } from './valueResolver.js';
import { arePhoneValuesEquivalent, formatPhoneForElement } from './phoneHelper.js';
import { validateValueForField } from './valueValidator.js';

const SENSITIVE_AUTOCOMPLETE_PATTERN = /^(?:bday|sex|cc-|one-time-code|current-password|new-password)/i;

const WEAK_GENERIC_LABEL_PATTERN = /^(?:unlabeled\s*field|field|input|value|answer|other|details?|info|information|text|response|notes?)$/i;

const AUTOCOMPLETE_SOURCE_MAP = Object.freeze({
  'given-name': { source: 'personal.firstName', confidence: 0.96, getValue: (v) => v.firstName },
  'additional-name': { source: 'personal.middleName', confidence: 0.94, getValue: (v) => v.middleName },
  'family-name': { source: 'personal.lastName', confidence: 0.96, getValue: (v) => v.lastName },
  name: { source: 'personal.fullName', confidence: 0.95, getValue: (v) => v.fullName },
  email: { source: 'personal.email', confidence: 0.98, getValue: (v) => v.email },
  tel: { source: 'personal.phone', confidence: 0.96, getValue: (v) => v.phone },
  'tel-national': { source: 'personal.phone', confidence: 0.95, getValue: (v) => v.phone },
  'address-level2': { source: 'personal.location.city', confidence: 0.9, getValue: (v) => v.city },
  'address-level1': { source: 'personal.location.state', confidence: 0.88, getValue: (v) => v.state },
  'country-name': { source: 'personal.location.country', confidence: 0.9, getValue: (v) => v.country },
  'street-address': { source: 'personal.location', confidence: 0.88, getValue: (v) => v.location },
});

function lookupAutocompleteRule(autocomplete = '') {
  const token = String(autocomplete || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .pop();
  if (!token) return null;
  if (SENSITIVE_AUTOCOMPLETE_PATTERN.test(token)) {
    return { sensitive: true, token };
  }
  return AUTOCOMPLETE_SOURCE_MAP[token] || null;
}

function normalizeProbe(field) {
  return [field.label, field.name, field.id]
    .filter(Boolean)
    .join(' ')
    .replace(/[_-]+/g, ' ')
    .toLowerCase();
}

const THIRD_PARTY_CONTACT_PATTERNS =
  /\b(?:reference|referee|emergency|manager|supervisor|mentor|parent|father|mother|guardian|spouse|partner|referrer|referral|recruiter|hr\s+contact|hiring\s+manager|employer|company|organization|organisation|school|university|college|institution|witness|contact\s*person)\b/i;

function isCandidateNameProbe(probe) {
  return !NON_CANDIDATE_NAME_PATTERNS.test(probe);
}

function isCandidateContactProbe(probe) {
  return !THIRD_PARTY_CONTACT_PATTERNS.test(probe);
}

/**
 * Returns true when a detected field requests a cover letter upload or text entry.
 */
export function isCoverLetterField(field) {
  if (!field) return false;
  if (field.category === FIELD_CATEGORIES.COVER_LETTER) return true;
  const probe = normalizeProbe(field);
  return /\bcover[\s_-]*letter\b|\bmotivation\s*letter\b/.test(probe);
}

function isPrimaryRepeatableProbe(probe, sectionHeading = '') {
  const combined = sectionHeading ? `${probe} ${sectionHeading}` : probe;
  return !REPEATABLE_SECONDARY_INDEX_PATTERN.test(combined);
}

const MATCH_RULES = [
  {
    source: 'personal.firstName',
    confidence: 0.94,
    test: (probe) =>
      isCandidateNameProbe(probe) &&
      /\bfirst\s*name\b|\bgiven\s*name\b|\bfname\b/.test(probe),
    getValue: (v) => v.firstName,
  },
  {
    source: 'personal.middleName',
    confidence: 0.92,
    test: (probe) =>
      isCandidateNameProbe(probe) &&
      /\bmiddle\s*name\b|\bmname\b/.test(probe),
    getValue: (v) => v.middleName,
  },
  {
    source: 'personal.lastName',
    confidence: 0.94,
    test: (probe) =>
      isCandidateNameProbe(probe) &&
      /\blast\s*name\b|\bsurname\b|\bfamily\s*name\b|\blname\b/.test(probe),
    getValue: (v) => v.lastName,
  },
  {
    source: 'personal.fullName',
    confidence: 0.93,
    test: (probe) =>
      isCandidateNameProbe(probe) &&
      !/\b(?:pronunciation|pronounce|phonetic|nickname|alias|maiden|meaning|origin|how\s+do\s+you\s+pronounce)\b/.test(
        probe
      ) &&
      /\bfull\s*name\b|\byour\s*name\b|\bcandidate\s*name\b|\bapplicant\s*name\b|^name\b|\bid\s*name\b/.test(
        probe
      ),
    getValue: (v) => v.fullName,
  },
  {
    source: 'personal.email',
    confidence: 0.96,
    test: (probe, field) =>
      isCandidateContactProbe(probe) &&
      (field.type === 'email' || /\be\s*mail\b|\bemail\s*address\b/.test(probe)),
    getValue: (v) => v.email,
  },
  {
    source: 'personal.phone',
    confidence: 0.95,
    test: (probe, field) =>
      isCandidateContactProbe(probe) &&
      (field.type === 'tel' ||
        /\bphone\b|\bmobile\b|\btelephone\b|\bwhatsapp\b|\bcontact\s*(?:number|no\.?)\b|\bphone\s*(?:number|no\.?)\b|\bmobile\s*(?:number|no\.?)\b|\bph\.?\s*no\.?\b/.test(
          probe
        )),
    getValue: (v) => v.phone,
  },
  {
    source: 'links.linkedin',
    confidence: 0.96,
    test: (probe) =>
      isCandidateContactProbe(probe) &&
      /\blinkedin\b/.test(probe) &&
      !/\b(?:username|handle)\b/.test(probe),
    getValue: (v) => v.linkedin,
  },
  {
    source: 'links.github',
    confidence: 0.96,
    test: (probe) =>
      isCandidateContactProbe(probe) &&
      (/\bgithub\b|\bcode\s*repository\b|\bgit\s*repo/.test(probe)) &&
      !/\b(?:username|handle)\b/.test(probe),
    getValue: (v) => v.github,
  },
  {
    source: 'links.portfolio',
    confidence: 0.88,
    test: (probe) =>
      isCandidateContactProbe(probe) &&
      /\bportfolio\b|\bpersonal\s*website\b|\bwebsite\b/.test(probe),
    getValue: (v) => v.portfolio,
  },
  {
    source: 'personal.location.city',
    confidence: 0.86,
    test: (probe) => isCandidateContactProbe(probe) && /\bcity\b/.test(probe),
    getValue: (v) => v.city,
  },
  {
    source: 'personal.location.state',
    confidence: 0.82,
    test: (probe) =>
      isCandidateContactProbe(probe) &&
      /\bstate\b|\bprovince\b/.test(probe) &&
      !/\bstatement\b/.test(probe),
    getValue: (v) => v.state,
  },
  {
    source: 'personal.location.country',
    confidence: 0.84,
    test: (probe) => isCandidateContactProbe(probe) && /\bcountry\b/.test(probe),
    getValue: (v) => v.country,
  },
  {
    source: 'personal.location',
    confidence: 0.86,
    test: (probe) =>
      isCandidateContactProbe(probe) &&
      !/\b(?:preferred|desired)\s*location\b/.test(probe) &&
      /\blocation\b|\bcurrent\s*address\b|\baddress\b/.test(probe),
    getValue: (v) => v.location,
  },
  {
    source: 'personal.headline',
    confidence: 0.88,
    test: (probe, field) =>
      isCandidateContactProbe(probe) &&
      (field.type === 'text' || field.type === 'textarea') &&
      /\b(?:professional\s*)?headline\b|\bprofile\s*title\b/.test(probe),
    getValue: (v) => v.headline,
  },
  {
    source: 'summary',
    confidence: 0.8,
    test: (probe, field) =>
      isCandidateContactProbe(probe) &&
      field.type === 'textarea' &&
      !OPEN_ENDED_QUESTION_PATTERNS.test(probe) &&
      /\bsummary\b|\bprofessional\s*summary\b|\bobjective\b|\bbio\b/.test(probe),
    getValue: (v) => v.summary,
  },
  {
    source: 'skills',
    confidence: 0.82,
    test: (probe, field) =>
      isCandidateContactProbe(probe) &&
      (field.type === 'text' || field.type === 'textarea') &&
      /\bskills?\b|\btech\s*stack\b|\btechnologies\b/.test(probe),
    getValue: (v) => v.skillsText,
  },
  {
    source: 'education.institution',
    confidence: 0.86,
    test: (probe, field) =>
      isPrimaryRepeatableProbe(probe, field?.sectionHeading) &&
      field.type !== 'url' &&
      field.type !== 'email' &&
      field.type !== 'tel' &&
      !/\b(?:website|url|link|email|phone|contact|address|city|state|province|country|location|zip|postal)\b/.test(probe) &&
      /\buniversity\b|\bcollege\b|\bschool\b|\binstitution\b|\binstitute\b/.test(probe),
    getValue: (v) => v.educationInstitution,
  },
  {
    source: 'education.degree',
    confidence: 0.86,
    test: (probe, field) =>
      isPrimaryRepeatableProbe(probe, field?.sectionHeading) &&
      !/\b(?:pg|p\.g\.|post\s*grad(?:uate|uation)?|masters?)\b/.test(probe) &&
      /\bdegree\b|\bhighest\s*qualification\b|\bqualification\b|\bug\b|\bunder\s*grad(?:uate|uation)?\b/.test(probe),
    getValue: (v) => v.educationDegree,
  },
  {
    source: 'education.field',
    confidence: 0.86,
    test: (probe, field) =>
      isPrimaryRepeatableProbe(probe, field?.sectionHeading) &&
      /\bfield\s*of\s*study\b|\bmajor\b|\bdiscipline\b|\bbranch\b|\bspecialization\b|\bstream\b|\bcourse\b|\bdepartment\b/.test(probe),
    getValue: (v) => v.educationField,
  },
  {
    source: 'education.grade',
    confidence: 0.78,
    test: (probe, field) =>
      isPrimaryRepeatableProbe(probe, field?.sectionHeading) &&
      /\bgpa\b|\bcgpa\b|\bgrade\b|\b(?:academic|college|degree|graduation|aggregate)\s*percentage\b/.test(probe),
    getValue: (v) => v.educationGrade,
  },
  {
    source: 'education.startYear',
    confidence: 0.86,
    test: (probe, field) =>
      isPrimaryRepeatableProbe(probe, field?.sectionHeading) &&
      (field.type === 'text' || field.type === 'number' || field.type === 'select' || field.type === 'custom-select') &&
      (field?.sectionKind === 'education' || /\beducation|school|university|college|academic\b/i.test(`${probe} ${field?.sectionHeading || ''}`)) &&
      /\bstart\s*year\b|\byear\s*of\s*joining\b|\badmission\s*year\b/.test(probe),
    getValue: (v) => v.educationStartYear,
  },
  {
    source: 'education.endYear',
    confidence: 0.86,
    test: (probe, field) =>
      isPrimaryRepeatableProbe(probe, field?.sectionHeading) &&
      (field.type === 'text' || field.type === 'number' || field.type === 'select' || field.type === 'custom-select' || field.type === 'radio-group') &&
      /\bgraduation\s*year\b|\byear\s*of\s*(?:passing|graduation|completion)\b|\bpassing\s*year\b|\bexpected\s*graduation\b|\bend\s*year\b|\bbatch\b/.test(probe),
    getValue: (v) => v.educationEndYear,
  },
  {
    source: 'experience.currentCompany',
    confidence: 0.9,
    test: (probe, field) =>
      (field.type === 'text' || field.type === 'textarea') &&
      /\b(?:current|present)\s*(?:company|employer|organi[sz]ation)\b/.test(probe),
    getValue: (v) => v.currentCompany,
  },
  {
    source: 'experience.previousCompany',
    confidence: 0.88,
    test: (probe, field) =>
      (field.type === 'text' || field.type === 'textarea') &&
      /\b(?:previous|prior|last|former)\s*(?:company|employer|organi[sz]ation)\b/.test(probe),
    getValue: (v) => v.previousCompany,
  },
  {
    source: 'experience.currentTitle',
    confidence: 0.88,
    test: (probe, field) =>
      (field.type === 'text' || field.type === 'textarea') &&
      /\b(?:current|present)\s*(?:job\s*title|role|position|designation)\b/.test(probe),
    getValue: (v) => v.currentTitle,
  },
  {
    source: 'education',
    confidence: 0.72,
    test: (probe, field) =>
      field.type === 'textarea' && /\beducation\b/.test(probe),
    getValue: (v) => v.educationAll,
  },
  {
    source: 'internships.company',
    confidence: 0.74,
    test: (probe, field) =>
      isPrimaryRepeatableProbe(probe, field?.sectionHeading) && /\binternship\s*company\b/.test(probe),
    getValue: (v) => v.internshipCompany,
  },
  {
    source: 'experience',
    confidence: 0.7,
    test: (probe, field) =>
      isCandidateContactProbe(probe) &&
      field.type === 'textarea' &&
      /\bwork\s*experience\b|\bexperience\s*summary\b/.test(probe),
    getValue: (v) => v.experienceAll,
  },
  {
    source: 'projects',
    confidence: 0.72,
    test: (probe, field) =>
      isCandidateContactProbe(probe) &&
      field.type === 'textarea' &&
      /\bprojects?\b/.test(probe),
    getValue: (v) => v.projectsAll,
  },
  {
    source: 'certifications',
    confidence: 0.72,
    test: (probe, field) => field.type === 'textarea' && /\bcertificat(?:e|ion|ions)\b/.test(probe),
    getValue: (v) => v.certificationsAll,
  },
  {
    source: 'achievements',
    confidence: 0.72,
    test: (probe, field) => field.type === 'textarea' && /\bachievements?\b|\bawards?\b/.test(probe),
    getValue: (v) => v.achievementsAll,
  },
  {
    source: 'languages',
    confidence: 0.78,
    test: (probe, field) =>
      (field.type === 'text' || field.type === 'textarea') && /\blanguages?\b/.test(probe),
    getValue: (v) => v.languagesText,
  },
];

function optionListMatchesValue(options = [], candidateValue = '') {
  if (!Array.isArray(options) || options.length === 0) return true;
  const targets = String(candidateValue || '')
    .split(/[\n,;]+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (targets.length === 0) return false;
  return targets.some((target) =>
    options.some((opt) => {
      const lbl = String(opt?.label || '').trim().toLowerCase();
      const val = String(opt?.value || '').trim().toLowerCase();
      return lbl === target || val === target;
    })
  );
}

/**
 * Matches detected fields to the authenticated user's real saved profile and
 * reusable Answer Memory (backend + local). Strictly blocks sensitive,
 * demographic, legal, and ambiguous employment questions from AI guessing.
 */
export function buildAutofillPlan({
  fields = [],
  profile = null,
  answerMemories = [],
  personalLibrary = null,
  jobContext = {},
  hasUploadedResume = false,
  deferRepeatableSections = false,
}) {
  const valueMap = buildProfileValueMap(profile);
  const items = [];

  const trySavedMemoryMatch = (field, probe) => {
    if (!Array.isArray(answerMemories) || answerMemories.length === 0) return null;
    if (isBlockedFromLocalMemory(field.label || probe)) return null;
    const hit = findBestSavedAnswerMatch(field.label, answerMemories);
    if (!hit) return null;
    const savedVal = String(hit.entry.answerText || '').trim();
    if (!savedVal) return null;
    if (field.options?.length && !optionListMatchesValue(field.options, savedVal)) {
      return null;
    }
    const check = validateValueForField({ field, value: savedVal, matchSource: hit.entry.source || 'answer_memory' });
    if (!check.valid) return null;
    return {
      value: check.normalizedValue,
      confidence: hit.exact ? 0.94 : 0.88,
      source: hit.entry.source === 'local_memory' ? 'local_memory' : 'answer_memory',
      exact: hit.exact,
    };
  };

  for (const field of fields) {
    const probe = normalizeProbe(field);
    const identityMeta = {
      expectedType: field.type || '',
      expectedName: field.name || '',
      expectedLabel: field.label || '',
      ...(field.sectionHeading ? { sectionHeading: field.sectionHeading } : {}),
      ...(Array.isArray(field.options) && field.options.length > 0 ? { options: field.options } : {}),
    };

    // 0. Refuse automatic fill for fields without a stable DOM identifier (never rely on index).
    if (
      field.locatorUnstable ||
      String(field.id || '').startsWith('manual:') ||
      String(field.id || '').startsWith('pos:')
    ) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        ...identityMeta,
        status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
        proposedValue: '',
        currentValue: field.currentValue || '',
        matchSource: 'unstable_locator',
        confidence: 0,
        approved: false,
        allowOverwrite: false,
        reason: 'Field has no stable identifier and must be filled manually to avoid targeting the wrong input.',
      });
      continue;
    }

    // 0b. When repeatable section automation runs in Pass 2, defer fields inside
    // active multi-entry sections so Pass 1 never puts education[0]/experience[0]
    // or top-level profile summary into repeated entry rows.
    if (deferRepeatableSections && field.insideRepeatableSection) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        ...identityMeta,
        status: MATCH_STATUS.SKIPPED,
        proposedValue: '',
        currentValue: field.currentValue || '',
        matchSource: 'repeatable_section_deferred',
        confidence: 0,
        approved: false,
        allowOverwrite: false,
        reason: 'Handled by repeatable section automation.',
      });
      continue;
    }

    // 1. File uploads are ALWAYS manual_action_required. Strictly distinguish primary
    // resume uploads from optional parser shortcuts and unrelated documents (Transcript,
    // ID Proof, Cover Letter, Portfolio, etc.) so users never attach the wrong file.
    if (field.type === 'file' || field.category === FIELD_CATEGORIES.RESUME_UPLOAD) {
      const isPrimaryResume =
        field.category === FIELD_CATEGORIES.RESUME_UPLOAD && !field.isAutofillHelperFile;
      const matchSource = field.isAutofillHelperFile
        ? 'resume_autofill_helper'
        : isPrimaryResume
          ? 'resume_upload'
          : 'other_file_upload';
      const reason = field.isAutofillHelperFile
        ? 'Optional resume-parser shortcut — use the required Resume upload field instead.'
        : isPrimaryResume
          ? hasUploadedResume
            ? 'Your resume is saved in Autofy, but browsers require selecting local files manually.'
            : 'Upload a resume in Autofy, then select the file manually on this form.'
          : 'Non-resume file upload — select the requested document manually on this form.';
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
        proposedValue: '',
        currentValue: field.currentValue || '',
        matchSource,
        confidence: isPrimaryResume ? 0.96 : 0,
        approved: false,
        allowOverwrite: false,
        reason,
      });
      continue;
    }

    // 1b. Native <input role="combobox"> / aria-autocomplete dropdowns must be selected manually.
    if (field.isCombobox) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
        proposedValue: '',
        currentValue: field.currentValue || '',
        matchSource: 'custom_combobox',
        confidence: 0,
        approved: false,
        allowOverwrite: false,
        reason: 'Autocomplete dropdown — select the matching option manually on the page so the site accepts it.',
      });
      continue;
    }

    // 2. Never auto-answer legal/terms/consent/declaration checkboxes (including surrounding legend/context).
    if (
      (field.type === 'checkbox' || field.type === 'checkbox-group') &&
      LEGAL_CHECKBOX_PATTERNS.test(`${probe} ${field.legalContext || ''}`)
    ) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        ...identityMeta,
        status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
        proposedValue: '',
        currentValue: field.currentValue || '',
        matchSource: 'legal_declaration',
        confidence: 0,
        approved: false,
        allowOverwrite: false,
        reason: 'Legal agreements and declarations must be reviewed and checked by you.',
      });
      continue;
    }

    // 2b. Native grouped radio buttons (<input type="radio" name="..."> sharing a groupLabel + groupOptions).
    // Evaluates the group question once and selects AT MOST ONE confident matching option.
    if (
      field.type === 'radio' &&
      field.groupLabel &&
      Array.isArray(field.groupOptions) &&
      field.groupOptions.length >= 2
    ) {
      const groupProbe = `${field.groupLabel} ${field.name || ''}`.toLowerCase();
      const groupIsGender = isGenderOnlyField(field, field.groupLabel);
      const groupIsHardBlocked =
        !groupIsGender && HARD_BLOCKED_LIBRARY_PATTERNS.test(groupProbe);
      const groupIsManualOnly =
        !groupIsGender &&
        (field.category === FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS ||
          MANUAL_ONLY_PATTERNS.test(groupProbe));
      // Allow approved, active Personal Answer Library answers for Gender AND
      // user-configured employment/preference radio groups (relocation, work auth,
      // sponsorship, availability, etc.). Regulated demographics/gov IDs stay blocked.
      const libHit =
        personalLibrary && !groupIsHardBlocked
          ? resolveFieldFromPersonalLibrary({
              field: { ...field, label: field.groupLabel, type: 'radio-group', options: field.groupOptions },
              librarySnapshot: personalLibrary,
              jobContext,
            })
          : null;
      if (libHit?.value) {
        const optionMatch = matchOptionForLibraryAnswer(libHit.value, {
          type: 'radio-group',
          options: [{ label: field.label, value: field.label }],
        });
        const valMatch =
          !optionMatch &&
          field.id &&
          field.id.startsWith('nameval:')
            ? matchOptionForLibraryAnswer(libHit.value, {
                type: 'radio-group',
                options: [{ label: field.id.split('|').slice(1).join('|') }],
              })
            : '';
        const isWinner =
          Boolean(optionMatch || valMatch) ||
          String(field.label || '').trim().toLowerCase() === String(libHit.value).trim().toLowerCase();
        if (isWinner) {
          const alreadyChecked = Boolean(field.currentValue);
          items.push({
            fieldId: field.id,
            label: field.label,
            type: field.type,
            category: field.category,
            required: Boolean(field.required),
            ...identityMeta,
            status: alreadyChecked ? MATCH_STATUS.ALREADY_POPULATED : MATCH_STATUS.READY,
            proposedValue: libHit.value,
            currentValue: field.currentValue || '',
            matchSource: 'personal_library',
            confidence: libHit.confidence,
            approved: !alreadyChecked,
            allowOverwrite: false,
            reason: alreadyChecked
              ? 'Matching radio option is already selected.'
              : `Selected matching option for "${field.groupLabel}" from your Personal Answer Library.`,
          });
          continue;
        }
        items.push({
          fieldId: field.id,
          label: field.label,
          type: field.type,
          category: field.category,
          required: Boolean(field.required),
          ...identityMeta,
          status: MATCH_STATUS.SKIPPED,
          proposedValue: '',
          currentValue: field.currentValue || '',
          matchSource: 'personal_library',
          confidence: 0,
          approved: false,
          allowOverwrite: false,
          reason: 'Another option in this radio group matched your saved answer.',
        });
        continue;
      }
      if (groupIsGender || groupIsManualOnly) {
        items.push({
          fieldId: field.id,
          label: field.label,
          type: field.type,
          category: field.category,
          required: Boolean(field.required),
          ...identityMeta,
          status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
          proposedValue: '',
          currentValue: field.currentValue || '',
          matchSource: 'manual_only_question',
          confidence: 0,
          approved: false,
          allowOverwrite: false,
          reason: groupIsGender
            ? 'No approved Personal Answer Library answer matched this Gender option.'
            : 'Autofy does not guess employment, salary, work-auth, or demographic answers.',
        });
        continue;
      }
    }

    // 2c. Native grouped checkboxes (<input type="checkbox" name="..."> sharing a non-legal groupLabel + groupOptions).
    // Legal/consent groups are already blocked in step 2 above.
    if (
      field.type === 'checkbox' &&
      field.groupLabel &&
      Array.isArray(field.groupOptions) &&
      field.groupOptions.length >= 2 &&
      !HARD_BLOCKED_LIBRARY_PATTERNS.test(`${field.groupLabel} ${field.name || ''}`)
    ) {
      const libHit = personalLibrary
        ? resolveFieldFromPersonalLibrary({
            field: { ...field, label: field.groupLabel, type: 'checkbox-group', options: field.groupOptions },
            librarySnapshot: personalLibrary,
            jobContext,
          })
        : null;
      if (libHit?.value) {
        const selectedSet = new Set(
          String(libHit.value)
            .split(/[,;\n]+/)
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean)
        );
        const isSelected = selectedSet.has(String(field.label || '').trim().toLowerCase());
        if (isSelected) {
          const alreadyChecked = Boolean(field.currentValue);
          items.push({
            fieldId: field.id,
            label: field.label,
            type: field.type,
            category: field.category,
            required: Boolean(field.required),
            ...identityMeta,
            status: alreadyChecked ? MATCH_STATUS.ALREADY_POPULATED : MATCH_STATUS.READY,
            proposedValue: field.label,
            currentValue: field.currentValue || '',
            matchSource: 'personal_library',
            confidence: libHit.confidence,
            approved: !alreadyChecked,
            allowOverwrite: false,
            reason: alreadyChecked
              ? 'Matching checkbox is already selected.'
              : `Selected matching option for "${field.groupLabel}" from your Personal Answer Library.`,
          });
          continue;
        }
        items.push({
          fieldId: field.id,
          label: field.label,
          type: field.type,
          category: field.category,
          required: Boolean(field.required),
          ...identityMeta,
          status: MATCH_STATUS.SKIPPED,
          proposedValue: '',
          currentValue: field.currentValue || '',
          matchSource: 'personal_library',
          confidence: 0,
          approved: false,
          allowOverwrite: false,
          reason: 'Option not present in your saved Personal Answer Library selection.',
        });
        continue;
      }
    }

    // 3. Hard-block sensitive/ambiguous employment, demographic & sensitive autocomplete tokens.
    const rawAcMatch = lookupAutocompleteRule(field.autocomplete);
    // Do not apply HTML autocomplete tokens blindly to third-party contacts (e.g., Reference Email).
    const acMatch =
      rawAcMatch && !rawAcMatch.sensitive && !isCandidateContactProbe(probe)
        ? null
        : rawAcMatch;

    // Context-verified current/previous employer fields: fill ONLY when the profile explicitly
    // marks an experience as `current: true` (for current company) or has a non-current prior
    // entry (for previous company). Never substitute previous employer into Current Company.
    if (
      !acMatch?.sensitive &&
      (field.type === 'text' || field.type === 'textarea') &&
      /\b(?:current|present)\s*(?:company|employer|organi[sz]ation)\b/.test(probe) &&
      valueMap.currentCompany
    ) {
      const currentVal = String(field.currentValue || '').trim();
      const isMatch = currentVal.toLowerCase() === valueMap.currentCompany.toLowerCase();
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        ...identityMeta,
        status: isMatch
          ? MATCH_STATUS.ALREADY_POPULATED
          : currentVal
            ? MATCH_STATUS.CONFLICT_EXISTING
            : MATCH_STATUS.READY,
        proposedValue: valueMap.currentCompany,
        currentValue: currentVal,
        matchSource: 'experience.currentCompany',
        confidence: 0.92,
        approved: !currentVal,
        allowOverwrite: false,
        reason: isMatch
          ? 'Already matches your current company.'
          : currentVal
            ? 'Already contains a different value. Approve explicitly to overwrite.'
            : 'Matched from your current experience entry.',
      });
      continue;
    }

    if (
      !acMatch?.sensitive &&
      (field.type === 'text' || field.type === 'textarea') &&
      /\b(?:previous|prior|last|former)\s*(?:company|employer|organi[sz]ation)\b/.test(probe) &&
      valueMap.previousCompany
    ) {
      const currentVal = String(field.currentValue || '').trim();
      const isMatch = currentVal.toLowerCase() === valueMap.previousCompany.toLowerCase();
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        ...identityMeta,
        status: isMatch
          ? MATCH_STATUS.ALREADY_POPULATED
          : currentVal
            ? MATCH_STATUS.CONFLICT_EXISTING
            : MATCH_STATUS.READY,
        proposedValue: valueMap.previousCompany,
        currentValue: currentVal,
        matchSource: 'experience.previousCompany',
        confidence: 0.9,
        approved: !currentVal,
        allowOverwrite: false,
        reason: isMatch
          ? 'Already matches your previous company.'
          : currentVal
            ? 'Already contains a different value. Approve explicitly to overwrite.'
            : 'Matched from your previous experience entry.',
      });
      continue;
    }

    if (
      field.category === FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS ||
      MANUAL_ONLY_PATTERNS.test(probe) ||
      Boolean(acMatch?.sensitive)
    ) {
      // Explicit user policy: allow approved, active Personal Answer Library answers for
      // Gender, DOB, Nationality, Passport Status (Yes/No ONLY — never number/expiry!), and
      // user-saved employment/preference fields (notice period, availability, relocation,
      // willing to work abroad, preferred location, etc.).
      // Regulated demographics, salary (when unsaved), passport number/expiry, and gov IDs
      // remain strictly manual-only, and NO value is ever invented by AI or filled without an approved saved answer.
      const isLibraryEligibleRestricted =
        !HARD_BLOCKED_LIBRARY_PATTERNS.test(probe) &&
        (!acMatch?.sensitive ||
          isDobOnlyField(field, probe) ||
          isGenderOnlyField(field, probe) ||
          isNationalityOnlyField(field, probe) ||
          isPassportStatusOnlyField(field, probe));
      if (isLibraryEligibleRestricted && personalLibrary) {
        const libHit = resolveFieldFromPersonalLibrary({
          field,
          librarySnapshot: personalLibrary,
          jobContext,
        });
        if (libHit?.value) {
          const currentValue = String(field.currentValue || '').trim();
          const isSameVal =
            currentValue &&
            currentValue.toLowerCase() === libHit.value.toLowerCase();
          items.push({
            fieldId: field.id,
            label: field.label,
            type: field.type,
            category: field.category,
            required: Boolean(field.required),
            ...identityMeta,
            status: isSameVal
              ? MATCH_STATUS.ALREADY_POPULATED
              : currentValue
                ? MATCH_STATUS.CONFLICT_EXISTING
                : MATCH_STATUS.READY,
            proposedValue: libHit.value,
            currentValue,
            matchSource: 'personal_library',
            confidence: libHit.confidence,
            approved: !currentValue,
            allowOverwrite: false,
            reason: isSameVal
              ? 'Field already matches your Personal Answer Library.'
              : currentValue
                ? 'Already contains a different value. Approve explicitly to overwrite.'
                : 'Matched from your approved Personal Answer Library.',
          });
          continue;
        }
      }

      // Allow ONLY an explicit, previously user-entered non-regulated preference from saved memory
      // (never AI-guessed; regulated IDs, EEO, demographics, and legal checks remain strictly blocked).
      const memHit =
        !acMatch?.sensitive && !isBlockedFromLocalMemory(field.label || probe)
          ? trySavedMemoryMatch(field, probe)
          : null;
      if (memHit && memHit.source === 'local_memory' && !field.currentValue) {
        items.push({
          fieldId: field.id,
          label: field.label,
          type: field.type,
          category: field.category,
          required: Boolean(field.required),
          ...identityMeta,
          status: MATCH_STATUS.READY,
          proposedValue: memHit.value,
          currentValue: '',
          matchSource: 'answer_memory',
          confidence: memHit.confidence,
          approved: true,
          allowOverwrite: false,
          reason: 'Reused from your previously saved answer.',
        });
        continue;
      }

      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        ...identityMeta,
        status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
        proposedValue: '',
        currentValue: field.currentValue || '',
        matchSource: 'manual_only_question',
        confidence: 0,
        approved: false,
        allowOverwrite: false,
        reason: /\b(?:experience\s+in\s+years?|years?\s+of\s+(?:relevant\s+|total\s+)?experience|total\s+experience)\b/.test(probe)
          ? 'No verified years-of-experience value found. Add it to your Personal Answer Library or fill manually — Autofy does not invent experience duration.'
          : /\b(?:preferred|desired)\s*location\b/.test(probe)
            ? 'No preferred location saved. Add it to your Personal Answer Library or fill manually.'
            : 'Autofy does not guess employment, salary, work-auth, or demographic answers.',
      });
      continue;
    }

    // 3a. Shared Personal Answer Library lookup (PRIORITY 1 — approved, active, field-aware formatted answers).
    // Strictly optional: skipped safely when library is null/empty or no confident match exists.
    // Never runs on regulated demographics, gov IDs, passport number/expiry, legal, payment, or password fields.
    const isNationalityField = /\b(?:nationality|citizenship)\b/.test(probe) && !HARD_BLOCKED_LIBRARY_PATTERNS.test(probe);
    const isPassportStatusField = isPassportStatusOnlyField(field, probe);
    const isHardBlocked = HARD_BLOCKED_LIBRARY_PATTERNS.test(probe);

    // Special Key Skills JD-First rule: prioritize verified JD-matching skills FIRST, then
    // remaining verified skills from Personal Library + Resume Profile. Never invent skills
    // or insert a career summary paragraph.
    const isKeySkillsField =
      (field.type === 'text' || field.type === 'textarea') &&
      /\b(?:key\s*skills?|technical\s*skills?|skill\s*set|primary\s*skills?|core\s*skills?|skills?|tech\s*stack|technologies)\b/.test(
        probe
      ) &&
      !/\b(?:describe|explain|why|how|tell\s+us)\b/.test(probe) &&
      isCandidateContactProbe(probe);
    if (isKeySkillsField && jobContext?.jobDescription) {
      const libSkills = [];
      if (personalLibrary?.answers) {
        for (const a of personalLibrary.answers) {
          if (a?.active !== false && a?.approved !== false && (a.answerType === 'skills' || a.category === 'skills') && a.answerText) {
            for (const tok of String(a.answerText).split(/[,;\n|•]+/)) {
              const t = tok.trim();
              if (t && t.length <= 45) libSkills.push(t);
            }
          }
        }
      }
      const combinedSkills = [...libSkills, ...(valueMap.skillsList || [])];
      const prioritized = prioritizeSkillsForJobDescription({
        verifiedSkills: combinedSkills,
        jobDescription: jobContext.jobDescription,
      });
      if (prioritized) {
        const currentValue = String(field.currentValue || '').trim();
        const isSame = currentValue && currentValue.toLowerCase() === prioritized.toLowerCase();
        items.push({
          fieldId: field.id,
          label: field.label,
          type: field.type,
          category: field.category,
          required: Boolean(field.required),
          ...identityMeta,
          status: isSame
            ? MATCH_STATUS.ALREADY_POPULATED
            : currentValue
              ? MATCH_STATUS.CONFLICT_EXISTING
              : MATCH_STATUS.READY,
          proposedValue: prioritized,
          currentValue,
          matchSource: libSkills.length > 0 ? 'personal_library' : 'skills',
          confidence: 0.94,
          approved: !currentValue,
          allowOverwrite: false,
          reason: isSame
            ? 'Field already contains your JD-prioritized verified skills.'
            : currentValue
              ? 'Already contains a different value. Approve explicitly to overwrite.'
              : 'Prioritized verified skills matching this Job Description first.',
        });
        continue;
      }
    }

    if (personalLibrary && !isHardBlocked) {
      const libHit = resolveFieldFromPersonalLibrary({
        field,
        librarySnapshot: personalLibrary,
        jobContext,
      });
      if (libHit?.value) {
        const currentValue = String(field.currentValue || '').trim();
        const phoneEq =
          currentValue && field.type === 'tel'
            ? arePhoneValuesEquivalent(
                currentValue,
                libHit.value,
                field.hasCountryCodeSibling
                  ? { hasSibling: true, dialCode: field.detectedCountryCode || '' }
                  : null
              )
            : null;

        if (phoneEq?.countryMismatch) {
          items.push({
            fieldId: field.id,
            label: field.label,
            type: field.type,
            category: field.category,
            required: Boolean(field.required),
            ...identityMeta,
            status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
            proposedValue: '',
            currentValue,
            matchSource: 'personal_library',
            confidence: 0,
            approved: false,
            allowOverwrite: false,
            reason: phoneEq.reason,
          });
          continue;
        }

        const isSameVal =
          currentValue &&
          (currentValue.toLowerCase() === libHit.value.toLowerCase() || Boolean(phoneEq?.match));

        items.push({
          fieldId: field.id,
          label: field.label,
          type: field.type,
          category: field.category,
          required: Boolean(field.required),
          ...identityMeta,
          status: isSameVal
            ? MATCH_STATUS.ALREADY_POPULATED
            : currentValue
              ? MATCH_STATUS.CONFLICT_EXISTING
              : MATCH_STATUS.READY,
          proposedValue: libHit.value,
          currentValue,
          matchSource: 'personal_library',
          confidence: libHit.confidence,
          approved: !currentValue,
          allowOverwrite: false,
          reason: isSameVal
            ? 'Field already matches your Personal Answer Library.'
            : currentValue
              ? 'Already contains a different value. Approve explicitly to overwrite.'
              : libHit.reason,
        });
        continue;
      }
    }

    // 3a-guard. Hard-block regulated demographics, criminal history, gov IDs, and unapproved
    // nationality / passport fields even if bypassed earlier.
    if (
      isHardBlocked ||
      isNationalityField ||
      /\bpassport\b/.test(probe)
    ) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        ...identityMeta,
        status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
        proposedValue: '',
        currentValue: field.currentValue || '',
        matchSource: 'manual_only_question',
        confidence: 0,
        approved: false,
        allowOverwrite: false,
        reason: isNationalityField || isPassportStatusField
          ? 'No approved Personal Answer Library answer found for this field. Fill manually or save an answer in your Personal Answer Library.'
          : 'Protected demographic, government ID, passport, or criminal-history field must be completed manually.',
      });
      continue;
    }

    // 3b. Keep open-ended application questions strictly manual until AI Q&A opt-in is enabled.
    if (
      field.category === FIELD_CATEGORIES.OPEN_ENDED_QUESTION ||
      ((field.type === 'textarea' || field.type === 'text') && OPEN_ENDED_QUESTION_PATTERNS.test(probe))
    ) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: FIELD_CATEGORIES.OPEN_ENDED_QUESTION,
        required: Boolean(field.required),
        status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
        ...identityMeta,
        proposedValue: '',
        currentValue: field.currentValue || '',
        matchSource: 'open_ended_question',
        confidence: 0,
        approved: false,
        allowOverwrite: false,
        reason: 'Open-ended application question — answer manually (AI answers require separate opt-in).',
      });
      continue;
    }

    // 4. Find best safe profile rule (prefer official HTML autocomplete token when safe).
    let matchedRule = acMatch && !acMatch.sensitive ? acMatch : null;
    if (!matchedRule) {
      const cleanLabelOnly = String(field.label || '').trim();
      const isWeakGenericOnly =
        WEAK_GENERIC_LABEL_PATTERN.test(cleanLabelOnly) &&
        !field.name &&
        field.type !== 'email' &&
        field.type !== 'tel';
      if (!isWeakGenericOnly) {
        for (const rule of MATCH_RULES) {
          if (rule.test(probe, field)) {
            matchedRule = rule;
            break;
          }
        }
      }
    }

    if (!matchedRule) {
      const memHit = trySavedMemoryMatch(field, probe);
      if (memHit) {
        const currentValue = String(field.currentValue || '').trim();
        const isAlreadyMatch =
          currentValue && currentValue.toLowerCase() === memHit.value.toLowerCase();
        items.push({
          fieldId: field.id,
          label: field.label,
          type: field.type,
          category: field.category,
          required: Boolean(field.required),
          ...identityMeta,
          status: isAlreadyMatch
            ? MATCH_STATUS.ALREADY_POPULATED
            : currentValue
              ? MATCH_STATUS.CONFLICT_EXISTING
              : MATCH_STATUS.READY,
          proposedValue: memHit.value,
          currentValue,
          matchSource: 'answer_memory',
          confidence: memHit.confidence,
          approved: !currentValue,
          allowOverwrite: false,
          reason: isAlreadyMatch
            ? 'Field already matches your saved answer.'
            : currentValue
              ? 'Already contains a different value. Approve explicitly to overwrite.'
              : 'Matched from your saved Answer Memory.',
        });
        continue;
      }

      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        ...identityMeta,
        status: MATCH_STATUS.SKIPPED,
        proposedValue: '',
        currentValue: field.currentValue || '',
        matchSource: null,
        confidence: 0,
        approved: false,
        allowOverwrite: false,
        reason: 'No confident profile match found.',
      });
      continue;
    }

    const rawValue = matchedRule.getValue(valueMap);
    let proposedValue = typeof rawValue === 'string' ? rawValue.trim() : '';

    // When a <select> / custom dropdown asks for Location (e.g., "Current Location")
    // and lists single cities ("Bhopal"), fall back to parsed city if full string
    // does NOT exactly match any option (never rely on comma-splitting optionListMatchesValue).
    if (
      proposedValue &&
      matchedRule.source === 'personal.location' &&
      (field.type === 'select' || field.type === 'custom-select') &&
      Array.isArray(field.options) &&
      field.options.length > 0 &&
      valueMap.city
    ) {
      const fullLow = proposedValue.toLowerCase();
      const hasExactFullMatch = field.options.some((opt) => {
        const lbl = String(opt?.label || '').trim().toLowerCase();
        const val = String(opt?.value || '').trim().toLowerCase();
        return lbl === fullLow || val === fullLow;
      });
      if (!hasExactFullMatch) {
        const cityLow = valueMap.city.toLowerCase();
        const hasExactCityMatch = field.options.some((opt) => {
          const lbl = String(opt?.label || '').trim().toLowerCase();
          const val = String(opt?.value || '').trim().toLowerCase();
          return lbl === cityLow || val === cityLow;
        });
        if (hasExactCityMatch) {
          proposedValue = valueMap.city;
        }
      }
    }

    // Strict semantic value-vs-field guard before accepting any matched profile value.
    if (proposedValue) {
      const semanticCheck = validateValueForField({
        field,
        value: proposedValue,
        matchSource: matchedRule.source,
      });
      if (!semanticCheck.valid) {
        items.push({
          fieldId: field.id,
          label: field.label,
          type: field.type,
          category: field.category,
          required: Boolean(field.required),
          ...identityMeta,
          status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
          proposedValue: '',
          currentValue: String(field.currentValue || '').trim(),
          matchSource: matchedRule.source,
          confidence: 0,
          approved: false,
          allowOverwrite: false,
          reason: semanticCheck.reason,
        });
        continue;
      }
      proposedValue = semanticCheck.normalizedValue;
    }

    // Respect field constraints (maxLength, inputMode, pattern) for profile phone fallback.
    // When a separate country-code sibling dropdown exists, keep the dial code in proposedValue
    // so autofillController can verify the sibling dropdown matches before fieldFiller strips it.
    if (proposedValue && matchedRule.source === 'personal.phone' && !field.hasCountryCodeSibling) {
      const maxLen = Number(field.maxLength || field.maxlength || 0);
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
      proposedValue = formatPhoneForElement(proposedValue, mockEl, {
        hasCountryCodeSibling: false,
      });
      if (maxLen > 0 && proposedValue.length > maxLen) {
        items.push({
          fieldId: field.id,
          label: field.label,
          type: field.type,
          category: field.category,
          required: Boolean(field.required),
          ...identityMeta,
          status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
          proposedValue: '',
          currentValue: String(field.currentValue || '').trim(),
          matchSource: matchedRule.source,
          confidence: 0,
          approved: false,
          allowOverwrite: false,
          reason: `Saved phone number exceeds the field length limit (${maxLen}).`,
        });
        continue;
      }
    }

    // If profile field is empty, check Answer Memory before asking the user again.
    if (!proposedValue) {
      const memHit = trySavedMemoryMatch(field, probe);
      if (memHit) {
        proposedValue = memHit.value;
        const currentValue = String(field.currentValue || '').trim();
        items.push({
          fieldId: field.id,
          label: field.label,
          type: field.type,
          category: field.category,
          required: Boolean(field.required),
          ...identityMeta,
          status: currentValue ? MATCH_STATUS.CONFLICT_EXISTING : MATCH_STATUS.READY,
          proposedValue,
          currentValue,
          matchSource: 'answer_memory',
          confidence: memHit.confidence,
          approved: !currentValue,
          allowOverwrite: false,
          reason: 'Reused from your saved Answer Memory.',
        });
        continue;
      }

      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        ...identityMeta,
        status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
        proposedValue: '',
        currentValue: field.currentValue || '',
        matchSource: matchedRule.source,
        confidence: matchedRule.confidence,
        approved: false,
        allowOverwrite: false,
        reason: 'Matching profile field is empty. Add it to your profile or fill manually.',
      });
      continue;
    }

    // Number input safety: only allow exact numeric values.
    if (field.type === 'number' && !/^-?\d+(?:\.\d+)?$/.test(proposedValue)) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        status: MATCH_STATUS.SKIPPED,
        proposedValue: '',
        currentValue: field.currentValue || '',
        matchSource: matchedRule.source,
        confidence: 0,
        approved: false,
        allowOverwrite: false,
        reason: 'Saved profile value is not an exact number.',
      });
      continue;
    }

    const confidence = matchedRule.confidence;
    const currentValue = String(field.currentValue || '').trim();
    const phoneEq =
      currentValue && matchedRule.source === 'personal.phone'
        ? arePhoneValuesEquivalent(
            currentValue,
            proposedValue,
            field.hasCountryCodeSibling
              ? { hasSibling: true, dialCode: field.detectedCountryCode || '' }
              : null
          )
        : null;

    if (phoneEq?.countryMismatch) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        ...identityMeta,
        status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
        proposedValue: '',
        currentValue,
        matchSource: matchedRule.source,
        confidence: 0,
        approved: false,
        allowOverwrite: false,
        reason: phoneEq.reason,
      });
      continue;
    }

    if (
      currentValue &&
      (currentValue.toLowerCase() === proposedValue.toLowerCase() || Boolean(phoneEq?.match))
    ) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        status: MATCH_STATUS.ALREADY_POPULATED,
        proposedValue,
        currentValue,
        matchSource: matchedRule.source,
        confidence,
        approved: false,
        allowOverwrite: false,
        reason: phoneEq?.normalizedMatch
          ? 'Phone number already matches your profile (normalized format).'
          : 'Field already matches your profile.',
      });
      continue;
    }

    if (currentValue && currentValue.toLowerCase() !== proposedValue.toLowerCase()) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        status: MATCH_STATUS.CONFLICT_EXISTING,
        ...identityMeta,
        proposedValue,
        currentValue,
        matchSource: matchedRule.source,
        confidence,
        approved: false,
        allowOverwrite: false,
        reason: 'Already contains a different value. Approve explicitly to overwrite.',
      });
      continue;
    }

    if (confidence >= CONFIDENCE_THRESHOLDS.HIGH) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        status: MATCH_STATUS.READY,
        ...identityMeta,
        proposedValue,
        currentValue: '',
        matchSource: matchedRule.source,
        confidence,
        approved: true,
        allowOverwrite: false,
        reason: 'High-confidence match from saved profile.',
      });
      continue;
    }

    if (confidence >= CONFIDENCE_THRESHOLDS.MEDIUM) {
      items.push({
        fieldId: field.id,
        label: field.label,
        type: field.type,
        category: field.category,
        required: Boolean(field.required),
        status: MATCH_STATUS.NEEDS_REVIEW,
        ...identityMeta,
        proposedValue,
        currentValue: '',
        matchSource: matchedRule.source,
        confidence,
        approved: false,
        allowOverwrite: false,
        reason: 'Medium-confidence match — review before approving.',
      });
      continue;
    }

    items.push({
      fieldId: field.id,
      label: field.label,
      type: field.type,
      category: field.category,
      required: Boolean(field.required),
      status: MATCH_STATUS.SKIPPED,
      proposedValue: '',
      currentValue: '',
      matchSource: matchedRule.source,
      confidence,
      approved: false,
      allowOverwrite: false,
      reason: 'Confidence too low for autofill.',
    });
  }

  return items;
}

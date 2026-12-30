import crypto from 'node:crypto';
import { DATA_ORIGINS, SKILL_CATEGORIES } from '../../../shared/constants.js';
import { createEmptyProfileData } from '../models/ProfessionalProfile.js';
import {
  parseEducationEntry,
  parseExperienceEntry,
} from './resumeParserService.js';

const SCALAR_FIELDS = [
  { key: 'personal.fullName', section: 'personal', label: 'Full Name', get: (p) => p.personal?.fullName || '' },
  { key: 'personal.email', section: 'personal', label: 'Email', get: (p) => p.personal?.email || '' },
  { key: 'personal.phone', section: 'personal', label: 'Phone', get: (p) => p.personal?.phone || '' },
  { key: 'personal.location', section: 'personal', label: 'Location', get: (p) => p.personal?.location || '' },
  { key: 'links.linkedin', section: 'links', label: 'LinkedIn', get: (p) => p.links?.linkedin || '' },
  { key: 'links.github', section: 'links', label: 'GitHub', get: (p) => p.links?.github || '' },
  { key: 'links.portfolio', section: 'links', label: 'Portfolio', get: (p) => p.links?.portfolio || '' },
  { key: 'summary', section: 'summary', label: 'Professional Summary', get: (p) => p.summary || '' },
];

function normalizeKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function stableHash(value) {
  return crypto.createHash('sha1').update(normalizeKey(value)).digest('hex').slice(0, 12);
}

function dedupeStrings(items) {
  const seen = new Set();
  const out = [];
  for (const item of items || []) {
    const cleaned = String(item || '').trim().replace(/\s+/g, ' ');
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

function parseYearRange(text) {
  const match = /\b((?:19|20)\d{2})\s*[-–—to]+\s*((?:19|20)\d{2}|present|current)\b/i.exec(text);
  if (!match) {
    return { startYear: '', endYear: '' };
  }
  return {
    startYear: match[1],
    endYear: match[2],
  };
}

function splitNameAndDescription(rawLine) {
  const match = /^([^—–\-:]{2,80})\s*(?:—|–|\s-\s|:)\s*(.+)$/.exec(rawLine.trim());
  if (match) {
    return {
      title: match[1].trim(),
      detail: match[2].trim(),
    };
  }
  return {
    title: rawLine.trim().slice(0, 160),
    detail: '',
  };
}

/**
 * Maps Phase 3 parsed resume data into conservative, non-hallucinated profile entries.
 * Leaves uncertain subfields empty instead of inventing details.
 */
export function mapResumeToProfileDraft(parsedData = {}) {
  const links = parsedData.links || {};
  const draft = {
    personal: {
      fullName: String(parsedData.fullName || '').trim(),
      email: String(parsedData.email || '').trim().toLowerCase(),
      phone: String(parsedData.phone || '').trim(),
      location: String(parsedData.location || '').trim(),
    },
    links: {
      linkedin: String(links.linkedin || '').trim(),
      github: String(links.github || '').trim(),
      portfolio: String(links.portfolio || '').trim(),
    },
    summary: String(parsedData.summary || '').trim(),
    skills: {
      technical: dedupeStrings(parsedData.skills || []),
    },
    education: [],
    experience: [],
    internships: [],
    projects: [],
    certifications: [],
    achievements: [],
    languages: [],
  };

  for (const rawEntry of parsedData.education || []) {
    const text = String(rawEntry || '').trim();
    if (!text) continue;
    const parsedEdu = parseEducationEntry(text);
    if (!parsedEdu) continue;
    draft.education.push({
      institution: parsedEdu.institution,
      degree: parsedEdu.degree,
      field: parsedEdu.field,
      startYear: parsedEdu.startYear,
      endYear: parsedEdu.endYear,
      grade: parsedEdu.grade,
      source: DATA_ORIGINS.RESUME,
      _display: text,
    });
  }

  for (const rawEntry of parsedData.experience || []) {
    const text = String(rawEntry || '').trim();
    if (!text) continue;
    const parsedExp = parseExperienceEntry(text);
    if (!parsedExp) continue;
    const entry = {
      company: parsedExp.company,
      jobTitle: parsedExp.jobTitle,
      employmentType: parsedExp.employmentType,
      location: '',
      startDate: parsedExp.startDate,
      endDate: parsedExp.endDate,
      current: parsedExp.current,
      responsibilities: parsedExp.responsibilities,
      source: DATA_ORIGINS.RESUME,
      _display: text,
    };

    if (parsedExp.isInternship) {
      draft.internships.push(entry);
    } else {
      draft.experience.push(entry);
    }
  }

  for (const rawEntry of parsedData.projects || []) {
    const text = String(rawEntry || '').trim();
    if (!text) continue;
    const { title, detail } = splitNameAndDescription(text);
    draft.projects.push({
      name: title.slice(0, 160),
      description: (detail || text).slice(0, 1000),
      technologies: [],
      projectUrl: '',
      githubUrl: '',
      source: DATA_ORIGINS.RESUME,
      _display: text,
    });
  }

  for (const rawEntry of parsedData.certifications || []) {
    const text = String(rawEntry || '').trim();
    if (!text) continue;
    draft.certifications.push({
      name: text.slice(0, 200),
      issuer: '',
      date: '',
      credentialUrl: '',
      source: DATA_ORIGINS.RESUME,
      _display: text,
    });
  }

  for (const rawEntry of parsedData.achievements || []) {
    const text = String(rawEntry || '').trim();
    if (!text) continue;
    draft.achievements.push({
      title: text.slice(0, 240),
      description: '',
      date: '',
      source: DATA_ORIGINS.RESUME,
      _display: text,
    });
  }

  for (const rawLang of dedupeStrings(parsedData.languages || [])) {
    draft.languages.push({
      name: rawLang.slice(0, 80),
      proficiency: '',
      source: DATA_ORIGINS.RESUME,
      _display: rawLang,
    });
  }

  return draft;
}

function getAllExistingSkillsSet(profile) {
  const existing = new Set();
  for (const category of SKILL_CATEGORIES) {
    for (const skill of profile.skills?.[category] || []) {
      existing.add(normalizeKey(skill));
    }
  }
  return existing;
}

function entryFingerprint(section, entry) {
  if (section === 'education') {
    return normalizeKey(`${entry.institution} ${entry.degree} ${entry.field}`);
  }
  if (section === 'experience' || section === 'internships') {
    return normalizeKey(
      `${entry.company} ${entry.jobTitle} ${(entry.responsibilities || []).join(' ')}`
    );
  }
  if (section === 'projects') {
    return normalizeKey(`${entry.name} ${entry.description}`);
  }
  if (section === 'certifications') {
    return normalizeKey(`${entry.name} ${entry.issuer}`);
  }
  if (section === 'achievements') {
    return normalizeKey(`${entry.title} ${entry.description}`);
  }
  if (section === 'languages') {
    return normalizeKey(entry.name);
  }
  return normalizeKey(JSON.stringify(entry));
}

function hasDuplicateEntry(existingList, section, candidateEntry) {
  const candidateKey = entryFingerprint(section, candidateEntry);
  if (!candidateKey) return true;

  for (const existing of existingList || []) {
    const existingKey = entryFingerprint(section, existing);
    if (!existingKey) continue;
    if (existingKey === candidateKey) return true;
    // Prevent re-suggesting when user renamed/shortened title or kept same main text.
    if (
      section !== 'languages' &&
      existingKey.length >= 12 &&
      candidateKey.length >= 12 &&
      (existingKey.includes(candidateKey) || candidateKey.includes(existingKey))
    ) {
      return true;
    }
  }

  return false;
}

function stripInternal(entry) {
  const { _display, ...clean } = entry;
  return clean;
}

export function buildResumeComparison({ profileDoc, resumeParsedData }) {
  const profile = profileDoc || createEmptyProfileData();
  const origins =
    profile.fieldOrigins instanceof Map
      ? Object.fromEntries(profile.fieldOrigins.entries())
      : profile.fieldOrigins || {};

  const draft = mapResumeToProfileDraft(resumeParsedData);
  const changes = [];

  // 1. Scalar fields (never erase existing values when resume field is empty)
  for (const fieldDef of SCALAR_FIELDS) {
    const resumeVal = fieldDef.get(draft).trim();
    if (!resumeVal) {
      continue;
    }

    const currentVal = fieldDef.get(profile).trim();
    if (currentVal.toLowerCase() === resumeVal.toLowerCase()) {
      continue;
    }

    const currentOrigin = currentVal ? origins[fieldDef.key] || DATA_ORIGINS.MANUAL : null;
    const isMissing = !currentVal;
    const protectsManual =
      !isMissing &&
      (currentOrigin === DATA_ORIGINS.MANUAL || currentOrigin === DATA_ORIGINS.USER_CONFIRMED);

    changes.push({
      changeId: fieldDef.key,
      section: fieldDef.section,
      field: fieldDef.label,
      kind: isMissing ? 'missing' : 'changed',
      currentValue: currentVal,
      proposedValue: resumeVal,
      currentOrigin,
      protectsManual,
      recommendedAction: protectsManual ? 'reject' : 'accept',
    });
  }

  // 2. Skills (only propose genuinely new skills across all categories)
  const existingSkills = getAllExistingSkillsSet(profile);
  for (const skill of draft.skills.technical) {
    const key = normalizeKey(skill);
    if (!key || existingSkills.has(key)) {
      continue;
    }
    changes.push({
      changeId: `skills.technical::${stableHash(skill)}`,
      section: 'skills',
      field: 'Technical Skill',
      kind: 'new',
      currentValue: '',
      proposedValue: skill,
      currentOrigin: null,
      protectsManual: false,
      recommendedAction: 'accept',
    });
  }

  // 3. Repeatable sections (only propose non-duplicate additions; never delete existing items)
  const arraySections = [
    { key: 'education', label: 'Education' },
    { key: 'experience', label: 'Work Experience' },
    { key: 'internships', label: 'Internship' },
    { key: 'projects', label: 'Project' },
    { key: 'certifications', label: 'Certification' },
    { key: 'achievements', label: 'Achievement' },
    { key: 'languages', label: 'Language' },
  ];

  for (const sectionDef of arraySections) {
    const existingList = profile[sectionDef.key] || [];
    for (const candidate of draft[sectionDef.key] || []) {
      if (hasDuplicateEntry(existingList, sectionDef.key, candidate)) {
        continue;
      }
      const display = candidate._display || candidate.name || candidate.title || candidate.institution || '';
      changes.push({
        changeId: `${sectionDef.key}::${stableHash(display)}`,
        section: sectionDef.key,
        field: sectionDef.label,
        kind: 'new',
        currentValue: '',
        proposedValue: display,
        proposedEntry: stripInternal(candidate),
        currentOrigin: null,
        protectsManual: false,
        recommendedAction: 'accept',
      });
    }
  }

  const summary = {
    total: changes.length,
    missingCount: changes.filter((c) => c.kind === 'missing').length,
    newCount: changes.filter((c) => c.kind === 'new').length,
    changedCount: changes.filter((c) => c.kind === 'changed').length,
    protectedManualCount: changes.filter((c) => c.protectsManual).length,
  };

  return { changes, summary };
}

function setScalarValue(targetProfile, fieldKey, value) {
  if (fieldKey === 'summary') {
    targetProfile.summary = value;
    return;
  }
  const [section, prop] = fieldKey.split('.');
  if (!targetProfile[section]) {
    targetProfile[section] = {};
  }
  targetProfile[section][prop] = value;
}

/**
 * Applies ONLY explicitly accepted changeIds recomputed authoritatively on the server.
 * Rejected or omitted changes leave existing profile values untouched.
 */
export function applyResumeSyncDecisions({ profileState, resumeParsedData, decisions }) {
  const { changes } = buildResumeComparison({
    profileDoc: profileState,
    resumeParsedData,
  });

  const decisionMap = new Map();
  for (const item of decisions || []) {
    decisionMap.set(item.changeId, item.action);
  }

  const nextProfile = structuredClone(profileState || createEmptyProfileData());
  if (!nextProfile.fieldOrigins || typeof nextProfile.fieldOrigins !== 'object') {
    nextProfile.fieldOrigins = {};
  }

  let appliedCount = 0;
  let rejectedCount = 0;

  for (const change of changes) {
    const action = decisionMap.get(change.changeId);
    if (action !== 'accept') {
      rejectedCount += 1;
      continue;
    }

    if (change.kind === 'missing' || change.kind === 'changed') {
      setScalarValue(nextProfile, change.changeId, change.proposedValue);
      nextProfile.fieldOrigins[change.changeId] = DATA_ORIGINS.USER_CONFIRMED;
      appliedCount += 1;
      continue;
    }

    if (change.section === 'skills') {
      const existingSkills = getAllExistingSkillsSet(nextProfile);
      if (!existingSkills.has(normalizeKey(change.proposedValue))) {
        nextProfile.skills.technical.push(change.proposedValue);
        appliedCount += 1;
      }
      continue;
    }

    if (change.proposedEntry && Array.isArray(nextProfile[change.section])) {
      if (!hasDuplicateEntry(nextProfile[change.section], change.section, change.proposedEntry)) {
        nextProfile[change.section].push({
          ...change.proposedEntry,
          id: crypto.randomUUID(),
          source: DATA_ORIGINS.USER_CONFIRMED,
        });
        appliedCount += 1;
      }
    }
  }

  return {
    nextProfile,
    appliedCount,
    rejectedCount,
  };
}

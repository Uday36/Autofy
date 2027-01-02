import mongoose from 'mongoose';
import { RESUME_MIME_TYPES } from '../../../shared/constants.js';
import {
  cleanPlainTextEmail,
  normalizePhoneNumber,
  normalizeProfileUrl,
  verifyGeneratedEmailQuality,
} from '../../../shared/contactFormat.js';
import { env } from '../config/env.js';
import { EmailSendRecord } from '../models/EmailSendRecord.js';
import { ProfessionalProfile } from '../models/ProfessionalProfile.js';
import { Resume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
import { runGeminiApplicationEmail } from './aiProviderService.js';
import { buildVerifiedCandidateSnapshot } from './applicationAnswerGuardService.js';
import { getValidServerGmailAccessToken } from './gmailConnectionService.js';
import { parseJobDescriptionHints, sanitizeUntrustedText } from './jobDescriptionParser.js';
import {
  isGridFsStorageKey,
  isR2StorageKey,
  openResumeReadStream,
} from './storageService.js';

const EMAIL_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'our', 'will', 'are',
  'have', 'has', 'was', 'were', 'been', 'into', 'using', 'based', 'work', 'role',
  'team', 'experience', 'knowledge', 'understanding', 'strong', 'good', 'able',
  'full', 'time', 'part', 'build', 'built', 'years', 'year', 'skills', 'required',
  'preferred', 'plus', 'great', 'working', 'company', 'help', 'make', 'new', 'job',
]);

const METRIC_TOKEN_REGEX =
  /(?:\$\s?\d[\d,.]*\s*[kKmMbB]?|\b\d[\d,.]*\s*(?:%|x\b|\+|ms\b|s\b|k\b|m\b|users?\b|requests?\b|clients?\b))/gi;

function escapeRegex(value = '') {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeTerm(haystack = '', term = '') {
  const cleanTerm = String(term || '').trim();
  if (!cleanTerm || cleanTerm.length < 2) return false;
  const re = new RegExp(`(?<![A-Za-z0-9_+#])${escapeRegex(cleanTerm)}(?![A-Za-z0-9_+#])`, 'i');
  return re.test(String(haystack || ''));
}

function tokenizeKeywords(text = '') {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9.+#/\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !EMAIL_STOP_WORDS.has(w))
  );
}

function scoreOverlap(itemText = '', jdTokens = new Set(), matchedSkillList = []) {
  if (!itemText) return 0;
  let score = 0;
  const lower = itemText.toLowerCase();
  for (const sk of matchedSkillList) {
    if (containsWholeTerm(lower, sk)) score += 3;
  }
  const itemTokens = tokenizeKeywords(itemText);
  for (const tok of itemTokens) {
    if (jdTokens.has(tok)) score += 1;
  }
  return score;
}

function expandSkillEntries(rawList = []) {
  const out = [];
  const seen = new Set();
  for (const rawEntry of Array.isArray(rawList) ? rawList : []) {
    const str = String(rawEntry || '').trim();
    if (!str) continue;
    const parts = str.split(/[,;|]+/).map((p) => p.trim()).filter(Boolean);
    const tokens = parts.length > 1 && parts.every((p) => p.length <= 40) ? parts : [str];
    for (const tok of tokens) {
      const key = tok.toLowerCase();
      if (!tok || seen.has(key)) continue;
      seen.add(key);
      out.push(tok);
    }
  }
  return out;
}

const ROLE_PRIORITY_SKILLS = Object.freeze({
  backend: ['java', 'spring boot', 'node.js', 'express.js', 'mongodb', 'mysql', 'postgresql', 'sql', 'rest', 'api', 'redis', 'docker'],
  frontend: ['react', 'next.js', 'angular', 'vue', 'javascript', 'typescript', 'html', 'css', 'tailwind', 'ui', 'responsive'],
  java: ['java', 'spring boot', 'spring', 'hibernate', 'jdbc', 'mysql', 'postgresql', 'sql', 'maven', 'junit', 'rest'],
  fullstack: ['react', 'node.js', 'express.js', 'java', 'spring boot', 'mongodb', 'mysql', 'sql', 'javascript', 'typescript'],
  general: [],
});

const MONTH_INDEX = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
  may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7,
  sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
};

function parseFuzzyDate(raw = '') {
  const m = /(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s*((?:19|20)\d{2})/i.exec(String(raw || ''));
  if (m) {
    return new Date(Number(m[2]), MONTH_INDEX[m[1].toLowerCase()] ?? 0, 1);
  }
  const yr = /\b((?:19|20)\d{2})\b/.exec(String(raw || ''));
  return yr ? new Date(Number(yr[1]), 11, 31) : null;
}

function normalizeEntityKey(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/\b(?:pvt\.?|ltd\.?|private|limited|inc\.?|llc|corp\.?|technologies|solutions|innovation|innovations)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Classifies email intent and target technical role focus from user-provided JD,
 * title, and notes without inventing a vacancy when none was supplied.
 */
export function classifyEmailIntentAndRole({
  jobTitle = '',
  jobDescription = '',
  notes = '',
} = {}) {
  const combined = `${jobTitle}\n${jobDescription}\n${notes}`.toLowerCase();
  const hasExplicitRole = Boolean(String(jobTitle || '').trim());

  let intent = 'job_application';
  if (/\bfollow[\s-]?up\b|\bchecking\s+back\b|\bstatus\s+of\s+my\s+application\b/.test(combined)) {
    intent = 'recruiter_follow_up';
  } else if (/\breferral\b|\brefer\s+me\b/.test(combined)) {
    intent = 'referral_request';
  } else if (/\binternship\b|\bintern\s+(?:role|position|opening)\b|\bsummer\s+intern\b/.test(combined)) {
    intent = 'internship_application';
  } else if (/\bplacement\b|\bcampus\b|\btpo\b|\btraining\s+and\s+placement\b|\bupcoming\s+(?:drives?|opportunities)\b/.test(combined)) {
    intent = 'placement_enquiry';
  } else if (
    !hasExplicitRole &&
    (String(jobDescription || '').trim().length < 140 ||
      /\b(?:general\s+enquir|career\s+enquir|future\s+opportunit|any\s+(?:open|suitable)\s+(?:roles?|positions?|openings?)|cold\s+email)\b/.test(combined))
  ) {
    intent = 'general_enquiry';
  }

  let roleFocus = 'general';
  const titleLower = String(jobTitle || '').toLowerCase();
  if (/\bback[\s-]?end\b|\bserver[\s-]?side\b|\bapi\s+developer\b|\bnode\.?js\s+developer\b/.test(titleLower)) {
    roleFocus = 'backend';
  } else if (/\bfront[\s-]?end\b|\bui\s+developer\b|\breact\s+developer\b|\bweb\s+designer\b/.test(titleLower)) {
    roleFocus = 'frontend';
  } else if (/\bjava\s+(?:developer|engineer)\b/.test(titleLower)) {
    roleFocus = 'java';
  } else if (/\bfull[\s-]?stack\b/.test(titleLower)) {
    roleFocus = 'fullstack';
  } else if (/\bback[\s-]?end\b|\bserver[\s-]?side\b|\bapi\s+developer\b|\bnode\.?js\s+developer\b/.test(combined)) {
    roleFocus = 'backend';
  } else if (/\bfront[\s-]?end\b|\bui\s+developer\b|\breact\s+developer\b|\bweb\s+designer\b/.test(combined)) {
    roleFocus = 'frontend';
  } else if (/\bjava\s+developer\b|\bjava\s+engineer\b|\bspring\s*boot\b/.test(combined)) {
    roleFocus = 'java';
  } else if (/\bfull[\s-]?stack\b/.test(combined)) {
    roleFocus = 'fullstack';
  }

  const pretendVacancyExists = !(intent === 'general_enquiry' || intent === 'placement_enquiry') || hasExplicitRole;

  return { intent, roleFocus, pretendVacancyExists };
}

function getFieldOrigin(fieldOrigins, dottedKey = '') {
  if (!fieldOrigins || !dottedKey) return null;
  const underscored = dottedKey.replace(/\./g, '__');
  if (fieldOrigins instanceof Map) {
    return fieldOrigins.get(dottedKey) ?? fieldOrigins.get(underscored) ?? null;
  }
  if (typeof fieldOrigins === 'object') {
    return fieldOrigins[dottedKey] ?? fieldOrigins[underscored] ?? null;
  }
  return null;
}

const PROJECT_FRAGMENT_START_RE =
  /^(?:building|designing|integrating|developing|implementing|handling|contributing|working|using|creating|managing|and|or|with|for|status)\b/i;

const GENERIC_PROJECT_WORDS = new Set([
  'app', 'web', 'website', 'platform', 'system', 'portal', 'project', 'application',
  'tool', 'dashboard', 'page', 'site', 'full', 'stack', 'react', 'node', 'express',
  'mongodb', 'mysql', 'java', 'spring', 'boot', 'api', 'apis', 'rest', 'using',
  'built', 'building', 'designing', 'developed', 'developing', 'integrating',
  'implementing', 'handling', 'customer', 'separate', 'status', 'with', 'and', 'for',
]);

function extractCanonicalProjectTitle(rawName = '') {
  return String(rawName || '')
    .split(/\s*(?:\||—|–|:|\s-\s|\()\s*/)[0]
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strictly determines whether a profile project genuinely appears in the latest resume.
 * Rejects broken PDF line fragments (e.g. "Building separate customer and laundry")
 * and refuses single-word generic substring matches ("building", "designing", "and").
 */
function isProjectPresentInResume(rawProjectName = '', resumeParsed = null, resumeRawText = '') {
  const fullName = String(rawProjectName || '').trim();
  if (!fullName) return false;
  const canonical = extractCanonicalProjectTitle(fullName);
  if (!canonical || canonical.length < 3) return false;

  // Broken prose/sentence fragments synced from older buggy PDF parses are never real project titles.
  const wordCount = canonical.split(/\s+/).filter(Boolean).length;
  if (PROJECT_FRAGMENT_START_RE.test(canonical)) return false;
  if (/\.$/.test(canonical) && wordCount >= 5) return false;
  if (wordCount >= 7) return false;

  const normCanonical = normalizeEntityKey(canonical);
  if (!normCanonical || normCanonical.length < 3) return false;

  // First check exact canonical title match against parsed resume project entries.
  const parsedProjects = Array.isArray(resumeParsed?.projects) ? resumeParsed.projects : [];
  for (const rawEntry of parsedProjects) {
    const entryTitle = normalizeEntityKey(extractCanonicalProjectTitle(rawEntry));
    if (entryTitle && entryTitle === normCanonical) {
      return true;
    }
  }

  const normalizedRaw = ` ${normalizeEntityKey(resumeRawText)} `;
  // Require full normalized phrase match (word-bounded) when canonical title has >= 2 words.
  if (normCanonical.includes(' ')) {
    return normalizedRaw.includes(` ${normCanonical} `);
  }

  // Single-word project names (e.g. "SettleUp", "IRAYA", "Reffto", "Vexaro") must be
  // distinctive (not a generic noun/verb) and match as a whole word in raw resume text.
  if (GENERIC_PROJECT_WORDS.has(normCanonical) || normCanonical.length < 4) {
    return false;
  }
  return normalizedRaw.includes(` ${normCanonical} `);
}

/**
 * Builds an Auto Email candidate snapshot where the LATEST uploaded resume is
 * authoritative for resume-derived data (projects, skills, summary, employment dates, links, phone),
 * while preserving explicit `source: 'manual'` profile entries.
 *
 * Prevents stale older-resume entries previously synced as `user_confirmed` (e.g. an old
 * project removed from the newest resume, stale summary prose, or outdated `current: true`
 * employment status) from leaking into newly generated emails.
 */
export function buildAuthoritativeEmailSnapshot({
  profileDoc = null,
  resumeDoc = null,
  nowDate = new Date(),
} = {}) {
  const resumeParsed = resumeDoc?.parsedData || null;
  const resumeRawText = String(resumeDoc?.rawText || '');
  const hasResumeData = Boolean(
    resumeParsed &&
      (resumeRawText.trim().length > 0 ||
        (resumeParsed.projects || []).length > 0 ||
        (resumeParsed.skills || []).length > 0 ||
        (resumeParsed.experience || []).length > 0)
  );
  const origins = profileDoc?.fieldOrigins || null;

  const base = buildVerifiedCandidateSnapshot(profileDoc, resumeParsed);

  // 1. Normalize phone & links cleanly (handle BOTH dotted & underscore-encoded fieldOrigins keys).
  const phoneOrigin = getFieldOrigin(origins, 'personal.phone');
  const rawPhone =
    resumeParsed?.phone && (!profileDoc?.personal?.phone || phoneOrigin === 'resume')
      ? resumeParsed.phone
      : (base.phone || resumeParsed?.phone || '');
  const phoneRes = normalizePhoneNumber(rawPhone);

  const linkVal = (key, fallback) => {
    const origin = getFieldOrigin(origins, `links.${key}`);
    const latestVal = resumeParsed?.links?.[key] || '';
    const profileVal = profileDoc?.links?.[key] || '';
    if (latestVal && (!profileVal || origin === 'resume')) return latestVal;
    return fallback || latestVal || '';
  };
  const links = {
    linkedin: normalizeProfileUrl(linkVal('linkedin', base.links?.linkedin)),
    github: normalizeProfileUrl(linkVal('github', base.links?.github)),
    portfolio: normalizeProfileUrl(linkVal('portfolio', base.links?.portfolio)),
  };

  // 2. Summary: when a newer valid resume exists, NEVER fall back to stale professional_profiles.summary
  //    unless it was explicitly entered as `manual` (not `user_confirmed` from old resume sync).
  const summaryOrigin = getFieldOrigin(origins, 'summary');
  const authoritativeSummary = hasResumeData
    ? String(
        resumeParsed?.summary ||
          (summaryOrigin === 'manual' ? profileDoc?.summary || '' : '')
      ).trim()
    : base.summary;

  // 3. Projects: latest resume projects are authoritative; keep profile projects ONLY when
  //    explicitly `manual` OR strictly matched inside the latest uploaded resume.
  const excludedStaleProjects = [];
  let authoritativeProjects = [];
  if (hasResumeData) {
    const keptProfileProjects = [];
    for (const p of profileDoc?.projects || []) {
      const pName = String(p?.name || '').trim();
      if (!pName) continue;
      if (p?.source === 'manual') {
        keptProfileProjects.push({
          name: pName,
          description: String(p.description || '').trim(),
          technologies: Array.isArray(p.technologies) ? p.technologies : [],
          source: 'profile.projects.manual',
        });
        continue;
      }
      if (isProjectPresentInResume(pName, resumeParsed, resumeRawText)) {
        keptProfileProjects.push({
          name: pName,
          description: String(p.description || '').trim(),
          technologies: Array.isArray(p.technologies) ? p.technologies : [],
          source: 'profile.projects.verified',
        });
      } else {
        excludedStaleProjects.push(extractCanonicalProjectTitle(pName) || pName);
      }
    }

    const seenProj = new Set(keptProfileProjects.map((p) => normalizeEntityKey(extractCanonicalProjectTitle(p.name))));
    const resumeProjEntries = [];
    for (const rawProj of resumeParsed?.projects || []) {
      const str = String(rawProj || '').trim();
      if (!str) continue;
      const namePart = extractCanonicalProjectTitle(str);
      const k = normalizeEntityKey(namePart);
      if (k && seenProj.has(k)) continue;
      if (k) seenProj.add(k);
      resumeProjEntries.push({
        name: namePart.slice(0, 120),
        description: str.slice(0, 600),
        technologies: [],
        source: 'resume.parsedData.projects',
      });
    }
    authoritativeProjects = [...keptProfileProjects, ...resumeProjEntries];
  } else {
    authoritativeProjects = base.projects || [];
  }

  // Also record stale project terms mentioned in an excluded profile summary so the
  // quality verifier flags/regenerates if the AI ever mentions them.
  if (hasResumeData && !resumeParsed?.summary && profileDoc?.summary && summaryOrigin !== 'manual') {
    const staleSummaryMatch = String(profileDoc.summary).match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2}\s+(?:Platform|System|Portal|App))\b/g) || [];
    for (const candidate of staleSummaryMatch) {
      if (!isProjectPresentInResume(candidate, resumeParsed, resumeRawText)) {
        excludedStaleProjects.push(candidate);
      }
    }
  }

  // 4. Skills: when a resume exists, keep skills evidenced in the latest resume
  //    (using parsedData.skills when available, or whole-term match against rawText).
  let authoritativeSkills = base.skills || [];
  if (hasResumeData) {
    const hasParsedSkills = Array.isArray(resumeParsed?.skills) && resumeParsed.skills.length > 0;
    const resumeSkillSet = new Set(
      (resumeParsed?.skills || []).map((s) => String(s || '').trim().toLowerCase())
    );
    const kept = [];
    const seen = new Set();
    const pushSkill = (raw) => {
      const s = String(raw || '').trim();
      const key = s.toLowerCase();
      if (!s || seen.has(key)) return;
      seen.add(key);
      kept.push(s);
    };
    if (hasParsedSkills) {
      for (const s of resumeParsed.skills) pushSkill(s);
    }
    for (const s of base.skills || []) {
      const key = String(s || '').trim().toLowerCase();
      if (resumeSkillSet.has(key) || (key.length >= 2 && containsWholeTerm(resumeRawText, s))) {
        pushSkill(s);
      }
    }
    if (kept.length > 0) {
      authoritativeSkills = kept.slice(0, 60);
    }
  }

  // 5. Experience & Internships: reconcile employment dates & current/previous status.
  //    Matches across company, jobTitle, AND responsibilities (handles legacy entries where
  //    profile.experience[].company was left empty!).
  const EXP_STOP_WORDS = new Set(['software', 'developer', 'engineer', 'intern', 'internship', 'trainee', 'working', 'contributing', 'company', 'team', 'frontend', 'backend', 'full', 'stack', 'design', 'web', 'applications', 'application']);
  const resumeExpRanges = [];
  for (const rawExp of resumeParsed?.experience || []) {
    const str = String(rawExp || '').trim();
    const dateRange = /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s*(?:19|20)\d{2})\s*(?:[-–—]|\bto\b)\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s*(?:19|20)\d{2})/i.exec(str);
    if (!dateRange) continue;
    const normText = normalizeEntityKey(str.replace(dateRange[0], ''));
    resumeExpRanges.push({ normText, startDate: dateRange[1], endDate: dateRange[2] });
  }

  const normalizedExperience = (base.experience || []).map((exp) => {
    const combinedExpKey = normalizeEntityKey(
      [exp.company, exp.jobTitle, ...(exp.responsibilities || [])].join(' ')
    );
    const distinctiveTokens = combinedExpKey
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !EXP_STOP_WORDS.has(w));
    const resumeOverride = distinctiveTokens.length > 0
      ? resumeExpRanges.find((r) => distinctiveTokens.some((tok) => r.normText.includes(tok)))
      : null;
    const startDate = resumeOverride?.startDate || exp.startDate || '';
    const endDateRaw = resumeOverride?.endDate || (exp.endDate && exp.endDate !== 'Present' ? exp.endDate : '');
    const parsedEnd = endDateRaw ? parseFuzzyDate(endDateRaw) : null;
    const explicitlyEnded = Boolean(endDateRaw) && !/^(?:present|current)$/i.test(endDateRaw);
    const endInPast = Boolean(parsedEnd && parsedEnd.getTime() <= nowDate.getTime());
    const isPrevious = explicitlyEnded || (!resumeOverride && exp.endDate !== 'Present' && endInPast);

    return {
      ...exp,
      startDate,
      endDate: isPrevious ? endDateRaw : exp.endDate,
      current: isPrevious ? false : exp.endDate === 'Present',
      status: isPrevious ? 'previous' : exp.endDate === 'Present' ? 'current' : 'unspecified',
    };
  });

  return {
    snapshot: {
      ...base,
      phone: phoneRes.formatted,
      links,
      summary: authoritativeSummary,
      skills: authoritativeSkills,
      projects: authoritativeProjects,
      resumeProjects: hasResumeData ? (resumeParsed?.projects || []).slice(0, 12) : base.resumeProjects,
      experience: normalizedExperience,
    },
    excludedStaleProjects: Array.from(new Set(excludedStaleProjects)),
    phoneWarning: phoneRes.warning,
    resumeVersion: resumeDoc?.uploadedAt ? new Date(resumeDoc.uploadedAt).toISOString() : null,
  };
}

/**
 * Deterministically extracts structured JD context and ranks the candidate's
 * real verified profile/resume evidence against that specific job description and role focus.
 * Never fabricates skills, experience, projects, or metrics.
 */
export function buildJobToCandidateAlignment({
  jobDescription = '',
  jobTitle = '',
  companyName = '',
  snapshot = {},
  resumeRawText = '',
  roleFocus = 'general',
} = {}) {
  const parsed = parseJobDescriptionHints(jobDescription, { jobTitle, companyName });
  const info = parsed.jobInfo || {};
  const requiredSkills = expandSkillEntries(info.requiredSkills);
  const preferredSkills = expandSkillEntries(info.preferredSkills);
  const hasSubstantialJd = Boolean(
    String(jobDescription || '').trim().length >= 80 ||
      info.responsibilities?.length > 0 ||
      requiredSkills.length > 0
  );

  const jdContext = {
    jobTitle: info.jobTitle || jobTitle || '',
    companyName: info.companyName || companyName || '',
    location: info.location || '',
    employmentType: info.employmentType || '',
    experienceRequirements: info.experienceRequirements || '',
    requiredSkills,
    preferredSkills,
    responsibilities: info.responsibilities || [],
    hasSubstantialJd,
  };

  const jdCorpus = [
    jdContext.jobTitle,
    ...jdContext.requiredSkills,
    ...jdContext.preferredSkills,
    ...jdContext.responsibilities,
    parsed.sanitizedText,
  ]
    .filter(Boolean)
    .join('\n');

  const jdTokens = tokenizeKeywords(jdCorpus);

  // Match verified candidate skills literally appearing in the JD, then prioritize role-specific skills.
  const roleBoostList = ROLE_PRIORITY_SKILLS[roleFocus] || [];
  const skillRankScore = (sk) => {
    const lower = sk.toLowerCase();
    let score = containsWholeTerm(jdCorpus, sk) ? 10 : 0;
    const boostIdx = roleBoostList.findIndex((b) => lower === b || lower.includes(b));
    if (boostIdx !== -1) score += 6 - Math.min(5, Math.floor(boostIdx / 2));
    return score;
  };
  const matchedSkills = (snapshot.skills || [])
    .map((skill, idx) => ({ skill, score: skillRankScore(skill), idx }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx))
    .map((entry) => entry.skill);

  // Identify explicitly listed JD skills absent from verified candidate evidence (never claim these!).
  const candidateCorpus = [
    ...(snapshot.skills || []),
    snapshot.summary || '',
    ...(snapshot.experience || []).flatMap((e) => [e.jobTitle, ...(e.responsibilities || [])]),
    ...(snapshot.resumeExperience || []),
    ...(snapshot.projects || []).flatMap((p) => [p.name, p.description, ...(p.technologies || [])]),
    ...(snapshot.resumeProjects || []),
    resumeRawText || '',
  ]
    .filter(Boolean)
    .join(' ');

  const allJdSkillCandidates = [...requiredSkills, ...preferredSkills];
  const missingSkills = [];
  const seenMissing = new Set();
  for (const sk of allJdSkillCandidates) {
    const clean = String(sk || '').trim();
    if (!clean || clean.length > 40) continue;
    const key = clean.toLowerCase();
    if (seenMissing.has(key)) continue;
    if (!containsWholeTerm(candidateCorpus, clean)) {
      seenMissing.add(key);
      missingSkills.push(clean);
    }
    if (missingSkills.length >= 12) break;
  }

  // Rank structured experience & internships by JD relevance.
  const rankedExp = (snapshot.experience || [])
    .map((exp, idx) => {
      const text = [exp.jobTitle, exp.company, ...(exp.responsibilities || [])].join(' ');
      return { exp, score: scoreOverlap(text, jdTokens, matchedSkills), idx };
    })
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));

  const relevantExperience = rankedExp
    .slice(0, 3)
    .map((r) => r.exp);

  // Rank structured projects by JD relevance.
  const rankedProjects = (snapshot.projects || [])
    .map((proj, idx) => {
      const text = [proj.name, proj.description, ...(proj.technologies || [])].join(' ');
      return { proj, score: scoreOverlap(text, jdTokens, matchedSkills), idx };
    })
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));

  const relevantProjects = rankedProjects
    .slice(0, 3)
    .map((r) => r.proj);

  // Also rank raw parsed experience & project bullets from Resume.parsedData.
  const resumeExperienceHighlights = (snapshot.resumeExperience || [])
    .map((text, idx) => ({ text, score: scoreOverlap(text, jdTokens, matchedSkills), idx }))
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx))
    .slice(0, 4)
    .map((r) => r.text);

  const resumeProjectHighlights = (snapshot.resumeProjects || [])
    .map((text, idx) => ({ text, score: scoreOverlap(text, jdTokens, matchedSkills), idx }))
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx))
    .slice(0, 4)
    .map((r) => r.text);

  return {
    jdContext,
    matchedEvidence: {
      matchedSkills: matchedSkills.slice(0, 15),
      missingSkills,
      relevantExperience,
      relevantProjects,
      resumeExperienceHighlights,
      resumeProjectHighlights,
      education: (snapshot.education || []).slice(0, 2),
      achievements: (snapshot.achievements || []).slice(0, 4),
    },
  };
}

function extractMetricsSet(text = '') {
  const matches = String(text || '').match(METRIC_TOKEN_REGEX) || [];
  return new Set(matches.map((m) => m.toLowerCase().replace(/\s+/g, '')));
}

const GMAIL_SEND_ENDPOINT = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
const SEND_IDEMPOTENCY_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const IN_FLIGHT_LEASE_MS = 2 * 60 * 1000;
const recentSendMap = new Map(); // Fallback strictly for unit tests without active MongoDB db handle

function pruneRecentSends(nowMs = Date.now()) {
  for (const [k, entry] of recentSendMap.entries()) {
    if (!entry || entry.expiresAt <= nowMs) {
      recentSendMap.delete(k);
    }
  }
}

export function __resetEmailSendIdempotencyForTests() {
  recentSendMap.clear();
}

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

function sanitizeHeaderValue(value = '') {
  return String(value || '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

function sanitizeAttachmentFileName(rawName = 'resume.pdf') {
  const cleaned = String(rawName || 'resume.pdf')
    .replace(/[\r\n"\\/:*?<>|]+/g, '_')
    .trim();
  return cleaned.slice(0, 120) || 'resume.pdf';
}

function encodeBase64Url(buffer) {
  return Buffer.from(buffer)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function foldBase64(b64) {
  return b64.match(/.{1,76}/g)?.join('\r\n') || '';
}

function encodeMimeHeaderWord(text = '') {
  const safe = sanitizeHeaderValue(text);
  if (/^[\x20-\x7E]*$/.test(safe)) return safe;
  return `=?UTF-8?B?${Buffer.from(safe, 'utf8').toString('base64')}?=`;
}

async function readStreamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

/**
 * Builds an RFC 2822 MIME message (plain text or multipart/mixed with resume attachment).
 * Strips CR/LF from headers to prevent header injection.
 */
export function buildMimeMessageWithAttachment({
  to,
  subject,
  body,
  attachment = null,
}) {
  const safeTo = sanitizeHeaderValue(to);
  const safeSubject = encodeMimeHeaderWord(subject);
  const normalizedBody = String(body || '').replace(/\r?\n/g, '\r\n');

  if (!attachment?.buffer || !attachment.fileName) {
    return [
      `To: ${safeTo}`,
      `Subject: ${safeSubject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: 8bit',
      '',
      normalizedBody,
    ].join('\r\n');
  }

  const boundary = `autofy_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const safeFileName = sanitizeAttachmentFileName(attachment.fileName);
  const mimeType =
    attachment.mimeType === RESUME_MIME_TYPES.DOCX
      ? RESUME_MIME_TYPES.DOCX
      : RESUME_MIME_TYPES.PDF;
  const encodedFile = foldBase64(attachment.buffer.toString('base64'));

  return [
    `To: ${safeTo}`,
    `Subject: ${safeSubject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    normalizedBody,
    '',
    `--${boundary}`,
    `Content-Type: ${mimeType}; name="${safeFileName}"`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename="${safeFileName}"`,
    '',
    encodedFile,
    '',
    `--${boundary}--`,
  ].join('\r\n');
}

const EMAIL_EXTRACT_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g;
const HIRING_EMAIL_PRIORITY_RE = /^(hr|hiring|careers?|jobs?|talent|recruit(er|ing|ment)?|people|apply|team|hello|contact|founder|ceo|cto)@/i;
const IGNORED_EMAIL_RE = /^(noreply|no-reply|donotreply|do-not-reply|privacy|legal|abuse|security|billing|support@example\.)/i;

/**
 * Extracts real, deduplicated contact email addresses literally present in text.
 * Ranks hiring/recruiter addresses first and never invents or guesses addresses.
 */
export function extractContactEmailsFromText(text = '') {
  const matches = String(text || '').match(EMAIL_EXTRACT_REGEX) || [];
  const seen = new Set();
  const ranked = [];
  for (const raw of matches) {
    const cleaned = raw.trim().replace(/[.,;:!?)]+$/, '');
    const lower = cleaned.toLowerCase();
    if (!lower || seen.has(lower) || IGNORED_EMAIL_RE.test(lower)) continue;
    if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.svg')) continue;
    seen.add(lower);
    ranked.push({
      email: lower,
      priority: HIRING_EMAIL_PRIORITY_RE.test(lower) ? 0 : 1,
    });
  }
  return ranked
    .sort((a, b) => a.priority - b.priority)
    .map((item) => item.email)
    .slice(0, 200);
}

/**
 * Ensures job/internship application emails open with the requested phrase
 * "I am excited to apply" without rewriting the rest of the generated body.
 */
export function applyRequestedOpeningSentence(body = '') {
  const text = String(body || '').trim();
  if (!text) return '';
  if (/\bi\s+am\s+excited\s+to\s+apply\b/i.test(text.slice(0, 220))) {
    return text;
  }
  const legacyOpenRe =
    /\b(?:i\s+am\s+(?:interested\s+in\s+applying|writing\s+to\s+apply|reaching\s+out\s+to\s+apply|applying))\b/i;
  if (legacyOpenRe.test(text.slice(0, 240))) {
    return text.replace(legacyOpenRe, 'I am excited to apply');
  }
  return text;
}

/**
 * Appends any missing verified contact signature lines (Phone, Portfolio, GitHub, LinkedIn)
 * cleanly without duplicating values already present in the body or inventing emails.
 */
export function ensureVerifiedContactSignature(
  body = '',
  { phone = '', portfolio = '', github = '', linkedin = '' } = {}
) {
  const text = String(body || '').trim();
  if (!text) return '';
  const lower = text.toLowerCase();
  const missingLines = [];

  const cleanPhone = String(phone || '').trim();
  const phoneDigits = cleanPhone.replace(/\D+/g, '').slice(-10);
  if (cleanPhone && (!phoneDigits || !text.replace(/\D+/g, '').includes(phoneDigits))) {
    missingLines.push(`Phone: ${cleanPhone}`);
  }
  const addLinkLine = (label, rawUrl) => {
    const clean = String(rawUrl || '').trim();
    if (!clean || !/^https?:\/\//i.test(clean)) return;
    const comparable = clean.replace(/^https?:\/\/(?:www\.)?/i, '').replace(/\/+$/, '').toLowerCase();
    if (comparable && !lower.includes(comparable)) {
      missingLines.push(`${label}: ${clean}`);
    }
  };
  addLinkLine('Portfolio', portfolio);
  addLinkLine('GitHub', github);
  addLinkLine('LinkedIn', linkedin);

  if (missingLines.length === 0) return text;
  return `${text}\n${missingLines.join('\n')}`;
}

/**
 * Generates a tailored, factual job application email using Gemini,
 * the authenticated user's profile, and their uploaded resume.
 */
export async function generateApplicationEmail(
  {
    userId,
    recipientEmail = '',
    recipientEmails = [],
    jobTitle = '',
    companyName = '',
    jobDescription = '',
    notes = '',
  },
  {
    config = env,
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    aiRunner = runGeminiApplicationEmail,
  } = {}
) {
  assertDatabaseConnected();

  const [profileDoc, resumeDoc] = await Promise.all([
    ProfileModel.findOne({ userId }).lean(),
    ResumeModel.findOne({ userId }).select('+storedFileKey +rawText').lean(),
  ]);

  const resumeRawText = sanitizeUntrustedText(String(resumeDoc?.rawText || ''), 6000);
  const {
    snapshot,
    excludedStaleProjects,
    phoneWarning,
    resumeVersion,
  } = buildAuthoritativeEmailSnapshot({ profileDoc, resumeDoc });
  if (!snapshot.hasEvidence && !resumeRawText) {
    throw new AppError(
      400,
      'Upload a resume or complete your profile before generating an application email.',
      { code: 'INSUFFICIENT_PROFILE_DATA' }
    );
  }

  // Include numeric metrics literally present in uploaded raw resume text so real metrics aren't falsely flagged.
  const combinedAllowedMetrics = new Set([
    ...(snapshot.allowedMetrics || []),
    ...extractMetricsSet(resumeRawText),
  ]);

  const { intent: emailIntent, roleFocus, pretendVacancyExists } = classifyEmailIntentAndRole({
    jobTitle,
    jobDescription,
    notes,
  });

  const { jdContext, matchedEvidence } = buildJobToCandidateAlignment({
    jobDescription,
    jobTitle,
    companyName,
    snapshot,
    resumeRawText,
    roleFocus,
  });

  const combinedSourceText = `${jobDescription}\n${notes}`;
  const regexEmails = extractContactEmailsFromText(combinedSourceText);
  const manualEmails = Array.from(
    new Set(
      [recipientEmail, ...(Array.isArray(recipientEmails) ? recipientEmails : [])]
        .map((e) => String(e || '').trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    )
  );

  const rawStoredKey = String(resumeDoc?.storedFileKey || '');
  const isLocalOnlyInProd = Boolean(
    rawStoredKey &&
      config?.isProduction &&
      !isGridFsStorageKey(rawStoredKey) &&
      !isR2StorageKey(rawStoredKey)
  );
  const hasResume = Boolean(rawStoredKey) && !isLocalOnlyInProd;
  const baseAiArgs = {
    recipientEmail: manualEmails[0] || regexEmails[0] || '',
    jobTitle: jdContext.jobTitle || jobTitle,
    companyName: jdContext.companyName || companyName,
    jobDescription,
    notes,
    snapshot,
    jdContext,
    matchedEvidence,
    resumeRawText,
    hasResume,
    emailIntent,
    roleFocus,
    pretendVacancyExists,
  };

  const requestStartedAt = Date.now();
  const totalBudgetMs = 38000;
  let aiResult = await aiRunner(baseAiArgs, { totalTimeoutMs: totalBudgetMs });
  let cleaned = cleanPlainTextEmail({ subject: aiResult.subject, body: aiResult.body });
  let qualityCheck = verifyGeneratedEmailQuality({
    subject: cleaned.subject,
    body: cleaned.body,
    intent: emailIntent,
    pretendVacancyExists,
    experienceEntries: snapshot.experience || [],
    excludedStaleProjects,
    verifiedPhone: snapshot.phone,
  });

  // One automatic targeted correction pass if critical quality, style, stale-project,
  // or employment-status issues were detected AND sufficient deadline budget remains.
  let revised = false;
  const remainingForRevisionMs = totalBudgetMs - (Date.now() - requestStartedAt);
  if (qualityCheck.critical && remainingForRevisionMs >= 10000) {
    try {
      const retryResult = await aiRunner(
        {
          ...baseAiArgs,
          correctionIssues: qualityCheck.criticalIssues,
        },
        {
          totalTimeoutMs: remainingForRevisionMs,
          maxTransientRetries: 0,
          retryOnInvalidOutput: false,
        }
      );
      if (retryResult?.subject && retryResult?.body) {
        aiResult = retryResult;
        cleaned = cleanPlainTextEmail({ subject: aiResult.subject, body: aiResult.body });
        qualityCheck = verifyGeneratedEmailQuality({
          subject: cleaned.subject,
          body: cleaned.body,
          intent: emailIntent,
          pretendVacancyExists,
          experienceEntries: snapshot.experience || [],
          excludedStaleProjects,
          verifiedPhone: snapshot.phone,
        });
        revised = true;
      }
    } catch {
      // Keep first sanitized draft with explicit warnings instead of failing the request.
    }
  }

  // Strict grounding check: keep AI-reported emails ONLY if they literally appear in user input.
  const sourceLower = combinedSourceText.toLowerCase();
  const verifiedAiEmails = (Array.isArray(aiResult.extractedRecipientEmails)
    ? aiResult.extractedRecipientEmails
    : []
  )
    .map((e) => String(e || '').trim().toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && sourceLower.includes(e));

  const extractedRecipientEmails = Array.from(new Set([...regexEmails, ...verifiedAiEmails])).slice(0, 200);

  // Enforce requested opening sentence for job/internship applications without rewriting the rest.
  let finalBody = String(cleaned.body || '');
  if (emailIntent === 'job_application' || emailIntent === 'internship_application') {
    finalBody = applyRequestedOpeningSentence(finalBody);
  }
  finalBody = ensureVerifiedContactSignature(finalBody, {
    phone: snapshot.phone || '',
    portfolio: snapshot.links?.portfolio || '',
    github: snapshot.links?.github || '',
    linkedin: snapshot.links?.linkedin || '',
  });

  // Surface honest warnings (never fake quality scores or guarantees).
  const warnings = [
    ...(isLocalOnlyInProd
      ? ['Your saved resume references local disk storage and is unavailable on the server. Please re-upload your resume once so Auto Email can attach it.']
      : []),
    ...(Array.isArray(aiResult.warnings) ? aiResult.warnings : []),
    ...cleaned.cleanupWarnings,
    ...qualityCheck.issues,
    ...(phoneWarning ? [phoneWarning] : []),
  ];
  const jdMetrics = extractMetricsSet(jobDescription);
  const generatedMetrics = extractMetricsSet(cleaned.body || '');
  for (const metric of generatedMetrics) {
    if (!combinedAllowedMetrics.has(metric) && !jdMetrics.has(metric)) {
      warnings.push(
        `Metric "${metric}" was not found in your saved profile or resume — review before sending.`
      );
    }
  }

  return {
    subject: sanitizeHeaderValue(cleaned.subject),
    body: finalBody,
    evidenceSources: aiResult.evidenceSources || [],
    warnings: Array.from(new Set(warnings)).slice(0, 8),
    extracted: {
      jobTitle: String(aiResult.extractedJobTitle || jdContext.jobTitle || jobTitle || '').trim(),
      companyName: String(aiResult.extractedCompanyName || jdContext.companyName || companyName || '').trim(),
      recipientEmails: extractedRecipientEmails,
    },
    resolvedRecipients: manualEmails.length > 0 ? manualEmails : extractedRecipientEmails,
    resume: hasResume
      ? {
          available: true,
          fileName: resumeDoc.originalFileName || 'resume.pdf',
          mimeType: resumeDoc.mimeType || RESUME_MIME_TYPES.PDF,
          sizeBytes: resumeDoc.fileSizeBytes || 0,
          version: resumeVersion,
        }
      : {
          available: false,
          fileName: null,
          mimeType: null,
          sizeBytes: 0,
          version: null,
        },
    meta: {
      provider: aiResult.provider || 'gemini',
      model: aiResult.model || null,
      intent: emailIntent,
      roleFocus,
      revised,
    },
  };
}

/**
 * Sends a reviewed email directly via the Gmail REST API (`users.messages.send`)
 * using the authenticated user's short-lived OAuth `gmail.send` token.
 * Reads the user's private saved resume directly from storage when `attachResume` is true.
 * Never creates a Gmail draft, never persists the Gmail token, and prevents duplicate
 * sends via `idempotencyKey`.
 */
export async function sendGmailEmail(
  {
    userId,
    recipientEmail,
    subject,
    body,
    gmailAccessToken = '',
    attachResume = true,
    idempotencyKey = '',
  },
  {
    config = env,
    ResumeModel = Resume,
    SendRecordModel = EmailSendRecord,
    openStream = openResumeReadStream,
    fetchImpl = globalThis.fetch,
    resolveServerToken = getValidServerGmailAccessToken,
  } = {}
) {
  assertDatabaseConnected();

  const cleanKey = String(idempotencyKey || '').trim().slice(0, 160);
  const cacheKey = cleanKey ? `${String(userId)}:${cleanKey}` : '';
  const nowMs = Date.now();
  const usePersistentIdempotency = Boolean(
    cleanKey &&
      SendRecordModel &&
      (SendRecordModel !== EmailSendRecord || Boolean(mongoose.connection.db))
  );
  pruneRecentSends(nowMs);

  // Persistent MongoDB idempotency survives Render restarts/cold starts and horizontal scaling.
  if (usePersistentIdempotency) {
    const existing = await SendRecordModel.findOne({ userId, idempotencyKey: cleanKey }).lean();
    if (existing) {
      if (existing.status === 'sent' && existing.messageId) {
        return {
          sent: true,
          messageId: existing.messageId,
          threadId: existing.threadId || null,
          attachedResume: Boolean(existing.attachedResume),
          fileName: existing.fileName || null,
          sentAt: existing.sentAt ? new Date(existing.sentAt).toISOString() : new Date(nowMs).toISOString(),
          duplicatePrevented: true,
        };
      }
      if (
        existing.status === 'in_flight' &&
        existing.expiresAt &&
        new Date(existing.expiresAt).getTime() > nowMs
      ) {
        throw new AppError(409, 'This email is already being sent. Please wait a moment.', {
          code: 'DUPLICATE_SEND_IN_PROGRESS',
        });
      }
    }
    try {
      await SendRecordModel.create({
        userId,
        idempotencyKey: cleanKey,
        status: 'in_flight',
        expiresAt: new Date(nowMs + IN_FLIGHT_LEASE_MS),
      });
    } catch (err) {
      if (err?.code === 11000) {
        throw new AppError(409, 'This email is already being sent. Please wait a moment.', {
          code: 'DUPLICATE_SEND_IN_PROGRESS',
        });
      }
    }
  } else if (cacheKey && recentSendMap.has(cacheKey)) {
    const existing = recentSendMap.get(cacheKey);
    if (existing.status === 'sent' && existing.result) {
      return { ...existing.result, duplicatePrevented: true };
    }
    throw new AppError(409, 'This email is already being sent. Please wait a moment.', {
      code: 'DUPLICATE_SEND_IN_PROGRESS',
    });
  } else if (cacheKey) {
    recentSendMap.set(cacheKey, {
      status: 'in_flight',
      expiresAt: nowMs + IN_FLIGHT_LEASE_MS,
    });
  }

  try {
    let attachment = null;
    let resumeMeta = { attached: false, fileName: null };

    if (attachResume) {
      const resumeDoc = await ResumeModel.findOne({ userId }).select('+storedFileKey').lean();
      if (!resumeDoc?.storedFileKey) {
        throw new AppError(
          404,
          'No uploaded resume found to attach. Upload your resume before sending with attachment enabled.',
          { code: 'RESUME_NOT_FOUND' }
        );
      }
      const keyStr = String(resumeDoc.storedFileKey);
      const unwrappedKey = keyStr.replace(/^(?:gridfs|r2):/i, '');
      const keyOwnerPrefix = unwrappedKey.split('/')[0] || '';
      if (/^[a-f0-9]{24}$/i.test(keyOwnerPrefix) && keyOwnerPrefix !== String(userId)) {
        throw new AppError(403, 'Resume file ownership check failed.', {
          code: 'RESUME_ACCESS_DENIED',
        });
      }
      const stream = await openStream(keyStr, {
        baseDir: config.resumeStorageDir,
        config,
        r2Config: config.r2,
      });
      const buffer = await readStreamToBuffer(stream);
      if (!buffer || buffer.length === 0) {
        throw new AppError(404, 'Resume file was not found in private storage.', {
          code: 'RESUME_FILE_MISSING',
        });
      }
      attachment = {
        fileName: resumeDoc.originalFileName || 'resume.pdf',
        mimeType: resumeDoc.mimeType || RESUME_MIME_TYPES.PDF,
        buffer,
      };
      resumeMeta = {
        attached: true,
        fileName: sanitizeAttachmentFileName(attachment.fileName),
      };
    }

    const mimeMessage = buildMimeMessageWithAttachment({
      to: recipientEmail,
      subject,
      body,
      attachment,
    });

    const usingServerConnection = !String(gmailAccessToken || '').trim();
    let activeAccessToken = usingServerConnection
      ? await resolveServerToken({ userId, forceRefresh: false })
      : String(gmailAccessToken).trim();

    const postToGmail = async (token) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);
      try {
        return await fetchImpl(GMAIL_SEND_ENDPOINT, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            raw: encodeBase64Url(Buffer.from(mimeMessage, 'utf8')),
          }),
          signal: controller.signal,
        });
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw new AppError(504, 'Gmail send request timed out. Check your Sent folder before retrying.', {
            code: 'GMAIL_TIMEOUT',
          });
        }
        throw new AppError(502, 'Unable to reach Gmail API right now.', {
          code: 'GMAIL_UNREACHABLE',
        });
      } finally {
        clearTimeout(timeoutId);
      }
    };

    let response = await postToGmail(activeAccessToken);

    // If Gmail returned 401 (expired token rejected before delivery) on a server-managed
    // connection, force-refresh once and retry this single send automatically.
    if (response.status === 401 && usingServerConnection) {
      activeAccessToken = await resolveServerToken({ userId, forceRefresh: true });
      response = await postToGmail(activeAccessToken);
    }

    if (!response.ok) {
      if (response.status === 401) {
        // Return HTTP 403 (never 401) so the extension does not confuse an expired
        // Gmail OAuth token with an expired Autofy application session.
        throw new AppError(
          403,
          'Gmail authorization expired. Reconnect Gmail send permission to continue.',
          { code: 'GMAIL_TOKEN_EXPIRED' }
        );
      }
      if (response.status === 403) {
        throw new AppError(
          403,
          'Gmail send permission was denied or revoked. Reauthorize with gmail.send and ensure Gmail API is enabled and your account is listed as an OAuth test user if unverified.',
          { code: 'GMAIL_AUTH_FAILED' }
        );
      }
      if (response.status === 429) {
        const rawRetryAfter = response?.headers?.get?.('retry-after');
        let retryAfterSeconds;
        if (rawRetryAfter) {
          const asNum = Number(String(rawRetryAfter).trim());
          if (Number.isFinite(asNum) && asNum > 0) {
            retryAfterSeconds = Math.ceil(asNum);
          } else {
            const asDate = Date.parse(String(rawRetryAfter).trim());
            if (Number.isFinite(asDate) && asDate > Date.now()) {
              retryAfterSeconds = Math.ceil((asDate - Date.now()) / 1000);
            }
          }
        }
        throw new AppError(429, 'Gmail API rate limit reached. Please try again shortly.', {
          code: 'GMAIL_RATE_LIMITED',
          retryAfterSeconds,
        });
      }
      throw new AppError(502, 'Gmail API could not send the email. Please try again.', {
        code: 'GMAIL_PROVIDER_ERROR',
      });
    }

    const payload = await response.json();
    if (!payload?.id) {
      throw new AppError(502, 'Gmail did not confirm delivery of this message. Check your Sent folder before retrying.', {
        code: 'GMAIL_UNCONFIRMED_SEND',
      });
    }

    const result = {
      sent: true,
      messageId: payload.id,
      threadId: payload.threadId || null,
      attachedResume: resumeMeta.attached,
      fileName: resumeMeta.fileName,
      sentAt: new Date().toISOString(),
    };

    if (usePersistentIdempotency) {
      await SendRecordModel.updateOne(
        { userId, idempotencyKey: cleanKey },
        {
          $set: {
            status: 'sent',
            messageId: result.messageId,
            threadId: result.threadId,
            attachedResume: result.attachedResume,
            fileName: result.fileName,
            sentAt: new Date(result.sentAt),
            expiresAt: new Date(Date.now() + SEND_IDEMPOTENCY_TTL_MS),
          },
        }
      ).catch(() => {});
    } else if (cacheKey) {
      recentSendMap.set(cacheKey, {
        status: 'sent',
        expiresAt: Date.now() + SEND_IDEMPOTENCY_TTL_MS,
        result,
      });
    }

    return result;
  } catch (error) {
    const isAmbiguousDelivery =
      error?.code === 'GMAIL_TIMEOUT' ||
      error?.code === 'GMAIL_UNCONFIRMED_SEND';
    if (usePersistentIdempotency && !isAmbiguousDelivery) {
      await SendRecordModel.deleteOne({ userId, idempotencyKey: cleanKey, status: 'in_flight' }).catch(() => {});
    }
    if (cacheKey && recentSendMap.get(cacheKey)?.status === 'in_flight') {
      recentSendMap.delete(cacheKey);
    }
    throw error;
  }
}

/**
 * Verifies persisted delivery status for uncertain/unconfirmed email sends using
 * user-scoped `EmailSendRecord` entries (survives backend restarts).
 * Never fabricates confirmation and transparently notes that Gmail's send-only
 * scope (`gmail.send`) cannot read/list the Sent folder directly.
 */
export async function verifyEmailSendStatus(
  { userId, idempotencyKeys = [] },
  { SendRecordModel = EmailSendRecord } = {}
) {
  assertDatabaseConnected();
  const cleanKeys = Array.from(
    new Set(
      (Array.isArray(idempotencyKeys) ? idempotencyKeys : [])
        .map((k) => String(k || '').trim().slice(0, 160))
        .filter((k) => k.length >= 8)
    )
  ).slice(0, 200);

  const statuses = {};
  if (cleanKeys.length === 0) {
    return {
      statuses,
      gmailReadScopeAvailable: false,
      note: 'Gmail authorization uses send-only scope (gmail.send).',
    };
  }

  const nowMs = Date.now();
  const usePersistent = Boolean(
    SendRecordModel &&
      (SendRecordModel !== EmailSendRecord || Boolean(mongoose.connection.db))
  );

  if (usePersistent) {
    const docs = await SendRecordModel.find({
      userId,
      idempotencyKey: { $in: cleanKeys },
    }).lean();
    const byKey = new Map(docs.map((d) => [d.idempotencyKey, d]));
    for (const key of cleanKeys) {
      const doc = byKey.get(key);
      if (!doc) {
        statuses[key] = { status: 'not_found', messageId: null };
      } else if (doc.status === 'sent' && doc.messageId) {
        statuses[key] = {
          status: 'sent',
          messageId: doc.messageId,
          threadId: doc.threadId || null,
          attachedResume: Boolean(doc.attachedResume),
          fileName: doc.fileName || null,
          sentAt: doc.sentAt ? new Date(doc.sentAt).toISOString() : null,
        };
      } else if (
        doc.status === 'in_flight' &&
        doc.expiresAt &&
        new Date(doc.expiresAt).getTime() > nowMs
      ) {
        statuses[key] = {
          status: 'in_flight',
          messageId: null,
          expiresAt: new Date(doc.expiresAt).toISOString(),
        };
      } else {
        statuses[key] = { status: 'unknown', messageId: null };
      }
    }
  } else {
    pruneRecentSends(nowMs);
    for (const key of cleanKeys) {
      const entry = recentSendMap.get(`${String(userId)}:${key}`);
      if (!entry) {
        statuses[key] = { status: 'not_found', messageId: null };
      } else if (entry.status === 'sent' && entry.result?.messageId) {
        statuses[key] = {
          status: 'sent',
          messageId: entry.result.messageId,
          threadId: entry.result.threadId || null,
          attachedResume: Boolean(entry.result.attachedResume),
          fileName: entry.result.fileName || null,
          sentAt: entry.result.sentAt || null,
        };
      } else {
        statuses[key] = { status: 'in_flight', messageId: null };
      }
    }
  }

  return {
    statuses,
    gmailReadScopeAvailable: false,
    note: 'Verified against persisted delivery records. Gmail send-only scope (gmail.send) cannot search the Sent folder directly.',
  };
}

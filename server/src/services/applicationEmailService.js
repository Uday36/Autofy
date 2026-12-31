import mongoose from 'mongoose';
import { RESUME_MIME_TYPES } from '../../../shared/constants.js';
import {
  cleanPlainTextEmail,
  normalizePhoneNumber,
  normalizeProfileUrl,
  verifyGeneratedEmailQuality,
} from '../../../shared/contactFormat.js';
import { EmailSendRecord } from '../models/EmailSendRecord.js';
import { ProfessionalProfile } from '../models/ProfessionalProfile.js';
import { Resume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
import { runGeminiApplicationEmail } from './aiProviderService.js';
import { buildVerifiedCandidateSnapshot } from './applicationAnswerGuardService.js';
import { getValidServerGmailAccessToken } from './gmailConnectionService.js';
import { parseJobDescriptionHints, sanitizeUntrustedText } from './jobDescriptionParser.js';
import { openResumeReadStream } from './storageService.js';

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

/**
 * Builds an Auto Email candidate snapshot where the LATEST uploaded resume is
 * authoritative for resume-derived data (projects, skills, employment dates, links, phone),
 * while preserving explicit `source: 'manual'` profile entries.
 *
 * Prevents stale older-resume entries previously synced as `user_confirmed` (e.g. an old
 * project removed from the newest resume or outdated `current: true` employment status)
 * from leaking into newly generated emails.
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
  const resumeCorpusLower = `${resumeRawText}\n${JSON.stringify(resumeParsed || {})}`.toLowerCase();

  const base = buildVerifiedCandidateSnapshot(profileDoc, resumeParsed);

  // 1. Normalize phone & links cleanly (prefer latest resume phone/link if profile came from old resume).
  const rawPhone =
    (resumeParsed?.phone && (!profileDoc?.personal?.phone || profileDoc?.fieldOrigins?.['personal.phone'] === 'resume'))
      ? resumeParsed.phone
      : (base.phone || resumeParsed?.phone || '');
  const phoneRes = normalizePhoneNumber(rawPhone);
  const links = {
    linkedin: normalizeProfileUrl(base.links?.linkedin || resumeParsed?.links?.linkedin || ''),
    github: normalizeProfileUrl(base.links?.github || resumeParsed?.links?.github || ''),
    portfolio: normalizeProfileUrl(base.links?.portfolio || resumeParsed?.links?.portfolio || ''),
  };

  // 2. Projects: latest resume projects are authoritative; keep profile projects ONLY when
  //    explicitly manual OR still evidenced in the latest uploaded resume.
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
      const key = normalizeEntityKey(pName);
      const presentInLatestResume = key.length >= 3 && resumeCorpusLower.includes(key.split(/\s+/)[0]);
      if (presentInLatestResume) {
        keptProfileProjects.push({
          name: pName,
          description: String(p.description || '').trim(),
          technologies: Array.isArray(p.technologies) ? p.technologies : [],
          source: 'profile.projects.verified',
        });
      } else {
        excludedStaleProjects.push(pName);
      }
    }

    const seenProj = new Set(keptProfileProjects.map((p) => normalizeEntityKey(p.name)));
    const resumeProjEntries = [];
    for (const rawProj of resumeParsed?.projects || []) {
      const str = String(rawProj || '').trim();
      if (!str) continue;
      const namePart = str.split(/\s*(?:—|–|:|\s-\s)\s*/)[0].trim();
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

  // 3. Skills: when a resume exists, keep skills evidenced in the latest resume + explicit manual skills.
  //    (Avoids carrying stale technologies removed from the latest resume.)
  let authoritativeSkills = base.skills || [];
  if (hasResumeData && Array.isArray(resumeParsed?.skills) && resumeParsed.skills.length > 0) {
    const resumeSkillSet = new Set(resumeParsed.skills.map((s) => String(s || '').trim().toLowerCase()));
    const kept = [];
    const seen = new Set();
    const pushSkill = (raw) => {
      const s = String(raw || '').trim();
      const key = s.toLowerCase();
      if (!s || seen.has(key)) return;
      seen.add(key);
      kept.push(s);
    };
    for (const s of resumeParsed.skills) pushSkill(s);
    for (const s of base.skills || []) {
      const key = String(s || '').trim().toLowerCase();
      if (resumeSkillSet.has(key) || (key.length >= 2 && containsWholeTerm(resumeRawText, s))) {
        pushSkill(s);
      }
    }
    authoritativeSkills = kept.slice(0, 60);
  }

  // 4. Experience & Internships: reconcile employment dates & current/previous status.
  //    If the latest resume gives an explicit endDate (e.g. Aug 2026 - Dec 2026), NEVER leave
  //    a conflicting `current: true` status from an older profile sync!
  const resumeExpRanges = [];
  for (const rawExp of resumeParsed?.experience || []) {
    const str = String(rawExp || '').trim();
    const dateRange = /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s*(?:19|20)\d{2})\s*(?:[-–—]|\bto\b)\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s*(?:19|20)\d{2})/i.exec(str);
    if (!dateRange) continue;
    const normText = normalizeEntityKey(str.replace(dateRange[0], ''));
    resumeExpRanges.push({ normText, startDate: dateRange[1], endDate: dateRange[2] });
  }

  const normalizedExperience = (base.experience || []).map((exp) => {
    const compTok = normalizeEntityKey(exp.company).split(/\s+/).find((w) => w.length >= 4);
    const resumeOverride = compTok
      ? resumeExpRanges.find((r) => r.normText.includes(compTok))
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
      skills: authoritativeSkills,
      projects: authoritativeProjects,
      resumeProjects: hasResumeData ? (resumeParsed?.projects || []).slice(0, 12) : base.resumeProjects,
      experience: normalizedExperience,
    },
    excludedStaleProjects,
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
    .slice(0, 10);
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

  const hasResume = Boolean(resumeDoc?.storedFileKey);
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

  let aiResult = await aiRunner(baseAiArgs);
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
  // or employment-status issues were detected before showing the email to the user.
  let revised = false;
  if (qualityCheck.critical) {
    try {
      const retryResult = await aiRunner({
        ...baseAiArgs,
        correctionIssues: qualityCheck.criticalIssues,
      });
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

  const extractedRecipientEmails = Array.from(new Set([...regexEmails, ...verifiedAiEmails])).slice(0, 10);

  // Surface honest warnings (never fake quality scores or guarantees).
  const warnings = [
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
    body: cleaned.body,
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
      if (resumeDoc?.storedFileKey) {
        const stream = await openStream(resumeDoc.storedFileKey);
        const buffer = await readStreamToBuffer(stream);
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
        throw new AppError(429, 'Gmail API rate limit reached. Please try again shortly.', {
          code: 'GMAIL_RATE_LIMITED',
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

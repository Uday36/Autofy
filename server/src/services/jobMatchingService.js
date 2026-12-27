import { JOB_FIT_LEVELS, SKILL_CATEGORIES } from '../../../shared/constants.js';
import { sanitizeUntrustedText } from './jobDescriptionParser.js';

const STOP_WORDS = new Set([
  'with',
  'using',
  'experience',
  'knowledge',
  'skills',
  'skill',
  'strong',
  'proficiency',
  'proficient',
  'understanding',
  'ability',
  'years',
  'year',
  'working',
  'basic',
  'advanced',
  'and',
  'the',
  'for',
  'from',
  'into',
  'that',
  'this',
  'have',
  'plus',
]);

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeTerm(haystack, term) {
  if (!haystack || !term) return false;
  const escaped = escapeRegex(term);
  // Allow symbols like C++, C#, Node.js, .NET cleanly at token boundaries.
  const regex = new RegExp(`(?:^|[\\s,/()\\-])${escaped}(?=$|[\\s,/()\\-.])`, 'i');
  return regex.test(haystack);
}

/**
 * Builds an explicit, source-labeled evidence corpus strictly from the authenticated
 * user's actual MongoDB profile and parsed resume.
 */
export function buildCandidateEvidence(profile = null, resumeParsedData = null) {
  const buckets = [];

  const pushBucket = (source, rawItems) => {
    const joined = normalizeText(
      (Array.isArray(rawItems) ? rawItems : [rawItems])
        .filter(Boolean)
        .join(' ')
    );
    if (joined) {
      buckets.push({ source, text: joined });
    }
  };

  if (profile) {
    for (const cat of SKILL_CATEGORIES) {
      const list = profile.skills?.[cat];
      if (Array.isArray(list) && list.length > 0) {
        pushBucket(`profile.skills.${cat}`, list);
      }
    }

    pushBucket('profile.summary', profile.summary);

    if (Array.isArray(profile.education)) {
      pushBucket(
        'profile.education',
        profile.education.flatMap((e) => [e.institution, e.degree, e.field])
      );
    }
    if (Array.isArray(profile.experience)) {
      pushBucket(
        'profile.experience',
        profile.experience.flatMap((e) => [e.company, e.jobTitle, ...(e.responsibilities || [])])
      );
    }
    if (Array.isArray(profile.internships)) {
      pushBucket(
        'profile.internships',
        profile.internships.flatMap((e) => [e.company, e.jobTitle, ...(e.responsibilities || [])])
      );
    }
    if (Array.isArray(profile.projects)) {
      pushBucket(
        'profile.projects',
        profile.projects.flatMap((p) => [p.name, p.description, ...(p.technologies || [])])
      );
    }
    if (Array.isArray(profile.certifications)) {
      pushBucket(
        'profile.certifications',
        profile.certifications.flatMap((c) => [c.name, c.issuer])
      );
    }
    if (Array.isArray(profile.achievements)) {
      pushBucket(
        'profile.achievements',
        profile.achievements.flatMap((a) => [a.title, a.description])
      );
    }
    if (Array.isArray(profile.languages)) {
      pushBucket(
        'profile.languages',
        profile.languages.map((l) => l.name)
      );
    }
  }

  if (resumeParsedData) {
    pushBucket('resume.summary', resumeParsedData.summary);
    pushBucket('resume.skills', resumeParsedData.skills);
    pushBucket('resume.education', resumeParsedData.education);
    pushBucket('resume.experience', resumeParsedData.experience);
    pushBucket('resume.projects', resumeParsedData.projects);
    pushBucket('resume.certifications', resumeParsedData.certifications);
    pushBucket('resume.achievements', resumeParsedData.achievements);
    pushBucket('resume.languages', resumeParsedData.languages);
  }

  return {
    buckets,
    hasEvidence: buckets.length > 0,
  };
}

/**
 * Checks whether a claimed skill has real textual evidence in candidate data.
 * Returns { status: 'confirmed' | 'partial' | 'missing', source }.
 */
export function verifySkillEvidence(skillName, evidenceCorpus) {
  if (!evidenceCorpus?.hasEvidence) {
    return { status: 'missing', source: '' };
  }

  const normalizedSkill = normalizeText(skillName);
  if (!normalizedSkill) {
    return { status: 'missing', source: '' };
  }

  // Exact/whole-term match check first.
  for (const bucket of evidenceCorpus.buckets) {
    if (containsWholeTerm(bucket.text, normalizedSkill)) {
      return { status: 'confirmed', source: bucket.source };
    }
  }

  // Token-level overlap check for multi-word requirements (e.g. "REST API design").
  const tokens = normalizedSkill
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));

  if (tokens.length >= 2) {
    let bestHits = 0;
    let bestSource = '';

    for (const bucket of evidenceCorpus.buckets) {
      let hits = 0;
      for (const token of tokens) {
        if (containsWholeTerm(bucket.text, token)) {
          hits += 1;
        }
      }
      if (hits > bestHits) {
        bestHits = hits;
        bestSource = bucket.source;
      }
    }

    if (bestHits > 0 && bestHits < tokens.length) {
      return { status: 'partial', source: bestSource };
    }
    if (bestHits === tokens.length && bestHits >= 2) {
      return { status: 'confirmed', source: bestSource };
    }
  }

  return { status: 'missing', source: '' };
}

function sanitizeProbabilityLanguage(summary) {
  // Never present an AI-generated percentage as an objective hiring probability.
  return sanitizeUntrustedText(summary, 1000).replace(
    /\b\d{1,3}\s*%\s*(?:chance|probability|likelihood)(?:\s+of\s+(?:getting\s+)?(?:hired|selected|interview))?/gi,
    'qualitative evidence assessment'
  );
}

function computeHonestFitLevel({ hasEvidence, counts }) {
  if (!hasEvidence) {
    return JOB_FIT_LEVELS.INSUFFICIENT_PROFILE_DATA;
  }

  const mandatoryTotal =
    counts.mandatoryMatched + counts.mandatoryPartial + counts.mandatoryMissing;
  if (mandatoryTotal === 0) {
    const anyMatch = counts.preferredMatched + counts.preferredPartial;
    return anyMatch > 0
      ? JOB_FIT_LEVELS.MODERATE_EVIDENCE
      : JOB_FIT_LEVELS.LIMITED_EVIDENCE;
  }

  const confirmedRatio = counts.mandatoryMatched / mandatoryTotal;
  const coveredRatio =
    (counts.mandatoryMatched + counts.mandatoryPartial * 0.5) / mandatoryTotal;

  if (confirmedRatio >= 0.75 && counts.mandatoryMissing <= 1) {
    return JOB_FIT_LEVELS.STRONG_EVIDENCE;
  }
  if (coveredRatio >= 0.5) {
    return JOB_FIT_LEVELS.MODERATE_EVIDENCE;
  }
  if (coveredRatio > 0) {
    return JOB_FIT_LEVELS.PARTIAL_EVIDENCE;
  }
  return JOB_FIT_LEVELS.LIMITED_EVIDENCE;
}

function dedupeStrings(items, cap = 15, maxLen = 240) {
  const seen = new Set();
  const out = [];
  for (const raw of items || []) {
    const cleaned = sanitizeUntrustedText(String(raw || ''), maxLen).replace(/\s+/g, ' ').trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= cap) break;
  }
  return out;
}

/**
 * Grounds AI output against the candidate's real MongoDB profile and parsed resume:
 * - Never allows the AI to claim a skill exists when no evidence is found.
 * - Downgrades hallucinated matches to `missingSkills`.
 * - Separates mandatory vs preferred counts deterministically.
 * - Strips hiring-probability percentage claims.
 */
export function groundAiAnalysis({
  aiAnalysis,
  hintJobInfo,
  profile = null,
  resumeParsedData = null,
}) {
  const evidenceCorpus = buildCandidateEvidence(profile, resumeParsedData);

  const aiJob = aiAnalysis?.jobInfo || {};
  const mergedJobInfo = {
    jobTitle: sanitizeUntrustedText(aiJob.jobTitle || hintJobInfo?.jobTitle || '', 180),
    companyName: sanitizeUntrustedText(aiJob.companyName || hintJobInfo?.companyName || '', 180),
    location: sanitizeUntrustedText(aiJob.location || hintJobInfo?.location || '', 180),
    employmentType: sanitizeUntrustedText(
      aiJob.employmentType || hintJobInfo?.employmentType || '',
      80
    ),
    experienceRequirements: sanitizeUntrustedText(
      aiJob.experienceRequirements || hintJobInfo?.experienceRequirements || '',
      300
    ),
    responsibilities: dedupeStrings(
      (aiJob.responsibilities?.length ? aiJob.responsibilities : hintJobInfo?.responsibilities) || [],
      12,
      240
    ),
    requiredSkills: dedupeStrings(
      [...(aiJob.requiredSkills || []), ...(hintJobInfo?.requiredSkills || [])],
      25,
      120
    ),
    preferredSkills: dedupeStrings(
      [...(aiJob.preferredSkills || []), ...(hintJobInfo?.preferredSkills || [])],
      20,
      120
    ),
  };

  // Prevent a skill from appearing in both requiredSkills and preferredSkills.
  const requiredSet = new Set(mergedJobInfo.requiredSkills.map((s) => s.toLowerCase()));
  mergedJobInfo.preferredSkills = mergedJobInfo.preferredSkills.filter(
    (s) => !requiredSet.has(s.toLowerCase())
  );

  const matchingSkills = [];
  const missingSkills = [];
  const seenSkills = new Set();

  for (const item of aiAnalysis?.matchingSkills || []) {
    const skill = sanitizeUntrustedText(item.skill, 120);
    const key = skill.toLowerCase();
    if (!skill || seenSkills.has(key)) continue;
    seenSkills.add(key);

    const priority = item.priority === 'preferred' ? 'preferred' : 'mandatory';
    const check = verifySkillEvidence(skill, evidenceCorpus);

    if (check.status === 'missing') {
      // Anti-hallucination guardrail: downgrade unsupported AI claims to missing.
      missingSkills.push({
        skill,
        priority,
        note: 'Not found in your saved profile or uploaded resume.',
      });
      continue;
    }

    const finalMatchLevel =
      check.status === 'confirmed' && item.matchLevel === 'confirmed'
        ? 'confirmed'
        : 'partial';

    matchingSkills.push({
      skill,
      priority,
      matchLevel: finalMatchLevel,
      evidenceSource: check.source || sanitizeUntrustedText(item.evidenceSource, 120),
      evidenceDetail: sanitizeUntrustedText(item.evidenceDetail, 260),
    });
  }

  for (const item of aiAnalysis?.missingSkills || []) {
    const skill = sanitizeUntrustedText(item.skill, 120);
    const key = skill.toLowerCase();
    if (!skill || seenSkills.has(key)) continue;
    seenSkills.add(key);

    const priority = item.priority === 'preferred' ? 'preferred' : 'mandatory';
    // Also double-check against real evidence so exact matches aren't wrongly listed missing.
    const check = verifySkillEvidence(skill, evidenceCorpus);
    if (check.status === 'confirmed') {
      matchingSkills.push({
        skill,
        priority,
        matchLevel: 'confirmed',
        evidenceSource: check.source,
        evidenceDetail: 'Found directly in your saved profile or resume.',
      });
      continue;
    }

    missingSkills.push({
      skill,
      priority,
      note: sanitizeUntrustedText(
        item.note || 'Not clearly evidenced in your saved profile or resume.',
        260
      ),
    });
  }

  const relevantExperience = [];
  if (evidenceCorpus.hasEvidence) {
    for (const exp of aiAnalysis?.relevantExperience || []) {
      const area = sanitizeUntrustedText(exp.area, 160);
      if (!area) continue;
      relevantExperience.push({
        area,
        evidenceSource: sanitizeUntrustedText(exp.evidenceSource, 120),
        relevance: sanitizeUntrustedText(exp.relevance, 280),
      });
      if (relevantExperience.length >= 10) break;
    }
  }

  const counts = {
    mandatoryMatched: 0,
    mandatoryPartial: 0,
    mandatoryMissing: 0,
    preferredMatched: 0,
    preferredPartial: 0,
    preferredMissing: 0,
  };

  for (const item of matchingSkills) {
    if (item.priority === 'preferred') {
      if (item.matchLevel === 'confirmed') counts.preferredMatched += 1;
      else counts.preferredPartial += 1;
    } else if (item.matchLevel === 'confirmed') {
      counts.mandatoryMatched += 1;
    } else {
      counts.mandatoryPartial += 1;
    }
  }
  for (const item of missingSkills) {
    if (item.priority === 'preferred') counts.preferredMissing += 1;
    else counts.mandatoryMissing += 1;
  }

  const overallFitLevel = computeHonestFitLevel({
    hasEvidence: evidenceCorpus.hasEvidence,
    counts,
  });

  const defaultSummary = !evidenceCorpus.hasEvidence
    ? 'Add skills and experience to your profile or upload a resume so Autofy can evaluate real evidence against this role.'
    : `Found ${counts.mandatoryMatched} confirmed and ${counts.mandatoryPartial} partial matches out of ${counts.mandatoryMatched + counts.mandatoryPartial + counts.mandatoryMissing} mandatory requirement(s).`;

  const overallSummary = sanitizeProbabilityLanguage(
    aiAnalysis?.overallSummary || defaultSummary
  );

  return {
    jobInfo: mergedJobInfo,
    matching: {
      overallFitLevel,
      overallSummary: overallSummary || defaultSummary,
      matchingSkills,
      missingSkills,
      relevantExperience,
      strengths: evidenceCorpus.hasEvidence ? dedupeStrings(aiAnalysis?.strengths || [], 8, 240) : [],
      gaps: dedupeStrings(aiAnalysis?.gaps || [], 8, 240),
      counts,
    },
    hasEvidence: evidenceCorpus.hasEvidence,
  };
}

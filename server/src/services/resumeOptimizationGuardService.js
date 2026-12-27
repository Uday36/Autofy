import { SKILL_CATEGORIES } from '../../../shared/constants.js';
import { DEFAULT_RESUME_SECTION_ORDER } from '../models/OptimizedResume.js';
import { sanitizeUntrustedText } from './jobDescriptionParser.js';
import { buildCandidateEvidence, verifySkillEvidence } from './jobMatchingService.js';

// Matches numeric claims such as "25%", "3x", "$50k", "10,000+", "500ms", etc.
const METRIC_TOKEN_REGEX =
  /(?:\$\s?\d[\d,.]*\s*[kKmMbB]?|\b\d[\d,.]*\s*(?:%|x\b|\+|ms\b|s\b|k\b|m\b|users?\b|requests?\b|clients?\b))/gi;

function dedupeStrings(items, cap = 50, maxLen = 120) {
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

function collectAllCandidateText(profile, resumeParsedData) {
  const parts = [];
  if (profile) {
    parts.push(profile.summary || '');
    for (const cat of SKILL_CATEGORIES) {
      parts.push(...(profile.skills?.[cat] || []));
    }
    for (const e of [...(profile.experience || []), ...(profile.internships || [])]) {
      parts.push(e.company, e.jobTitle, e.location, e.startDate, e.endDate, ...(e.responsibilities || []));
    }
    for (const p of profile.projects || []) {
      parts.push(p.name, p.description, ...(p.technologies || []), p.projectUrl, p.githubUrl);
    }
    for (const ed of profile.education || []) {
      parts.push(ed.institution, ed.degree, ed.field, ed.startYear, ed.endYear, ed.grade);
    }
    for (const c of profile.certifications || []) {
      parts.push(c.name, c.issuer, c.date);
    }
    for (const a of profile.achievements || []) {
      parts.push(a.title, a.description, a.date);
    }
    for (const l of profile.languages || []) {
      parts.push(l.name, l.proficiency);
    }
  }
  if (resumeParsedData) {
    parts.push(
      resumeParsedData.summary || '',
      ...(resumeParsedData.skills || []),
      ...(resumeParsedData.experience || []),
      ...(resumeParsedData.projects || []),
      ...(resumeParsedData.education || []),
      ...(resumeParsedData.certifications || []),
      ...(resumeParsedData.achievements || []),
      ...(resumeParsedData.languages || [])
    );
  }
  return parts.filter(Boolean).join(' ');
}

function extractNormalizedMetrics(text) {
  const matches = String(text || '').match(METRIC_TOKEN_REGEX) || [];
  return new Set(matches.map((m) => m.toLowerCase().replace(/\s+/g, '')));
}

function hasInventedMetric(candidateText, allowedMetrics) {
  const found = extractNormalizedMetrics(candidateText);
  for (const token of found) {
    if (!allowedMetrics.has(token)) {
      return token;
    }
  }
  return null;
}

/**
 * Builds a deterministic, strictly verified baseline resume snapshot directly
 * from the user's actual ProfessionalProfile and Resume.parsedData.
 */
export function buildBaselineResumeData(profile = null, resumeParsedData = null) {
  const p = profile || {};
  const r = resumeParsedData || {};

  const contact = {
    fullName: p.personal?.fullName || r.fullName || '',
    email: p.personal?.email || r.email || '',
    phone: p.personal?.phone || r.phone || '',
    location: p.personal?.location || r.location || '',
    links: {
      linkedin: p.links?.linkedin || r.links?.linkedin || '',
      github: p.links?.github || r.links?.github || '',
      portfolio: p.links?.portfolio || r.links?.portfolio || '',
      otherWebsite: p.links?.otherWebsite || '',
    },
  };

  const profileSkills = SKILL_CATEGORIES.flatMap((cat) => p.skills?.[cat] || []);
  const skills = dedupeStrings([...profileSkills, ...(r.skills || [])], 60, 80);

  const experience = Array.isArray(p.experience)
    ? p.experience.map((e) => ({
        company: e.company || '',
        jobTitle: e.jobTitle || '',
        location: e.location || '',
        startDate: e.startDate || '',
        endDate: e.current ? 'Present' : e.endDate || '',
        bullets: dedupeStrings(e.responsibilities || [], 12, 350),
      }))
    : [];

  // Only fall back to flat resume strings when structured profile experience is empty.
  if (experience.length === 0 && Array.isArray(r.experience) && r.experience.length > 0) {
    experience.push({
      company: '',
      jobTitle: 'Experience (from uploaded resume)',
      location: '',
      startDate: '',
      endDate: '',
      bullets: dedupeStrings(r.experience, 15, 350),
    });
  }

  const internships = Array.isArray(p.internships)
    ? p.internships.map((e) => ({
        company: e.company || '',
        jobTitle: e.jobTitle || '',
        location: e.location || '',
        startDate: e.startDate || '',
        endDate: e.current ? 'Present' : e.endDate || '',
        bullets: dedupeStrings(e.responsibilities || [], 10, 350),
      }))
    : [];

  const projects = Array.isArray(p.projects) && p.projects.length > 0
    ? p.projects.map((proj) => ({
        name: proj.name || '',
        description: proj.description || '',
        technologies: dedupeStrings(proj.technologies || [], 15, 60),
        url: proj.projectUrl || proj.githubUrl || '',
      }))
    : Array.isArray(r.projects) && r.projects.length > 0
      ? r.projects.map((line) => ({
          name: line.slice(0, 80),
          description: line,
          technologies: [],
          url: '',
        }))
      : [];

  const education = Array.isArray(p.education) && p.education.length > 0
    ? p.education.map((ed) => ({
        institution: ed.institution || '',
        degree: ed.degree || '',
        field: ed.field || '',
        startYear: ed.startYear || '',
        endYear: ed.endYear || '',
        grade: ed.grade || '',
      }))
    : Array.isArray(r.education) && r.education.length > 0
      ? r.education.map((line) => ({
          institution: line.slice(0, 180),
          degree: '',
          field: '',
          startYear: '',
          endYear: '',
          grade: '',
        }))
      : [];

  const certifications = Array.isArray(p.certifications) && p.certifications.length > 0
    ? p.certifications.map((c) => ({
        name: c.name || '',
        issuer: c.issuer || '',
        date: c.date || '',
      }))
    : Array.isArray(r.certifications) && r.certifications.length > 0
      ? r.certifications.map((name) => ({ name: name.slice(0, 180), issuer: '', date: '' }))
      : [];

  const achievements = Array.isArray(p.achievements) && p.achievements.length > 0
    ? p.achievements.map((a) => ({
        title: a.title || '',
        description: a.description || '',
        date: a.date || '',
      }))
    : Array.isArray(r.achievements) && r.achievements.length > 0
      ? r.achievements.map((title) => ({ title: title.slice(0, 220), description: '', date: '' }))
      : [];

  const languages = Array.isArray(p.languages) && p.languages.length > 0
    ? p.languages.map((l) => ({
        name: l.name || '',
        proficiency: l.proficiency || '',
      }))
    : Array.isArray(r.languages) && r.languages.length > 0
      ? r.languages.map((name) => ({ name: name.slice(0, 80), proficiency: '' }))
      : [];

  return {
    contact,
    sectionOrder: [...DEFAULT_RESUME_SECTION_ORDER],
    summary: sanitizeUntrustedText(p.summary || r.summary || '', 1500),
    skills,
    experience,
    internships,
    projects,
    education,
    certifications,
    achievements,
    languages,
  };
}

function sanitizeSectionOrder(rawOrder) {
  const allowed = new Set(DEFAULT_RESUME_SECTION_ORDER);
  const seen = new Set();
  const out = [];
  for (const key of rawOrder || []) {
    if (allowed.has(key) && !seen.has(key)) {
      seen.add(key);
      out.push(key);
    }
  }
  for (const key of DEFAULT_RESUME_SECTION_ORDER) {
    if (!seen.has(key)) {
      out.push(key);
    }
  }
  return out;
}

function collectMissingInformation(baseline, jobAnalysis) {
  const missing = [];
  if (!baseline.contact.fullName) missing.push('Full name is missing from your profile/resume.');
  if (!baseline.contact.email) missing.push('Email address is missing from your profile/resume.');
  if (!baseline.contact.phone) missing.push('Phone number is missing.');
  if (!baseline.summary) missing.push('No saved professional summary found.');
  if (baseline.skills.length === 0) missing.push('No skills listed in your profile or resume.');
  if (baseline.experience.length === 0 && baseline.internships.length === 0) {
    missing.push('No work experience or internships recorded.');
  }
  if (baseline.education.length === 0) missing.push('No education entries recorded.');

  const mandatoryMissing = (jobAnalysis?.matching?.missingSkills || [])
    .filter((s) => s.priority === 'mandatory')
    .map((s) => s.skill);
  if (mandatoryMissing.length > 0) {
    missing.push(
      `Missing mandatory job requirements (not added): ${mandatoryMissing.slice(0, 10).join(', ')}.`
    );
  }
  return missing;
}

/**
 * Grounds AI-optimized resume content strictly against the user's real baseline data:
 * - Contact info, companies, titles, dates, schools, degrees, certifications, and URLs
 *   are ALWAYS preserved from real baseline facts (AI cannot invent or alter them).
 * - Skills not evidenced in real profile/resume are REMOVED and flagged as warnings.
 * - Rewritten bullets introducing fabricated numeric metrics are reverted to the original
 *   bullet text and flagged as warnings.
 */
export function guardOptimizedResume({
  aiOutput,
  baseline,
  profile = null,
  resumeParsedData = null,
  jobAnalysis = null,
}) {
  const warnings = [];
  const evidenceCorpus = buildCandidateEvidence(profile, resumeParsedData);
  const allowedMetrics = extractNormalizedMetrics(
    collectAllCandidateText(profile, resumeParsedData)
  );

  // 1. Skills: only retain skills genuinely supported by the candidate's real data.
  const aiSkills = Array.isArray(aiOutput?.skills) ? aiOutput.skills : [];
  const verifiedSkills = [];
  const seenSkills = new Set();

  for (const skill of aiSkills.length > 0 ? aiSkills : baseline.skills) {
    const cleaned = sanitizeUntrustedText(String(skill || ''), 80).trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seenSkills.has(key)) continue;

    const check = verifySkillEvidence(cleaned, evidenceCorpus);
    if (check.status === 'missing') {
      warnings.push(
        `Removed unsupported skill "${cleaned}" because it was not found in your saved profile or resume.`
      );
      continue;
    }

    seenSkills.add(key);
    verifiedSkills.push(cleaned);
  }

  // Fallback to verified baseline skills if AI returned nothing valid.
  if (verifiedSkills.length === 0 && baseline.skills.length > 0) {
    verifiedSkills.push(...baseline.skills);
  }

  // 2. Summary: check for fabricated numeric metrics.
  let summary = sanitizeUntrustedText(aiOutput?.summary || baseline.summary || '', 1500);
  const badSummaryMetric = hasInventedMetric(summary, allowedMetrics);
  if (badSummaryMetric) {
    warnings.push(
      `Reverted summary because an unverified metric ("${badSummaryMetric}") was detected.`
    );
    summary = baseline.summary;
  }

  // 3. Experience & Internships: preserve real company/title/location/dates verbatim;
  //    allow wording improvements in bullets only if no fabricated metrics appear.
  const mergeRoleEntries = (baselineList, aiList, sectionLabel) => {
    const safeAiList = Array.isArray(aiList) ? aiList : [];
    if (safeAiList.length > baselineList.length && baselineList.length > 0) {
      warnings.push(
        `Ignored extra AI-generated ${sectionLabel} entries not present in your saved data.`
      );
    }

    return baselineList.map((orig, idx) => {
      // Match by exact company/title pair first, then index fallback.
      const matched =
        safeAiList.find(
          (cand) =>
            orig.company &&
            cand.company &&
            cand.company.trim().toLowerCase() === orig.company.trim().toLowerCase() &&
            (!orig.jobTitle ||
              !cand.jobTitle ||
              cand.jobTitle.trim().toLowerCase() === orig.jobTitle.trim().toLowerCase())
        ) || safeAiList[idx];

      if (!matched || !Array.isArray(matched.bullets) || matched.bullets.length === 0) {
        return orig;
      }

      const safeBullets = [];
      matched.bullets.slice(0, Math.max(orig.bullets.length, 10)).forEach((bullet, bIdx) => {
        const cleaned = sanitizeUntrustedText(String(bullet || ''), 400).trim();
        if (!cleaned) return;

        const badMetric = hasInventedMetric(cleaned, allowedMetrics);
        if (badMetric) {
          warnings.push(
            `Kept original bullet in ${orig.company || sectionLabel} because "${badMetric}" was not verified in your profile or resume.`
          );
          if (orig.bullets[bIdx]) {
            safeBullets.push(orig.bullets[bIdx]);
          }
          return;
        }
        safeBullets.push(cleaned);
      });

      return {
        // Real facts ALWAYS preserved verbatim:
        company: orig.company,
        jobTitle: orig.jobTitle,
        location: orig.location,
        startDate: orig.startDate,
        endDate: orig.endDate,
        bullets: safeBullets.length > 0 ? safeBullets : orig.bullets,
      };
    });
  };

  const experience = mergeRoleEntries(baseline.experience, aiOutput?.experience, 'experience');
  const internships = mergeRoleEntries(baseline.internships, aiOutput?.internships, 'internship');

  // 4. Projects: allow reordering & wording polish only for real existing projects;
  //    block newly invented project names or fabricated metrics.
  const aiProjects = Array.isArray(aiOutput?.projects) ? aiOutput.projects : [];
  const projectsByName = new Map(
    baseline.projects.map((p) => [p.name.trim().toLowerCase(), p])
  );
  const usedProjects = new Set();
  const projects = [];

  for (const cand of aiProjects) {
    const key = String(cand.name || '').trim().toLowerCase();
    const orig = projectsByName.get(key);
    if (!orig || usedProjects.has(key)) {
      if (cand.name && !orig) {
        warnings.push(
          `Removed unsupported project "${sanitizeUntrustedText(cand.name, 80)}" not found in your saved data.`
        );
      }
      continue;
    }
    usedProjects.add(key);

    let description = sanitizeUntrustedText(cand.description || orig.description || '', 1200);
    const badMetric = hasInventedMetric(description, allowedMetrics);
    if (badMetric) {
      warnings.push(
        `Kept original description for project "${orig.name}" because "${badMetric}" was not verified.`
      );
      description = orig.description;
    }

    projects.push({
      name: orig.name,
      description,
      technologies: orig.technologies,
      url: orig.url,
    });
  }
  // Ensure no real project was silently dropped.
  for (const orig of baseline.projects) {
    const key = orig.name.trim().toLowerCase();
    if (!usedProjects.has(key)) {
      projects.push(orig);
    }
  }

  // 5. Strict preservation of factual records: Education, Certifications, Achievements, Languages.
  const resumeContent = {
    contact: baseline.contact,
    sectionOrder: sanitizeSectionOrder(aiOutput?.sectionOrder),
    summary,
    skills: verifiedSkills,
    experience,
    internships,
    projects,
    education: baseline.education,
    certifications: baseline.certifications,
    achievements: baseline.achievements,
    languages: baseline.languages,
  };

  const changes = Array.isArray(aiOutput?.changes)
    ? aiOutput.changes
        .map((c) => ({
          section: sanitizeUntrustedText(c.section || 'general', 60),
          description: sanitizeUntrustedText(c.description || '', 300),
          reason: sanitizeUntrustedText(c.reason || '', 300),
        }))
        .filter((c) => c.description)
        .slice(0, 20)
    : [];

  const missingInformation = dedupeStrings(
    [
      ...collectMissingInformation(baseline, jobAnalysis),
      ...(Array.isArray(aiOutput?.missingInformation) ? aiOutput.missingInformation : []),
    ],
    20,
    260
  );

  const mergedWarnings = dedupeStrings(
    [...warnings, ...(Array.isArray(aiOutput?.warnings) ? aiOutput.warnings : [])],
    20,
    280
  );

  return {
    resumeContent,
    changes,
    missingInformation,
    warnings: mergedWarnings,
  };
}

import { SKILL_CATEGORIES } from '../../../shared/constants.js';
import { sanitizeUntrustedText } from './jobDescriptionParser.js';

const METRIC_TOKEN_REGEX =
  /(?:\$\s?\d[\d,.]*\s*[kKmMbB]?|\b\d[\d,.]*\s*(?:%|x\b|\+|ms\b|s\b|k\b|m\b|users?\b|requests?\b|clients?\b))/gi;

const LEARNING_QUALIFIER_REGEX =
  /\b(?:eager to learn|excited to learn|looking forward to learning|willing to learn|currently learning|keen to develop|not yet|no prior|gain experience|expand my skills)\b/i;

function dedupeStrings(items, cap = 20, maxLen = 280) {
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

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractNormalizedMetrics(text) {
  const matches = String(text || '').match(METRIC_TOKEN_REGEX) || [];
  return new Set(matches.map((m) => m.toLowerCase().replace(/\s+/g, '')));
}

function collectVerifiedText(profile, resumeParsedData, optimizedResumeContent) {
  const parts = [];
  if (profile) {
    parts.push(profile.summary || '');
    for (const cat of SKILL_CATEGORIES) {
      parts.push(...(profile.skills?.[cat] || []));
    }
    for (const e of [...(profile.experience || []), ...(profile.internships || [])]) {
      parts.push(e.company, e.jobTitle, ...(e.responsibilities || []));
    }
    for (const p of profile.projects || []) {
      parts.push(p.name, p.description, ...(p.technologies || []));
    }
    for (const ed of profile.education || []) {
      parts.push(ed.institution, ed.degree, ed.field, ed.grade);
    }
    for (const c of profile.certifications || []) {
      parts.push(c.name, c.issuer, c.date);
    }
    for (const a of profile.achievements || []) {
      parts.push(a.title, a.description, a.date);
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
      ...(resumeParsedData.achievements || [])
    );
  }
  if (optimizedResumeContent) {
    parts.push(
      optimizedResumeContent.summary || '',
      ...(optimizedResumeContent.skills || []),
      ...(optimizedResumeContent.experience || []).flatMap((e) => [e.company, e.jobTitle, ...(e.bullets || [])]),
      ...(optimizedResumeContent.internships || []).flatMap((e) => [e.company, e.jobTitle, ...(e.bullets || [])]),
      ...(optimizedResumeContent.projects || []).map((p) => `${p.name} ${p.description}`)
    );
  }
  return parts.filter(Boolean).join(' ');
}

function formatReadableDate(now = new Date()) {
  try {
    return now.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

function collectMissingInformation(baseline, jobInfo = {}, jobAnalysis = null) {
  const missing = [];
  if (!baseline.contact.fullName) {
    missing.push('Full name is missing from your profile/resume (add it before exporting).');
  }
  if (!baseline.contact.email) {
    missing.push('Email address is missing from your contact header.');
  }
  if (!baseline.contact.phone) {
    missing.push('Phone number is missing from your contact header.');
  }
  if (!jobInfo.companyName) {
    missing.push('Company name was not available in the job analysis (generic greeting used).');
  }
  if (!jobInfo.jobTitle) {
    missing.push('Job title was not specified in the job analysis.');
  }
  if (baseline.experience.length === 0 && baseline.internships.length === 0 && baseline.projects.length === 0) {
    missing.push('No work experience, internships, or projects were found to cite.');
  }

  const mandatoryMissing = (jobAnalysis?.matching?.missingSkills || [])
    .filter((s) => s.priority === 'mandatory')
    .map((s) => s.skill);
  if (mandatoryMissing.length > 0) {
    missing.push(
      `Mandatory job skills not evidenced in your data (must not be claimed): ${mandatoryMissing.slice(0, 8).join(', ')}.`
    );
  }
  return missing;
}

/**
 * Grounds an AI-generated cover letter strictly against verified user facts:
 * - Contact details and signature name always come from the real baseline.
 * - Never fabricates a recruiter name (defaults to "Hiring Team").
 * - Warns on any numeric metric not found in verified user data.
 * - Warns if a paragraph mentions a known missing JD skill without a learning qualifier.
 */
export function guardCoverLetter({
  aiOutput,
  baseline,
  profile = null,
  resumeParsedData = null,
  optimizedResumeContent = null,
  jobAnalysis = null,
  now = new Date(),
}) {
  const warnings = [];
  const jobInfo = jobAnalysis?.jobInfo || {};
  const verifiedText = collectVerifiedText(profile, resumeParsedData, optimizedResumeContent);
  const allowedMetrics = extractNormalizedMetrics(verifiedText);

  const missingSkillNames = (jobAnalysis?.matching?.missingSkills || [])
    .map((item) => String(item.skill || '').trim())
    .filter((s) => s.length >= 2);

  const rawParagraphs = Array.isArray(aiOutput?.paragraphs) ? aiOutput.paragraphs : [];
  const cleanParagraphs = [];

  for (const raw of rawParagraphs) {
    const cleaned = sanitizeUntrustedText(String(raw || ''), 1600)
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleaned) continue;

    // Warn on unverified numeric metrics (e.g., "45%", "$50k", "3x").
    const metrics = extractNormalizedMetrics(cleaned);
    for (const metric of metrics) {
      if (!allowedMetrics.has(metric)) {
        warnings.push(
          `Review metric "${metric}" in the draft — it was not found in your saved profile or resume.`
        );
      }
    }

    // Warn if a known missing skill appears without honest learning/gap framing.
    for (const missingSkill of missingSkillNames) {
      const skillRegex = new RegExp(`(?:^|[\\s,/()\\-])${escapeRegex(missingSkill)}(?=$|[\\s,/()\\-.])`, 'i');
      if (skillRegex.test(cleaned) && !LEARNING_QUALIFIER_REGEX.test(cleaned)) {
        warnings.push(
          `Draft mentions "${missingSkill}", which is marked missing in your analysis. Verify you are not claiming experience you do not have.`
        );
      }
    }

    cleanParagraphs.push(cleaned);
    if (cleanParagraphs.length >= 6) break;
  }

  // Deterministic contact, subject, recipient, salutation, and signature.
  const contact = {
    fullName: baseline.contact.fullName || '',
    email: baseline.contact.email || '',
    phone: baseline.contact.phone || '',
    location: baseline.contact.location || '',
    links: {
      linkedin: baseline.contact.links?.linkedin || '',
      github: baseline.contact.links?.github || '',
      portfolio: baseline.contact.links?.portfolio || '',
    },
  };

  const defaultSubject = jobInfo.jobTitle
    ? `Application for ${jobInfo.jobTitle}${jobInfo.companyName ? ` - ${jobInfo.companyName}` : ''}`
    : 'Job Application';

  const recipientLine = jobInfo.companyName
    ? `Hiring Team, ${jobInfo.companyName}`.slice(0, 160)
    : 'Hiring Team';

  const salutation = sanitizeUntrustedText(
    aiOutput?.salutation || 'Dear Hiring Team,',
    120
  );
  // Prevent invented personal recruiter names unless "Hiring Team" / "Hiring Manager" style.
  const safeSalutation =
    /^dear\s+(?:hiring\s+(?:team|manager|committee)|recruitment\s+team|talent\s+team)\b/i.test(
      salutation
    )
      ? salutation
      : 'Dear Hiring Team,';

  const signOff = sanitizeUntrustedText(aiOutput?.signOff || 'Sincerely,', 80) || 'Sincerely,';

  const missingInformation = dedupeStrings(
    [
      ...collectMissingInformation(baseline, jobInfo, jobAnalysis),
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
    letterContent: {
      contact,
      dateLine: formatReadableDate(now),
      recipientLine,
      subject: sanitizeUntrustedText(aiOutput?.subject || defaultSubject, 200) || defaultSubject,
      salutation: safeSalutation,
      paragraphs: cleanParagraphs,
      signOff,
      signatureName: contact.fullName || '',
    },
    missingInformation,
    warnings: mergedWarnings,
  };
}

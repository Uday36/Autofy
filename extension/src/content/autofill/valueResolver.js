import { SKILL_CATEGORIES } from '../../../../shared/constants.js';

function cleanStr(value, maxLen = 500) {
  return String(value || '').trim().slice(0, maxLen);
}

/**
 * Conservatively splits a full name into first/middle/last parts.
 * Returns empty parts when splitting would be ambiguous.
 */
export function splitFullName(fullName) {
  const cleaned = cleanStr(fullName, 120).replace(/\s+/g, ' ');
  if (!cleaned) {
    return { fullName: '', firstName: '', middleName: '', lastName: '' };
  }

  const parts = cleaned.split(' ').filter(Boolean);
  if (parts.length === 1) {
    return { fullName: cleaned, firstName: '', middleName: '', lastName: '' };
  }

  if (parts.length === 2) {
    return {
      fullName: cleaned,
      firstName: parts[0],
      middleName: '',
      lastName: parts[1],
    };
  }

  if (parts.length === 3) {
    return {
      fullName: cleaned,
      firstName: parts[0],
      middleName: parts[1],
      lastName: parts[2],
    };
  }

  // 4+ parts: preserve first/last conservatively, leave middleName blank.
  return {
    fullName: cleaned,
    firstName: parts[0],
    middleName: '',
    lastName: parts[parts.length - 1],
  };
}

function collectAllSkills(profile) {
  const seen = new Set();
  const skills = [];
  for (const cat of SKILL_CATEGORIES) {
    for (const skill of profile?.skills?.[cat] || []) {
      const cleaned = cleanStr(skill, 80);
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      skills.push(cleaned);
    }
  }
  return skills;
}

function formatEducationSummary(educationList = []) {
  const first = educationList[0];
  if (!first) return '';
  return [first.degree, first.field, first.institution].filter(Boolean).join(', ').trim();
}

function formatAllEducation(educationList = []) {
  return educationList
    .map((e) => {
      const main = [e.degree, e.field, e.institution].filter(Boolean).join(', ');
      const years = [e.startYear, e.endYear].filter(Boolean).join('–');
      return [main, years, e.grade].filter(Boolean).join(' | ');
    })
    .filter(Boolean)
    .join('\n');
}

function formatAllExperience(experienceList = [], internshipList = []) {
  const combined = [...(experienceList || []), ...(internshipList || [])];
  return combined
    .map((e) => {
      const header = [e.jobTitle, e.company].filter(Boolean).join(' at ');
      const dates = [e.startDate, e.current ? 'Present' : e.endDate].filter(Boolean).join(' – ');
      const resp = Array.isArray(e.responsibilities) ? e.responsibilities.join('; ') : '';
      return [header, dates, resp].filter(Boolean).join(' — ');
    })
    .filter(Boolean)
    .join('\n');
}

function formatProjects(projectList = []) {
  return projectList
    .map((p) => [p.name, p.description].filter(Boolean).join(' — '))
    .filter(Boolean)
    .join('\n');
}

function formatCertifications(certList = []) {
  return certList
    .map((c) => [c.name, c.issuer, c.date].filter(Boolean).join(' — '))
    .filter(Boolean)
    .join('\n');
}

function formatAchievements(achList = []) {
  return achList
    .map((a) => [a.title, a.description].filter(Boolean).join(' — '))
    .filter(Boolean)
    .join('\n');
}

function formatLanguages(langList = []) {
  return langList
    .map((l) => [l.name, l.proficiency].filter(Boolean).join(' (' ) + (l.proficiency ? ')' : ''))
    .filter((s) => s && s !== ')')
    .join(', ');
}

const STATE_OR_PROVINCE_CODES = new Set([
  // US states + DC
  'al', 'ak', 'az', 'ar', 'ca', 'co', 'ct', 'de', 'dc', 'fl',
  'ga', 'hi', 'id', 'il', 'in', 'ia', 'ks', 'ky', 'la', 'me',
  'md', 'ma', 'mi', 'mn', 'ms', 'mo', 'mt', 'ne', 'nv', 'nh',
  'nj', 'nm', 'ny', 'nc', 'nd', 'oh', 'ok', 'or', 'pa', 'ri',
  'sc', 'sd', 'tn', 'tx', 'ut', 'vt', 'va', 'wa', 'wv', 'wi', 'wy',
  // Canadian provinces/territories
  'ab', 'bc', 'mb', 'nb', 'nl', 'ns', 'nt', 'nu', 'on', 'pe', 'qc', 'sk', 'yt',
  // Common Indian state/UT abbreviations (excluding ambiguous 'in' when country is explicit)
  'ap', 'cg', 'dl', 'gj', 'hr', 'jh', 'ka', 'kl', 'mh', 'mp', 'od', 'pb', 'rj', 'tg', 'ts', 'uk', 'up', 'wb',
]);

const KNOWN_STATE_NAMES = new Set([
  // US states
  'alabama', 'alaska', 'arizona', 'arkansas', 'california', 'colorado', 'connecticut',
  'delaware', 'florida', 'georgia', 'hawaii', 'idaho', 'illinois', 'indiana', 'iowa',
  'kansas', 'kentucky', 'louisiana', 'maine', 'maryland', 'massachusetts', 'michigan',
  'minnesota', 'mississippi', 'missouri', 'montana', 'nebraska', 'nevada', 'new hampshire',
  'new jersey', 'new mexico', 'new york', 'north carolina', 'north dakota', 'ohio',
  'oklahoma', 'oregon', 'pennsylvania', 'rhode island', 'south carolina', 'south dakota',
  'tennessee', 'texas', 'utah', 'vermont', 'virginia', 'washington', 'west virginia',
  'wisconsin', 'wyoming', 'district of columbia',
  // Canadian provinces
  'alberta', 'british columbia', 'manitoba', 'new brunswick', 'newfoundland and labrador',
  'nova scotia', 'ontario', 'prince edward island', 'quebec', 'saskatchewan',
  // Indian states & UTs
  'andhra pradesh', 'arunachal pradesh', 'assam', 'bihar', 'chhattisgarh', 'delhi',
  'new delhi', 'goa', 'gujarat', 'haryana', 'himachal pradesh', 'jharkhand', 'karnataka',
  'kerala', 'madhya pradesh', 'maharashtra', 'manipur', 'meghalaya', 'mizoram', 'nagaland',
  'odisha', 'punjab', 'rajasthan', 'sikkim', 'tamil nadu', 'telangana', 'tripura',
  'uttar pradesh', 'uttarakhand', 'west bengal',
]);

const AMBIGUOUS_COUNTRY_CODES = new Set(['in', 'uk', 'us', 'au', 'de', 'fr', 'nl']);

function looksLikeStateOrProvince(part) {
  const norm = String(part || '').trim().toLowerCase().replace(/\./g, '');
  if (!norm || AMBIGUOUS_COUNTRY_CODES.has(norm)) return false;
  return STATE_OR_PROVINCE_CODES.has(norm) || KNOWN_STATE_NAMES.has(norm);
}

const KNOWN_COUNTRY_ALIASES = new Set([
  'us', 'usa', 'u.s.', 'u.s.a.', 'united states', 'united states of america',
  'uk', 'gb', 'gbr', 'united kingdom', 'great britain', 'england', 'scotland', 'wales',
  'india', 'ind', 'canada', 'can', 'australia', 'aus', 'germany', 'deu', 'france', 'fra',
  'singapore', 'sg', 'sgp', 'ireland', 'netherlands', 'spain', 'italy', 'japan', 'china',
  'brazil', 'mexico', 'uae', 'united arab emirates', 'remote',
]);

export function parseLocationParts(location) {
  const cleaned = cleanStr(location, 160);
  if (!cleaned) {
    return { full: '', city: '', state: '', country: '' };
  }
  const parts = cleaned.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 1) {
    return { full: cleaned, city: '', state: '', country: '' };
  }
  if (parts.length === 2) {
    const secondLower = parts[1].toLowerCase();
    if (KNOWN_COUNTRY_ALIASES.has(secondLower)) {
      return { full: cleaned, city: parts[0], state: '', country: parts[1] };
    }
    if (looksLikeStateOrProvince(parts[1])) {
      return { full: cleaned, city: parts[0], state: parts[1], country: '' };
    }
    return { full: cleaned, city: parts[0], state: '', country: parts[1] };
  }
  return {
    full: cleaned,
    city: parts[0],
    state: parts[1],
    country: parts[2],
  };
}

/**
 * Produces normalized, strictly factual candidate values from the user's saved profile.
 * Never fabricates missing data.
 */
export function buildProfileValueMap(profile) {
  const safeProfile = profile || {};
  const names = splitFullName(safeProfile.personal?.fullName);
  const locationParts = parseLocationParts(safeProfile.personal?.location);
  const skills = collectAllSkills(safeProfile);
  const latestEdu = safeProfile.education?.[0] || {};
  const expList = Array.isArray(safeProfile.experience) ? safeProfile.experience : [];
  const currentExp = expList.find((e) => e && e.current === true) || null;
  const previousExp =
    expList.find((e) => e && e.current !== true && e !== currentExp) || null;
  const latestExp = currentExp || expList[0] || safeProfile.internships?.[0] || {};
  const latestInternship = safeProfile.internships?.[0] || {};

  return {
    fullName: names.fullName,
    firstName: names.firstName,
    middleName: names.middleName,
    lastName: names.lastName,
    headline: cleanStr(safeProfile.personal?.headline || safeProfile.headline, 180),
    email: cleanStr(safeProfile.personal?.email, 254),
    phone: cleanStr(safeProfile.personal?.phone, 40),
    location: locationParts.full,
    city: locationParts.city,
    state: locationParts.state,
    country: locationParts.country,
    linkedin: cleanStr(safeProfile.links?.linkedin, 300),
    github: cleanStr(safeProfile.links?.github, 300),
    portfolio: cleanStr(
      safeProfile.links?.portfolio || safeProfile.links?.otherWebsite,
      300
    ),
    summary: cleanStr(safeProfile.summary, 2500),
    skillsList: skills,
    skillsText: skills.join(', '),
    educationInstitution: cleanStr(latestEdu.institution, 200),
    educationDegree: cleanStr(latestEdu.degree, 160),
    educationField: cleanStr(latestEdu.field, 160),
    educationStartYear: cleanStr(latestEdu.startYear, 16),
    educationEndYear: cleanStr(latestEdu.endYear, 16),
    educationGrade: cleanStr(latestEdu.grade, 40),
    educationSummary: formatEducationSummary(safeProfile.education),
    educationAll: formatAllEducation(safeProfile.education),
    currentCompany: cleanStr(currentExp?.company, 200),
    currentTitle: cleanStr(currentExp?.jobTitle, 160),
    previousCompany: cleanStr(previousExp?.company, 200),
    previousTitle: cleanStr(previousExp?.jobTitle, 160),
    latestExperienceCompany: cleanStr(latestExp.company, 200),
    latestExperienceTitle: cleanStr(latestExp.jobTitle, 160),
    experienceAll: formatAllExperience(safeProfile.experience, safeProfile.internships),
    internshipCompany: cleanStr(latestInternship.company, 200),
    internshipTitle: cleanStr(latestInternship.jobTitle, 160),
    projectsAll: formatProjects(safeProfile.projects),
    certificationsAll: formatCertifications(safeProfile.certifications),
    achievementsAll: formatAchievements(safeProfile.achievements),
    languagesText: formatLanguages(safeProfile.languages),
  };
}

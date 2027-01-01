import mongoose from 'mongoose';
import { SKILL_CATEGORIES } from '../../../shared/constants.js';
import { DiscoveredJob } from '../models/DiscoveredJob.js';
import { ProfessionalProfile } from '../models/ProfessionalProfile.js';
import { Resume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
import { matchJobsHybrid } from './discovery/hybridMatcherService.js';
import { SOURCE_ADAPTERS, SOURCE_REGISTRY } from './jobSources/index.js';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'our', 'will', 'are',
  'have', 'has', 'was', 'were', 'been', 'into', 'using', 'based', 'work', 'role',
  'team', 'experience', 'knowledge', 'understanding', 'strong', 'good', 'able',
  'full', 'time', 'part', 'remote', 'hybrid', 'onsite', 'build', 'built', 'years',
  'year', 'skills', 'required', 'preferred', 'plus', 'great', 'working', 'company',
  'help', 'make', 'new', 'job', 'position', 'looking', 'candidate', 'seeking',
  'application', 'applications', 'system', 'systems', 'project', 'projects', 'well',
  'like', 'across', 'including', 'also', 'responsibilities', 'requirements',
]);

export const CAREER_LEVELS = Object.freeze({
  FRESHER: 'fresher',
  ENTRY_LEVEL: 'entry_level',
  JUNIOR: 'junior',
  MID_LEVEL: 'mid_level',
  SENIOR: 'senior',
  LEAD: 'lead',
  PRINCIPAL: 'principal',
  MANAGER: 'manager',
});

const CAREER_LEVEL_RANK = {
  [CAREER_LEVELS.FRESHER]: 0,
  [CAREER_LEVELS.ENTRY_LEVEL]: 1,
  [CAREER_LEVELS.JUNIOR]: 2,
  [CAREER_LEVELS.MID_LEVEL]: 3,
  [CAREER_LEVELS.SENIOR]: 4,
  [CAREER_LEVELS.LEAD]: 5,
  [CAREER_LEVELS.PRINCIPAL]: 6,
  [CAREER_LEVELS.MANAGER]: 5,
};

const ROLE_FAMILIES = [
  {
    id: 'software_engineering',
    patterns: /\b(software\s+(?:engineer|developer|dev|intern)|swe|sde|programmer|application\s+developer|associate\s+engineer|graduate\s+engineer\s+trainee|full[\s-]?stack|backend|back[\s-]?end|frontend|front[\s-]?end|web\s+developer|java\s+developer|node\.?js\s+developer|react\s+developer|python\s+developer|mern|mean|golang\s+developer|api\s+developer|software\s+development\s+engineer|engineering\s+manager|vp\s+of\s+engineering|cto)\b/i,
  },
  {
    id: 'mobile',
    patterns: /\b(android|ios|react\s+native|flutter|kotlin\s+developer|swift\s+developer|mobile\s+(?:engineer|developer))\b/i,
  },
  {
    id: 'data_ml',
    patterns: /\b(data\s+(?:scientist|analyst|engineer)|machine\s+learning|ml\s+engineer|ai\s+engineer|deep\s+learning|nlp|computer\s+vision|analytics\s+engineer|bi\s+developer)\b/i,
  },
  {
    id: 'devops_cloud',
    patterns: /\b(devops|sre|site\s+reliability|cloud\s+(?:engineer|architect)|kubernetes|platform\s+engineer|infrastructure\s+engineer)\b/i,
  },
  {
    id: 'qa',
    patterns: /\b(qa\s+(?:engineer|analyst|tester)|quality\s+assurance|sdet|test\s+engineer|automation\s+tester)\b/i,
  },
  {
    id: 'security',
    patterns: /\b(security\s+engineer|cybersecurity|infosec|appsec|penetration\s+tester|soc\s+analyst)\b/i,
  },
  {
    id: 'design',
    patterns: /\b(ui\/?ux|product\s+designer|ux\s+designer|graphic\s+designer|visual\s+designer|brand\s+designer|motion\s+designer)\b/i,
  },
  {
    id: 'product',
    patterns: /\b(product\s+manager|program\s+manager|project\s+manager|scrum\s+master)\b/i,
  },
  {
    id: 'sales_marketing',
    patterns: /\b(sales\s+(?:executive|representative|manager|engineer|development)|account\s+executive|sdr|bdr|business\s+development|marketing\s+(?:manager|specialist|executive)|seo\s+specialist|content\s+writer|copywriter|social\s+media|growth\s+marketer)\b/i,
  },
  {
    id: 'hr_ops',
    patterns: /\b(recruiter|talent\s+acquisition|human\s+resources|hr\s+(?:manager|executive|generalist)|operations\s+(?:manager|analyst)|executive\s+assistant|office\s+manager|legal\s+counsel|attorney|lawyer|paralegal)\b/i,
  },
  {
    id: 'finance',
    patterns: /\b(accountant|accounting|chartered\s+accountant|bookkeeper|financial\s+analyst|auditor|tax\s+(?:analyst|manager)|payroll|investment\s+banker)\b/i,
  },
  {
    id: 'healthcare',
    patterns: /\b(registered\s+nurse|nurse|physician|doctor|pharmacist|therapist|clinical|dentist|medical\s+assistant|healthcare)\b/i,
  },
  {
    id: 'support',
    patterns: /\b(customer\s+(?:support|success|service)|call\s+center|help\s+desk|technical\s+support\s+representative)\b/i,
  },
];

const COMPATIBLE_FAMILIES = {
  software_engineering: new Set(['software_engineering', 'mobile', 'devops_cloud', 'qa', 'data_ml']),
  mobile: new Set(['mobile', 'software_engineering']),
  data_ml: new Set(['data_ml', 'software_engineering']),
  devops_cloud: new Set(['devops_cloud', 'software_engineering', 'security']),
  qa: new Set(['qa', 'software_engineering']),
  security: new Set(['security', 'devops_cloud', 'software_engineering']),
  product: new Set(['product', 'software_engineering']),
};

const COUNTRY_PATTERNS = [
  { code: 'IN', re: /\b(india|\bind\b|bengaluru|bangalore|hyderabad|pune|mumbai|delhi|ncr|gurgaon|gurugram|noida|chennai|indore|bhopal|kolkata|ahmedabad|jaipur|kochi|chandigarh|coimbatore|nagpur|lucknow|thiruvananthapuram|trivandrum|visakhapatnam|vadodara|surat|mysuru|mysore|mohali)\b/i },
  { code: 'US', re: /\b(united\s+states|usa|\bu\.s\.a?\.?\b|new\s+york|san\s+francisco|seattle|austin|boston|chicago|los\s+angeles|california|texas|florida|virginia|washington)\b/i },
  { code: 'UK', re: /\b(united\s+kingdom|\buk\b|london|manchester|edinburgh|birmingham|bristol|cambridge|oxford|england|scotland)\b/i },
  { code: 'CA', re: /\b(canada|toronto|vancouver|montreal|ottawa|calgary|waterloo|ontario)\b/i },
  { code: 'DE', re: /\b(germany|berlin|munich|hamburg|frankfurt|stuttgart|cologne)\b/i },
  { code: 'FR', re: /\b(france|paris|lyon|toulouse|marseille)\b/i },
  { code: 'NL', re: /\b(netherlands|amsterdam|rotterdam|utrecht|eindhoven)\b/i },
  { code: 'AU', re: /\b(australia|sydney|melbourne|brisbane|perth|adelaide)\b/i },
  { code: 'SG', re: /\b(singapore)\b/i },
  { code: 'RU', re: /\b(russia|moscow|saint\s+petersburg|st\.?\s*petersburg|novosibirsk)\b/i },
  { code: 'EU', re: /\b(europe|european\s+union|\beu\b|emea)\b/i },
];

const REMOTE_WORLDWIDE_RE = /\b(worldwide|anywhere|global\s+remote|remote\s*[-–,]?\s*global|work\s+from\s+anywhere)\b/i;

const REGION_AUTH_RESTRICTIONS = [
  { codes: ['US'], re: /\b(us\s+citizen(?:ship)?\s+required|security\s+clearance\s+required|green\s+card\s+required|must\s+(?:be\s+located|reside)\s+in\s+(?:the\s+)?(?:us|usa|united\s+states))\b/i },
  { codes: ['UK'], re: /\b(must\s+(?:be\s+located|reside)\s+in\s+(?:the\s+)?(?:uk|united\s+kingdom)|uk\s+(?:work\s+authorization|right\s+to\s+work)\s+required)\b/i },
  { codes: ['CA'], re: /\b(must\s+(?:be\s+located|reside)\s+in\s+canada|canadian\s+citizen(?:ship)?\s+required)\b/i },
  { codes: ['DE', 'FR', 'NL', 'EU'], re: /\b(eu\s+work\s+authorization\s+required|must\s+(?:be\s+located|reside)\s+in\s+(?:the\s+)?(?:eu|europe|germany|france|netherlands))\b/i },
  { codes: ['AU'], re: /\b(must\s+(?:be\s+located|reside)\s+in\s+australia|australian\s+citizen(?:ship)?\s+required)\b/i },
  { codes: ['IN'], re: /\b(must\s+(?:be\s+located|reside)\s+in\s+india|indian\s+citizen(?:ship)?\s+required)\b/i },
];

const MANAGER_RE = /\b(engineering\s+manager|vp\s+of\s+engineering|vice\s+president|director\s+of|head\s+of|\bmanager\b)\b/i;
const PRINCIPAL_RE = /\b(principal|distinguished|fellow|chief\s+architect|\bcto\b|\bcpo\b|l7|l8)\b/i;
const LEAD_RE = /\b(tech(?:nical)?\s+lead|team\s+lead|staff\s+(?:engineer|developer|software)|architect|\blead\b|l6)\b/i;
const SENIOR_RE = /\b(senior|sr\.?|sde[- ]?(?:iii|3|ii|2)|software\s+(?:dev(?:elopment)?\s+)?engineer\s+(?:iii|3|ii|2)|software\s+developer\s+(?:iii|3|ii|2)|l4|l5)\b/i;
const JUNIOR_RE = /\b(junior|jr\.?|sde[- ]?(?:i|1)|software\s+(?:dev(?:elopment)?\s+)?engineer\s+(?:i|1)|associate)\b/i;
const ENTRY_RE = /\b(entry[- ]?level|graduate|new\s+grad|university\s+grad|campus|trainee|early\s+career)\b/i;
const FRESHER_INTERN_RE = /\b(fresher|intern|internship|apprentice|co-?op)\b/i;

export const INDIA_CATALOG_REGEX =
  /india|\bind\b|bengaluru|bangalore|hyderabad|pune|mumbai|delhi|ncr|gurgaon|gurugram|noida|chennai|indore|bhopal|kolkata|ahmedabad|jaipur|kochi|chandigarh|coimbatore|nagpur|lucknow|thiruvananthapuram|trivandrum|visakhapatnam|vadodara|surat|mysuru|mysore|mohali/i;

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function matchWholeSkill(text = '', skill = '') {
  const hay = String(text || '');
  const needle = String(skill || '').trim();
  if (!hay || needle.length < 1) return false;
  const escaped = escapeRegex(needle);
  const re = new RegExp(`(?<![A-Za-z0-9_+#])${escaped}(?![A-Za-z0-9_+#])`, 'i');
  return re.test(hay);
}

function detectCountryCodes(text = '') {
  const str = String(text || '');
  const codes = [];
  for (const item of COUNTRY_PATTERNS) {
    if (item.re.test(str)) codes.push(item.code);
  }
  return codes;
}

/**
 * Classifies job location dynamically relative to the candidate's own location
 * without hardcoding India or mislabeling "Remote Worldwide" as a specific country.
 */
export function classifyJobLocation(location = '', workMode = '', candidateLocation = null) {
  const loc = String(location || '').trim();
  const isRemote = workMode === 'remote' || /\b(remote|wfh|work\s+from\s+home)\b/i.test(loc);
  const jobCountries = detectCountryCodes(loc);
  const isWorldwide = REMOTE_WORLDWIDE_RE.test(loc);

  const candCity = String(candidateLocation?.city || '').trim().toLowerCase();
  const candCountryCode = String(candidateLocation?.countryCode || '').trim().toUpperCase();

  let region = 'international';
  let locationScore = 2;

  if (candCity && candCity.length >= 3 && loc.toLowerCase().includes(candCity)) {
    region = 'same_city';
    locationScore = 10;
  } else if (candCountryCode && jobCountries.includes(candCountryCode)) {
    region = isRemote ? 'same_country_remote' : 'same_country';
    locationScore = isRemote ? 10 : 7;
  } else if (isWorldwide) {
    region = 'remote_worldwide';
    locationScore = 5;
  } else if (!candCountryCode && isRemote) {
    region = 'remote_unspecified';
    locationScore = 5;
  }

  return {
    region,
    jobCountries,
    isIndia: jobCountries.includes('IN'),
    locationScore,
    normalizedLabel: loc || (isRemote ? 'Remote' : 'Unspecified'),
  };
}

function detectRoleFamilies(text = '') {
  const families = new Set();
  const str = String(text || '');
  for (const fam of ROLE_FAMILIES) {
    if (fam.patterns.test(str)) {
      families.add(fam.id);
    }
  }
  return families;
}

/**
 * Parses mandatory minimum years of experience from job description/title.
 */
export function parseMinimumYearsRequired(text = '') {
  const str = String(text || '');
  const rangeMatch = /\b(\d{1,2})\s*(?:-|to|–)\s*(\d{1,2})\s*years?\b/i.exec(str);
  if (rangeMatch) {
    const min = Number(rangeMatch[1]);
    if (Number.isFinite(min) && min >= 0 && min <= 25) {
      return { min, isRange: true, isFlexible: min <= 2 };
    }
  }

  const singleMatch = /\b(\d{1,2})\s*(?:\+|plus|or\s+more)?\s*years?\s+(?:of\s+)?(?:professional\s+|relevant\s+|work\s+|software\s+|industry\s+|engineering\s+|management\s+)?experience\b/i.exec(str);
  if (singleMatch) {
    const min = Number(singleMatch[1]);
    if (Number.isFinite(min) && min >= 0 && min <= 25) {
      const ctxStart = Math.max(0, singleMatch.index - 35);
      const prefix = str.slice(ctxStart, singleMatch.index);
      const isPreferredOnly = /\b(preferred|nice\s+to\s+have|bonus|ideally)\b/i.test(prefix);
      return { min, isRange: false, isFlexible: isPreferredOnly };
    }
  }

  return { min: 0, isRange: false, isFlexible: true };
}

function estimateCandidateYears(experience = [], internships = []) {
  const list = Array.isArray(experience) ? experience : [];
  let totalMonths = 0;

  for (const entry of list) {
    const start = entry?.startDate ? Date.parse(String(entry.startDate)) : NaN;
    const endRaw = String(entry?.endDate || '').toLowerCase();
    const end =
      !endRaw || endRaw.includes('present') || endRaw.includes('current')
        ? Date.now()
        : Date.parse(String(entry.endDate));
    if (!Number.isNaN(start) && !Number.isNaN(end) && end > start) {
      totalMonths += Math.min(240, Math.round((end - start) / (30.44 * 86400000)));
    } else if (entry?.jobTitle || entry?.role || entry?.title) {
      totalMonths += 12;
    }
  }

  const internList = Array.isArray(internships) ? internships : [];
  if (totalMonths === 0 && internList.length > 0) {
    totalMonths = Math.min(12, internList.length * 4);
  }

  return Math.round((totalMonths / 12) * 10) / 10;
}

/**
 * Dynamically determines the candidate's career level strictly from their own
 * experience duration and job titles (never hardcoded for any single user).
 */
export function classifyCareerLevel({ estimatedYears = 0, roles = [], headline = '', hasInternships = false } = {}) {
  const titleBlob = `${headline || ''} ${(roles || []).join(' ')}`;

  if (MANAGER_RE.test(titleBlob) && estimatedYears >= 3) {
    return CAREER_LEVELS.MANAGER;
  }
  if (PRINCIPAL_RE.test(titleBlob) || estimatedYears >= 11) {
    return CAREER_LEVELS.PRINCIPAL;
  }
  if (LEAD_RE.test(titleBlob) || estimatedYears >= 8) {
    return CAREER_LEVELS.LEAD;
  }
  if (estimatedYears >= 5 || (SENIOR_RE.test(titleBlob) && estimatedYears >= 3)) {
    return CAREER_LEVELS.SENIOR;
  }
  if (estimatedYears >= 2.5) {
    return CAREER_LEVELS.MID_LEVEL;
  }
  if (estimatedYears >= 1.2) {
    return CAREER_LEVELS.JUNIOR;
  }
  if (estimatedYears > 0 || hasInternships) {
    return CAREER_LEVELS.ENTRY_LEVEL;
  }
  return CAREER_LEVELS.FRESHER;
}

/**
 * Determines a job's seniority level dynamically from its title, metadata, and years required.
 */
function classifyJobLevel(job = {}, yearsReq = { min: 0 }) {
  const title = String(job.title || '');
  const exp = String(job.experienceLevel || '').toLowerCase();

  if (FRESHER_INTERN_RE.test(title) || exp === 'intern') return CAREER_LEVELS.FRESHER;
  if (MANAGER_RE.test(title)) return CAREER_LEVELS.MANAGER;
  if (PRINCIPAL_RE.test(title) || yearsReq.min >= 11) return CAREER_LEVELS.PRINCIPAL;
  if (LEAD_RE.test(title) || yearsReq.min >= 8) return CAREER_LEVELS.LEAD;
  if (SENIOR_RE.test(title) || exp === 'senior' || yearsReq.min >= 5) return CAREER_LEVELS.SENIOR;
  if (exp === 'mid' || yearsReq.min >= 3) return CAREER_LEVELS.MID_LEVEL;
  if (JUNIOR_RE.test(title) || (yearsReq.min >= 1 && yearsReq.min <= 2)) return CAREER_LEVELS.JUNIOR;
  if (ENTRY_RE.test(title) || exp === 'entry' || exp === 'fresher') return CAREER_LEVELS.ENTRY_LEVEL;
  return null; // unspecified
}

function extractDomainTerms(texts = []) {
  const freq = new Map();
  for (const raw of texts) {
    const tokens = String(raw || '')
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .filter((t) => t.length >= 4 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));
    for (const tok of tokens) {
      freq.set(tok, (freq.get(tok) || 0) + 1);
    }
  }
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 24)
    .map(([word]) => word);
}

/**
 * Extracts a fully dynamic, resume-primary candidate representation scoped
 * exclusively to the single authenticated user.
 */
export function extractCandidateProfile(profile = null, resumeParsedData = null) {
  const skillSet = new Map();
  const addSkill = (raw) => {
    const clean = String(raw || '').trim();
    if (!clean || clean.length < 1 || clean.length > 48) return;
    const key = clean.toLowerCase();
    if (!skillSet.has(key)) skillSet.set(key, clean);
  };

  for (const s of resumeParsedData?.skills || []) {
    if (typeof s === 'string') addSkill(s);
    else if (s?.name) addSkill(s.name);
  }
  for (const cat of SKILL_CATEGORIES) {
    for (const s of profile?.skills?.[cat] || []) {
      addSkill(s);
    }
  }

  const resumeExp = Array.isArray(resumeParsedData?.experience) ? resumeParsedData.experience : [];
  const profileExp = Array.isArray(profile?.experience) ? profile.experience : [];
  const experience = resumeExp.length >= profileExp.length ? resumeExp : profileExp;
  const internships = Array.isArray(profile?.internships) ? profile.internships : [];

  const resumeProjects = Array.isArray(resumeParsedData?.projects) ? resumeParsedData.projects : [];
  const profileProjects = Array.isArray(profile?.projects) ? profile.projects : [];
  const projects = [...resumeProjects, ...profileProjects];

  const resumeEdu = Array.isArray(resumeParsedData?.education) ? resumeParsedData.education : [];
  const profileEdu = Array.isArray(profile?.education) ? profile.education : [];
  const education = [...resumeEdu, ...profileEdu];

  const roleSet = new Set();
  for (const entry of [...experience, ...internships]) {
    const title = String(entry?.jobTitle || entry?.role || entry?.title || '').trim();
    if (title.length >= 3) roleSet.add(title);
  }
  const headline = String(profile?.headline || resumeParsedData?.headline || '').trim();
  if (headline) roleSet.add(headline);

  const summaryText = [resumeParsedData?.summary || '', profile?.summary || '']
    .filter(Boolean)
    .join(' ');
  const projectTexts = projects.map((p) =>
    [p?.name || p?.title || '', p?.description || '', ...(Array.isArray(p?.technologies) ? p.technologies : [])].join(' ')
  );
  const expTexts = [...experience, ...internships].map((e) =>
    [e?.jobTitle || e?.role || '', e?.description || '', ...(Array.isArray(e?.bullets) ? e.bullets : [])].join(' ')
  );
  const eduText = education
    .map((e) => [e?.degree || '', e?.fieldOfStudy || e?.major || '', e?.specialization || ''].join(' '))
    .join(' ');
  const eduKeywords = extractDomainTerms([eduText]).slice(0, 8);

  const roles = Array.from(roleSet).slice(0, 8);
  const skills = Array.from(skillSet.values()).slice(0, 40);

  const roleContextText = `${roles.join(' ')} ${summaryText} ${eduText}`;
  const roleFamilies = detectRoleFamilies(roleContextText);

  if (roleFamilies.size === 0 && skills.length > 0) {
    const devSkillHits = skills.filter((s) =>
      /^(javascript|typescript|java|python|react|node\.?js|angular|vue|express|mongodb|sql|postgres|mysql|spring|django|flask|c\+\+|c#|golang|go|kotlin|swift|html|css|next\.?js|git)$/i.test(s)
    ).length;
    if (devSkillHits >= 2) {
      roleFamilies.add('software_engineering');
    }
  }

  const estimatedYears = estimateCandidateYears(experience, internships);
  const careerLevel = classifyCareerLevel({
    estimatedYears,
    roles,
    headline,
    hasInternships: internships.length > 0,
  });
  const careerRank = CAREER_LEVEL_RANK[careerLevel] ?? 0;
  const isEarlyCareer = careerRank <= CAREER_LEVEL_RANK[CAREER_LEVELS.JUNIOR];

  const domainTerms = extractDomainTerms([summaryText, ...projectTexts, ...expTexts, eduText]);
  const hasEvidence = Boolean(skills.length > 0 || roles.length > 0 || domainTerms.length > 0 || eduText.trim());
  const fallbackQuery = roles[0] || skills.slice(0, 2).join(' ') || '';

  const city = String(profile?.personal?.city || '').split(',')[0].trim();
  const rawLoc = [
    profile?.personal?.country,
    profile?.personal?.city,
    profile?.personal?.state,
    profile?.personal?.location,
    resumeParsedData?.location,
  ]
    .filter(Boolean)
    .join(' ');
  const detectedCountries = detectCountryCodes(rawLoc);
  const countryCode = detectedCountries[0] || '';

  return {
    skills,
    roles,
    roleFamilies,
    domainTerms,
    eduKeywords,
    eduText,
    estimatedYears,
    careerLevel,
    careerRank,
    isEarlyCareer,
    location: { city, countryCode, raw: rawLoc },
    hasEvidence,
    fallbackQuery,
  };
}

function extractMandatorySkillsFromDescription(description = '') {
  const str = String(description || '');
  const section = /(?:required|requirements|must\s+have|basic\s+qualifications|qualifications)[:\s-]+([^.\n]{10,240})/i.exec(str);
  if (!section) return [];
  const techTokens = section[1].match(
    /\b(?:javascript|typescript|java|python|golang|rust|ruby|php|swift|kotlin|c\+\+|c#|react|angular|vue|next\.?js|node\.?js|express|django|flask|spring\s*boot|mongodb|postgresql|postgres|mysql|redis|aws|azure|gcp|docker|kubernetes|terraform|graphql|tableau|salesforce|sap|excel|autocad|figma|shopify|wordpress)\b/gi
  );
  return Array.from(new Set((techTokens || []).map((t) => t.trim()))).slice(0, 8);
}

/**
 * Dynamic HARD ELIGIBILITY GATE tailored to each user's actual career level
 * (0-yr fresher through 10+ yr Principal / Manager), domain, and country.
 */
export function evaluateJobEligibility(job, candidate, { flexibleExperience = false } = {}) {
  const titleText = String(job.title || '');
  const tags = Array.isArray(job.tags) ? job.tags : Array.isArray(job.skills) ? job.skills : [];
  const descText = String(job.descriptionExcerpt || '');
  const fullText = `${titleText} ${tags.join(' ')} ${descText}`;

  const candidateYears = Number(candidate?.estimatedYears) || 0;
  const candidateRank = Number.isFinite(candidate?.careerRank) ? candidate.careerRank : 0;
  const careerLevel = candidate?.careerLevel || CAREER_LEVELS.FRESHER;
  const reasons = [];

  // 1. Dynamic experience & seniority gate across ALL 8 career levels
  const yearsReq = parseMinimumYearsRequired(fullText);
  const jobLevel = classifyJobLevel(job, yearsReq);
  const jobRank = jobLevel ? CAREER_LEVEL_RANK[jobLevel] : null;
  let experienceFit = 'unknown';

  // Hard mandatory years check scaled to candidate's actual years
  if (yearsReq.min > 0 && !yearsReq.isFlexible) {
    const allowedStretch = flexibleExperience ? 5 : candidateRank <= 1 ? 1.5 : 2;
    if (candidateYears + allowedStretch < yearsReq.min) {
      reasons.push(`Requires ${yearsReq.min}+ years of experience`);
      return { status: 'not_eligible', experienceFit: 'ineligible', jobLevel, reasons };
    }
  }

  if (jobRank !== null) {
    const gap = jobRank - candidateRank; // positive = job is higher; negative = job is lower

    // Early-career candidates (fresher / entry_level) cannot apply to Senior / SDE II / Lead / Principal / Manager roles
    // unless flexibleExperience is explicitly enabled (Lead/Principal/Manager stay blocked).
    if (
      !flexibleExperience &&
      candidateRank <= CAREER_LEVEL_RANK[CAREER_LEVELS.ENTRY_LEVEL] &&
      jobRank >= CAREER_LEVEL_RANK[CAREER_LEVELS.SENIOR]
    ) {
      reasons.push('Senior-level role');
      return { status: 'not_eligible', experienceFit: 'ineligible', jobLevel, reasons };
    }
    if (
      flexibleExperience &&
      candidateRank <= CAREER_LEVEL_RANK[CAREER_LEVELS.ENTRY_LEVEL] &&
      jobRank >= CAREER_LEVEL_RANK[CAREER_LEVELS.LEAD]
    ) {
      reasons.push('Executive/Lead-level role');
      return { status: 'not_eligible', experienceFit: 'ineligible', jobLevel, reasons };
    }

    // Any candidate: reject roles 2+ full levels above them
    // (allow fresher candidates to see Junior / SDE-I / Associate roles as stretch/acceptable).
    const allowFresherJunior =
      careerLevel === CAREER_LEVELS.FRESHER && jobLevel === CAREER_LEVELS.JUNIOR;
    const allowFlexGap =
      flexibleExperience && gap <= 4 && jobRank < CAREER_LEVEL_RANK[CAREER_LEVELS.LEAD];
    if (
      gap >= 2 &&
      !allowFresherJunior &&
      !allowFlexGap &&
      !(candidateLevelAllowsManager(careerLevel) && jobLevel === CAREER_LEVELS.MANAGER)
    ) {
      reasons.push('Requires higher seniority');
      return { status: 'not_eligible', experienceFit: 'ineligible', jobLevel, reasons };
    }

    // Senior/Lead/Principal/Manager (8+ yrs): exclude undergraduate internships & campus fresher roles
    if (
      candidateRank >= CAREER_LEVEL_RANK[CAREER_LEVELS.SENIOR] &&
      jobLevel === CAREER_LEVELS.FRESHER &&
      FRESHER_INTERN_RE.test(titleText)
    ) {
      reasons.push('Entry/internship role below your experience level');
      return { status: 'not_eligible', experienceFit: 'ineligible', jobLevel, reasons };
    }

    if (gap === 0 || gap === -1) {
      experienceFit = 'strong';
    } else if (gap === 1 || (gap === -2 && candidateRank <= CAREER_LEVEL_RANK[CAREER_LEVELS.MID_LEVEL])) {
      experienceFit = 'acceptable';
    } else {
      experienceFit = 'stretch';
    }
  } else {
    experienceFit = yearsReq.min <= candidateYears + 1 ? 'strong' : 'acceptable';
  }

  // 2. Role family / domain gate (works for any profession, not just software!)
  const candidateFamilies =
    candidate?.roleFamilies instanceof Set ? candidate.roleFamilies : new Set();
  const jobFamilies = detectRoleFamilies(`${titleText} ${tags.join(' ')}`);
  if (candidateFamilies.size > 0 && jobFamilies.size > 0) {
    let compatible = false;
    for (const jf of jobFamilies) {
      if (candidateFamilies.has(jf)) {
        compatible = true;
        break;
      }
      for (const cf of candidateFamilies) {
        if (COMPATIBLE_FAMILIES[cf]?.has(jf)) {
          compatible = true;
          break;
        }
      }
    }
    if (!compatible) {
      reasons.push('Unrelated role domain');
      return { status: 'not_eligible', experienceFit, jobLevel, reasons };
    }
  }

  // 3. Dynamic residency / work-authorization gate relative to candidate's actual country
  const candCountry = String(candidate?.location?.countryCode || '').toUpperCase();
  if (candCountry) {
    for (const rule of REGION_AUTH_RESTRICTIONS) {
      if (rule.re.test(descText) && !rule.codes.includes(candCountry)) {
        reasons.push('Requires work authorization outside your location');
        return { status: 'not_eligible', experienceFit, jobLevel, reasons };
      }
    }
  }

  if (jobFamilies.size === 0 && !descText && tags.length === 0) {
    return { status: 'unknown', experienceFit, jobLevel, reasons: [] };
  }

  return { status: 'eligible', experienceFit, jobLevel, reasons: [] };
}

function candidateLevelAllowsManager(level) {
  return level === CAREER_LEVELS.SENIOR || level === CAREER_LEVELS.LEAD || level === CAREER_LEVELS.MANAGER;
}

/**
 * Evidence-based 0–100 relevance scoring separated from hard eligibility.
 * Works identically for every user independently (fresher through 10+ yr Principal/Manager).
 */
export function scoreJobMatch(job, candidate, { query = '', eligibility = null } = {}) {
  const elig = eligibility || evaluateJobEligibility(job, candidate);
  const skills = Array.isArray(candidate?.skills) ? candidate.skills : [];
  const roles = Array.isArray(candidate?.roles) ? candidate.roles : [];
  const candidateFamilies =
    candidate?.roleFamilies instanceof Set ? candidate.roleFamilies : new Set();
  const domainTerms = Array.isArray(candidate?.domainTerms) ? candidate.domainTerms : [];
  const eduKeywords = Array.isArray(candidate?.eduKeywords) ? candidate.eduKeywords : [];

  const tags = Array.isArray(job.tags) ? job.tags : Array.isArray(job.skills) ? job.skills : [];
  const titleText = String(job.title || '');
  const tagsText = tags.join(' ');
  const descText = String(job.descriptionExcerpt || '');
  const fullHaystack = `${titleText} ${tagsText} ${descText}`;

  const locInfo = classifyJobLocation(job.location, job.workMode, candidate?.location);

  // 1. Word-boundary skill matching (0–40)
  const matchedSkills = [];
  let weightedHits = 0;
  for (const skill of skills) {
    if (matchWholeSkill(titleText, skill)) {
      matchedSkills.push(skill);
      weightedHits += 1.5;
    } else if (matchWholeSkill(tagsText, skill)) {
      matchedSkills.push(skill);
      weightedHits += 1.2;
    } else if (matchWholeSkill(descText, skill)) {
      matchedSkills.push(skill);
      weightedHits += 0.9;
    }
  }
  const denom = Math.max(1, Math.min(skills.length, 4));
  const skillScore =
    skills.length > 0 ? Math.min(40, Math.round((weightedHits / denom) * 40)) : 0;

  // 2. Role/title relevance (0–24)
  const jobFamilies = detectRoleFamilies(`${titleText} ${tagsText}`);
  let exactFamily = false;
  let compatFamily = false;
  for (const jf of jobFamilies) {
    if (candidateFamilies.has(jf)) exactFamily = true;
    else {
      for (const cf of candidateFamilies) {
        if (COMPATIBLE_FAMILIES[cf]?.has(jf)) compatFamily = true;
      }
    }
  }

  let roleScore = 0;
  const titleLower = titleText.toLowerCase();
  for (const role of roles) {
    const cleanRole = role.toLowerCase();
    if (cleanRole.length >= 4 && titleLower.includes(cleanRole)) {
      roleScore = 24;
      break;
    }
    const parts = cleanRole
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && w !== 'intern');
    if (parts.length > 0) {
      const hits = parts.filter((p) => matchWholeSkill(titleText, p)).length;
      if (hits > 0) {
        roleScore = Math.max(roleScore, Math.min(20, Math.round((hits / parts.length) * 20)));
      }
    }
  }
  if (exactFamily) roleScore = Math.max(roleScore, 20);
  else if (compatFamily) roleScore = Math.max(roleScore, 12);

  // 3. Projects & domain relevance (0–12)
  let domainHits = 0;
  for (const term of domainTerms) {
    if (matchWholeSkill(fullHaystack, term)) domainHits += 1;
  }
  const domainScore = domainTerms.length > 0 ? Math.min(12, domainHits * 2) : 0;

  // 4. Experience compatibility (0–10)
  const expScore =
    elig.experienceFit === 'strong'
      ? 10
      : elig.experienceFit === 'acceptable'
        ? 7
        : elig.experienceFit === 'stretch'
          ? 3
          : 0;

  // 5. Dynamic education compatibility (0–4)
  const eduMatched =
    eduKeywords.length > 0 && eduKeywords.some((kw) => matchWholeSkill(fullHaystack, kw));
  const eduScore = eduMatched || (Boolean(candidate?.eduText?.trim()) && exactFamily) ? 4 : 0;

  // 6. Dynamic location preference (0–10 — only when role is genuinely relevant)
  const baseScore = skillScore + roleScore + domainScore + expScore + eduScore;
  const locationScore = baseScore >= 18 ? locInfo.locationScore : 0;

  let score = baseScore + locationScore;

  // Explicit search query modest boost
  const qTerms = String(query || '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  if (qTerms.length > 0 && query && elig.status !== 'not_eligible') {
    const qHits = qTerms.filter((t) => matchWholeSkill(fullHaystack, t)).length;
    if (qHits > 0) {
      score += Math.min(8, Math.round((qHits / qTerms.length) * 8));
    }
  }

  // Missing all listed mandatory skills lowers score honestly without hiding compatible tech roles
  const mandatorySkills = extractMandatorySkillsFromDescription(descText);
  const missingMandatory = mandatorySkills.filter(
    (ms) => !skills.some((cs) => matchWholeSkill(cs, ms) || matchWholeSkill(ms, cs))
  );
  if (mandatorySkills.length >= 2 && missingMandatory.length === mandatorySkills.length && matchedSkills.length === 0) {
    score = Math.min(score, 32);
  }

  // Ensure relevant roles matching even 1–2 candidate skills are never unfairly hidden
  // from the personalized feed (especially fresher/entry-level roles with long optional lists).
  if (elig.status !== 'not_eligible' && matchedSkills.length >= 1) {
    score = Math.max(score, matchedSkills.length >= 2 ? 32 : 24);
  }

  if (elig.status === 'not_eligible') {
    score = Math.min(score, 25);
  } else if (matchedSkills.length === 0 && roleScore === 0 && domainHits < 2) {
    score = Math.min(score, 12);
  } else if (matchedSkills.length === 0 && (exactFamily || compatFamily)) {
    score = Math.min(score, 34);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  const reasonParts = [];
  if (matchedSkills.length > 0) {
    reasonParts.push(`Matches ${matchedSkills.slice(0, 3).join(', ')}`);
  } else if (exactFamily) {
    reasonParts.push('Aligns with your role');
  }
  if (elig.experienceFit === 'strong' && score >= 30) {
    reasonParts.push(`${formatCareerLevelLabel(candidate?.careerLevel)} fit`);
  } else if (elig.status === 'not_eligible' && elig.reasons[0]) {
    reasonParts.push(elig.reasons[0]);
  }

  return {
    eligibility: elig,
    locationRegion: locInfo.region,
    isIndia: locInfo.isIndia,
    normalizedLocation: locInfo.normalizedLabel,
    matchScore: score,
    matchedSkills: matchedSkills.slice(0, 6),
    matchReason: reasonParts.join(' · ') || '',
  };
}

function formatCareerLevelLabel(level = '') {
  switch (level) {
    case CAREER_LEVELS.FRESHER: return 'Fresher';
    case CAREER_LEVELS.ENTRY_LEVEL: return 'Entry-level';
    case CAREER_LEVELS.JUNIOR: return 'Junior';
    case CAREER_LEVELS.MID_LEVEL: return 'Mid-level';
    case CAREER_LEVELS.SENIOR: return 'Senior';
    case CAREER_LEVELS.LEAD: return 'Lead';
    case CAREER_LEVELS.PRINCIPAL: return 'Principal';
    case CAREER_LEVELS.MANAGER: return 'Manager';
    default: return 'Role';
  }
}

function normalizeOutJob(raw, scoreInfo, skillBaseCount) {
  const freshnessStatus = raw.freshnessStatus || (raw.status === 'closed' || raw.status === 'expired' ? 'CLOSED' : raw.status === 'needs_recheck' ? 'UNVERIFIED' : 'ACTIVE');
  return {
    id: raw.id || `${raw.sourceId}:${raw.externalId}`,
    title: raw.title,
    company: raw.company,
    companyLogo: raw.companyLogo || '',
    location: scoreInfo.normalizedLocation || raw.location || 'Unspecified',
    locationInfo: raw.locationInfo || null,
    workMode: raw.workMode || 'unknown',
    jobType: raw.jobType || '',
    experienceLevel: raw.experienceLevel || 'unknown',
    experience: raw.experience || null,
    salary: raw.salary || '',
    postedAt: raw.postedAt ? new Date(raw.postedAt).toISOString() : null,
    closesAt: raw.closesAt ? new Date(raw.closesAt).toISOString() : null,
    lastVerifiedAt: raw.lastVerifiedAt
      ? new Date(raw.lastVerifiedAt).toISOString()
      : raw.lastCheckedAt
        ? new Date(raw.lastCheckedAt).toISOString()
        : null,
    freshnessStatus,
    url: raw.applyUrl || raw.url,
    sourceUrl: raw.sourceUrl || raw.applyUrl || raw.url,
    sourceId: raw.sourceId,
    source: raw.sourceName || raw.source,
    sources: Array.isArray(raw.sources) ? raw.sources : [],
    isOfficialAts: Boolean(raw.isOfficialAts),
    tags: Array.isArray(raw.skills) && raw.skills.length > 0 ? raw.skills : raw.tags || [],
    descriptionExcerpt: raw.descriptionExcerpt || '',
    descriptionHash: raw.descriptionHash || '',
    descriptionVersion: raw.descriptionVersion || 1,
    status: raw.status || 'active',
    eligibility: scoreInfo.eligibility,
    isIndia: scoreInfo.isIndia,
    locationRegion: scoreInfo.locationRegion,
    matchScore: scoreInfo.matchScore,
    matchedSkills: scoreInfo.matchedSkills,
    missingSkills: [],
    matchReason: scoreInfo.matchReason,
    matchExplanation: scoreInfo.matchReason,
    skillBaseCount,
  };
}

function matchesFilters(job, filters, nowMs) {
  if (job.status && job.status !== 'active' && !(filters.freshness === 'unverified' && job.status === 'needs_recheck')) {
    return false;
  }
  if (job.closesAt) {
    const closesMs = Date.parse(job.closesAt);
    if (!Number.isNaN(closesMs) && closesMs <= nowMs) return false;
  }

  if (filters.location && !String(job.location || '').toLowerCase().includes(filters.location)) {
    return false;
  }
  if (filters.country && filters.country !== 'all') {
    const locCountry = String(job.locationInfo?.country || '').toLowerCase();
    const locText = String(job.location || '').toLowerCase();
    const matchesCountry =
      (locCountry && locCountry.includes(filters.country)) ||
      locText.includes(filters.country) ||
      (filters.country === 'india' && job.isIndia);
    if (!matchesCountry) return false;
  }
  if (filters.freshness && filters.freshness !== 'any' && filters.freshness !== 'all') {
    const fs = String(job.freshnessStatus || 'ACTIVE').toLowerCase();
    if (fs !== filters.freshness) return false;
  }
  if (filters.minMatchScore > 0 && (Number(job.matchScore) || 0) < filters.minMatchScore) {
    return false;
  }
  if (filters.workMode && filters.workMode !== 'all' && job.workMode !== filters.workMode) {
    return false;
  }
  if (filters.experienceLevel && filters.experienceLevel !== 'all' && job.experienceLevel !== filters.experienceLevel) {
    return false;
  }
  if (filters.jobType && filters.jobType !== 'all' && !String(job.jobType || '').toLowerCase().includes(filters.jobType)) {
    return false;
  }
  if (filters.company && !String(job.company || '').toLowerCase().includes(filters.company)) {
    return false;
  }
  if (filters.source && filters.source !== 'all' && job.sourceId !== filters.source) {
    return false;
  }
  if (filters.postedWithinDays > 0) {
    if (!job.postedAt) return false;
    const postedMs = Date.parse(job.postedAt);
    if (Number.isNaN(postedMs) || nowMs - postedMs > filters.postedWithinDays * 86400000) {
      return false;
    }
  }
  if (filters.queryLower) {
    const hay = `${job.title} ${job.company} ${job.location} ${(job.tags || []).join(' ')} ${job.descriptionExcerpt || ''}`.toLowerCase();
    const terms = filters.queryLower.split(/\s+/).filter((t) => t.length >= 2);
    if (terms.length > 0 && !terms.every((t) => hay.includes(t))) {
      return false;
    }
  }
  return true;
}

/**
 * Discovers REAL active worldwide job openings dynamically tailored to the
 * authenticated user's own uploaded resume and saved profile.
 * Never caches or shares candidate profiles across users; recalculates fresh
 * on every call so resume/profile edits take effect immediately.
 */
export async function discoverJobsForUser(
  {
    userId,
    query = '',
    location = '',
    country = '',
    freshness = 'any',
    minMatchScore = 0,
    workMode = '',
    experienceLevel = '',
    jobType = '',
    company = '',
    source = '',
    postedWithinDays = 0,
    tab = 'for_you',
    page = 1,
    limit = 40,
  },
  {
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    JobModel = DiscoveredJob,
    MatchModel = undefined,
    adapters = SOURCE_ADAPTERS,
    fetchImpl = globalThis.fetch,
    preferLiveOnly = false,
  } = {}
) {
  assertDatabaseConnected();

  // Always read the requesting user's own profile & resume fresh (zero cross-user reuse).
  const [profileDoc, resumeDoc] = await Promise.all([
    ProfileModel.findOne({ userId }).lean(),
    ResumeModel.findOne({ userId }).lean(),
  ]);

  const candidate = extractCandidateProfile(profileDoc, resumeDoc?.parsedData || null);
  const safeLimit = Math.min(60, Math.max(5, Number(limit) || 40));
  const safePage = Math.max(1, Number(page) || 1);
  const skillBaseCount = Math.min(candidate.skills.length, 4);
  const nowMs = Date.now();

  let rawCandidates = [];
  let sources = [];
  let totalCatalog = 0;

  let catalogCount = 0;
  if (!preferLiveOnly && typeof JobModel?.countDocuments === 'function') {
    try {
      catalogCount = await JobModel.countDocuments({
        status: 'active',
        $or: [{ closesAt: null }, { closesAt: { $gt: new Date(nowMs) } }],
      });
    } catch {
      catalogCount = 0;
    }
  }

  if (catalogCount > 0) {
    totalCatalog = catalogCount;
    const baseFilter = {
      status: 'active',
      $or: [{ closesAt: null }, { closesAt: { $gt: new Date(nowMs) } }],
    };
    const [indiaDocs, globalDocs] = await Promise.all([
      JobModel.find({
        ...baseFilter,
        location: { $regex: INDIA_CATALOG_REGEX },
      })
        .sort({ postedAt: -1 })
        .limit(2500)
        .lean(),
      JobModel.find({
        ...baseFilter,
        location: { $not: { $regex: INDIA_CATALOG_REGEX } },
      })
        .sort({ postedAt: -1 })
        .limit(2500)
        .lean(),
    ]);
    rawCandidates = [...indiaDocs, ...globalDocs];

    const bySrc = new Map();
    for (const j of rawCandidates) {
      bySrc.set(j.sourceId, (bySrc.get(j.sourceId) || 0) + 1);
    }
    sources = adapters.map((a) => ({
      id: a.id,
      name: a.name,
      ok: bySrc.has(a.id),
      count: bySrc.get(a.id) || 0,
      totalAvailable: bySrc.get(a.id) || 0,
      isOfficialAts: Boolean(a.isOfficialAts),
    }));
  } else {
    const settled = await Promise.allSettled(
      adapters.map((a) => a.fetch({ query: String(query || '').trim() || candidate.fallbackQuery, fetchImpl }))
    );
    for (let i = 0; i < adapters.length; i += 1) {
      const a = adapters[i];
      const out = settled[i];
      if (out.status === 'fulfilled') {
        const list = Array.isArray(out.value?.jobs) ? out.value.jobs : [];
        sources.push({
          id: a.id,
          name: a.name,
          ok: true,
          count: list.length,
          totalAvailable: Number(out.value?.totalAvailable) || list.length,
          isOfficialAts: Boolean(a.isOfficialAts),
        });
        rawCandidates.push(...list);
      } else {
        sources.push({
          id: a.id,
          name: a.name,
          ok: false,
          count: 0,
          totalAvailable: 0,
          isOfficialAts: Boolean(a.isOfficialAts),
          error: out.reason?.message || 'Unavailable',
        });
      }
    }
    totalCatalog = rawCandidates.length;
  }

  // Deduplicate across API + browser sources, preferring official ATS links over aggregators.
  const bestByKey = new Map();
  const seenUrls = new Set();
  for (const raw of rawCandidates) {
    const urlStr = String(raw.applyUrl || raw.url || '').trim();
    if (!urlStr) continue;
    const urlKey = urlStr.toLowerCase();
    if (seenUrls.has(urlKey)) continue;
    seenUrls.add(urlKey);

    const key = raw.dedupeKey || `${String(raw.company || '').toLowerCase()}::${String(raw.title || '').toLowerCase()}`;
    const existing = bestByKey.get(key);
    if (!existing || (!existing.isOfficialAts && raw.isOfficialAts)) {
      bestByKey.set(key, raw);
    }
  }

  const queryTrimmed = String(query || '').trim();
  const locationTrimmed = String(location || '').trim();
  const enforceEligibility = candidate.hasEvidence && !queryTrimmed;

  const filters = {
    queryLower: queryTrimmed.toLowerCase(),
    location: locationTrimmed.toLowerCase(),
    country: String(country || '').trim().toLowerCase(),
    freshness: String(freshness || 'any').trim().toLowerCase(),
    minMatchScore: Math.max(0, Math.min(100, Number(minMatchScore) || 0)),
    workMode: String(workMode || '').trim().toLowerCase(),
    experienceLevel: String(experienceLevel || '').trim().toLowerCase(),
    jobType: String(jobType || '').trim().toLowerCase(),
    company: String(company || '').trim().toLowerCase(),
    source: String(source || '').trim().toLowerCase(),
    postedWithinDays: Math.max(0, Number(postedWithinDays) || 0),
  };

  const eligiblePool = [];
  let rejectedIneligible = 0;
  for (const raw of bestByKey.values()) {
    const eligibility = evaluateJobEligibility(raw, candidate);
    const scoreInfo = scoreJobMatch(raw, candidate, { query: queryTrimmed, eligibility });
    const normalized = normalizeOutJob(raw, scoreInfo, skillBaseCount);

    if (!matchesFilters(normalized, filters, nowMs)) continue;

    if (enforceEligibility && eligibility.status === 'not_eligible') {
      rejectedIneligible += 1;
      continue;
    }

    if (enforceEligibility && normalized.matchScore < 10) {
      continue;
    }

    eligiblePool.push(normalized);
  }

  const closingSoonPool = eligiblePool
    .filter((j) => {
      if (!j.closesAt) return false;
      const diff = Date.parse(j.closesAt) - nowMs;
      return diff > 0 && diff <= 7 * 86400000;
    })
    .sort((a, b) => Date.parse(a.closesAt) - Date.parse(b.closesAt));

  const topMatchesPool = eligiblePool
    .filter((j) => j.matchScore >= 55)
    .sort((a, b) => b.matchScore - a.matchScore);

  const latestPool = [...eligiblePool].sort((a, b) => {
    const tA = a.postedAt ? Date.parse(a.postedAt) : 0;
    const tB = b.postedAt ? Date.parse(b.postedAt) : 0;
    return (Number.isNaN(tB) ? 0 : tB) - (Number.isNaN(tA) ? 0 : tA);
  });

  const forYouPool = [...eligiblePool].sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    if (a.eligibility?.experienceFit !== b.eligibility?.experienceFit) {
      const rank = { strong: 3, acceptable: 2, stretch: 1, unknown: 0, ineligible: -1 };
      return (rank[b.eligibility?.experienceFit] || 0) - (rank[a.eligibility?.experienceFit] || 0);
    }
    if (b.isOfficialAts !== a.isOfficialAts) return b.isOfficialAts ? 1 : -1;
    const tA = a.postedAt ? Date.parse(a.postedAt) : 0;
    const tB = b.postedAt ? Date.parse(b.postedAt) : 0;
    return (Number.isNaN(tB) ? 0 : tB) - (Number.isNaN(tA) ? 0 : tA);
  });

  let selectedPool = forYouPool;
  if (tab === 'latest') selectedPool = latestPool;
  else if (tab === 'closing_soon') selectedPool = closingSoonPool;
  else if (tab === 'top_matches') selectedPool = topMatchesPool;

  const startIdx = (safePage - 1) * safeLimit;
  const rawPageJobs = selectedPool.slice(startIdx, startIdx + safeLimit);

  // Enrich ONLY the returned page through the 3-stage hybrid matcher (deterministic + semantic + cached).
  // Routine feed pagination keeps enableGemini=false to avoid unnecessary API latency/cost.
  let pageJobs = rawPageJobs;
  let matchMeta = null;
  if (rawPageJobs.length > 0) {
    const hybrid = await matchJobsHybrid(
      {
        userId,
        candidate,
        scoredJobs: rawPageJobs,
        enableGemini: false,
      },
      MatchModel ? { MatchModel } : undefined
    );
    pageJobs = hybrid.jobs;
    matchMeta = {
      algorithmVersion: hybrid.algorithmVersion,
      profileVersion: hybrid.profileVersion,
      geminiCallsUsed: hybrid.geminiCallsUsed,
    };
  }

  return {
    queryUsed: queryTrimmed || candidate.fallbackQuery,
    derivedSkills: candidate.skills.slice(0, 10),
    derivedRoles: candidate.roles,
    candidateCareerLevel: candidate.careerLevel,
    candidateEstimatedYears: candidate.estimatedYears,
    sources,
    sourceRegistry: SOURCE_REGISTRY,
    page: safePage,
    limit: safeLimit,
    hasMore: startIdx + pageJobs.length < selectedPool.length,
    totalFound: selectedPool.length,
    totalAvailable: eligiblePool.length,
    totalEligible: eligiblePool.length,
    totalCatalog,
    matchMeta,
    filterStats: {
      rejectedIneligible,
      indiaOnlyDefault: false,
    },
    categoryCounts: {
      forYou: forYouPool.length,
      latest: latestPool.length,
      closingSoon: closingSoonPool.length,
      topMatches: topMatchesPool.length,
    },
    jobs: pageJobs,
  };
}

/**
 * Fetches full canonical job detail by composite `sourceId:externalId` or Mongo ObjectId.
 */
export async function getJobDetailById(
  rawJobId,
  { userId, JobModel = DiscoveredJob, ProfileModel = ProfessionalProfile, ResumeModel = Resume } = {}
) {
  assertDatabaseConnected();
  const idStr = String(rawJobId || '').trim();
  if (!idStr) {
    throw new AppError('Job ID is required.', 400, 'INVALID_JOB_ID');
  }

  let doc = null;
  const colonIdx = idStr.indexOf(':');
  if (colonIdx > 0) {
    const sourceId = idStr.slice(0, colonIdx);
    const externalId = idStr.slice(colonIdx + 1);
    doc = await JobModel.findOne({ sourceId, externalId }).lean();
  } else if (mongoose.Types.ObjectId.isValid(idStr)) {
    doc = await JobModel.findById(idStr).lean();
  }

  if (!doc) {
    throw new AppError('Job not found.', 404, 'JOB_NOT_FOUND');
  }

  let enriched = normalizeOutJob(
    doc,
    { eligibility: { status: 'unknown', experienceFit: 'unknown', reasons: [] }, normalizedLocation: doc.location, isIndia: false, locationRegion: 'global', matchScore: 0, matchedSkills: [], matchReason: '' },
    0
  );
  enriched.description = doc.description || doc.descriptionExcerpt || '';

  if (userId) {
    const [profileDoc, resumeDoc] = await Promise.all([
      ProfileModel.findOne({ userId }).lean(),
      ResumeModel.findOne({ userId }).lean(),
    ]);
    const candidate = extractCandidateProfile(profileDoc, resumeDoc?.parsedData || null);
    const elig = evaluateJobEligibility(doc, candidate);
    const scoreInfo = scoreJobMatch(doc, candidate, { eligibility: elig });
    enriched = {
      ...normalizeOutJob(doc, scoreInfo, Math.min(candidate.skills.length, 4)),
      description: doc.description || doc.descriptionExcerpt || '',
    };
    const hybrid = await matchJobsHybrid({
      userId,
      candidate,
      scoredJobs: [enriched],
      enableGemini: false,
    });
    if (hybrid.jobs[0]) {
      enriched = { ...enriched, ...hybrid.jobs[0], description: enriched.description };
    }
  }

  return enriched;
}

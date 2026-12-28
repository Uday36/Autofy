import mongoose from 'mongoose';
import { SKILL_CATEGORIES } from '../../../shared/constants.js';
import { DiscoveredJob } from '../models/DiscoveredJob.js';
import { ProfessionalProfile } from '../models/ProfessionalProfile.js';
import { Resume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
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

const ROLE_FAMILIES = [
  {
    id: 'software_engineering',
    patterns: /\b(software\s+(?:engineer|developer|dev|intern)|swe|sde|programmer|application\s+developer|associate\s+engineer|graduate\s+engineer\s+trainee|full[\s-]?stack|backend|back[\s-]?end|frontend|front[\s-]?end|web\s+developer|java\s+developer|node\.?js\s+developer|react\s+developer|python\s+developer|mern|mean|golang\s+developer|api\s+developer)\b/i,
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

// Technical families that legitimately share transferable coding/engineering overlap.
const COMPATIBLE_FAMILIES = {
  software_engineering: new Set(['software_engineering', 'mobile', 'devops_cloud', 'qa', 'data_ml']),
  mobile: new Set(['mobile', 'software_engineering']),
  data_ml: new Set(['data_ml', 'software_engineering']),
  devops_cloud: new Set(['devops_cloud', 'software_engineering', 'security']),
  qa: new Set(['qa', 'software_engineering']),
  security: new Set(['security', 'devops_cloud', 'software_engineering']),
};

const TECH_EDUCATION_RE =
  /\b(computer\s+science|information\s+technology|software|b\.?\s*tech|b\.?\s*e\b|bachelor\s+of\s+technology|bachelor\s+of\s+engineering|m\.?\s*tech|mca|bca|msc\s+(?:cs|it|computer)|bsc\s+(?:cs|it|computer)|electrical|electronics|ece|cse)\b/i;

const INDIA_LOCATION_PATTERN =
  /\b(india|ind|bengaluru|bangalore|hyderabad|pune|mumbai|delhi|ncr|gurgaon|gurugram|noida|chennai|indore|bhopal|kolkata|ahmedabad|remote\s*[-–,]?\s*india)\b/i;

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

/**
 * Checks whether a skill literally appears in text on safe token boundaries.
 * Prevents false substring matches such as "Java" matching "JavaScript",
 * "C" matching "CSS", "Go" matching "Google", or "R" matching "React".
 */
export function matchWholeSkill(text = '', skill = '') {
  const hay = String(text || '');
  const needle = String(skill || '').trim();
  if (!hay || needle.length < 1) return false;
  const escaped = escapeRegex(needle);
  // Treat letters/digits/#/+ as word characters so C++, C#, Node.js match cleanly.
  const re = new RegExp(`(?<![A-Za-z0-9_+#])${escaped}(?![A-Za-z0-9_+#])`, 'i');
  return re.test(hay);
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

function parseYearsRequired(text = '') {
  const str = String(text || '');
  const match = /\b(\d{1,2})\s*(?:\+|plus|or\s+more)?\s*(?:-\s*\d{1,2}\s*)?years?\s+(?:of\s+)?(?:professional\s+|relevant\s+|work\s+)?experience\b/i.exec(str);
  if (!match) return 0;
  const yrs = Number(match[1]);
  return Number.isFinite(yrs) && yrs > 0 && yrs <= 20 ? yrs : 0;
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
      totalMonths += Math.min(180, Math.round((end - start) / (30.44 * 86400000)));
    } else if (entry?.jobTitle) {
      totalMonths += 12;
    }
  }

  // Internships count toward early exposure (~0.35 yrs each capped at 1 yr).
  const internList = Array.isArray(internships) ? internships : [];
  if (totalMonths === 0 && internList.length > 0) {
    totalMonths = Math.min(12, internList.length * 4);
  }

  return Math.round((totalMonths / 12) * 10) / 10;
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
 * Extracts a structured, resume-primary candidate representation.
 * Saved resume parsedData is treated as primary, supplemented by verified profile edits.
 */
export function extractCandidateProfile(profile = null, resumeParsedData = null) {
  const skillSet = new Map(); // lower -> display
  const addSkill = (raw) => {
    const clean = String(raw || '').trim();
    if (!clean || clean.length < 1 || clean.length > 48) return;
    const key = clean.toLowerCase();
    if (!skillSet.has(key)) skillSet.set(key, clean);
  };

  // 1. Resume parsed skills (PRIMARY)
  for (const s of resumeParsedData?.skills || []) {
    if (typeof s === 'string') addSkill(s);
    else if (s?.name) addSkill(s.name);
  }
  // 2. Profile skills (supplementary)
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
  if (profile?.headline) roleSet.add(String(profile.headline).trim());
  if (resumeParsedData?.headline) roleSet.add(String(resumeParsedData.headline).trim());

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

  const roles = Array.from(roleSet).slice(0, 8);
  const skills = Array.from(skillSet.values()).slice(0, 40);

  // Detect candidate role families from actual titles, summary, and skills.
  const roleContextText = `${roles.join(' ')} ${summaryText} ${eduText}`;
  const roleFamilies = detectRoleFamilies(roleContextText);
  const hasTechEdu = TECH_EDUCATION_RE.test(eduText);

  // Infer software engineering family ONLY if resume clearly lists software/coding skills.
  if (roleFamilies.size === 0 && skills.length > 0) {
    const devSkillHits = skills.filter((s) =>
      /^(javascript|typescript|java|python|react|node\.?js|angular|vue|express|mongodb|sql|postgres|mysql|spring|django|flask|c\+\+|c#|golang|go|kotlin|swift|html|css|next\.?js|git)$/i.test(s)
    ).length;
    if (devSkillHits >= 2 || hasTechEdu) {
      roleFamilies.add('software_engineering');
    }
  }

  const estimatedYears = estimateCandidateYears(experience, internships);
  const isEarlyCareer = estimatedYears < 2;
  const domainTerms = extractDomainTerms([summaryText, ...projectTexts, ...expTexts, eduText]);
  const hasEvidence = Boolean(skills.length > 0 || roles.length > 0 || domainTerms.length > 0 || hasTechEdu);
  const fallbackQuery = roles[0] || skills.slice(0, 2).join(' ') || 'software developer';

  return {
    skills,
    roles,
    roleFamilies,
    domainTerms,
    hasTechEdu,
    estimatedYears,
    isEarlyCareer,
    hasEvidence,
    fallbackQuery,
  };
}

function isIndiaLocation(location = '') {
  return INDIA_LOCATION_PATTERN.test(String(location || ''));
}

function extractMandatorySkillsFromDescription(description = '') {
  const str = String(description || '');
  const section = /(?:required|requirements|must\s+have|qualifications)[:\s-]+([^.\n]{10,220})/i.exec(str);
  if (!section) return [];
  const techTokens = section[1].match(
    /\b(?:javascript|typescript|java|python|golang|rust|ruby|php|swift|kotlin|c\+\+|c#|react|angular|vue|next\.?js|node\.?js|express|django|flask|spring\s*boot|mongodb|postgresql|postgres|mysql|redis|aws|azure|gcp|docker|kubernetes|terraform|graphql|tableau|salesforce|sap|excel|autocad|figma|shopify|wordpress)\b/gi
  );
  return Array.from(new Set((techTokens || []).map((t) => t.trim()))).slice(0, 8);
}

/**
 * Computes an honest, evidence-backed job relevance score (0–100) using ONLY
 * real candidate resume/profile evidence. Never inflates unrelated roles.
 */
export function scoreJobMatch(job, candidate, { query = '' } = {}) {
  const skills = Array.isArray(candidate?.skills) ? candidate.skills : [];
  const roles = Array.isArray(candidate?.roles) ? candidate.roles : [];
  const candidateFamilies =
    candidate?.roleFamilies instanceof Set ? candidate.roleFamilies : new Set();
  const domainTerms = Array.isArray(candidate?.domainTerms) ? candidate.domainTerms : [];
  const estimatedYears = Number(candidate?.estimatedYears) || 0;
  const isEarlyCareer = Boolean(candidate?.isEarlyCareer);

  const tags = Array.isArray(job.tags) ? job.tags : Array.isArray(job.skills) ? job.skills : [];
  const titleText = String(job.title || '');
  const tagsText = tags.join(' ');
  const descText = String(job.descriptionExcerpt || '');
  const fullHaystack = `${titleText} ${tagsText} ${descText}`;

  // 1. Strict word-boundary skill matching (up to 48 points)
  const matchedSkills = [];
  let weightedSkillHits = 0;
  for (const skill of skills) {
    if (matchWholeSkill(titleText, skill)) {
      matchedSkills.push(skill);
      weightedSkillHits += 1.6;
    } else if (matchWholeSkill(tagsText, skill)) {
      matchedSkills.push(skill);
      weightedSkillHits += 1.25;
    } else if (matchWholeSkill(descText, skill)) {
      matchedSkills.push(skill);
      weightedSkillHits += 0.85;
    }
  }
  const skillDenominator = Math.max(1, Math.min(skills.length, 4));
  const skillScore =
    skills.length > 0 ? Math.min(48, Math.round((weightedSkillHits / skillDenominator) * 48)) : 0;

  // 2. Role relevance & family compatibility (up to 28 points)
  const jobFamilies = detectRoleFamilies(`${titleText} ${tagsText}`);
  let familyRelation = 'unknown'; // 'exact' | 'compatible' | 'mismatch' | 'unknown'
  if (candidateFamilies.size > 0 && jobFamilies.size > 0) {
    let exactHit = false;
    let compatHit = false;
    for (const jf of jobFamilies) {
      if (candidateFamilies.has(jf)) {
        exactHit = true;
        break;
      }
      for (const cf of candidateFamilies) {
        if (COMPATIBLE_FAMILIES[cf]?.has(jf)) {
          compatHit = true;
        }
      }
    }
    familyRelation = exactHit ? 'exact' : compatHit ? 'compatible' : 'mismatch';
  }

  let roleScore = 0;
  let roleMatched = false;
  const titleLower = titleText.toLowerCase();
  for (const role of roles) {
    const cleanRole = role.toLowerCase();
    if (cleanRole.length >= 4 && titleLower.includes(cleanRole)) {
      roleScore = 28;
      roleMatched = true;
      break;
    }
    const parts = cleanRole
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && w !== 'intern');
    if (parts.length > 0) {
      const hits = parts.filter((p) => matchWholeSkill(titleText, p)).length;
      if (hits > 0) {
        const candidateScore = Math.min(24, Math.round((hits / parts.length) * 24));
        if (candidateScore > roleScore) {
          roleScore = candidateScore;
          roleMatched = true;
        }
      }
    }
  }
  if (familyRelation === 'exact' && roleScore < 24) {
    roleScore = Math.max(roleScore, 24);
    roleMatched = true;
  } else if (familyRelation === 'compatible' && roleScore < 14) {
    roleScore = Math.max(roleScore, 14);
  }

  // 3. Domain / projects / education alignment (up to 14 points)
  let domainHits = 0;
  for (const term of domainTerms) {
    if (matchWholeSkill(fullHaystack, term)) {
      domainHits += 1;
    }
  }
  let domainScore = domainTerms.length > 0 ? Math.min(10, domainHits * 2) : 0;
  if (candidate?.hasTechEdu && (familyRelation === 'exact' || familyRelation === 'compatible')) {
    domainScore += 4;
  }
  domainScore = Math.min(14, domainScore);

  // 4. Experience & seniority fit (up to 10 points)
  const requiredYears = parseYearsRequired(descText);
  const isSeniorRole = job.experienceLevel === 'senior' || /\b(staff|principal|architect|director|vp|head\s+of|lead\s+engineer|sr\.?)\b/i.test(titleText);
  const isJuniorFriendly = ['intern', 'fresher', 'entry'].includes(job.experienceLevel) || /\b(intern|fresher|entry|graduate|junior|associate|trainee)\b/i.test(titleText);
  let expScore = 0;
  let experiencePenalty = 0;

  if (requiredYears > 0 && estimatedYears + 1 < requiredYears) {
    experiencePenalty = Math.min(28, Math.round((requiredYears - estimatedYears) * 6));
  } else if (isEarlyCareer && isSeniorRole) {
    experiencePenalty = 24;
  } else if (isEarlyCareer && isJuniorFriendly) {
    expScore = 10;
  } else if (!isEarlyCareer && !isJuniorFriendly) {
    expScore = 8;
  } else if (matchedSkills.length > 0 || roleMatched) {
    expScore = 5;
  }

  // 5. Missing mandatory skills penalty
  const mandatorySkills = extractMandatorySkillsFromDescription(descText);
  const missingMandatory = mandatorySkills.filter(
    (ms) => !skills.some((cs) => matchWholeSkill(cs, ms) || matchWholeSkill(ms, cs))
  );
  const mandatoryPenalty =
    mandatorySkills.length >= 2 && missingMandatory.length > 0
      ? Math.min(22, Math.round((missingMandatory.length / mandatorySkills.length) * 20))
      : 0;

  let score = skillScore + roleScore + domainScore + expScore - experiencePenalty - mandatoryPenalty;

  // Explicit user search query contributes modest boost when matched
  const qTerms = String(query || '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  if (qTerms.length > 0 && query) {
    const qHits = qTerms.filter((t) => matchWholeSkill(fullHaystack, t)).length;
    if (qHits > 0 && familyRelation !== 'mismatch') {
      score += Math.min(10, Math.round((qHits / qTerms.length) * 10));
    }
  }

  // Hard penalty for unrelated job domains (e.g. Nurse/Accountant/Sales for a Software Developer)
  if (familyRelation === 'mismatch' && matchedSkills.length <= 1) {
    score = Math.min(score, 12);
  } else if (familyRelation === 'mismatch') {
    score = Math.min(score, 26);
  }

  // Cap clearly senior/over-leveled roles for early-career candidates
  if (isEarlyCareer && isSeniorRole) {
    score = Math.min(score, 28);
  }

  // Modest India tie-breaker ONLY for genuinely relevant roles (never inflates irrelevant jobs!)
  const indiaMatch = isIndiaLocation(job.location);
  if (indiaMatch && score >= 30) {
    score += 4;
  }

  // Ensure a job with zero skill AND zero role relevance never gets a misleading match score
  if (matchedSkills.length === 0 && !roleMatched && domainHits < 2) {
    score = Math.min(score, 10);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  const reasonParts = [];
  if (matchedSkills.length > 0) {
    reasonParts.push(`Matches ${matchedSkills.slice(0, 3).join(', ')}`);
  } else if (roleMatched) {
    reasonParts.push('Aligns with your role');
  }
  if (isEarlyCareer && isJuniorFriendly && score >= 30) {
    reasonParts.push('Early-career fit');
  } else if (isEarlyCareer && isSeniorRole) {
    reasonParts.push('Requires more experience');
  } else if (missingMandatory.length > 0 && mandatoryPenalty >= 10) {
    reasonParts.push(`Missing ${missingMandatory.slice(0, 2).join(', ')}`);
  }

  return {
    matchScore: score,
    matchedSkills: matchedSkills.slice(0, 6),
    missingSkills: missingMandatory.slice(0, 4),
    roleFamilyMatch: familyRelation,
    matchReason: reasonParts.join(' · ') || '',
  };
}

function normalizeOutJob(raw, scoreInfo, skillBaseCount) {
  return {
    id: raw.id || `${raw.sourceId}:${raw.externalId}`,
    title: raw.title,
    company: raw.company,
    companyLogo: raw.companyLogo || '',
    location: raw.location || 'Unspecified',
    workMode: raw.workMode || 'unknown',
    jobType: raw.jobType || '',
    experienceLevel: raw.experienceLevel || 'unknown',
    salary: raw.salary || '',
    postedAt: raw.postedAt ? new Date(raw.postedAt).toISOString() : null,
    closesAt: raw.closesAt ? new Date(raw.closesAt).toISOString() : null,
    url: raw.applyUrl || raw.url,
    sourceUrl: raw.sourceUrl || raw.applyUrl || raw.url,
    sourceId: raw.sourceId,
    source: raw.sourceName || raw.source,
    isOfficialAts: Boolean(raw.isOfficialAts),
    tags: Array.isArray(raw.skills) && raw.skills.length > 0 ? raw.skills : raw.tags || [],
    descriptionExcerpt: raw.descriptionExcerpt || '',
    status: raw.status || 'active',
    matchScore: scoreInfo.matchScore,
    matchedSkills: scoreInfo.matchedSkills,
    missingSkills: scoreInfo.missingSkills || [],
    matchReason: scoreInfo.matchReason,
    skillBaseCount,
  };
}

function matchesFilters(job, filters, nowMs) {
  if (job.status && job.status !== 'active') return false;
  if (job.closesAt) {
    const closesMs = Date.parse(job.closesAt);
    if (!Number.isNaN(closesMs) && closesMs <= nowMs) return false;
  }

  if (filters.location && !String(job.location || '').toLowerCase().includes(filters.location)) {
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
 * Discovers REAL active job openings strictly matched against the user's uploaded
 * resume and saved profile. Applies identical matching logic to both API-discovered
 * and browser-discovered jobs. Returns fewer results rather than unrelated filler.
 */
export async function discoverJobsForUser(
  {
    userId,
    query = '',
    location = '',
    workMode = '',
    experienceLevel = '',
    jobType = '',
    company = '',
    source = '',
    postedWithinDays = 0,
    tab = 'for_you',
    limit = 30,
  },
  {
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    JobModel = DiscoveredJob,
    adapters = SOURCE_ADAPTERS,
    fetchImpl = globalThis.fetch,
    preferLiveOnly = false,
  } = {}
) {
  assertDatabaseConnected();

  const [profileDoc, resumeDoc] = await Promise.all([
    ProfileModel.findOne({ userId }).lean(),
    ResumeModel.findOne({ userId }).lean(),
  ]);

  const candidate = extractCandidateProfile(profileDoc, resumeDoc?.parsedData || null);
  const safeLimit = Math.min(50, Math.max(5, Number(limit) || 30));
  const skillBaseCount = Math.min(candidate.skills.length, 4);
  const nowMs = Date.now();

  let rawCandidates = [];
  let sources = [];
  let totalAvailable = 0;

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
    rawCandidates = await JobModel.find({
      status: 'active',
      $or: [{ closesAt: null }, { closesAt: { $gt: new Date(nowMs) } }],
    })
      .sort({ postedAt: -1 })
      .limit(1200)
      .lean();
    totalAvailable = catalogCount;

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
        const avail = Number(out.value?.totalAvailable) || list.length;
        sources.push({
          id: a.id,
          name: a.name,
          ok: true,
          count: list.length,
          totalAvailable: avail,
          isOfficialAts: Boolean(a.isOfficialAts),
        });
        totalAvailable += avail;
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
  const filters = {
    queryLower: queryTrimmed.toLowerCase(),
    location: String(location || '').trim().toLowerCase(),
    workMode: String(workMode || '').trim().toLowerCase(),
    experienceLevel: String(experienceLevel || '').trim().toLowerCase(),
    jobType: String(jobType || '').trim().toLowerCase(),
    company: String(company || '').trim().toLowerCase(),
    source: String(source || '').trim().toLowerCase(),
    postedWithinDays: Math.max(0, Number(postedWithinDays) || 0),
  };

  // Strict relevance gate: when candidate has resume/profile data and the user is NOT
  // manually searching a specific keyword, omit unrelated jobs (< 25) instead of padding.
  const enforceStrictRelevance = candidate.hasEvidence && !queryTrimmed;

  const scoredAll = [];
  for (const raw of bestByKey.values()) {
    const scoreInfo = scoreJobMatch(raw, candidate, { query: queryTrimmed });
    const normalized = normalizeOutJob(raw, scoreInfo, skillBaseCount);
    if (!matchesFilters(normalized, filters, nowMs)) continue;
    if (enforceStrictRelevance && normalized.matchScore < 25) continue;
    scoredAll.push(normalized);
  }

  const closingSoonPool = scoredAll
    .filter((j) => {
      if (!j.closesAt) return false;
      const diff = Date.parse(j.closesAt) - nowMs;
      return diff > 0 && diff <= 7 * 86400000;
    })
    .sort((a, b) => Date.parse(a.closesAt) - Date.parse(b.closesAt));

  const topMatchesPool = scoredAll
    .filter((j) => j.matchScore >= 55)
    .sort((a, b) => b.matchScore - a.matchScore);

  const latestPool = [...scoredAll].sort((a, b) => {
    const tA = a.postedAt ? Date.parse(a.postedAt) : 0;
    const tB = b.postedAt ? Date.parse(b.postedAt) : 0;
    return (Number.isNaN(tB) ? 0 : tB) - (Number.isNaN(tA) ? 0 : tA);
  });

  const forYouPool = [...scoredAll].sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    if (b.isOfficialAts !== a.isOfficialAts) return b.isOfficialAts ? 1 : -1;
    const tA = a.postedAt ? Date.parse(a.postedAt) : 0;
    const tB = b.postedAt ? Date.parse(b.postedAt) : 0;
    return (Number.isNaN(tB) ? 0 : tB) - (Number.isNaN(tA) ? 0 : tA);
  });

  let selectedPool = forYouPool;
  if (tab === 'latest') selectedPool = latestPool;
  else if (tab === 'closing_soon') selectedPool = closingSoonPool;
  else if (tab === 'top_matches') selectedPool = topMatchesPool;

  return {
    queryUsed: queryTrimmed || candidate.fallbackQuery,
    derivedSkills: candidate.skills.slice(0, 10),
    derivedRoles: candidate.roles,
    sources,
    sourceRegistry: SOURCE_REGISTRY,
    totalFound: selectedPool.length,
    totalAvailable: scoredAll.length,
    categoryCounts: {
      forYou: forYouPool.length,
      latest: latestPool.length,
      closingSoon: closingSoonPool.length,
      topMatches: topMatchesPool.length,
    },
    jobs: selectedPool.slice(0, safeLimit),
  };
}

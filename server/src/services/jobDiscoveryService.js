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
  'engineer', 'developer', 'intern', 'senior', 'junior', 'lead', 'full', 'time',
  'remote', 'hybrid', 'onsite', 'software', 'build', 'built',
]);

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

function extractKeywordsFromProfile(profile = null, resumeParsedData = null) {
  const skillSet = new Set();
  const titleTerms = new Set();

  for (const cat of SKILL_CATEGORIES) {
    for (const s of profile?.skills?.[cat] || []) {
      const clean = String(s || '').trim();
      if (clean.length >= 2) skillSet.add(clean);
    }
  }
  for (const s of resumeParsedData?.skills || []) {
    const clean = String(s || '').trim();
    if (clean.length >= 2) skillSet.add(clean);
  }

  const allRoles = [
    ...(profile?.experience || []).map((e) => e.jobTitle),
    ...(profile?.internships || []).map((e) => e.jobTitle),
  ].filter(Boolean);
  for (const role of allRoles) {
    const clean = String(role).trim();
    if (clean.length >= 3) titleTerms.add(clean);
  }

  const expCount = (profile?.experience || []).length;
  const internCount = (profile?.internships || []).length;
  const isEarlyCareer = expCount === 0 || (expCount === 1 && internCount >= 0);

  const skills = Array.from(skillSet).slice(0, 30);
  const roles = Array.from(titleTerms).slice(0, 5);
  const fallbackQuery = roles[0] || skills.slice(0, 2).join(' ') || 'software developer';

  return { skills, roles, fallbackQuery, isEarlyCareer };
}

const INDIA_LOCATION_PATTERN =
  /\b(india|ind|bengaluru|bangalore|hyderabad|pune|mumbai|delhi|ncr|gurgaon|gurugram|noida|chennai|indore|bhopal|kolkata|ahmedabad|remote\s*[-–,]?\s*india)\b/i;

function isIndiaLocation(location = '') {
  return INDIA_LOCATION_PATTERN.test(String(location || ''));
}

function scoreJobMatch(job, { skills = [], roles = [], query = '', isEarlyCareer = false }) {
  const tags = Array.isArray(job.tags) ? job.tags : Array.isArray(job.skills) ? job.skills : [];
  const haystack = `${job.title} ${job.company} ${tags.join(' ')} ${job.descriptionExcerpt || ''}`.toLowerCase();
  const matchedSkills = [];

  for (const skill of skills) {
    const needle = skill.toLowerCase();
    if (needle.length >= 2 && haystack.includes(needle)) {
      matchedSkills.push(skill);
    }
  }

  let score = 0;
  if (skills.length > 0) {
    score += Math.min(60, Math.round((matchedSkills.length / Math.min(skills.length, 6)) * 60));
  }

  const titleLower = String(job.title || '').toLowerCase();
  let roleMatched = false;
  for (const role of roles) {
    const parts = role.toLowerCase().split(/\s+/).filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
    if (parts.length > 0 && parts.some((p) => titleLower.includes(p))) {
      score += 22;
      roleMatched = true;
      break;
    }
  }

  const qTerms = String(query || '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  if (qTerms.length > 0) {
    const hits = qTerms.filter((t) => haystack.includes(t)).length;
    score += Math.min(18, Math.round((hits / qTerms.length) * 18));
  }

  // Honest seniority alignment: avoid presenting senior/staff/director roles as strong matches for freshers/interns.
  const isSeniorRole = job.experienceLevel === 'senior';
  const isJuniorFriendly = ['intern', 'fresher', 'entry'].includes(job.experienceLevel);
  if (isEarlyCareer && isSeniorRole) {
    score = Math.min(score, 28);
  } else if (isEarlyCareer && isJuniorFriendly && score >= 15) {
    score = Math.min(100, score + 10);
  }

  const reasonParts = [];
  if (matchedSkills.length > 0) {
    reasonParts.push(`Matches ${matchedSkills.slice(0, 3).join(', ')}`);
  } else if (roleMatched) {
    reasonParts.push('Aligns with your past role');
  }
  if (isIndiaLocation(job.location)) {
    score = Math.min(100, score + 12);
    reasonParts.push('India location');
  }
  if (isEarlyCareer && isJuniorFriendly) {
    reasonParts.push('Early-career fit');
  } else if (isEarlyCareer && isSeniorRole) {
    reasonParts.push('Senior-level role');
  }

  return {
    matchScore: Math.max(0, Math.min(100, score)),
    matchedSkills: matchedSkills.slice(0, 6),
    matchReason: reasonParts.join(' · ') || 'Keyword relevance',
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
    matchReason: scoreInfo.matchReason,
    skillBaseCount,
  };
}

function matchesFilters(job, filters, nowMs) {
  if (job.status && job.status !== 'active') return false;
  // Never surface a job whose verified deadline has already passed.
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
 * Discovers REAL active job openings ranked against the authenticated user's profile/resume.
 * Uses the persisted MongoDB DiscoveredJob catalog when populated, with seamless live
 * adapter fetch fallback so callers always receive genuine live listings (never fake data).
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

  const { skills, roles, fallbackQuery, isEarlyCareer } = extractKeywordsFromProfile(
    profileDoc,
    resumeDoc?.parsedData || null
  );
  const safeLimit = Math.min(50, Math.max(5, Number(limit) || 30));
  const skillBaseCount = Math.min(skills.length, 6);
  const nowMs = Date.now();

  let rawCandidates = [];
  let sources = [];
  let totalAvailable = 0;

  // Prefer persistent MongoDB catalog if already populated (fast, zero upstream rate-limit hit).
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
    // Seamless live fetch across all active adapters.
    const settled = await Promise.allSettled(
      adapters.map((a) => a.fetch({ query: String(query || '').trim() || fallbackQuery, fetchImpl }))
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

  // Deduplicate across portals, preferring direct official ATS links over aggregators.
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

  const scoredAll = [];
  for (const raw of bestByKey.values()) {
    const scoreInfo = scoreJobMatch(raw, {
      skills,
      roles,
      query: queryTrimmed || fallbackQuery,
      isEarlyCareer,
    });
    const normalized = normalizeOutJob(raw, scoreInfo, skillBaseCount);
    if (matchesFilters(normalized, filters, nowMs)) {
      scoredAll.push(normalized);
    }
  }

  // Real category counts over active filtered pool.
  const closingSoonPool = scoredAll
    .filter((j) => {
      if (!j.closesAt) return false;
      const diff = Date.parse(j.closesAt) - nowMs;
      return diff > 0 && diff <= 7 * 86400000;
    })
    .sort((a, b) => Date.parse(a.closesAt) - Date.parse(b.closesAt));

  const topMatchesPool = scoredAll
    .filter((j) => j.matchScore >= 40)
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
    queryUsed: queryTrimmed || fallbackQuery,
    derivedSkills: skills.slice(0, 10),
    derivedRoles: roles,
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

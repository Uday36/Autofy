import mongoose from 'mongoose';
import { SKILL_CATEGORIES } from '../../../shared/constants.js';
import { ProfessionalProfile } from '../models/ProfessionalProfile.js';
import { Resume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';

const FETCH_TIMEOUT_MS = 8000;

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

function stripHtml(raw = '') {
  return String(raw || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeHttpUrl(rawUrl = '') {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject invalid/unsafe URLs.
  }
  return '';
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

  const skills = Array.from(skillSet).slice(0, 30);
  const roles = Array.from(titleTerms).slice(0, 5);
  const fallbackQuery = roles[0] || skills.slice(0, 2).join(' ') || 'software developer';

  return { skills, roles, fallbackQuery };
}

function scoreJobMatch(job, { skills = [], roles = [], query = '' }) {
  const haystack = `${job.title} ${job.company} ${job.tags.join(' ')} ${job.descriptionExcerpt}`.toLowerCase();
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
  for (const role of roles) {
    const parts = role.toLowerCase().split(/\s+/).filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
    if (parts.length > 0 && parts.some((p) => titleLower.includes(p))) {
      score += 20;
      break;
    }
  }

  const qTerms = String(query || '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  if (qTerms.length > 0) {
    const hits = qTerms.filter((t) => haystack.includes(t)).length;
    score += Math.min(20, Math.round((hits / qTerms.length) * 20));
  }

  return {
    matchScore: Math.max(0, Math.min(100, score)),
    matchedSkills: matchedSkills.slice(0, 6),
  };
}

async function fetchJsonWithTimeout(url, fetchImpl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AutofyJobAssistant/1.0',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const contentType = String(res.headers?.get?.('content-type') || '');
    if (contentType && !contentType.toLowerCase().includes('json')) {
      throw new Error('Non-JSON response');
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function extractClosingDate(item = {}) {
  const candidates = [
    item.deadline,
    item.closing_date,
    item.closingDate,
    item.expiration_date,
    item.expires_at,
    item.valid_through,
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    const ts = typeof raw === 'number' ? raw : Date.parse(String(raw));
    if (!Number.isNaN(ts) && ts > Date.now()) {
      return new Date(ts).toISOString();
    }
  }
  return null;
}

async function fetchRemotiveJobs(query, fetchImpl) {
  const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(query)}&limit=40`;
  const data = await fetchJsonWithTimeout(url, fetchImpl);
  const raw = Array.isArray(data?.jobs) ? data.jobs : [];
  const totalAvailable = Number.isFinite(Number(data?.['job-count']))
    ? Number(data['job-count'])
    : raw.length;
  const jobs = raw
    .map((item) => {
      const applyUrl = sanitizeHttpUrl(item.url);
      if (!applyUrl || !item.title || !item.company_name) return null;
      return {
        id: `remotive:${item.id}`,
        title: String(item.title).trim(),
        company: String(item.company_name).trim(),
        location: String(item.candidate_required_location || 'Remote').trim(),
        jobType: String(item.job_type || '').replace(/_/g, ' ').trim(),
        salary: String(item.salary || '').trim(),
        postedAt: item.publication_date || null,
        closesAt: extractClosingDate(item),
        url: applyUrl,
        source: 'Remotive',
        tags: Array.isArray(item.tags) ? item.tags.slice(0, 8).map(String) : [],
        descriptionExcerpt: stripHtml(item.description || '').slice(0, 320),
      };
    })
    .filter(Boolean);
  return { jobs, totalAvailable };
}

async function fetchArbeitnowJobs(fetchImpl) {
  const url = 'https://www.arbeitnow.com/api/job-board-api';
  const data = await fetchJsonWithTimeout(url, fetchImpl);
  const raw = Array.isArray(data?.data) ? data.data : [];
  const jobs = raw
    .slice(0, 300)
    .map((item) => {
      const applyUrl = sanitizeHttpUrl(item.url);
      if (!applyUrl || !item.title || !item.company_name) return null;
      const loc = item.remote
        ? item.location
          ? `${item.location} (Remote)`
          : 'Remote'
        : String(item.location || 'Unspecified').trim();
      return {
        id: `arbeitnow:${item.slug || item.url}`,
        title: String(item.title).trim(),
        company: String(item.company_name).trim(),
        location: loc,
        jobType: Array.isArray(item.job_types) ? item.job_types.join(', ') : '',
        salary: '',
        postedAt: item.created_at ? new Date(Number(item.created_at) * 1000).toISOString() : null,
        closesAt: extractClosingDate(item),
        url: applyUrl,
        source: 'Arbeitnow',
        tags: Array.isArray(item.tags) ? item.tags.slice(0, 8).map(String) : [],
        descriptionExcerpt: stripHtml(item.description || '').slice(0, 320),
      };
    })
    .filter(Boolean);
  return { jobs, totalAvailable: raw.length };
}

async function fetchMuseJobs(fetchImpl) {
  const url = 'https://www.themuse.com/api/public/jobs?page=1&descending=true';
  const data = await fetchJsonWithTimeout(url, fetchImpl);
  const raw = Array.isArray(data?.results) ? data.results : [];
  const totalAvailable = Number.isFinite(Number(data?.total))
    ? Number(data.total)
    : raw.length;
  const jobs = raw
    .map((item) => {
      const applyUrl = sanitizeHttpUrl(item.refs?.landing_page || '');
      if (!applyUrl || !item.name || !item.company?.name) return null;
      const locations = Array.isArray(item.locations)
        ? item.locations.map((l) => l?.name).filter(Boolean).join(', ')
        : '';
      return {
        id: `themuse:${item.id}`,
        title: String(item.name).trim(),
        company: String(item.company.name).trim(),
        location: locations || 'Unspecified',
        jobType: Array.isArray(item.levels) ? item.levels.map((l) => l?.name).filter(Boolean).join(', ') : '',
        salary: '',
        postedAt: item.publication_date || null,
        closesAt: extractClosingDate(item),
        url: applyUrl,
        source: 'The Muse',
        tags: Array.isArray(item.categories) ? item.categories.map((c) => c?.name).filter(Boolean).slice(0, 6) : [],
        descriptionExcerpt: stripHtml(item.contents || '').slice(0, 320),
      };
    })
    .filter(Boolean);
  return { jobs, totalAvailable };
}

/**
 * Discovers REAL live job openings from public job APIs (Remotive, Arbeitnow, The Muse)
 * ranked against the authenticated user's verified profile and resume.
 * Never returns fabricated or placeholder listings.
 */
export async function discoverJobsForUser(
  { userId, query = '', location = '', limit = 25 },
  {
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    fetchImpl = globalThis.fetch,
  } = {}
) {
  assertDatabaseConnected();

  const [profileDoc, resumeDoc] = await Promise.all([
    ProfileModel.findOne({ userId }).lean(),
    ResumeModel.findOne({ userId }).lean(),
  ]);

  const { skills, roles, fallbackQuery } = extractKeywordsFromProfile(
    profileDoc,
    resumeDoc?.parsedData || null
  );
  const effectiveQuery = String(query || '').trim() || fallbackQuery;
  const locationFilter = String(location || '').trim().toLowerCase();
  const safeLimit = Math.min(50, Math.max(5, Number(limit) || 25));

  const sourceDefs = [
    { id: 'remotive', name: 'Remotive', run: () => fetchRemotiveJobs(effectiveQuery, fetchImpl) },
    { id: 'arbeitnow', name: 'Arbeitnow', run: () => fetchArbeitnowJobs(fetchImpl) },
    { id: 'themuse', name: 'The Muse', run: () => fetchMuseJobs(fetchImpl) },
  ];

  const settled = await Promise.allSettled(sourceDefs.map((s) => s.run()));
  const sources = [];
  const rawJobs = [];
  let totalAvailable = 0;

  for (let i = 0; i < sourceDefs.length; i += 1) {
    const def = sourceDefs[i];
    const outcome = settled[i];
    if (outcome.status === 'fulfilled') {
      const { jobs: fetchedJobs = [], totalAvailable: srcTotal = 0 } = outcome.value || {};
      sources.push({
        id: def.id,
        name: def.name,
        ok: true,
        count: fetchedJobs.length,
        totalAvailable: srcTotal,
      });
      rawJobs.push(...fetchedJobs);
      totalAvailable += Number.isFinite(srcTotal) ? srcTotal : fetchedJobs.length;
    } else {
      sources.push({
        id: def.id,
        name: def.name,
        ok: false,
        count: 0,
        totalAvailable: 0,
        error: outcome.reason?.message || 'Unavailable',
      });
    }
  }

  // Deduplicate by URL and company+title.
  const seenUrls = new Set();
  const seenPairs = new Set();
  const unique = [];
  const skillBaseCount = Math.min(skills.length, 6);
  for (const job of rawJobs) {
    const urlKey = job.url.toLowerCase();
    const pairKey = `${job.company.toLowerCase()}::${job.title.toLowerCase()}`;
    if (seenUrls.has(urlKey) || seenPairs.has(pairKey)) continue;
    seenUrls.add(urlKey);
    seenPairs.add(pairKey);

    if (locationFilter && !job.location.toLowerCase().includes(locationFilter)) {
      continue;
    }

    const { matchScore, matchedSkills } = scoreJobMatch(job, {
      skills,
      roles,
      query: effectiveQuery,
    });
    unique.push({ ...job, matchScore, matchedSkills, skillBaseCount });
  }

  unique.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    const tA = a.postedAt ? Date.parse(a.postedAt) : 0;
    const tB = b.postedAt ? Date.parse(b.postedAt) : 0;
    return (Number.isNaN(tB) ? 0 : tB) - (Number.isNaN(tA) ? 0 : tA);
  });

  return {
    queryUsed: effectiveQuery,
    derivedSkills: skills.slice(0, 10),
    derivedRoles: roles,
    sources,
    totalFound: unique.length,
    totalAvailable: Math.max(unique.length, totalAvailable),
    jobs: unique.slice(0, safeLimit),
  };
}

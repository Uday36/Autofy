import crypto from 'node:crypto';
import {
  buildDedupeKey,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  parseValidDate,
  sanitizeHttpUrl,
  stripHtml,
} from '../jobSources/sourceHelpers.js';

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'ref',
  'source',
  'gh_src',
  'lever-source',
  'trk',
  'fbclid',
  'gclid',
]);

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue.js', 'Angular', 'Node.js',
  'Express.js', 'Python', 'Django', 'FastAPI', 'Flask', 'Java', 'Spring Boot',
  'Kotlin', 'Go', 'Golang', 'Rust', 'C++', 'C#', '.NET', 'PHP', 'Laravel', 'Ruby',
  'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch', 'GraphQL',
  'REST API', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Terraform', 'CI/CD',
  'Git', 'Linux', 'HTML', 'CSS', 'Tailwind CSS', 'React Native', 'Flutter', 'Swift',
  'Android', 'iOS', 'Machine Learning', 'PyTorch', 'TensorFlow', 'NLP', 'Pandas',
  'Spark', 'Kafka', 'Microservices', 'Testing', 'Jest', 'Playwright', 'Cypress',
];

const COUNTRY_RULES = [
  { name: 'India', re: /\b(india|\bind\b|bengaluru|bangalore|hyderabad|pune|mumbai|delhi|ncr|noida|gurgaon|gurugram|chennai|kolkata|ahmedabad|jaipur|kochi|indore|bhopal|chandigarh|coimbatore|mohali)\b/i },
  { name: 'United States', re: /\b(united\s+states|usa|\bu\.s\.a?\.?\b|new\s+york|san\s+francisco|seattle|austin|boston|chicago|los\s+angeles|california|texas|florida|virginia|washington)\b/i },
  { name: 'United Kingdom', re: /\b(united\s+kingdom|\buk\b|london|manchester|edinburgh|birmingham|bristol|cambridge|oxford|england|scotland)\b/i },
  { name: 'Canada', re: /\b(canada|toronto|vancouver|montreal|ottawa|calgary|waterloo|ontario)\b/i },
  { name: 'Germany', re: /\b(germany|berlin|munich|hamburg|frankfurt|stuttgart|cologne)\b/i },
  { name: 'France', re: /\b(france|paris|lyon|toulouse|marseille)\b/i },
  { name: 'Netherlands', re: /\b(netherlands|amsterdam|rotterdam|utrecht|eindhoven)\b/i },
  { name: 'Australia', re: /\b(australia|sydney|melbourne|brisbane|perth|adelaide)\b/i },
  { name: 'Singapore', re: /\b(singapore)\b/i },
  { name: 'Ireland', re: /\b(ireland|dublin)\b/i },
  { name: 'Poland', re: /\b(poland|warsaw|krakow)\b/i },
  { name: 'Switzerland', re: /\b(switzerland|zurich|geneva)\b/i },
  { name: 'Remote Worldwide', re: /\b(worldwide|anywhere|global\s+remote)\b/i },
];

export function computeCanonicalUrl(rawUrl = '') {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return '';
  try {
    const parsed = new URL(safe);
    parsed.hash = '';
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (TRACKING_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    parsed.hostname = parsed.hostname.toLowerCase();
    const cleanPath = parsed.pathname.replace(/\/+$/, '') || '/';
    parsed.pathname = cleanPath;
    return parsed.toString();
  } catch {
    return safe;
  }
}

export function computeDescriptionHash(description = '') {
  const normalized = String(description || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return '';
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function normalizeCompanyId(companyName = '') {
  const slug = String(companyName || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return slug ? `co_${slug}` : '';
}

export function parseLocationInfo(rawLocation = '', { remote = false, workMode = '' } = {}) {
  const text = String(rawLocation || '').trim();
  const inferredRemote =
    Boolean(remote) ||
    workMode === 'remote' ||
    /\b(remote|work\s+from\s+home|wfh|anywhere|distributed)\b/i.test(text);

  let country = '';
  for (const rule of COUNTRY_RULES) {
    if (rule.re.test(text)) {
      country = rule.name;
      break;
    }
  }
  if (!country && inferredRemote) {
    country = 'Remote Worldwide';
  }

  const parts = text
    .replace(/\(remote\)/gi, '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  const city =
    parts.length >= 2 && !/^remote$/i.test(parts[0])
      ? parts[0].slice(0, 100)
      : parts.length === 1 && !country && !/^remote|unspecified$/i.test(parts[0])
        ? parts[0].slice(0, 100)
        : '';
  const region = parts.length >= 3 ? parts[1].slice(0, 100) : '';

  return {
    city,
    region,
    country: country.slice(0, 80),
    remote: inferredRemote,
  };
}

export function parseExperienceRange(title = '', description = '', experienceLevel = '') {
  const probe = `${title} ${description}`.toLowerCase();
  const rangeMatch = /\b(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*\+?\s*years?\b/.exec(probe);
  if (rangeMatch) {
    const min = Math.min(30, Number(rangeMatch[1]));
    const max = Math.min(30, Math.max(min, Number(rangeMatch[2])));
    return { min, max };
  }
  const minMatch = /\b(\d{1,2})\+\s*years?\b/.exec(probe);
  if (minMatch) {
    const min = Math.min(30, Number(minMatch[1]));
    return { min, max: null };
  }
  if (/\b(fresher|no prior experience|0\s+years|new\s+grad|graduate|intern)\b/.test(probe) || experienceLevel === 'intern' || experienceLevel === 'fresher') {
    return { min: 0, max: 1 };
  }
  return { min: null, max: null };
}

export function extractStructuredSkills(text = '', existingSkills = []) {
  const seen = new Set();
  const out = [];
  const add = (val) => {
    const clean = String(val || '').trim();
    if (!clean || clean.length > 40) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(clean);
  };

  for (const s of Array.isArray(existingSkills) ? existingSkills : []) {
    add(s);
  }

  const hay = String(text || '');
  if (hay.length >= 10) {
    for (const skill of KNOWN_SKILLS) {
      const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?<![A-Za-z0-9_+#])${escaped}(?![A-Za-z0-9_+#])`, 'i');
      if (re.test(hay)) {
        add(skill);
      }
      if (out.length >= 18) break;
    }
  }

  return out.slice(0, 18);
}

/**
 * Normalizes a raw job payload from any adapter, ATS connector, career page,
 * or browser-discovery submission into the canonical Autofy job structure.
 * Never invents missing fields.
 */
export function normalizeDiscoveredJob(raw = {}, { sourceMeta = {}, now = new Date() } = {}) {
  const applyUrl = sanitizeHttpUrl(raw.applyUrl || raw.url);
  const title = String(raw.title || '').trim().slice(0, 240);
  const company = String(raw.company || raw.companyName || '').trim().slice(0, 180);
  const sourceId = String(raw.sourceId || sourceMeta.sourceId || sourceMeta.id || '').trim().slice(0, 60);
  const externalId = String(raw.externalId || raw.externalJobId || applyUrl).trim().slice(0, 260);

  if (!applyUrl || !title || !company || !sourceId || !externalId) {
    return null;
  }

  const description = stripHtml(raw.description || raw.descriptionExcerpt || '').slice(0, 16000);
  const descriptionExcerpt = (raw.descriptionExcerpt ? stripHtml(raw.descriptionExcerpt) : description).slice(0, 380);
  const location = String(raw.location || 'Unspecified').trim().slice(0, 200) || 'Unspecified';
  const workMode = raw.workMode || inferWorkMode({ location, title });
  const jobType = String(raw.jobType || inferJobType({ title }) || '').trim().slice(0, 80);
  const experienceLevel =
    raw.experienceLevel && raw.experienceLevel !== 'unknown'
      ? raw.experienceLevel
      : inferExperienceLevel({ title, jobType, description });
  const sourceUrl = sanitizeHttpUrl(raw.sourceUrl || applyUrl) || applyUrl;
  const canonicalApplyUrl = computeCanonicalUrl(applyUrl);
  const postedIso = parseValidDate(raw.postedAt);
  const closesIso = parseValidDate(raw.closesAt);
  const closesDate = closesIso ? new Date(closesIso) : null;
  const isAlreadyExpired = Boolean(
    closesDate && !Number.isNaN(closesDate.getTime()) && closesDate.getTime() <= now.getTime()
  );

  return {
    externalId,
    dedupeKey: raw.dedupeKey || buildDedupeKey(company, title),
    companyId: raw.companyId || normalizeCompanyId(company),
    title,
    company,
    companyLogo: sanitizeHttpUrl(raw.companyLogo || ''),
    location,
    locationInfo: parseLocationInfo(location, {
      remote: Boolean(raw.remote || workMode === 'remote'),
      workMode,
    }),
    workMode,
    jobType,
    experienceLevel,
    experience: parseExperienceRange(title, description, experienceLevel),
    salary: String(raw.salary || '').trim().slice(0, 120),
    description,
    descriptionExcerpt,
    descriptionHash: computeDescriptionHash(description || `${title} ${company} ${location}`),
    descriptionVersion: 1,
    skills: extractStructuredSkills(`${title} ${description}`, raw.skills || raw.tags || []),
    sourceId,
    sourceName: String(raw.sourceName || sourceMeta.name || sourceId).trim().slice(0, 80),
    isOfficialAts: Boolean(raw.isOfficialAts ?? sourceMeta.isOfficialAts),
    sourceUrl,
    applyUrl,
    canonicalApplyUrl,
    sources: [
      {
        sourceId,
        externalJobId: externalId,
        sourceUrl,
        lastSeenAt: now,
      },
    ],
    postedAt: postedIso ? new Date(postedIso) : null,
    closesAt: closesDate && !Number.isNaN(closesDate.getTime()) ? closesDate : null,
    firstSeenAt: now,
    status: isAlreadyExpired ? 'expired' : 'active',
    freshnessStatus: isAlreadyExpired ? 'CLOSED' : 'ACTIVE',
    statusReason: isAlreadyExpired ? 'Verified deadline passed' : '',
    closureReason: isAlreadyExpired ? 'Deadline passed' : '',
    lastSourceResponse: 'ok',
    verificationAttempts: 0,
    lastSeenAt: now,
    lastCheckedAt: now,
    lastVerifiedAt: now,
  };
}

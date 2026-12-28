import {
  buildDedupeKey,
  fetchJsonWithTimeout,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  parseValidDate,
  sanitizeHttpUrl,
} from './sourceHelpers.js';

// Verified HTTP 200 public official Ashby job board tokens.
export const ASHBY_COMPANIES = Object.freeze([
  { slug: 'openai', name: 'OpenAI' },
  { slug: 'ramp', name: 'Ramp' },
  { slug: 'notion', name: 'Notion' },
  { slug: 'supabase', name: 'Supabase' },
  { slug: 'replit', name: 'Replit' },
  { slug: 'linear', name: 'Linear' },
]);

const MAX_GLOBAL_PER_COMPANY = 40;
const INDIA_LOC_RE = /\b(india|bengaluru|bangalore|hyderabad|pune|mumbai|delhi|ncr|noida|gurgaon|gurugram|chennai|indore|bhopal|kolkata|ahmedabad|jaipur|kochi|remote\s*[-–,]?\s*india)\b/i;
const EARLY_TITLE_RE = /\b(intern|internship|fresher|graduate|new\s+grad|university\s+grad|entry[- ]?level|junior|jr\.?|associate|trainee)\b/i;

export const ashbySource = {
  id: 'ashby',
  name: 'Ashby ATS',
  category: 'ats',
  isOfficialAts: true,
  integrationStatus: 'integrated',
  note: 'Direct official Ashby career API (retains all India & early-career postings plus recent roles).',
  async fetch({ fetchImpl = globalThis.fetch, companies = ASHBY_COMPANIES } = {}) {
    const settled = await Promise.allSettled(
      companies.map(async (co) => {
        const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(co.slug)}`;
        const data = await fetchJsonWithTimeout(url, fetchImpl);
        const raw = Array.isArray(data?.jobs) ? data.jobs : [];
        return { company: co, raw };
      })
    );

    const jobs = [];
    let totalAvailable = 0;
    let succeededCount = 0;

    for (const outcome of settled) {
      if (outcome.status !== 'fulfilled') continue;
      succeededCount += 1;
      const { company, raw } = outcome.value;
      const activeRaw = raw.filter((j) => j.isListed !== false);
      totalAvailable += activeRaw.length;

      const sorted = [...activeRaw].sort((a, b) => {
        const tA = Date.parse(a.publishedAt || '') || 0;
        const tB = Date.parse(b.publishedAt || '') || 0;
        return tB - tA;
      });
      const kept = [];
      let globalCount = 0;
      for (const item of sorted) {
        const loc = String(item.location || '');
        const title = String(item.title || '');
        if (INDIA_LOC_RE.test(loc) || EARLY_TITLE_RE.test(title)) {
          kept.push(item);
        } else if (globalCount < MAX_GLOBAL_PER_COMPANY) {
          kept.push(item);
          globalCount += 1;
        }
      }

      for (const item of kept) {
        const applyUrl = sanitizeHttpUrl(item.applyUrl || item.jobUrl);
        if (!applyUrl || !item.title) continue;
        const title = String(item.title).trim();
        const location = String(item.location || 'Unspecified').trim();
        const rawType = String(item.employmentType || '').replace(/_/g, ' ').trim();
        const jobType = inferJobType({ jobType: rawType, title }) || rawType;
        jobs.push({
          externalId: `${company.slug}:${item.id}`,
          id: `ashby:${company.slug}:${item.id}`,
          dedupeKey: buildDedupeKey(company.name, title),
          title,
          company: company.name,
          companyLogo: '',
          location,
          workMode: inferWorkMode({
            location,
            title,
            remote: Boolean(item.isRemote),
            workplaceType: item.workplaceType || '',
          }),
          jobType,
          experienceLevel: inferExperienceLevel({ title, jobType }),
          salary: '',
          postedAt: parseValidDate(item.publishedAt),
          closesAt: null,
          url: applyUrl,
          applyUrl,
          sourceUrl: sanitizeHttpUrl(item.jobUrl) || applyUrl,
          sourceId: 'ashby',
          source: 'Ashby',
          sourceName: 'Ashby ATS',
          isOfficialAts: true,
          tags: [item.department, item.team].filter(Boolean).slice(0, 4),
          skills: [],
          descriptionExcerpt: '',
        });
      }
    }

    if (succeededCount === 0) {
      throw new Error('All Ashby company boards unavailable');
    }

    return {
      jobs,
      totalAvailable,
      completeSnapshot: succeededCount === companies.length,
    };
  },
};

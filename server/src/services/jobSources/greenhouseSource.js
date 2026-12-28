import {
  buildDedupeKey,
  fetchJsonWithTimeout,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  parseValidDate,
  sanitizeHttpUrl,
} from './sourceHelpers.js';

// Verified HTTP 200 public official Greenhouse job board tokens.
export const GREENHOUSE_COMPANIES = Object.freeze([
  { slug: 'stripe', name: 'Stripe' },
  { slug: 'databricks', name: 'Databricks' },
  { slug: 'anthropic', name: 'Anthropic' },
  { slug: 'cloudflare', name: 'Cloudflare' },
  { slug: 'mongodb', name: 'MongoDB' },
  { slug: 'datadog', name: 'Datadog' },
  { slug: 'elastic', name: 'Elastic' },
  { slug: 'gitlab', name: 'GitLab' },
  { slug: 'robinhood', name: 'Robinhood' },
  { slug: 'coinbase', name: 'Coinbase' },
  { slug: 'airbnb', name: 'Airbnb' },
  { slug: 'figma', name: 'Figma' },
  { slug: 'twilio', name: 'Twilio' },
  { slug: 'dropbox', name: 'Dropbox' },
  { slug: 'discord', name: 'Discord' },
]);

const MAX_PER_COMPANY = 40;

export const greenhouseSource = {
  id: 'greenhouse',
  name: 'Greenhouse ATS',
  category: 'ats',
  isOfficialAts: true,
  integrationStatus: 'integrated',
  note: 'Direct official Greenhouse career board API across 15 verified companies (Stripe, Databricks, Anthropic, Cloudflare, MongoDB, Datadog, Elastic, GitLab, Coinbase, Airbnb, Figma, Twilio, Dropbox, Robinhood, Discord).',
  async fetch({ fetchImpl = globalThis.fetch, companies = GREENHOUSE_COMPANIES } = {}) {
    const settled = await Promise.allSettled(
      companies.map(async (co) => {
        const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(co.slug)}/jobs`;
        const data = await fetchJsonWithTimeout(url, fetchImpl);
        const raw = Array.isArray(data?.jobs) ? data.jobs : [];
        return { company: co, raw, total: raw.length };
      })
    );

    const jobs = [];
    let totalAvailable = 0;
    let succeededCount = 0;

    for (const outcome of settled) {
      if (outcome.status !== 'fulfilled') continue;
      succeededCount += 1;
      const { company, raw, total } = outcome.value;
      totalAvailable += total;

      // Keep newest postings per company to stay fast and memory-friendly on free tier.
      const sorted = [...raw].sort((a, b) => {
        const tA = Date.parse(a.updated_at || a.first_published || '') || 0;
        const tB = Date.parse(b.updated_at || b.first_published || '') || 0;
        return tB - tA;
      });

      for (const item of sorted.slice(0, MAX_PER_COMPANY)) {
        const applyUrl = sanitizeHttpUrl(item.absolute_url);
        if (!applyUrl || !item.title) continue;
        const title = String(item.title).trim();
        const location = String(item.location?.name || 'Unspecified').trim();
        const jobType = inferJobType({ title });
        jobs.push({
          externalId: `${company.slug}:${item.id}`,
          id: `greenhouse:${company.slug}:${item.id}`,
          dedupeKey: buildDedupeKey(company.name, title),
          title,
          company: company.name,
          companyLogo: '',
          location,
          workMode: inferWorkMode({ location, title }),
          jobType,
          experienceLevel: inferExperienceLevel({ title, jobType }),
          salary: '',
          postedAt: parseValidDate(item.first_published || item.updated_at),
          closesAt: null,
          url: applyUrl,
          applyUrl,
          sourceUrl: `https://boards.greenhouse.io/${company.slug}`,
          sourceId: 'greenhouse',
          source: 'Greenhouse',
          sourceName: 'Greenhouse ATS',
          isOfficialAts: true,
          tags: Array.isArray(item.departments)
            ? item.departments.map((d) => d?.name).filter(Boolean).slice(0, 4)
            : [],
          skills: [],
          descriptionExcerpt: '',
        });
      }
    }

    if (succeededCount === 0) {
      throw new Error('All Greenhouse company boards unavailable');
    }

    return {
      jobs,
      totalAvailable,
      completeSnapshot: succeededCount === companies.length,
    };
  },
};

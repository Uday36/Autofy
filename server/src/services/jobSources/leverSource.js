import {
  buildDedupeKey,
  fetchJsonWithTimeout,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  sanitizeHttpUrl,
  stripHtml,
} from './sourceHelpers.js';

// Verified HTTP 200 public official Lever postings board tokens.
export const LEVER_COMPANIES = Object.freeze([
  { slug: 'palantir', name: 'Palantir' },
]);

export const leverSource = {
  id: 'lever',
  name: 'Lever ATS',
  category: 'ats',
  isOfficialAts: true,
  integrationStatus: 'integrated',
  note: 'Direct official Lever postings API (Palantir).',
  async fetch({ fetchImpl = globalThis.fetch, companies = LEVER_COMPANIES } = {}) {
    const settled = await Promise.allSettled(
      companies.map(async (co) => {
        const url = `https://api.lever.co/v0/postings/${encodeURIComponent(co.slug)}?mode=json&limit=50`;
        const data = await fetchJsonWithTimeout(url, fetchImpl);
        const raw = Array.isArray(data) ? data : [];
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
      totalAvailable += raw.length;

      for (const item of raw) {
        const applyUrl = sanitizeHttpUrl(item.applyUrl || item.hostedUrl);
        if (!applyUrl || !item.text) continue;
        const title = String(item.text).trim();
        const location = String(item.categories?.location || 'Unspecified').trim();
        const rawType = String(item.categories?.commitment || '').trim();
        const jobType = inferJobType({ jobType: rawType, title }) || rawType;
        const excerpt = stripHtml(item.descriptionPlain || item.description || '').slice(0, 320);
        jobs.push({
          externalId: `${company.slug}:${item.id}`,
          id: `lever:${company.slug}:${item.id}`,
          dedupeKey: buildDedupeKey(company.name, title),
          title,
          company: company.name,
          companyLogo: '',
          location,
          workMode: inferWorkMode({
            location,
            title,
            workplaceType: item.workplaceType || '',
          }),
          jobType,
          experienceLevel: inferExperienceLevel({ title, jobType, description: excerpt }),
          salary: '',
          postedAt: item.createdAt ? new Date(Number(item.createdAt)).toISOString() : null,
          closesAt: null,
          url: applyUrl,
          applyUrl,
          sourceUrl: sanitizeHttpUrl(item.hostedUrl) || applyUrl,
          sourceId: 'lever',
          source: 'Lever',
          sourceName: 'Lever ATS',
          isOfficialAts: true,
          tags: [item.categories?.team, item.categories?.department].filter(Boolean).slice(0, 4),
          skills: [],
          descriptionExcerpt: excerpt,
        });
      }
    }

    if (succeededCount === 0) {
      throw new Error('All Lever company boards unavailable');
    }

    return {
      jobs,
      totalAvailable,
      completeSnapshot: succeededCount === companies.length,
    };
  },
};

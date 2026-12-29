import {
  buildDedupeKey,
  fetchJsonWithTimeout,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  parseValidDate,
  sanitizeHttpUrl,
} from './sourceHelpers.js';

/**
 * Reusable Workable public widget API connector (`apply.workable.com/api/v1/widget/accounts/<slug>`).
 * Supports any number of registered Workable companies without per-company scrapers.
 */
export const WORKABLE_COMPANIES = Object.freeze([]);

export const workableSource = {
  id: 'workable',
  name: 'Workable ATS',
  category: 'ats',
  isOfficialAts: true,
  integrationStatus: 'requires_configuration',
  note: 'Reusable public Workable widget API connector. Add companies via the Company registry to activate automatically.',
  async fetch({ fetchImpl = globalThis.fetch, companies = WORKABLE_COMPANIES } = {}) {
    if (!Array.isArray(companies) || companies.length === 0) {
      return { jobs: [], totalAvailable: 0, completeSnapshot: false };
    }

    const settled = await Promise.allSettled(
      companies.map(async (co) => {
        const slug = String(co.atsBoardId || co.slug || '').trim();
        if (!slug) throw new Error('Missing Workable account slug');
        const url = `https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(slug)}?details=false`;
        const data = await fetchJsonWithTimeout(url, fetchImpl);
        const raw = Array.isArray(data?.jobs) ? data.jobs : [];
        return { company: co, slug, raw };
      })
    );

    const jobs = [];
    let totalAvailable = 0;
    let succeeded = 0;

    for (const outcome of settled) {
      if (outcome.status !== 'fulfilled') continue;
      succeeded += 1;
      const { company, slug, raw } = outcome.value;
      totalAvailable += raw.length;

      for (const item of raw) {
        const applyUrl = sanitizeHttpUrl(item.application_url || item.url);
        const title = String(item.title || '').trim();
        if (!applyUrl || !title) continue;
        const location =
          [item.city, item.state, item.country].filter(Boolean).join(', ') ||
          (item.telecommuting ? 'Remote' : 'Unspecified');
        const rawType = String(item.employment_type || '').trim();
        const jobType = inferJobType({ jobType: rawType, title }) || rawType;
        jobs.push({
          externalId: `${slug}:${item.shortcode || item.id || applyUrl}`,
          id: `workable:${slug}:${item.shortcode || item.id || applyUrl}`,
          dedupeKey: buildDedupeKey(company.name, title),
          title,
          company: company.name,
          companyLogo: '',
          location,
          workMode: inferWorkMode({
            location,
            title,
            remote: Boolean(item.telecommuting),
          }),
          jobType,
          experienceLevel: inferExperienceLevel({ title, jobType }),
          salary: '',
          postedAt: parseValidDate(item.published_on),
          closesAt: null,
          url: applyUrl,
          applyUrl,
          sourceUrl: sanitizeHttpUrl(item.url) || applyUrl,
          sourceId: 'workable',
          source: 'Workable',
          sourceName: 'Workable ATS',
          isOfficialAts: true,
          tags: [item.department].filter(Boolean).slice(0, 4),
          skills: [],
          descriptionExcerpt: '',
        });
      }
    }

    if (succeeded === 0) {
      throw new Error('All registered Workable boards unavailable');
    }

    return {
      jobs,
      totalAvailable,
      completeSnapshot: succeeded === companies.length,
    };
  },
};

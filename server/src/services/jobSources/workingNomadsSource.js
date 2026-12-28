import {
  buildDedupeKey,
  fetchJsonWithTimeout,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  parseValidDate,
  sanitizeHttpUrl,
  stripHtml,
} from './sourceHelpers.js';

/**
 * Working Nomads public exposed jobs JSON API (`workingnomads.com/api/exposed_jobs/`).
 * Verified HTTP 200 JSON.
 */
export const workingNomadsSource = {
  id: 'workingnomads',
  name: 'Working Nomads',
  category: 'portal',
  isOfficialAts: false,
  integrationStatus: 'integrated',
  note: 'Public Working Nomads remote jobs JSON API.',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
    const data = await fetchJsonWithTimeout('https://www.workingnomads.com/api/exposed_jobs/', fetchImpl);
    const raw = Array.isArray(data) ? data.slice(0, 100) : [];
    const jobs = raw
      .map((item) => {
        const applyUrl = sanitizeHttpUrl(item.url);
        const title = String(item.title || '').trim();
        const company = String(item.company_name || '').trim();
        if (!applyUrl || !title || !company) return null;
        const location = String(item.location || 'Remote').trim() || 'Remote';
        const tags = String(item.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 8);
        const excerpt = stripHtml(item.description || '').slice(0, 320);
        const jobType = inferJobType({ title, jobType: item.category_name || '' });
        return {
          externalId: String(item.id || applyUrl),
          id: `workingnomads:${item.id || applyUrl}`,
          dedupeKey: buildDedupeKey(company, title),
          title,
          company,
          companyLogo: '',
          location,
          workMode: inferWorkMode({ location, title, remote: true }),
          jobType,
          experienceLevel: inferExperienceLevel({ title, jobType, description: excerpt }),
          salary: '',
          postedAt: parseValidDate(item.pub_date),
          closesAt: null,
          url: applyUrl,
          applyUrl,
          sourceUrl: applyUrl,
          sourceId: 'workingnomads',
          source: 'Working Nomads',
          sourceName: 'Working Nomads',
          isOfficialAts: false,
          tags,
          skills: tags,
          descriptionExcerpt: excerpt,
        };
      })
      .filter(Boolean);

    return { jobs, totalAvailable: jobs.length, completeSnapshot: true };
  },
};

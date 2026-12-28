import {
  buildDedupeKey,
  extractClosingDate,
  fetchJsonWithTimeout,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  sanitizeHttpUrl,
  stripHtml,
} from './sourceHelpers.js';

export const arbeitnowSource = {
  id: 'arbeitnow',
  name: 'Arbeitnow',
  category: 'portal',
  isOfficialAts: false,
  integrationStatus: 'integrated',
  note: 'Public EU & remote job board API.',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
    const raw = [];
    for (const page of [1, 2]) {
      try {
        const url = `https://www.arbeitnow.com/api/job-board-api?page=${page}`;
        const data = await fetchJsonWithTimeout(url, fetchImpl);
        const pageItems = Array.isArray(data?.data) ? data.data : [];
        if (pageItems.length === 0) break;
        raw.push(...pageItems);
      } catch {
        if (page === 1) throw new Error('Arbeitnow page 1 unavailable');
        break;
      }
    }
    const jobs = raw
      .slice(0, 600)
      .map((item) => {
        const applyUrl = sanitizeHttpUrl(item.url);
        if (!applyUrl || !item.title || !item.company_name) return null;
        const title = String(item.title).trim();
        const company = String(item.company_name).trim();
        const loc = item.remote
          ? item.location
            ? `${item.location} (Remote)`
            : 'Remote'
          : String(item.location || 'Unspecified').trim();
        const rawType = Array.isArray(item.job_types) ? item.job_types.join(', ') : '';
        const jobType = inferJobType({ jobType: rawType, title }) || rawType;
        const excerpt = stripHtml(item.description || '').slice(0, 320);
        return {
          externalId: String(item.slug || item.url),
          id: `arbeitnow:${item.slug || item.url}`,
          dedupeKey: buildDedupeKey(company, title),
          title,
          company,
          companyLogo: '',
          location: loc,
          workMode: inferWorkMode({ location: loc, title, remote: Boolean(item.remote) }),
          jobType,
          experienceLevel: inferExperienceLevel({ title, jobType, description: excerpt }),
          salary: '',
          postedAt: item.created_at ? new Date(Number(item.created_at) * 1000).toISOString() : null,
          closesAt: extractClosingDate(item),
          url: applyUrl,
          applyUrl,
          sourceUrl: applyUrl,
          sourceId: 'arbeitnow',
          source: 'Arbeitnow',
          sourceName: 'Arbeitnow',
          isOfficialAts: false,
          tags: Array.isArray(item.tags) ? item.tags.slice(0, 8).map(String) : [],
          skills: Array.isArray(item.tags) ? item.tags.slice(0, 10).map(String) : [],
          descriptionExcerpt: excerpt,
        };
      })
      .filter(Boolean);
    return { jobs, totalAvailable: raw.length, completeSnapshot: true };
  },
};

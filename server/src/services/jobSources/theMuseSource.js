import {
  buildDedupeKey,
  extractClosingDate,
  fetchJsonWithTimeout,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  parseValidDate,
  sanitizeHttpUrl,
  stripHtml,
} from './sourceHelpers.js';

export const theMuseSource = {
  id: 'themuse',
  name: 'The Muse',
  category: 'portal',
  isOfficialAts: false,
  integrationStatus: 'temporarily_unavailable',
  note: 'Public API currently returns HTTP 403/WAF HTML from some servers; isolated gracefully.',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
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
        const title = String(item.name).trim();
        const company = String(item.company.name).trim();
        const locations = Array.isArray(item.locations)
          ? item.locations.map((l) => l?.name).filter(Boolean).join(', ')
          : '';
        const rawType = Array.isArray(item.levels)
          ? item.levels.map((l) => l?.name).filter(Boolean).join(', ')
          : '';
        const jobType = inferJobType({ jobType: rawType, title }) || rawType;
        const excerpt = stripHtml(item.contents || '').slice(0, 320);
        return {
          externalId: String(item.id),
          id: `themuse:${item.id}`,
          dedupeKey: buildDedupeKey(company, title),
          title,
          company,
          companyLogo: '',
          location: locations || 'Unspecified',
          workMode: inferWorkMode({ location: locations, title }),
          jobType,
          experienceLevel: inferExperienceLevel({ title: `${title} ${rawType}`, jobType, description: excerpt }),
          salary: '',
          postedAt: parseValidDate(item.publication_date),
          closesAt: extractClosingDate(item),
          url: applyUrl,
          applyUrl,
          sourceUrl: applyUrl,
          sourceId: 'themuse',
          source: 'The Muse',
          sourceName: 'The Muse',
          isOfficialAts: false,
          tags: Array.isArray(item.categories)
            ? item.categories.map((c) => c?.name).filter(Boolean).slice(0, 6)
            : [],
          skills: Array.isArray(item.categories)
            ? item.categories.map((c) => c?.name).filter(Boolean).slice(0, 6)
            : [],
          descriptionExcerpt: excerpt,
        };
      })
      .filter(Boolean);
    return { jobs, totalAvailable, completeSnapshot: false };
  },
};

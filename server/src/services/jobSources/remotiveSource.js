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

export const remotiveSource = {
  id: 'remotive',
  name: 'Remotive',
  category: 'portal',
  isOfficialAts: false,
  integrationStatus: 'integrated',
  note: 'Public remote jobs API.',
  async fetch({ query = '', fetchImpl = globalThis.fetch } = {}) {
    const searchParam = query ? `&search=${encodeURIComponent(query)}` : '';
    const url = `https://remotive.com/api/remote-jobs?limit=50${searchParam}`;
    const data = await fetchJsonWithTimeout(url, fetchImpl);
    const raw = Array.isArray(data?.jobs) ? data.jobs : [];
    const totalAvailable = Number.isFinite(Number(data?.['job-count']))
      ? Number(data['job-count'])
      : raw.length;
    const jobs = raw
      .map((item) => {
        const applyUrl = sanitizeHttpUrl(item.url);
        if (!applyUrl || !item.title || !item.company_name) return null;
        const title = String(item.title).trim();
        const company = String(item.company_name).trim();
        const location = String(item.candidate_required_location || 'Remote').trim();
        const excerpt = stripHtml(item.description || '').slice(0, 320);
        const rawType = String(item.job_type || '').replace(/_/g, ' ').trim();
        const jobType = inferJobType({ jobType: rawType, title }) || rawType;
        return {
          externalId: String(item.id),
          id: `remotive:${item.id}`,
          dedupeKey: buildDedupeKey(company, title),
          title,
          company,
          companyLogo: sanitizeHttpUrl(item.company_logo || ''),
          location,
          workMode: inferWorkMode({ location, title, remote: true }),
          jobType,
          experienceLevel: inferExperienceLevel({ title, jobType, description: excerpt }),
          salary: String(item.salary || '').trim(),
          postedAt: parseValidDate(item.publication_date),
          closesAt: extractClosingDate(item),
          url: applyUrl,
          applyUrl,
          sourceUrl: applyUrl,
          sourceId: 'remotive',
          source: 'Remotive',
          sourceName: 'Remotive',
          isOfficialAts: false,
          tags: Array.isArray(item.tags) ? item.tags.slice(0, 8).map(String) : [],
          skills: Array.isArray(item.tags) ? item.tags.slice(0, 10).map(String) : [],
          descriptionExcerpt: excerpt,
        };
      })
      .filter(Boolean);
    return { jobs, totalAvailable, completeSnapshot: !query };
  },
};

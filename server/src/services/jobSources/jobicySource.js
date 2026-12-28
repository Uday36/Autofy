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

export const jobicySource = {
  id: 'jobicy',
  name: 'Jobicy',
  category: 'portal',
  isOfficialAts: false,
  integrationStatus: 'integrated',
  note: 'Public remote jobs API.',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
    const url = 'https://jobicy.com/api/v2/remote-jobs?count=50';
    const data = await fetchJsonWithTimeout(url, fetchImpl);
    const raw = Array.isArray(data?.jobs) ? data.jobs : [];
    const totalAvailable = Number.isFinite(Number(data?.jobCount))
      ? Number(data.jobCount)
      : raw.length;
    const jobs = raw
      .map((item) => {
        const applyUrl = sanitizeHttpUrl(item.url);
        if (!applyUrl || !item.jobTitle || !item.companyName) return null;
        const title = String(item.jobTitle).trim();
        const company = String(item.companyName).trim();
        const location = String(item.jobGeo || 'Remote').trim();
        const rawType = Array.isArray(item.jobType) ? item.jobType.join(', ') : String(item.jobType || '');
        const jobType = inferJobType({ jobType: rawType, title }) || rawType;
        const excerpt = stripHtml(item.jobExcerpt || item.jobDescription || '').slice(0, 320);
        const salary =
          item.annualSalaryMin && item.annualSalaryMax
            ? `${item.salaryCurrency || '$'}${item.annualSalaryMin}–${item.annualSalaryMax}`
            : '';
        return {
          externalId: String(item.id),
          id: `jobicy:${item.id}`,
          dedupeKey: buildDedupeKey(company, title),
          title,
          company,
          companyLogo: sanitizeHttpUrl(item.companyLogo || ''),
          location,
          workMode: inferWorkMode({ location, title, remote: true }),
          jobType,
          experienceLevel: inferExperienceLevel({
            title: `${title} ${item.jobLevel || ''}`,
            jobType,
            description: excerpt,
          }),
          salary,
          postedAt: parseValidDate(item.pubDate),
          closesAt: extractClosingDate(item),
          url: applyUrl,
          applyUrl,
          sourceUrl: applyUrl,
          sourceId: 'jobicy',
          source: 'Jobicy',
          sourceName: 'Jobicy',
          isOfficialAts: false,
          tags: Array.isArray(item.jobIndustry) ? item.jobIndustry.slice(0, 6).map(String) : [],
          skills: Array.isArray(item.jobIndustry) ? item.jobIndustry.slice(0, 6).map(String) : [],
          descriptionExcerpt: excerpt,
        };
      })
      .filter(Boolean);
    return { jobs, totalAvailable, completeSnapshot: true };
  },
};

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

const MAX_PAGES = 2;
const PAGE_SIZE = 20;

/**
 * Himalayas public remote jobs API adapter (`himalayas.app/jobs/api`).
 * Verified HTTP 200 JSON with real logos, salaries, publication dates & expiry dates.
 */
export const himalayasSource = {
  id: 'himalayas',
  name: 'Himalayas',
  category: 'portal',
  isOfficialAts: false,
  integrationStatus: 'integrated',
  note: 'Public remote jobs API with verified expiry dates, logos, and salaries.',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
    const jobs = [];
    let totalAvailable = 0;

    for (let page = 0; page < MAX_PAGES; page += 1) {
      const offset = page * PAGE_SIZE;
      const url = `https://himalayas.app/jobs/api?limit=${PAGE_SIZE}&offset=${offset}`;
      const data = await fetchJsonWithTimeout(url, fetchImpl);
      if (Number.isFinite(Number(data?.totalCount))) {
        totalAvailable = Number(data.totalCount);
      }
      const raw = Array.isArray(data?.jobs) ? data.jobs : [];
      if (raw.length === 0) break;

      for (const item of raw) {
        const applyUrl = sanitizeHttpUrl(item.applicationLink || item.guid);
        const title = String(item.title || '').trim();
        const company = String(item.companyName || '').trim();
        if (!applyUrl || !title || !company) continue;
        const locList = Array.isArray(item.locationRestrictions) ? item.locationRestrictions : [];
        const location = locList.length > 0 ? locList.slice(0, 3).join(', ') : 'Remote';
        const rawType = String(item.employmentType || '').trim();
        const jobType = inferJobType({ jobType: rawType, title }) || rawType;
        const salary =
          item.minSalary && item.maxSalary
            ? `${item.currency || '$'}${Number(item.minSalary).toLocaleString()}–${Number(item.maxSalary).toLocaleString()}`
            : '';
        const postedAt =
          typeof item.pubDate === 'number'
            ? new Date(item.pubDate * 1000).toISOString()
            : parseValidDate(item.pubDate);
        const closesAt =
          typeof item.expiryDate === 'number'
            ? new Date(item.expiryDate * 1000).toISOString()
            : parseValidDate(item.expiryDate);
        const excerpt = stripHtml(item.excerpt || item.description || '').slice(0, 320);

        jobs.push({
          externalId: String(item.guid || applyUrl),
          id: `himalayas:${item.slug || item.guid || applyUrl}`,
          dedupeKey: buildDedupeKey(company, title),
          title,
          company,
          companyLogo: sanitizeHttpUrl(item.companyLogo || ''),
          location,
          workMode: inferWorkMode({ location, title, remote: true }),
          jobType,
          experienceLevel: inferExperienceLevel({
            title: `${title} ${(item.seniority || []).join(' ')}`,
            jobType,
            description: excerpt,
          }),
          salary,
          postedAt,
          closesAt,
          url: applyUrl,
          applyUrl,
          sourceUrl: sanitizeHttpUrl(item.guid) || applyUrl,
          sourceId: 'himalayas',
          source: 'Himalayas',
          sourceName: 'Himalayas',
          isOfficialAts: false,
          tags: Array.isArray(item.categories) ? item.categories.slice(0, 6).map(String) : [],
          skills: Array.isArray(item.categories) ? item.categories.slice(0, 8).map(String) : [],
          descriptionExcerpt: excerpt,
        });
      }

      if (raw.length < PAGE_SIZE) break;
    }

    return {
      jobs,
      totalAvailable: totalAvailable || jobs.length,
      completeSnapshot: false,
    };
  },
};

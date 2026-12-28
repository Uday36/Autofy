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
const PAGE_SIZE = 50;

/**
 * Direct official Amazon Jobs India public search API adapter.
 * Verified HTTP 200 JSON (amazon.jobs/en/search.json).
 */
export const amazonSource = {
  id: 'amazon',
  name: 'Amazon Careers',
  category: 'company_portal',
  isOfficialAts: true,
  integrationStatus: 'integrated',
  note: 'Direct official Amazon Jobs public search API (India-prioritized).',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
    const jobs = [];
    let totalAvailable = 0;

    for (let page = 0; page < MAX_PAGES; page += 1) {
      const offset = page * PAGE_SIZE;
      const url = `https://www.amazon.jobs/en/search.json?normalized_country_code[]=IND&sort=recent&result_limit=${PAGE_SIZE}&offset=${offset}`;
      const data = await fetchJsonWithTimeout(url, fetchImpl);
      const raw = Array.isArray(data?.jobs) ? data.jobs : [];
      if (Number.isFinite(Number(data?.hits))) {
        totalAvailable = Number(data.hits);
      }
      if (raw.length === 0) break;

      for (const item of raw) {
        const path = String(item.job_path || '').trim();
        const applyUrl = sanitizeHttpUrl(
          path.startsWith('http') ? path : `https://www.amazon.jobs${path}`
        );
        if (!applyUrl || !item.title) continue;
        const title = String(item.title).trim();
        const location = String(
          item.normalized_location || item.city || item.location || 'India'
        ).trim();
        const rawType = String(item.job_schedule_type || '').trim();
        const jobType = inferJobType({ jobType: rawType, title }) || rawType;
        const excerpt = stripHtml(
          item.description_short || item.basic_qualifications || item.description || ''
        ).slice(0, 320);

        jobs.push({
          externalId: String(item.id_icims || item.id || path),
          id: `amazon:${item.id_icims || item.id || path}`,
          dedupeKey: buildDedupeKey('Amazon', title),
          title,
          company: 'Amazon',
          companyLogo: '',
          location,
          workMode: inferWorkMode({ location, title }),
          jobType,
          experienceLevel: inferExperienceLevel({ title, jobType, description: excerpt }),
          salary: '',
          postedAt: parseValidDate(item.posted_date),
          closesAt: null,
          url: applyUrl,
          applyUrl,
          sourceUrl: applyUrl,
          sourceId: 'amazon',
          source: 'Amazon Careers',
          sourceName: 'Amazon Careers',
          isOfficialAts: true,
          tags: [item.job_category, item.business_category].filter(Boolean).slice(0, 4),
          skills: [],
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

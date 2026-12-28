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

const PAGE_SIZE = 100;
const QUERIES = [
  // Software development / fresher / intern India postings first
  { extra: '&category[]=software-development&sort=recent', maxPages: 3 },
  // Recent general India postings (captures SDE, Data, Cloud, Graduate & Intern)
  { extra: '&sort=recent', maxPages: 3 },
  // Dedicated India intern / graduate query
  { extra: '&base_query=intern+graduate+entry&sort=relevant', maxPages: 2 },
];

/**
 * Direct official Amazon Jobs India public search API adapter.
 * Paginates across software development, general recent, and intern/graduate India feeds.
 */
export const amazonSource = {
  id: 'amazon',
  name: 'Amazon Careers',
  category: 'company_portal',
  isOfficialAts: true,
  integrationStatus: 'integrated',
  note: 'Direct official Amazon Jobs public search API (India-prioritized, multi-page).',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
    const byId = new Map();
    let totalAvailable = 0;

    for (const q of QUERIES) {
      for (let page = 0; page < q.maxPages; page += 1) {
        const offset = page * PAGE_SIZE;
        const url = `https://www.amazon.jobs/en/search.json?normalized_country_code[]=IND&result_limit=${PAGE_SIZE}&offset=${offset}${q.extra}`;
        let data;
        try {
          data = await fetchJsonWithTimeout(url, fetchImpl);
        } catch {
          if (byId.size === 0 && page === 0) throw new Error('Amazon India API unavailable');
          break;
        }
        const raw = Array.isArray(data?.jobs) ? data.jobs : [];
        if (q.extra === '&sort=recent' && Number.isFinite(Number(data?.hits))) {
          totalAvailable = Math.max(totalAvailable, Number(data.hits));
        }
        if (raw.length === 0) break;

        for (const item of raw) {
          const path = String(item.job_path || '').trim();
          const applyUrl = sanitizeHttpUrl(
            path.startsWith('http') ? path : `https://www.amazon.jobs${path}`
          );
          if (!applyUrl || !item.title) continue;
          const externalId = String(item.id_icims || item.id || path);
          if (byId.has(externalId)) continue;

          const title = String(item.title).trim();
          const location = String(
            item.normalized_location || item.city || item.location || 'India'
          ).trim();
          const rawType = String(item.job_schedule_type || '').trim();
          const jobType = inferJobType({ jobType: rawType, title }) || rawType;
          const excerpt = stripHtml(
            item.description_short || item.basic_qualifications || item.description || ''
          ).slice(0, 380);

          byId.set(externalId, {
            externalId,
            id: `amazon:${externalId}`,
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
    }

    const jobs = Array.from(byId.values());
    return {
      jobs,
      totalAvailable: totalAvailable || jobs.length,
      completeSnapshot: false,
    };
  },
};

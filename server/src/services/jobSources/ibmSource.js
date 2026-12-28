import {
  buildDedupeKey,
  FETCH_TIMEOUT_MS,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  sanitizeHttpUrl,
} from './sourceHelpers.js';

const PAGE_SIZE = 100;
const MAX_PAGES = 5; // Up to 500 India postings politely per refresh

/**
 * Direct official IBM Careers Search API adapter (`www-api.ibm.com/search/api/v2`).
 * Paginates across India postings prioritizing Software Engineering, Entry Level & Intern roles.
 */
export const ibmSource = {
  id: 'ibm',
  name: 'IBM Careers',
  category: 'company_portal',
  isOfficialAts: true,
  integrationStatus: 'integrated',
  note: 'Direct official IBM Careers search API (India-prioritized, multi-page).',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
    const byId = new Map();
    let totalAvailable = 0;

    const searchQueries = [
      {
        must: [
          { match: { field_keyword_05: 'India' } },
          {
            bool: {
              should: [
                { match: { title: 'developer' } },
                { match: { title: 'software' } },
                { match: { title: 'engineer' } },
                { match: { title: 'intern' } },
                { match: { title: 'associate' } },
              ],
              minimum_should_match: 1,
            },
          },
        ],
        maxPages: MAX_PAGES,
      },
    ];

    for (const q of searchQueries) {
      for (let page = 0; page < q.maxPages; page += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
        try {
          const res = await fetchImpl('https://www-api.ibm.com/search/api/v2', {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              'User-Agent': 'AutofyJobDiscovery/1.0',
            },
            body: JSON.stringify({
              appId: 'careers',
              scopes: ['careers2'],
              lang: 'zz',
              query: { bool: { must: q.must } },
              _source: [
                'title',
                'url',
                'field_keyword_05',
                'field_keyword_08',
                'field_keyword_18',
                'field_text_01',
              ],
              size: PAGE_SIZE,
              from: page * PAGE_SIZE,
            }),
            signal: controller.signal,
          });
          if (!res.ok) {
            if (byId.size === 0 && page === 0) throw new Error(`HTTP ${res.status}`);
            break;
          }
          const data = await res.json();
          const hits = Array.isArray(data?.hits?.hits) ? data.hits.hits : [];
          totalAvailable = Math.max(
            totalAvailable,
            Number(data?.hits?.total?.value ?? hits.length) || hits.length
          );
          if (hits.length === 0) break;

          for (const hit of hits) {
            const src = hit?._source || {};
            const applyUrl = sanitizeHttpUrl(src.url);
            const title = String(src.title || '').trim();
            if (!applyUrl || !title) continue;
            const jobId = String(src.field_text_01 || hit._id || applyUrl).trim();
            if (byId.has(jobId)) continue;

            const location = String(src.field_keyword_05 || 'India').trim();
            const category = String(src.field_keyword_08 || '').trim();
            const expRaw = String(src.field_keyword_18 || '').trim();
            const jobType = inferJobType({ title, jobType: expRaw });

            byId.set(jobId, {
              externalId: jobId,
              id: `ibm:${jobId}`,
              dedupeKey: buildDedupeKey('IBM', title),
              title,
              company: 'IBM',
              companyLogo: '',
              location,
              workMode: inferWorkMode({ location, title }),
              jobType,
              experienceLevel: inferExperienceLevel({
                title: `${title} ${expRaw}`,
                jobType,
                description: expRaw,
              }),
              salary: '',
              postedAt: null,
              closesAt: null,
              url: applyUrl,
              applyUrl,
              sourceUrl: applyUrl,
              sourceId: 'ibm',
              source: 'IBM Careers',
              sourceName: 'IBM Careers',
              isOfficialAts: true,
              tags: [category, expRaw].filter(Boolean).slice(0, 4),
              skills: [],
              descriptionExcerpt: expRaw ? `Experience: ${expRaw}` : '',
            });
          }

          if (hits.length < PAGE_SIZE) break;
        } finally {
          clearTimeout(timer);
        }
      }
    }

    const jobs = Array.from(byId.values());
    return { jobs, totalAvailable: totalAvailable || jobs.length, completeSnapshot: false };
  },
};

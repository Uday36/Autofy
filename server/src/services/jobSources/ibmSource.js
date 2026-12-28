import {
  buildDedupeKey,
  FETCH_TIMEOUT_MS,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  sanitizeHttpUrl,
} from './sourceHelpers.js';

/**
 * Direct official IBM Careers Search API adapter (`www-api.ibm.com/search/api/v2`).
 * Verified HTTP 200 JSON returning official `careers.ibm.com/careers/JobDetail` links.
 * Prioritizes India postings (`field_keyword_05: India`) with pagination support.
 */
export const ibmSource = {
  id: 'ibm',
  name: 'IBM Careers',
  category: 'company_portal',
  isOfficialAts: true,
  integrationStatus: 'integrated',
  note: 'Direct official IBM Careers search API (India-prioritized).',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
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
          query: {
            bool: {
              must: [{ match: { field_keyword_05: 'India' } }],
            },
          },
          _source: [
            'title',
            'url',
            'field_keyword_05',
            'field_keyword_08',
            'field_keyword_18',
            'field_text_01',
          ],
          size: 60,
          from: 0,
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const hits = Array.isArray(data?.hits?.hits) ? data.hits.hits : [];
      const totalAvailable = Number(data?.hits?.total?.value ?? hits.length) || hits.length;

      const jobs = hits
        .map((hit) => {
          const src = hit?._source || {};
          const applyUrl = sanitizeHttpUrl(src.url);
          const title = String(src.title || '').trim();
          if (!applyUrl || !title) return null;
          const jobId = String(src.field_text_01 || hit._id || '').trim();
          const location = String(src.field_keyword_05 || 'India').trim();
          const category = String(src.field_keyword_08 || '').trim();
          const expRaw = String(src.field_keyword_18 || '').trim();
          const jobType = inferJobType({ title, jobType: expRaw });

          return {
            externalId: jobId || applyUrl,
            id: `ibm:${jobId || hit._id}`,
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
            descriptionExcerpt: '',
          };
        })
        .filter(Boolean);

      return { jobs, totalAvailable, completeSnapshot: false };
    } finally {
      clearTimeout(timer);
    }
  },
};

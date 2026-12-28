import {
  buildDedupeKey,
  FETCH_TIMEOUT_MS,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  sanitizeHttpUrl,
} from './sourceHelpers.js';

// Verified HTTP 200 public Workday CXS endpoint(s).
// Additional Workday tenants (Adobe, Intel, Cisco, Accenture, Mastercard) currently return HTTP 429
// to unauthenticated server requests and are isolated gracefully without bypassing limits.
export const WORKDAY_TENANTS = Object.freeze([
  {
    slug: 'salesforce',
    name: 'Salesforce',
    host: 'salesforce.wd12.myworkdayjobs.com',
    site: 'External_Career_Site',
    searchText: 'India',
  },
]);

function parseWorkdayPostedOn(raw = '') {
  const text = String(raw || '').toLowerCase().trim();
  if (!text) return null;
  const now = Date.now();
  if (text.includes('today')) return new Date(now).toISOString();
  if (text.includes('yesterday')) return new Date(now - 86400000).toISOString();
  const match = /posted\s+(\d+)\+?\s+(day|hour|week|month)/i.exec(text);
  if (!match) return null;
  const n = Number(match[1]);
  const unit = match[2].toLowerCase();
  const ms =
    unit.startsWith('hour')
      ? n * 3600000
      : unit.startsWith('day')
        ? n * 86400000
        : unit.startsWith('week')
          ? n * 7 * 86400000
          : n * 30 * 86400000;
  return new Date(now - ms).toISOString();
}

export const workdaySource = {
  id: 'workday',
  name: 'Workday ATS',
  category: 'ats',
  isOfficialAts: true,
  integrationStatus: 'integrated',
  note: 'Direct official Workday CXS public API (Salesforce India verified HTTP 200; other Workday tenants currently rate-limit with 429).',
  async fetch({ fetchImpl = globalThis.fetch, tenants = WORKDAY_TENANTS } = {}) {
    const jobs = [];
    let totalAvailable = 0;
    let succeeded = 0;

    // Fetch sequentially with pagination and bounded retry/backoff on HTTP 429 (never treat 429 as closed).
    const PAGE_SIZE = 20;
    const MAX_PAGES = 8; // Covers ~153 Salesforce India postings

    for (const tenant of tenants) {
      const endpoint = `https://${tenant.host}/wday/cxs/${tenant.slug}/${tenant.site}/jobs`;
      let totalForTenant = Infinity;

      for (let page = 0; page < MAX_PAGES && page * PAGE_SIZE < totalForTenant; page += 1) {
        const offset = page * PAGE_SIZE;
        let fetchedPage = false;

        for (let attempt = 1; attempt <= 2; attempt += 1) {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
          try {
            const res = await fetchImpl(endpoint, {
              method: 'POST',
              headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'User-Agent': 'AutofyJobDiscovery/1.0',
              },
              body: JSON.stringify({
                appliedFacets: {},
                limit: PAGE_SIZE,
                offset,
                searchText: tenant.searchText || '',
              }),
              signal: controller.signal,
            });
            if (res.status === 429 && attempt === 1) {
              await new Promise((r) => setTimeout(r, 1500));
              continue;
            }
            if (!res.ok) break;
            const ct = String(res.headers?.get?.('content-type') || '').toLowerCase();
            if (ct && !ct.includes('json')) break;
            const data = await res.json();
            const postings = Array.isArray(data?.jobPostings) ? data.jobPostings : [];
            if (page === 0) {
              succeeded += 1;
              if (Number.isFinite(Number(data?.total))) {
                totalForTenant = Number(data.total);
                totalAvailable += totalForTenant;
              } else {
                totalAvailable += postings.length;
              }
            }
            fetchedPage = true;
            if (postings.length === 0) {
              totalForTenant = 0;
              break;
            }

            for (const item of postings) {
              const extPath = String(item.externalPath || '').trim();
              if (!extPath || !item.title) continue;
              const applyUrl = sanitizeHttpUrl(`https://${tenant.host}/en-US/${tenant.site}${extPath}`);
              if (!applyUrl) continue;
              const title = String(item.title).trim();
              const location = String(item.locationsText || tenant.searchText || 'Unspecified').trim();
              const jobType = inferJobType({ title });
              jobs.push({
                externalId: `${tenant.slug}:${extPath}`,
                id: `workday:${tenant.slug}:${extPath}`,
                dedupeKey: buildDedupeKey(tenant.name, title),
                title,
                company: tenant.name,
                companyLogo: '',
                location,
                workMode: inferWorkMode({ location, title }),
                jobType,
                experienceLevel: inferExperienceLevel({ title, jobType }),
                salary: '',
                postedAt: parseWorkdayPostedOn(item.postedOn),
                closesAt: null,
                url: applyUrl,
                applyUrl,
                sourceUrl: applyUrl,
                sourceId: 'workday',
                source: 'Workday',
                sourceName: 'Workday ATS',
                isOfficialAts: true,
                tags: [],
                skills: [],
                descriptionExcerpt: '',
              });
            }
            if (postings.length < PAGE_SIZE) {
              totalForTenant = 0;
            }
            break;
          } catch {
            break;
          } finally {
            clearTimeout(timer);
          }
        }

        if (!fetchedPage) break;
        if (page + 1 < MAX_PAGES && (page + 1) * PAGE_SIZE < totalForTenant) {
          await new Promise((r) => setTimeout(r, 200));
        }
      }
    }

    if (succeeded === 0) {
      throw new Error('Workday tenants unavailable or rate-limited (HTTP 429)');
    }

    return {
      jobs,
      totalAvailable: totalAvailable || jobs.length,
      completeSnapshot: false,
    };
  },
};

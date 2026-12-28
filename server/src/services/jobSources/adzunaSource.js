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

export function isAdzunaConfigured() {
  return Boolean(process.env.ADZUNA_APP_ID?.trim() && process.env.ADZUNA_APP_KEY?.trim());
}

/**
 * Authorized Adzuna India (`in`) public aggregator API adapter.
 * Activates automatically once free-tier ADZUNA_APP_ID and ADZUNA_APP_KEY are set in server/.env.
 * Never fabricates listings when credentials are absent.
 */
export const adzunaIndiaSource = {
  id: 'adzuna_india',
  name: 'Adzuna India',
  category: 'aggregator_api',
  isOfficialAts: false,
  get integrationStatus() {
    return isAdzunaConfigured() ? 'integrated' : 'requires_credentials';
  },
  note: 'Official authorized India job API covering Bhopal, Indore, Pune, Hyderabad, Bengaluru, Mumbai, Delhi NCR & Chennai. Requires free ADZUNA_APP_ID and ADZUNA_APP_KEY.',
  async fetch({ query = 'software developer', fetchImpl = globalThis.fetch } = {}) {
    const appId = process.env.ADZUNA_APP_ID?.trim();
    const appKey = process.env.ADZUNA_APP_KEY?.trim();
    if (!appId || !appKey) {
      throw new Error('Requires ADZUNA_APP_ID and ADZUNA_APP_KEY');
    }
    const what = encodeURIComponent(String(query || 'software developer').trim());
    const url = `https://api.adzuna.com/v1/api/jobs/in/search/1?app_id=${encodeURIComponent(appId)}&app_key=${encodeURIComponent(appKey)}&results_per_page=40&what=${what}`;
    const data = await fetchJsonWithTimeout(url, fetchImpl);
    const raw = Array.isArray(data?.results) ? data.results : [];
    const totalAvailable = Number.isFinite(Number(data?.count)) ? Number(data.count) : raw.length;
    const jobs = raw
      .map((item) => {
        const applyUrl = sanitizeHttpUrl(item.redirect_url);
        if (!applyUrl || !item.title || !item.company?.display_name) return null;
        const title = String(item.title).trim();
        const company = String(item.company.display_name).trim();
        const location = String(item.location?.display_name || 'India').trim();
        const excerpt = stripHtml(item.description || '').slice(0, 320);
        const salary =
          item.salary_min && item.salary_max
            ? `₹${Math.round(item.salary_min).toLocaleString()}–₹${Math.round(item.salary_max).toLocaleString()}`
            : '';
        const rawType = String(item.contract_time || item.contract_type || '').replace(/_/g, ' ').trim();
        const jobType = inferJobType({ jobType: rawType, title }) || rawType;
        return {
          externalId: String(item.id),
          id: `adzuna_india:${item.id}`,
          dedupeKey: buildDedupeKey(company, title),
          title,
          company,
          companyLogo: '',
          location,
          workMode: inferWorkMode({ location, title }),
          jobType,
          experienceLevel: inferExperienceLevel({ title, jobType, description: excerpt }),
          salary,
          postedAt: parseValidDate(item.created),
          closesAt: null,
          url: applyUrl,
          applyUrl,
          sourceUrl: applyUrl,
          sourceId: 'adzuna_india',
          source: 'Adzuna India',
          sourceName: 'Adzuna India',
          isOfficialAts: false,
          tags: item.category?.label ? [String(item.category.label)] : [],
          skills: [],
          descriptionExcerpt: excerpt,
        };
      })
      .filter(Boolean);

    return { jobs, totalAvailable, completeSnapshot: false };
  },
};

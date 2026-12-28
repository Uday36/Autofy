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

/**
 * RemoteOK public JSON feed adapter (`remoteok.com/api`).
 * Verified HTTP 200 JSON (skips metadata row at index 0).
 */
export const remoteOkSource = {
  id: 'remoteok',
  name: 'RemoteOK',
  category: 'portal',
  isOfficialAts: false,
  integrationStatus: 'integrated',
  note: 'Public RemoteOK JSON job feed with salaries, tags, and dates.',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
    const data = await fetchJsonWithTimeout('https://remoteok.com/api', fetchImpl, 16000);
    const raw = Array.isArray(data) ? data.slice(1, 101) : [];
    const jobs = raw
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const applyUrl = sanitizeHttpUrl(item.apply_url || item.url);
        const title = String(item.position || '').trim();
        const company = String(item.company || '').trim();
        if (!applyUrl || !title || !company) return null;
        const location = String(item.location || 'Remote').trim() || 'Remote';
        const tags = Array.isArray(item.tags) ? item.tags.slice(0, 8).map(String) : [];
        const excerpt = stripHtml(item.description || '').slice(0, 320);
        const salary =
          item.salary_min && item.salary_max
            ? `$${Number(item.salary_min).toLocaleString()}–$${Number(item.salary_max).toLocaleString()}`
            : '';
        const jobType = inferJobType({ title, jobType: tags.join(' ') });
        return {
          externalId: String(item.id || item.slug || applyUrl),
          id: `remoteok:${item.id || item.slug}`,
          dedupeKey: buildDedupeKey(company, title),
          title,
          company,
          companyLogo: sanitizeHttpUrl(item.company_logo || item.logo || ''),
          location,
          workMode: inferWorkMode({ location, title, remote: true }),
          jobType,
          experienceLevel: inferExperienceLevel({ title, jobType, description: excerpt }),
          salary,
          postedAt: parseValidDate(item.date),
          closesAt: null,
          url: applyUrl,
          applyUrl,
          sourceUrl: sanitizeHttpUrl(item.url) || applyUrl,
          sourceId: 'remoteok',
          source: 'RemoteOK',
          sourceName: 'RemoteOK',
          isOfficialAts: false,
          tags,
          skills: tags,
          descriptionExcerpt: excerpt,
        };
      })
      .filter(Boolean);

    return { jobs, totalAvailable: jobs.length, completeSnapshot: true };
  },
};

import {
  buildDedupeKey,
  fetchJsonWithTimeout,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  parseValidDate,
  sanitizeHttpUrl,
} from './sourceHelpers.js';

// Verified HTTP 200 public official SmartRecruiters company postings API.
export const SMARTRECRUITERS_COMPANIES = Object.freeze([
  { slug: 'BoschGroup', name: 'Bosch' },
]);

export const smartRecruitersSource = {
  id: 'smartrecruiters',
  name: 'SmartRecruiters ATS',
  category: 'ats',
  isOfficialAts: true,
  integrationStatus: 'integrated',
  note: 'Direct official SmartRecruiters postings API (Bosch).',
  async fetch({ fetchImpl = globalThis.fetch, companies = SMARTRECRUITERS_COMPANIES } = {}) {
    const settled = await Promise.allSettled(
      companies.map(async (co) => {
        const url = `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(co.slug)}/postings?limit=50`;
        const data = await fetchJsonWithTimeout(url, fetchImpl);
        const raw = Array.isArray(data?.content) ? data.content : [];
        const total = Number.isFinite(Number(data?.totalFound)) ? Number(data.totalFound) : raw.length;
        return { company: co, raw, total };
      })
    );

    const jobs = [];
    let totalAvailable = 0;
    let succeededCount = 0;

    for (const outcome of settled) {
      if (outcome.status !== 'fulfilled') continue;
      succeededCount += 1;
      const { company, raw, total } = outcome.value;
      totalAvailable += total;

      for (const item of raw) {
        if (!item.id || !item.name) continue;
        const applyUrl = sanitizeHttpUrl(
          `https://jobs.smartrecruiters.com/${company.slug}/${item.id}`
        );
        if (!applyUrl) continue;
        const title = String(item.name).trim();
        const locObj = item.location || {};
        const location = [locObj.city, locObj.region, locObj.country]
          .filter(Boolean)
          .join(', ') || 'Unspecified';
        const rawType = String(item.typeOfEmployment?.label || '').trim();
        const jobType = inferJobType({ jobType: rawType, title }) || rawType;
        jobs.push({
          externalId: `${company.slug}:${item.id}`,
          id: `smartrecruiters:${company.slug}:${item.id}`,
          dedupeKey: buildDedupeKey(company.name, title),
          title,
          company: item.company?.name || company.name,
          companyLogo: '',
          location,
          workMode: inferWorkMode({
            location,
            title,
            remote: Boolean(locObj.remote),
          }),
          jobType,
          experienceLevel: inferExperienceLevel({
            title: `${title} ${item.experienceLevel?.label || ''}`,
            jobType,
          }),
          salary: '',
          postedAt: parseValidDate(item.releasedDate),
          closesAt: null,
          url: applyUrl,
          applyUrl,
          sourceUrl: applyUrl,
          sourceId: 'smartrecruiters',
          source: 'SmartRecruiters',
          sourceName: 'SmartRecruiters ATS',
          isOfficialAts: true,
          tags: [item.department?.label, item.function?.label].filter(Boolean).slice(0, 4),
          skills: [],
          descriptionExcerpt: '',
        });
      }
    }

    if (succeededCount === 0) {
      throw new Error('All SmartRecruiters boards unavailable');
    }

    return {
      jobs,
      totalAvailable,
      completeSnapshot: succeededCount === companies.length,
    };
  },
};

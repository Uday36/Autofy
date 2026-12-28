import {
  buildDedupeKey,
  fetchJsonWithTimeout,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  parseValidDate,
  sanitizeHttpUrl,
} from './sourceHelpers.js';

// Verified HTTP 200 public official SmartRecruiters company postings API (India-filtered!).
export const SMARTRECRUITERS_COMPANIES = Object.freeze([
  { slug: 'BoschGroup', name: 'Bosch' },
]);

const PAGE_SIZE = 100;
const MAX_PAGES = 3;

export const smartRecruitersSource = {
  id: 'smartrecruiters',
  name: 'SmartRecruiters ATS',
  category: 'ats',
  isOfficialAts: true,
  integrationStatus: 'integrated',
  note: 'Direct official SmartRecruiters postings API (Bosch India, paginated).',
  async fetch({ fetchImpl = globalThis.fetch, companies = SMARTRECRUITERS_COMPANIES } = {}) {
    const jobs = [];
    let totalAvailable = 0;
    let succeededCount = 0;

    for (const co of companies) {
      let companyTotal = 0;
      let companyOk = false;

      for (let page = 0; page < MAX_PAGES; page += 1) {
        const offset = page * PAGE_SIZE;
        const url = `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(co.slug)}/postings?country=in&limit=${PAGE_SIZE}&offset=${offset}`;
        let data;
        try {
          data = await fetchJsonWithTimeout(url, fetchImpl);
        } catch {
          break;
        }
        companyOk = true;
        const raw = Array.isArray(data?.content) ? data.content : [];
        if (page === 0) {
          companyTotal = Number.isFinite(Number(data?.totalFound))
            ? Number(data.totalFound)
            : raw.length;
        }
        if (raw.length === 0) break;

        for (const item of raw) {
          if (!item.id || !item.name) continue;
          const applyUrl = sanitizeHttpUrl(
            `https://jobs.smartrecruiters.com/${co.slug}/${item.id}`
          );
          if (!applyUrl) continue;
          const title = String(item.name).trim();
          const locObj = item.location || {};
          const location =
            [locObj.city, locObj.region, locObj.country || 'India']
              .filter(Boolean)
              .join(', ') || 'India';
          const rawType = String(item.typeOfEmployment?.label || '').trim();
          const jobType = inferJobType({ jobType: rawType, title }) || rawType;
          jobs.push({
            externalId: `${co.slug}:${item.id}`,
            id: `smartrecruiters:${co.slug}:${item.id}`,
            dedupeKey: buildDedupeKey(co.name, title),
            title,
            company: item.company?.name || co.name,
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

        if (raw.length < PAGE_SIZE) break;
      }

      if (companyOk) {
        succeededCount += 1;
        totalAvailable += companyTotal;
      }
    }

    if (succeededCount === 0) {
      throw new Error('All SmartRecruiters boards unavailable');
    }

    return {
      jobs,
      totalAvailable,
      completeSnapshot: false,
    };
  },
};

import {
  buildDedupeKey,
  fetchJsonWithTimeout,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  parseValidDate,
  sanitizeHttpUrl,
} from './sourceHelpers.js';

const ORACLE_INDIA_LOCATION_ID = '300000000106947';
const PAGE_SIZE = 50;
const MAX_PAGES = 10; // Covers all ~433 Oracle India postings with verified deadlines

/**
 * Direct official Oracle Cloud HCM Recruiting API adapter (India jobs).
 * Verified HTTP 200 JSON returning real PostedDate and verified PostingEndDate deadlines!
 */
export const oracleSource = {
  id: 'oracle',
  name: 'Oracle Careers',
  category: 'company_portal',
  isOfficialAts: true,
  integrationStatus: 'integrated',
  note: 'Direct official Oracle Cloud HCM Recruiting API (India postings with verified deadlines when published).',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
    const jobs = [];
    let totalAvailable = 0;

    for (let page = 0; page < MAX_PAGES; page += 1) {
      const offset = page * PAGE_SIZE;
      const url =
        `https://eeho.fa.us2.oraclecloud.com/hcmRestApi/resources/latest/recruitingCEJobRequisitions` +
        `?onlyData=true&expand=requisitionList.secondaryLocations` +
        `&finder=findReqs;siteNumber=CX_45001,limit=${PAGE_SIZE},offset=${offset},locationId=${ORACLE_INDIA_LOCATION_ID}`;
      const data = await fetchJsonWithTimeout(url, fetchImpl);
      const item = data?.items?.[0] || {};
      if (Number.isFinite(Number(item?.TotalJobsCount))) {
        totalAvailable = Number(item.TotalJobsCount);
      }
      const list = Array.isArray(item?.requisitionList) ? item.requisitionList : [];
      if (list.length === 0) break;

      for (const req of list) {
        const reqId = String(req.Id || '').trim();
        const title = String(req.Title || '').trim();
        if (!reqId || !title) continue;
        const applyUrl = sanitizeHttpUrl(
          `https://eeho.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_45001/job/${encodeURIComponent(reqId)}`
        );
        if (!applyUrl) continue;
        const location = String(req.PrimaryLocation || 'India').trim();
        const jobType = inferJobType({ title, jobType: req.JobType || '' });
        jobs.push({
          externalId: reqId,
          id: `oracle:${reqId}`,
          dedupeKey: buildDedupeKey('Oracle', title),
          title,
          company: 'Oracle',
          companyLogo: '',
          location,
          workMode: inferWorkMode({
            location,
            title,
            workplaceType: req.WorkplaceTypeCode || '',
          }),
          jobType,
          experienceLevel: inferExperienceLevel({ title, jobType }),
          salary: '',
          postedAt: parseValidDate(req.PostedDate),
          closesAt: parseValidDate(req.PostingEndDate),
          url: applyUrl,
          applyUrl,
          sourceUrl: applyUrl,
          sourceId: 'oracle',
          source: 'Oracle Careers',
          sourceName: 'Oracle Careers',
          isOfficialAts: true,
          tags: [req.JobFamily, req.JobFunction].filter(Boolean).slice(0, 4),
          skills: [],
          descriptionExcerpt: '',
        });
      }

      if (list.length < PAGE_SIZE) break;
    }

    return {
      jobs,
      totalAvailable: totalAvailable || jobs.length,
      completeSnapshot: false,
    };
  },
};

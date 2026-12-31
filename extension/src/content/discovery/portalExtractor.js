import {
  detectCaptchaOnPage,
  detectLoginWallOnPage,
} from '../agent/pageActions.js';
import { cleanSafeText } from '../engine/labelResolver.js';
import { isNonJobUtilityUrlOrTitle } from '../../services/tabOperationHelper.js';

export const BROWSER_DISCOVERY_PORTALS = Object.freeze([
  {
    id: 'unstop',
    name: 'Unstop',
    hostPattern: /(?:^|\.)unstop\.com$/i,
    defaultStatus: 'supported',
    note: 'Opens Unstop jobs/internships search UI and reads visible cards.',
  },
  {
    id: 'internshala',
    name: 'Internshala',
    hostPattern: /(?:^|\.)internshala\.com$/i,
    defaultStatus: 'supported',
    note: 'Opens Internshala internships/jobs search UI and reads visible cards.',
  },
  {
    id: 'naukri',
    name: 'Naukri',
    hostPattern: /(?:^|\.)naukri\.com$/i,
    defaultStatus: 'login_required',
    note: 'Often prompts for login/OTP; Autofy pauses cleanly for manual sign-in.',
  },
  {
    id: 'indeed',
    name: 'Indeed',
    hostPattern: /(?:^|\.)indeed\.(?:com|co\.in|co\.uk|ca)$/i,
    defaultStatus: 'manual_access_required',
    note: 'Often shows verification/anti-bot checks; pauses for manual completion.',
  },
  {
    id: 'apna',
    name: 'Apna',
    hostPattern: /(?:^|\.)apna\.co$/i,
    defaultStatus: 'login_required',
    note: 'Uses OTP/account login; pauses cleanly for manual sign-in.',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    hostPattern: /(?:^|\.)linkedin\.com$/i,
    defaultStatus: 'login_required',
    note: 'Requires LinkedIn sign-in; reads only visible search results in your session.',
  },
]);

export function buildPortalSearchUrl(portalId, { query = 'software developer', location = 'India' } = {}) {
  const cleanQ = String(query || 'software developer').trim();
  const cleanLoc = String(location || 'India').trim();
  const slug = cleanQ.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'software-developer';
  const locSlug = cleanLoc.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  switch (portalId) {
    case 'unstop':
      return `https://unstop.com/jobs?searchTerm=${encodeURIComponent(cleanQ)}`;
    case 'internshala':
      return `https://internshala.com/internships/keywords-${encodeURIComponent(slug)}/`;
    case 'naukri':
      return locSlug && locSlug !== 'india'
        ? `https://www.naukri.com/${slug}-jobs-in-${locSlug}`
        : `https://www.naukri.com/${slug}-jobs`;
    case 'indeed':
      return `https://in.indeed.com/jobs?q=${encodeURIComponent(cleanQ)}&l=${encodeURIComponent(cleanLoc)}`;
    case 'apna':
      return `https://apna.co/jobs?text=${encodeURIComponent(cleanQ)}`;
    case 'linkedin':
      return `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(cleanQ)}&location=${encodeURIComponent(cleanLoc)}`;
    default:
      return null;
  }
}

function resolveHttpUrl(rawHref, baseUrl) {
  if (!rawHref) return '';
  try {
    const parsed = new URL(String(rawHref).trim(), baseUrl || undefined);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject invalid URLs.
  }
  return '';
}

function inferWorkModeText(text = '') {
  const lower = String(text || '').toLowerCase();
  if (/\b(remote|work from home|wfh)\b/.test(lower)) return 'remote';
  if (/\bhybrid\b/.test(lower)) return 'hybrid';
  if (/\b(on-?site|in[- ]office)\b/.test(lower)) return 'onsite';
  return 'unknown';
}

function extractFromJsonLd(doc, baseUrl, sourceId) {
  const scripts = Array.from(doc?.querySelectorAll?.('script[type="application/ld+json"]') || []);
  const results = [];

  for (const script of scripts) {
    let parsed;
    try {
      parsed = JSON.parse(script.textContent || '');
    } catch {
      continue;
    }
    const items = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.['@graph'])
        ? parsed['@graph']
        : [parsed];
    for (const item of items) {
      if (item?.['@type'] !== 'JobPosting') continue;
      const title = cleanSafeText(item.title || '', 200);
      const company = cleanSafeText(item.hiringOrganization?.name || '', 160);
      const applyUrl = resolveHttpUrl(item.url || baseUrl, baseUrl);
      if (!title || !company || !applyUrl) continue;
      const locAddr = item.jobLocation?.address || item.jobLocation?.[0]?.address;
      const location = cleanSafeText(
        [locAddr?.addressLocality, locAddr?.addressRegion, locAddr?.addressCountry]
          .filter(Boolean)
          .join(', ') || item.jobLocationType || 'India',
        160
      );
      results.push({
        sourceId,
        externalId: applyUrl,
        title,
        company,
        location,
        workMode: inferWorkModeText(`${location} ${item.jobLocationType || ''}`),
        jobType: cleanSafeText(String(item.employmentType || ''), 60),
        salary: '',
        descriptionExcerpt: cleanSafeText(item.description || '', 320),
        postedAt: item.datePosted || null,
        closesAt: item.validThrough || null,
        applyUrl,
        sourceUrl: baseUrl,
      });
    }
  }
  return results;
}

const PORTAL_SELECTORS = {
  unstop: {
    cards: 'app-opportunity-card, .single_profile, [class*="opportunity_card"], a[href*="/jobs/"], a[href*="/internships/"]',
    title: 'h2, h3, .title, [class*="title"]',
    company: '.org-name, [class*="organisation"], [class*="company"]',
    location: '[class*="location"]',
    salary: '[class*="stipend"], [class*="salary"], [class*="ctc"]',
    link: 'a[href*="/jobs/"], a[href*="/internships/"]',
  },
  internshala: {
    cards: '.individual_internship, [data-internship-id], .job-internship-container',
    title: '.job-internship-name, .profile, h3',
    company: '.company-name, .company_name',
    location: '.locations, #location_names',
    salary: '.stipend, .salary',
    link: 'a.job-title-href, a.view_detail_button, h3 a[href]',
  },
  naukri: {
    cards: '.srp-jobtuple-wrapper, article.jobTuple, .cust-job-tuple',
    title: 'a.title, .row1 a',
    company: 'a.comp-name, .subTitle',
    location: '.locWdth, .location',
    salary: '.sal-wrap, .salary',
    link: 'a.title, a[href*="job-listings"]',
  },
  indeed: {
    cards: '.job_seen_beacon, [data-jk], .resultContent',
    title: 'h2.jobTitle span, h2.jobTitle a',
    company: '[data-testid="company-name"], .companyName',
    location: '[data-testid="text-location"], .companyLocation',
    salary: '[data-testid="attribute_snippet_testid"], .salary-snippet-container',
    link: 'h2.jobTitle a[href], a.jcs-JobTitle[href]',
  },
  apna: {
    cards: '[data-testid="job-card"], [class*="JobCard"], article',
    title: 'h2, h3, [class*="title"]',
    company: '[class*="company"]',
    location: '[class*="location"]',
    salary: '[class*="salary"]',
    link: 'a[href*="/job/"]',
  },
  linkedin: {
    cards: '.jobs-search__results-list > li, li.scaffold-layout__list-item, .base-card, [data-occludable-job-id], [data-job-id], .job-card-container, .job-card-list',
    title: '.base-search-card__title, .job-card-list__title--link, .job-card-list__title, .artdeco-entity-lockup__title a, h3',
    company: '.base-search-card__subtitle, .job-card-container__primary-description, .artdeco-entity-lockup__subtitle, h4',
    location: '.job-search-card__location, .job-card-container__metadata-item, .artdeco-entity-lockup__caption',
    salary: '.job-search-card__salary-info',
    link: 'a.base-card__full-link, a.job-card-list__title--link, a.job-card-list__title, a.job-card-container__link, a[href*="/jobs/view/"]',
  },
};

function readFirstText(card, selector) {
  if (!card || !selector) return '';
  const el = card.querySelector?.(selector);
  return cleanSafeText(el?.textContent || '', 180);
}

/**
 * Extracts accessible visible job listings from the currently opened portal page.
 * Strictly read-only: never bypasses login walls, CAPTCHAs, or private APIs.
 */
export function extractJobsFromPortalPage({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
  portalId = '',
} = {}) {
  const matchedPortal =
    BROWSER_DISCOVERY_PORTALS.find((p) => p.id === portalId) ||
    BROWSER_DISCOVERY_PORTALS.find((p) => p.hostPattern.test(safeHost(url)));

  const resolvedId = matchedPortal?.id || portalId || 'unknown';

  if (detectCaptchaOnPage(doc, win)) {
    return {
      ok: true,
      portalId: resolvedId,
      status: 'manual_access_required',
      reason: 'CAPTCHA or verification check detected. Complete it manually on the page, then click Resume.',
      jobs: [],
    };
  }

  const login = detectLoginWallOnPage(doc, win);
  const spec = PORTAL_SELECTORS[resolvedId];
  const cards = spec ? Array.from(doc?.querySelectorAll?.(spec.cards) || []).slice(0, 40) : [];

  const extracted = [];
  const seenUrls = new Set();

  for (const card of cards) {
    const title = readFirstText(card, spec.title);
    const company =
      readFirstText(card, spec.company) ||
      (resolvedId === 'unstop' || resolvedId === 'linkedin' ? 'See listing' : '');
    const linkEl = card.tagName === 'A' ? card : card.querySelector?.(spec.link);
    let applyUrl = resolveHttpUrl(linkEl?.getAttribute?.('href') || '', url);
    if (resolvedId === 'linkedin' && (!applyUrl || /linkedin\.com\/jobs\/search/i.test(applyUrl))) {
      const rawId =
        card.getAttribute?.('data-occludable-job-id') ||
        card.getAttribute?.('data-job-id') ||
        card.querySelector?.('[data-job-id]')?.getAttribute?.('data-job-id') ||
        '';
      const cleanId = String(rawId).replace(/\D+/g, '');
      if (cleanId.length >= 6) {
        applyUrl = `https://www.linkedin.com/jobs/view/${cleanId}/`;
      }
    }
    if (!title || !company || !applyUrl || seenUrls.has(applyUrl.toLowerCase())) continue;
    if (isNonJobUtilityUrlOrTitle({ url: applyUrl, title })) continue;
    seenUrls.add(applyUrl.toLowerCase());

    const location = readFirstText(card, spec.location) || 'India';
    const salary = readFirstText(card, spec.salary);
    extracted.push({
      sourceId: resolvedId,
      externalId: applyUrl,
      title,
      company,
      location,
      workMode: inferWorkModeText(`${title} ${location}`),
      jobType: resolvedId === 'internshala' ? 'internship' : '',
      salary,
      descriptionExcerpt: '',
      postedAt: null,
      closesAt: null,
      applyUrl,
      sourceUrl: url,
    });
  }

  // Fallback to structured JSON-LD JobPosting entries when present on the page.
  if (extracted.length === 0) {
    for (const item of extractFromJsonLd(doc, url, resolvedId)) {
      if (!seenUrls.has(item.applyUrl.toLowerCase())) {
        seenUrls.add(item.applyUrl.toLowerCase());
        extracted.push(item);
      }
    }
  }

  // Generic semantic fallback for user-added custom career pages and ATS boards.
  if (extracted.length === 0 && !login.loginRequired) {
    const jobLinks = Array.from(
      doc?.querySelectorAll?.(
        'a[href*="/job"], a[href*="/jobs/"], a[href*="/career"], a[href*="/position"], a[href*="/opening"], a[href*="greenhouse.io"], a[href*="lever.co"], a[href*="ashbyhq.com"], a[href*="myworkdayjobs.com"]'
      ) || []
    ).slice(0, 40);
    const hostFallback = safeHost(url).replace(/^www\./i, '').split('.')[0] || 'Career page';
    for (const linkEl of jobLinks) {
      const title = cleanSafeText(linkEl?.textContent || linkEl?.getAttribute?.('aria-label') || '', 160);
      const applyUrl = resolveHttpUrl(linkEl?.getAttribute?.('href') || '', url);
      if (!title || title.length < 4 || title.length > 140 || !applyUrl) continue;
      if (/^(jobs|careers|apply|view all|back|home|login|sign in)$/i.test(title)) continue;
      if (isNonJobUtilityUrlOrTitle({ url: applyUrl, title })) continue;
      if (seenUrls.has(applyUrl.toLowerCase())) continue;
      seenUrls.add(applyUrl.toLowerCase());
      extracted.push({
        sourceId: resolvedId,
        externalId: applyUrl,
        title,
        company: hostFallback.charAt(0).toUpperCase() + hostFallback.slice(1),
        location: 'See listing',
        workMode: inferWorkModeText(title),
        jobType: '',
        salary: '',
        descriptionExcerpt: '',
        postedAt: null,
        closesAt: null,
        applyUrl,
        sourceUrl: url,
      });
    }
  }

  // If login wall is visible and no public listings are accessible, pause for user login.
  if (extracted.length === 0 && login.loginRequired) {
    return {
      ok: true,
      portalId: resolvedId,
      status: 'login_required',
      reason: `Sign in to ${matchedPortal?.name || 'this portal'} manually, then click Resume.`,
      jobs: [],
    };
  }

  if (extracted.length === 0) {
    return {
      ok: true,
      portalId: resolvedId,
      status: 'temporarily_unavailable',
      reason: `No accessible job cards found on ${matchedPortal?.name || 'this page'}. Complete any page prompt or wait for results, then click Resume.`,
      jobs: [],
    };
  }

  return {
    ok: true,
    portalId: resolvedId,
    status: 'supported',
    reason: `Found ${extracted.length} accessible job listing${extracted.length === 1 ? '' : 's'}.`,
    jobs: extracted,
  };
}

function safeHost(url = '') {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

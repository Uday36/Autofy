const MAX_EXTRACTED_JD_LENGTH = 20000;

const JD_CONTAINER_SELECTORS = [
  '[data-automation-id="jobPostingDescription"]',
  '[data-ui="job-description"]',
  '[data-qa="job-description"]',
  '[data-testid*="job-description"]',
  '[data-testid*="jobDescription"]',
  '#job-description',
  '#jobDescriptionText',
  '.jobs-description__content',
  '.jobs-description-content__text',
  '.jobs-description',
  '.show-more-less-html__markup',
  '.job__description',
  '.job-description',
  '[class*="job-description"]',
  '[class*="jobDescription"]',
  '[class*="posting-description"]',
  '.posting-page',
  '#content .content',
  'main',
  'article',
];

function stripHtmlTagsToText(html) {
  if (typeof html !== 'string' || !html) return '';
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/tr)\b[^>]*>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return code >= 32 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return code >= 32 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
    })
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function cleanPlainText(text, maxLen = MAX_EXTRACTED_JD_LENGTH) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function extractLocationString(jobLocation) {
  if (!jobLocation) return '';
  if (typeof jobLocation === 'string') return cleanPlainText(jobLocation, 180);
  const first = Array.isArray(jobLocation) ? jobLocation[0] : jobLocation;
  const addr = first?.address;
  if (typeof addr === 'string') return cleanPlainText(addr, 180);
  if (addr && typeof addr === 'object') {
    return [addr.addressLocality, addr.addressRegion, addr.addressCountry]
      .filter(Boolean)
      .join(', ')
      .slice(0, 180);
  }
  return '';
}

function readMetaContent(doc, selector) {
  try {
    const el = doc.querySelector?.(selector);
    return cleanPlainText(el?.getAttribute?.('content') || '', 240);
  } catch {
    return '';
  }
}

function sanitizeHttpUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return `${parsed.origin}${parsed.pathname}`.slice(0, 300);
    }
  } catch {
    return '';
  }
  return '';
}

function extractFromJsonLd(doc) {
  const result = {
    jobTitle: '',
    companyName: '',
    companyWebsite: '',
    location: '',
    employmentType: '',
    jobDescription: '',
    source: null,
  };
  if (!doc?.querySelectorAll) return result;

  try {
    const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
    for (const script of scripts) {
      const raw = script?.textContent || '';
      if (!raw.trim() || raw.length > 150_000) continue;

      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        continue;
      }

      const nodes = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.['@graph'])
          ? parsed['@graph']
          : [parsed];

      for (const node of nodes) {
        if (!node || typeof node !== 'object') continue;
        const type = node['@type'];
        const isJobPosting =
          type === 'JobPosting' || (Array.isArray(type) && type.includes('JobPosting'));
        if (!isJobPosting) continue;

        if (!result.jobTitle && typeof node.title === 'string') {
          result.jobTitle = cleanPlainText(node.title, 180);
        }
        const org =
          typeof node.hiringOrganization === 'string'
            ? node.hiringOrganization
            : node.hiringOrganization?.name;
        if (!result.companyName && typeof org === 'string') {
          result.companyName = cleanPlainText(org, 180);
        }
        if (!result.companyWebsite && node.hiringOrganization?.sameAs) {
          result.companyWebsite = sanitizeHttpUrl(node.hiringOrganization.sameAs);
        }
        if (!result.location && node.jobLocation) {
          result.location = extractLocationString(node.jobLocation);
        }
        if (!result.employmentType && node.employmentType) {
          const emp = Array.isArray(node.employmentType)
            ? node.employmentType[0]
            : node.employmentType;
          if (typeof emp === 'string') {
            result.employmentType = cleanPlainText(emp.replace(/_/g, ' '), 80);
          }
        }
        if (!result.jobDescription && typeof node.description === 'string') {
          result.jobDescription = stripHtmlTagsToText(node.description).slice(
            0,
            MAX_EXTRACTED_JD_LENGTH
          );
        }
        result.source = 'json_ld';
        if (result.jobDescription.length >= 80) {
          return result;
        }
      }
    }
  } catch {
    return result;
  }

  return result;
}

function isNodeVisible(el) {
  if (!el) return false;
  if (el.hidden || el.getAttribute?.('aria-hidden') === 'true') return false;
  if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return false;
  return true;
}

function extractDescriptionFromDom(doc) {
  if (!doc?.querySelectorAll) return { text: '', source: null };

  for (const selector of JD_CONTAINER_SELECTORS) {
    let nodes = [];
    try {
      nodes = Array.from(doc.querySelectorAll(selector));
    } catch {
      continue;
    }

    for (const node of nodes) {
      if (!isNodeVisible(node)) continue;
      const rawText = cleanPlainText(node.innerText || node.textContent || '');
      if (rawText.length >= 120) {
        return { text: rawText, source: selector };
      }
    }
  }

  return { text: '', source: null };
}

/**
 * Safely extracts job posting metadata and description text from the active webpage.
 * Read-only: never modifies the DOM, never reads form inputs or passwords,
 * never executes scripts or injects HTML.
 */
function isJobSearchOrListingPage({
  doc,
  url = '',
  jobTitle = '',
  jobDescription = '',
  hasJsonLdJobPosting = false,
} = {}) {
  if (hasJsonLdJobPosting) return false;
  const rawUrl = String(url || '');
  const titleText = String(jobTitle || doc?.title || '').trim();
  const sampleText = `${titleText}\n${String(jobDescription || '').slice(0, 1500)}`.toLowerCase();

  // Explicit single-job detail/application routes are never listing pages.
  const isDetailUrl =
    /\/(?:job-listings-|jobs\/view\/\d+|enablers-registration-form|apply\b|register\b|viewform\b)/i.test(rawUrl);
  if (isDetailUrl) return false;

  // Social feeds & search-result URLs (e.g., naukri.com/full-stack-developer-jobs-in-bhopal, LinkedIn Feed, Indeed search).
  if (
    /\/feed(?:\/|$|\?)/i.test(rawUrl) ||
    /\/jobs\/search(?:\/|$|\?)/i.test(rawUrl) ||
    /\/search(?:\/|$|\?)/i.test(rawUrl) ||
    /(?:^|[/-])(?:jobs|internships)-in-[a-z0-9-]+/i.test(rawUrl) ||
    /[?&](?:q|query|k|keywords)=/i.test(rawUrl)
  ) {
    return true;
  }

  // Listing titles like "(20) Feed | LinkedIn" or "Full Stack Developer Jobs In Bhopal".
  if (/^\(\d+\)\s*feed\s*\|/i.test(titleText)) return true;
  if (/\b(?:jobs?|internships?|openings?|vacancies)\s+in\s+[a-z\s]{2,}$/i.test(titleText)) return true;

  // Pagination & filter markers common to job search results (e.g., "1 - 20 of 21 Full Stack Developer Jobs").
  if (/\b\d+\s*[-–]\s*\d+\s+of\s+\d+\s+(?:[a-z0-9\s]{0,40})?(?:jobs?|results?|openings?|internships?)\b/i.test(sampleText)) {
    return true;
  }
  if (sampleText.includes('send me jobs like these') && (sampleText.includes('all filters') || sampleText.includes('sort by'))) {
    return true;
  }

  try {
    const jobLinks = doc?.querySelectorAll?.('a[href*="/job-listings-"], a[href*="/jobs/view/"]') || [];
    if (jobLinks.length >= 5) return true;
  } catch {
    // Ignore restricted DOM access.
  }

  return false;
}

export function classifyPageKind({
  doc,
  url = '',
  jobTitle = '',
  jobDescription = '',
  hasJsonLdJobPosting = false,
  extractionSource = null,
} = {}) {
  let parsedPath = '';
  if (url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return 'unsupported_page';
      }
      parsedPath = parsed.pathname || '';
    } catch {
      return 'unsupported_page';
    }
  }

  let hasPassword = false;
  let editableCount = 0;
  try {
    const inputs = Array.from(doc?.querySelectorAll?.('input, textarea, select') || []);
    for (const el of inputs) {
      const type = String(el.getAttribute?.('type') || el.type || 'text').toLowerCase();
      if (type === 'hidden') continue;
      if (type === 'password') hasPassword = true;
      else if (type !== 'submit' && type !== 'button' && type !== 'reset') editableCount += 1;
    }
  } catch {
    // Ignore restricted DOM access.
  }

  const lowerTitle = `${jobTitle} ${doc?.title || ''}`.toLowerCase();
  if (hasPassword && editableCount <= 3 && /\b(?:sign\s*in|log\s*in|login|password|account)\b/.test(lowerTitle)) {
    return 'login_page';
  }
  if (editableCount >= 3 && (jobDescription.length >= 80 || /\b(?:apply|application|resume|cv|candidate)\b/i.test(`${url} ${lowerTitle}`))) {
    return 'application_form';
  }
  if (isJobSearchOrListingPage({ doc, url, jobTitle, jobDescription, hasJsonLdJobPosting })) {
    return 'job_listing_page';
  }
  const isGenericContainer = !extractionSource || extractionSource === 'main' || extractionSource === 'article';
  const isRootCareerLanding = /^\/(?:careers?|jobs|openings|opportunities|positions)\/?$/i.test(parsedPath);
  const looksLikeCareerOverview =
    /\bfeatured\s+positions\b|\bopen\s+positions\b|\bexplore\s+your\s+future\b/i.test(`${jobTitle}\n${jobDescription.slice(0, 600)}`);
  if (!hasJsonLdJobPosting && isGenericContainer && (isRootCareerLanding || looksLikeCareerOverview)) {
    return 'career_page';
  }
  if (jobDescription.length >= 160) {
    return 'job_detail';
  }
  if (/\b(?:careers|jobs|openings|positions|opportunities)\b/i.test(`${url} ${lowerTitle}`)) {
    return 'career_page';
  }
  return 'general_page';
}

function extractWorkMode(text = '') {
  const hay = String(text || '');
  if (/\b(?:remote|work\s*from\s*home|wfh)\b/i.test(hay)) return 'Remote';
  if (/\bhybrid\b/i.test(hay)) return 'Hybrid';
  if (/\b(?:on[\s-]*site|in[\s-]*office|work\s*from\s*office|wfo)\b/i.test(hay)) return 'On-site';
  return '';
}

function extractExperienceRequirement(text = '') {
  const hay = String(text || '');
  const range = hay.match(/\b(\d+\s*[-–to]+\s*\d+\s*\+?\s*(?:years?|yrs?))\b/i);
  if (range) return range[1].replace(/\s+/g, ' ').trim();
  const minYrs = hay.match(/\b(\d+\s*\+\s*(?:years?|yrs?))\b/i);
  if (minYrs) return minYrs[1].trim();
  if (/\bfreshers?\b|\b0\s*[-–]\s*1\s*year|\bno\s+prior\s+experience\b/i.test(hay)) return 'Fresher';
  return '';
}

function extractCountryHint(location = '', url = '') {
  const probe = `${location || ''} ${url || ''}`;
  if (/\bindia\b|bengaluru|bangalore|mumbai|delhi|pune|hyderabad|chennai|noida|gurgaon|\.in\b/i.test(probe)) return 'India';
  if (/\bunited\s*states\b|\busa\b|san\s*francisco|new\s*york|austin|seattle/i.test(probe)) return 'United States';
  if (/\bunited\s*kingdom\b|\buk\b|london/i.test(probe)) return 'United Kingdom';
  if (/\bcanada\b|toronto|vancouver/i.test(probe)) return 'Canada';
  if (/\bremote\b/i.test(location || '')) return 'Remote';
  return '';
}

const APPLY_BTN_REGEX =
  /^(?:quick\s*apply|easy\s*apply|apply\s*(?:now|for\s+this\s+job|on\s+company\s+site|online|here)?|register\s*(?:now)?)$/i;

export function findPortalApplyControl(doc = globalThis.document) {
  if (!doc?.querySelectorAll) return null;
  const nodes = Array.from(doc.querySelectorAll('a, button, [role="button"]'));
  for (const el of nodes) {
    if (!isNodeVisible(el)) continue;
    const text = cleanPlainText(el.getAttribute?.('aria-label') || el.textContent || '', 80);
    if (!text) continue;
    if (/\b(?:submit|save|cancel|delete|remove|share|bookmark)\b/i.test(text)) continue;
    if (APPLY_BTN_REGEX.test(text)) {
      return { el, label: text };
    }
  }
  return null;
}

export function extractJobDetailsFromDocument({
  doc = globalThis.document,
  url = '',
} = {}) {
  if (!doc || typeof doc.querySelectorAll !== 'function') {
    return {
      ok: false,
      error: 'Unable to inspect this webpage.',
      pageKind: 'unsupported_page',
      jobTitle: '',
      companyName: '',
      companyWebsite: '',
      location: '',
      workMode: '',
      country: '',
      experienceRequirement: '',
      applyButtonLabel: '',
      employmentType: '',
      jobDescription: '',
      sourceUrl: '',
      extractionSource: null,
    };
  }

  const ld = extractFromJsonLd(doc);
  let jobDescription = ld.jobDescription;
  let extractionSource = ld.source;

  if (jobDescription.length < 120) {
    const domResult = extractDescriptionFromDom(doc);
    if (domResult.text.length > jobDescription.length) {
      jobDescription = domResult.text;
      extractionSource = domResult.source;
    }
  }

  let jobTitle = ld.jobTitle;
  if (!jobTitle) {
    try {
      const h1 = doc.querySelector?.('h1');
      if (h1 && isNodeVisible(h1)) {
        jobTitle = cleanPlainText(h1.textContent || '', 180);
      }
    } catch {
      jobTitle = '';
    }
  }
  if (!jobTitle) {
    jobTitle = readMetaContent(doc, 'meta[property="og:title"]');
  }

  let companyName = ld.companyName;
  if (!companyName) {
    companyName = readMetaContent(doc, 'meta[property="og:site_name"]');
  }

  const safeSourceUrl = sanitizeHttpUrl(url);
  const hasJsonLdJobPosting = ld.source === 'json_ld';
  const pageKind = classifyPageKind({
    doc,
    url,
    jobTitle,
    jobDescription,
    hasJsonLdJobPosting,
    extractionSource,
  });
  const isNonDetailListing = pageKind === 'job_listing_page';
  const effectiveDescription = isNonDetailListing ? '' : jobDescription;
  const applyHit = isNonDetailListing ? null : findPortalApplyControl(doc);
  const combinedHint = `${jobTitle}\n${ld.location}\n${effectiveDescription.slice(0, 2500)}`;

  return {
    ok: true,
    pageKind,
    jobTitle,
    companyName: isNonDetailListing ? '' : companyName,
    companyWebsite: isNonDetailListing ? '' : ld.companyWebsite,
    location: isNonDetailListing ? '' : ld.location,
    workMode: isNonDetailListing ? '' : extractWorkMode(combinedHint),
    country: isNonDetailListing ? '' : extractCountryHint(ld.location || effectiveDescription.slice(0, 1200), url),
    experienceRequirement: isNonDetailListing ? '' : extractExperienceRequirement(combinedHint),
    applyButtonLabel: applyHit?.label || '',
    employmentType: isNonDetailListing ? '' : ld.employmentType,
    jobDescription: effectiveDescription,
    sourceUrl: safeSourceUrl,
    extractionSource: isNonDetailListing ? null : extractionSource,
  };
}

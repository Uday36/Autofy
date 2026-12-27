const MAX_EXTRACTED_JD_LENGTH = 20000;

const JD_CONTAINER_SELECTORS = [
  '[data-automation-id="jobPostingDescription"]',
  '[data-ui="job-description"]',
  '[data-qa="job-description"]',
  '[data-testid*="job-description"]',
  '[data-testid*="jobDescription"]',
  '#job-description',
  '#jobDescriptionText',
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
export function classifyPageKind({ doc, url = '', jobTitle = '', jobDescription = '' } = {}) {
  if (url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return 'unsupported_page';
      }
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
  if (jobDescription.length >= 160) {
    return 'job_detail';
  }
  if (/\b(?:careers|jobs|openings|positions|opportunities)\b/i.test(`${url} ${lowerTitle}`)) {
    return 'career_page';
  }
  return 'general_page';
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
  const pageKind = classifyPageKind({ doc, url, jobTitle, jobDescription });

  return {
    ok: true,
    pageKind,
    jobTitle,
    companyName,
    companyWebsite: ld.companyWebsite,
    location: ld.location,
    employmentType: ld.employmentType,
    jobDescription,
    sourceUrl: safeSourceUrl,
    extractionSource,
  };
}

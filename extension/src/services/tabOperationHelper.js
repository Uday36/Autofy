/**
 * Shared helpers for:
 * 1. Recovering from transient Chrome MV3 tab-operation errors ("Tabs cannot be edited right now").
 * 2. Filtering out non-job utility/help/guidance/article/search pages so Auto Apply never creates bogus tasks.
 * 3. Canonical job deduplication across URLs, portals, and repeated runs.
 */

const TRANSIENT_TAB_ERROR_RE =
  /tabs\s+cannot\s+be\s+edited\s+right\s+now|user\s+may\s+be\s+dragging\s+a\s+tab|no\s+current\s+window|tab\s+strip\s+is\s+locked/i;

const NON_JOB_PATH_RE =
  /\/(?:help|support|faq|faqs|career-?guide|career-?guidance|career-?advice|salary-?guide|salaries|blog|blogs|articles?|news|events?|about(?:-us)?|contact(?:-us)?|privacy(?:-policy)?|terms(?:-of-use|-and-conditions)?|cookies?|login|signin|sign-in|signup|sign-up|register|auth|account|settings|preferences|pricing|plans|for-employers|employers|recruiters|company-reviews|reviews)\b/i;

const NON_JOB_TITLE_RE =
  /^(?:career\s+guid(?:e|ance)|career\s+advice|salary\s+guide|indeed\s+help|help\s+cent(?:er|re)|support|how\s+to\s+(?:write|build|prepare|apply)|resume\s+tips?|interview\s+tips?|blog|articles?|jobs?|careers?|openings?|apply|view\s+all|see\s+all|back|home|next|previous|login|sign\s*in|sign\s*up|register|forgot\s+password|privacy\s+policy|terms\s+(?:and|&)\s+conditions|contact\s+us|about\s+us|cookie\s+policy|employer\s+dashboard|post\s+a\s+job)$/i;

const SEARCH_LISTING_WITHOUT_JOB_ID_RE =
  /\/(?:jobs\/search|jobs\?|search\b|internships\/keywords-)|[?&](?:q|query|k|keywords|searchTerm)=/i;

const SPECIFIC_JOB_ID_PARAM_NAMES = ['jk', 'currentJobId', 'jobId', 'job_id', 'gh_jid', 'reqId', 'id'];

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isTransientTabEditError(err) {
  const msg = String(err?.message || err || '');
  return TRANSIENT_TAB_ERROR_RE.test(msg);
}

/**
 * Retries a Chrome tab mutation ONLY on transient tab-strip lock errors
 * ("Tabs cannot be edited right now (user may be dragging a tab).").
 */
export async function withTabRetry(
  fn,
  { maxAttempts = 5, baseDelayMs = 250, sleepFn = defaultSleep } = {}
) {
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (!isTransientTabEditError(err) || attempt === maxAttempts) {
        throw err;
      }
      await sleepFn(baseDelayMs * attempt);
    }
  }
  throw lastError;
}

export async function safeTabsCreate(chromeApi, createProps, retryOpts) {
  if (!chromeApi?.tabs?.create) {
    throw new Error('Browser tab creation is unavailable.');
  }
  return withTabRetry(() => chromeApi.tabs.create(createProps), retryOpts);
}

export async function safeTabsUpdate(chromeApi, tabId, updateProps, retryOpts) {
  if (!chromeApi?.tabs?.update) {
    throw new Error('Browser tab updates are unavailable.');
  }
  return withTabRetry(() => chromeApi.tabs.update(tabId, updateProps), retryOpts);
}

/**
 * Returns true when a URL or link title clearly represents a non-job utility,
 * help, guidance, salary-guide, blog, login, or bare search page rather than an actual job.
 */
export function isNonJobUtilityUrlOrTitle({ url = '', title = '', allowSearchListing = false } = {}) {
  const cleanTitle = String(title || '').replace(/\s+/g, ' ').trim();
  if (cleanTitle && NON_JOB_TITLE_RE.test(cleanTitle)) {
    return true;
  }
  if (/\b(?:career\s+guid(?:e|ance)|indeed\s+help|help\s+cent(?:er|re)|salary\s+guide|privacy\s+policy|terms\s+of\s+service|terms\s+and\s+conditions|resume\s+builder)\b/i.test(cleanTitle)) {
    return true;
  }
  if (!url) return false;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return true;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return true;

  const pathname = parsed.pathname.toLowerCase();
  const hasSpecificJobParam = SPECIFIC_JOB_ID_PARAM_NAMES.some((p) => {
    const val = parsed.searchParams.get(p);
    return Boolean(val && String(val).trim().length >= 3);
  });

  if (NON_JOB_PATH_RE.test(pathname) && !/\/apply\b|\/viewjob\b|\/jobs\/view\//i.test(pathname)) {
    return true;
  }

  // Bare homepages ("/" or "/en-in/") are never individual job postings.
  if (pathname === '/' || /^\/[a-z]{2}(?:-[a-z]{2})?\/?$/i.test(pathname)) {
    if (!hasSpecificJobParam) return true;
  }

  // Generic search listing URLs without a selected job ID param are NOT individual jobs.
  if (!allowSearchListing && SEARCH_LISTING_WITHOUT_JOB_ID_RE.test(parsed.pathname + parsed.search) && !hasSpecificJobParam) {
    return true;
  }

  return false;
}

/**
 * Produces a stable canonical job identity across URLs, tracking parameters,
 * trailing slashes, and portal redirects.
 */
export function buildCanonicalJobKey({ url = '', company = '', title = '', location = '' } = {}) {
  const normCompany = String(company || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const normTitle = String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const normLocation = String(location || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  if (url) {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
      const path = parsed.pathname.toLowerCase().replace(/\/+$/, '') || '/';
      const idParts = [];
      for (const param of SPECIFIC_JOB_ID_PARAM_NAMES) {
        const val = parsed.searchParams.get(param);
        if (val) idParts.push(`${param}=${String(val).trim().toLowerCase()}`);
      }
      if (idParts.length > 0) {
        return `url:${host}${path}?${idParts.sort().join('&')}`;
      }
      if (path !== '/' && path.length > 2) {
        // Distinguish different roles/titles even if a board redirects to a shared company careers path.
        if (normTitle && /\/(?:careers?|jobs|openings|apply)\/?$/i.test(path)) {
          return `url:${host}${path}::${normCompany}::${normTitle}${normLocation ? `::${normLocation}` : ''}`;
        }
        return `url:${host}${path}`;
      }
    } catch {
      // Fall through to company + title key.
    }
  }

  if (normCompany && normTitle) {
    return `job:${normCompany}::${normTitle}${normLocation ? `::${normLocation}` : ''}`;
  }
  return String(url || `${normCompany}::${normTitle}`).split('#')[0].split('?')[0].trim().toLowerCase();
}

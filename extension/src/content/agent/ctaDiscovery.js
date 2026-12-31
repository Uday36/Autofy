import { collectElementsAcrossRoots } from '../engine/domTraversal.js';
import { cleanSafeText } from '../engine/labelResolver.js';

// Never click final submission, confirmation, withdrawal, or destructive actions.
export const FINAL_SUBMIT_DENYLIST =
  /\b(submit(?:\s+application)?|send\s+application|complete\s+application|finish\s+application|confirm\s*(?:&|and)\s*submit|review\s*(?:&|and)\s*submit|final\s+submit|apply\s+now\s+and\s+submit|place\s+order|delete|withdraw|cancel\s+application|save\s+job|bookmark|share|report\s+job|follow\s+company|dismiss|not\s+interested|skip)\b/i;

// A. Application Start Actions
const CTA_START_PATTERN =
  /^(?:easy\s+apply|quick\s+apply|apply\s+now|apply\s+for\s+this\s+(?:job|role|position)|apply\s+on\s+(?:company|employer)\s+site|apply\s+externally|start\s+(?:my\s+)?application|start\s+applying|apply\s+to\s+this\s+(?:job|role|position)|i['’]?m\s+interested|apply)(?:\b|[\s→>›»↗]|$)/i;

// B. Application Continuation Actions (only clicked inside verified active workflow or verified destination)
const CTA_CONTINUATION_PATTERN =
  /^(?:continue\s+(?:my\s+|your\s+)?application|resume\s+application|proceed(?:\s+to\s+(?:application|apply|next))?|next(?:\s+step)?|continue)(?:\b|[\s→>›»↗]|$)/i;

// C. Application Review Actions (navigates to review stage only — never submits)
const CTA_REVIEW_PATTERN =
  /^(?:review\s+(?:my\s+|your\s+)?application|review\s+details|view\s+(?:my\s+)?application)(?:\b|[\s→>›»↗]|$)/i;

// Listing navigation actions inside job cards
const VIEW_JOB_ACTION_PATTERN =
  /\b(?:view\s+job|view\s+details|see\s+details|read\s+more|learn\s+more|job\s+details|open\s+job)\b/i;

// Known external ATS hosts for destination verification
const EXTERNAL_ATS_HOST_RE =
  /(?:greenhouse\.io|lever\.co|myworkdayjobs\.com|myworkday\.com|ashbyhq\.com|smartrecruiters\.com|workable\.com|icims\.com|taleo\.net|successfactors\.com|bamboohr\.com|breezy\.hr|recruitee\.com|jobvite\.com|zohorecruit\.|keka\.com|darwinbox\.|docs\.google\.com\/forms|forms\.gle)/i;

const APPLY_HREF_RE = /\/(?:apply|application|register|candidate|jobs?\/[^/]+\/apply|viewform)\b|[?&](?:apply|application)=/i;

// Containers whose prose or promotional links must NEVER be clicked as CTAs or job cards.
const EXCLUDED_CONTENT_SELECTOR = [
  '[data-ad]',
  '[data-ads]',
  '[data-sponsored="true"]',
  '.ad-banner',
  '.advertisement',
  '.sponsored',
  '.promoted-ad',
  '.cookie-banner',
  '[id*="cookie"]',
  '.jobs-description__content',
  '.jobs-description-content__text',
  '[data-automation-id="jobPostingDescription"]',
  '#jobDescriptionText',
  '[data-qa="job-description"]',
  '.job-description',
].join(', ');

const JOB_CARD_SELECTORS = [
  '[data-job-id]',
  '[data-jk]',
  '[data-occludable-job-id]',
  'li.scaffold-layout__list-item',
  '.job-card-container',
  '.job-card-list',
  'article[class*="job"]',
  'li[class*="job"]',
  'div[class*="job-card"]',
  'div[class*="jobCard"]',
  'div[class*="jobTuple"]',
  'div[class*="srp-jobtuple"]',
  'div[class*="job-listing"]',
  'div[class*="job_seen_beacon"]',
  'div[class*="opportunity-card"]',
  'div[class*="internship_meta"]',
  '.individual_internship',
  'a[class*="job-card"]',
];

const JOB_DETAIL_URL_RE =
  /\/(?:job-listings-|jobs\/view\/\d+|viewjob|job\/[a-z0-9-]+|career\/apply|enablers-registration-form|apply\b|viewform\b)/i;

const LISTING_URL_RE =
  /\/(?:jobs\/search|jobs\?|search\b|internships\b|openings\b|feed\/?$|opportunities\b)|(?:^|[/-])(?:jobs|internships)-in-[a-z0-9-]+|[?&](?:q|query|k|keywords|searchTerm)=/i;

const JOB_UNAVAILABLE_PATTERNS = [
  /\bno\s+longer\s+accepting\s+applications\b/i,
  /\bthis\s+(?:job|position|role|posting|opening|vacancy)\s+(?:has\s+expired|is\s+closed|is\s+no\s+longer\s+available|has\s+been\s+removed|has\s+been\s+filled)\b/i,
  /\bjob\s+(?:expired|closed|not\s+found|unavailable|removed)\b/i,
  /\b(?:posting|listing|vacancy)\s+(?:has\s+)?expired\b/i,
  /\bsorry,?\s+(?:this\s+job|the\s+job|we\s+couldn['’]?t\s+find\s+that\s+page)\b/i,
  /\bapplications?\s+(?:are|is)\s+(?:now\s+)?closed\b/i,
  /\bposition\s+(?:has\s+been\s+)?filled\b/i,
];

const OTP_PROMPT_PATTERN =
  /\b(enter\s+(?:the\s+)?(?:otp|one[- ]time\s+password|verification\s+code|6[- ]digit\s+code)|two[- ]factor|2fa|we\s+sent\s+a\s+code|verify\s+your\s+(?:email|phone|identity)\s+code|sms\s+code)\b/i;

const LOADING_TEXT_PATTERN =
  /^(?:loading|please\s+wait|fetching\s+job|preparing\s+application|redirecting)\b/i;

export const CTA_CLASSES = Object.freeze({
  START: 'application_start',
  CONTINUATION: 'application_continuation',
  REVIEW: 'application_review',
});

export const DISCOVERY_STRATEGIES = Object.freeze([
  'job_details_container',
  'header_sticky_actions',
  'job_card_actions',
  'accessible_buttons_links',
  'application_destinations',
  'scrolled_region_scan',
  'dynamic_modal_drawer',
  'external_application_links',
  'comprehensive_full_scan',
]);

function safeQueryAll(doc, selector) {
  if (!doc) return [];
  const entries = collectElementsAcrossRoots(doc, selector);
  const seen = new Set();
  const list = [];
  for (const entry of entries) {
    const el = entry?.el || entry;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    list.push(el);
  }
  return list;
}

export function isElementVisibleAndEnabled(el, win) {
  if (!el) return false;
  if (el.hidden || el.getAttribute?.('aria-hidden') === 'true') return false;
  if (el.disabled || el.getAttribute?.('aria-disabled') === 'true') return false;
  if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return false;

  if (win && typeof win.getComputedStyle === 'function') {
    try {
      const style = win.getComputedStyle(el);
      if (style?.display === 'none' || style?.visibility === 'hidden') return false;
      if (style?.pointerEvents === 'none') return false;
      if (style?.opacity === '0') return false;
    } catch {
      // Ignore detached nodes.
    }
  }

  let parent = el.parentElement;
  let depth = 0;
  while (parent && depth < 14) {
    if (parent.hidden || parent.getAttribute?.('aria-hidden') === 'true') return false;
    if (parent.style?.display === 'none' || parent.style?.visibility === 'hidden') return false;
    parent = parent.parentElement;
    depth += 1;
  }
  return true;
}

function isInsideExcludedContainer(el) {
  if (!el?.closest) return false;
  try {
    return Boolean(el.closest(EXCLUDED_CONTENT_SELECTOR));
  } catch {
    return false;
  }
}

function isInsideJobDescription(el) {
  if (!el?.closest) return false;
  try {
    return Boolean(
      el.closest(
        '.jobs-description__content, .jobs-description-content__text, [data-automation-id="jobPostingDescription"], #jobDescriptionText, [data-qa="job-description"], .job-description'
      )
    );
  } catch {
    return false;
  }
}

function isInsideAdvertisement(el) {
  if (!el?.closest) return false;
  try {
    return Boolean(
      el.closest('[data-ad], [data-ads], [data-sponsored="true"], .ad-banner, .advertisement, .sponsored, .promoted-ad')
    );
  } catch {
    return false;
  }
}

export function getAccessibleName(el, doc = globalThis.document) {
  if (!el) return '';
  const ariaLabel = el.getAttribute?.('aria-label');
  if (ariaLabel && String(ariaLabel).trim()) {
    return cleanSafeText(ariaLabel, 100);
  }
  const labelledBy = el.getAttribute?.('aria-labelledby');
  if (labelledBy && doc?.getElementById) {
    const parts = String(labelledBy)
      .split(/\s+/)
      .map((id) => doc.getElementById(id)?.textContent || '')
      .filter(Boolean);
    if (parts.length > 0) {
      return cleanSafeText(parts.join(' '), 100);
    }
  }
  const tag = String(el.tagName || '').toLowerCase();
  if (tag === 'input') {
    return cleanSafeText(el.value || el.getAttribute?.('title') || '', 100);
  }
  const text = cleanSafeText(el.innerText || el.textContent || '', 100);
  if (text) return text;
  return cleanSafeText(el.getAttribute?.('title') || el.value || '', 100);
}

function resolveHttpHref(el, baseUrl = '') {
  if (!el) return '';
  const tag = String(el.tagName || '').toLowerCase();
  if (tag !== 'a') return '';
  const raw = el.getAttribute?.('href') || '';
  if (!raw || /^(?:javascript:|mailto:|tel:|#)/i.test(raw.trim())) return '';
  try {
    const resolved = new URL(raw.trim(), baseUrl || undefined);
    if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
      return resolved.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function isExternalUrl(targetUrl, currentUrl) {
  if (!targetUrl || !currentUrl) return false;
  try {
    return new URL(targetUrl).origin !== new URL(currentUrl).origin;
  } catch {
    return false;
  }
}

export function classifyCtaLabel(label = '') {
  const clean = cleanSafeText(label, 90);
  if (!clean || clean.length < 2 || clean.length > 60) return null;
  if (FINAL_SUBMIT_DENYLIST.test(clean)) return null;
  if (CTA_START_PATTERN.test(clean)) return CTA_CLASSES.START;
  if (CTA_REVIEW_PATTERN.test(clean)) return CTA_CLASSES.REVIEW;
  if (CTA_CONTINUATION_PATTERN.test(clean)) return CTA_CLASSES.CONTINUATION;
  return null;
}

export function buildActionSignature({ url = '', ctaClass = '', label = '', href = '' } = {}) {
  const cleanUrl = String(url || '').split('#')[0].slice(0, 300);
  const cleanLabel = String(label || '').trim().toLowerCase().slice(0, 80);
  const cleanHref = String(href || '').split('#')[0].slice(0, 300);
  return `${cleanUrl}|${ctaClass}|${cleanLabel}|${cleanHref}`;
}

function normalizeMatchText(raw = '') {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenOverlapRatio(needle = '', haystack = '') {
  const nTokens = normalizeMatchText(needle).split(' ').filter((w) => w.length >= 2);
  if (nTokens.length === 0) return 0;
  const hSet = new Set(normalizeMatchText(haystack).split(' ').filter((w) => w.length >= 2));
  let hits = 0;
  for (const t of nTokens) {
    if (hSet.has(t)) hits += 1;
  }
  return hits / nTokens.length;
}

function getContainerText(el, maxDepth = 4) {
  let node = el;
  for (let i = 0; i < maxDepth && node; i += 1) {
    if (node.tagName && /^(?:ARTICLE|LI|SECTION|MAIN|FORM|DIALOG)$/i.test(node.tagName)) {
      return cleanSafeText(node.textContent || '', 600);
    }
    if (node.getAttribute?.('role') === 'dialog' || node.getAttribute?.('data-job-id') || node.getAttribute?.('data-jk')) {
      return cleanSafeText(node.textContent || '', 600);
    }
    node = node.parentElement;
  }
  return cleanSafeText(el?.parentElement?.textContent || '', 300);
}

/**
 * Distinguishes OTP / 2FA verification challenges from password logins.
 */
export function detectOtpChallengeOnPage(doc = globalThis.document, win = globalThis.window) {
  const otpInputs = safeQueryAll(
    doc,
    'input[autocomplete="one-time-code"], input[name*="otp" i], input[id*="otp" i], input[aria-label*="otp" i], input[placeholder*="verification code" i], input[placeholder*="enter otp" i]'
  ).filter((el) => isElementVisibleAndEnabled(el, win));

  if (otpInputs.length > 0) {
    return {
      otpRequired: true,
      reason: 'OTP or verification code required. Enter the code on the page — Autofy will resume automatically.',
    };
  }

  const headings = safeQueryAll(doc, 'h1, h2, h3, [role="heading"]')
    .filter((el) => isElementVisibleAndEnabled(el, win))
    .map((el) => cleanSafeText(el.textContent || '', 120))
    .join(' ');
  if (OTP_PROMPT_PATTERN.test(headings)) {
    return {
      otpRequired: true,
      reason: 'OTP or two-factor verification required. Complete verification on the page — Autofy will resume automatically.',
    };
  }

  return { otpRequired: false, reason: '' };
}

/**
 * Detects genuine expired, closed, filled, or removed job postings so the
 * agent stops retrying immediately instead of looping forever.
 */
export function detectJobUnavailableOnPage(doc = globalThis.document, win = globalThis.window) {
  const headings = safeQueryAll(doc, 'h1, h2, h3, [role="heading"], [role="alert"], [role="status"], .expired-banner, [class*="closed"], [class*="expired"]')
    .filter((el) => isElementVisibleAndEnabled(el, win))
    .map((el) => cleanSafeText(el.textContent || '', 200));

  for (const text of headings) {
    for (const re of JOB_UNAVAILABLE_PATTERNS) {
      if (re.test(text)) {
        return { unavailable: true, reason: text.slice(0, 180) };
      }
    }
  }

  const bodySample = cleanSafeText(doc?.body?.textContent || '', 1600);
  if (bodySample.length < 1200) {
    for (const re of JOB_UNAVAILABLE_PATTERNS) {
      const m = bodySample.match(re);
      if (m?.[0]) {
        return { unavailable: true, reason: m[0] };
      }
    }
  }

  return { unavailable: false, reason: '' };
}

/**
 * Detects temporary page-loading states (skeletons, aria-busy, spinners).
 */
export function detectLoadingStateOnPage(doc = globalThis.document, win = globalThis.window) {
  const busyNodes = safeQueryAll(doc, '[aria-busy="true"], [role="progressbar"], .spinner, .skeleton, [class*="loading-spinner"], [class*="shimmer"]')
    .filter((el) => isElementVisibleAndEnabled(el, win));
  if (busyNodes.length > 0) {
    return { loading: true, reason: 'Page is still loading content...' };
  }
  const headings = safeQueryAll(doc, 'h1, h2, [role="status"]')
    .filter((el) => isElementVisibleAndEnabled(el, win))
    .slice(0, 4)
    .map((el) => cleanSafeText(el.textContent || '', 80));
  if (headings.some((h) => LOADING_TEXT_PATTERN.test(h))) {
    return { loading: true, reason: 'Waiting for page content to finish loading...' };
  }
  return { loading: false, reason: '' };
}

/**
 * Detects visible modals, dialogs, or slide-over side panels (e.g., Quick Apply / Easy Apply modal).
 */
export function detectOpenModalOrDrawer(doc = globalThis.document, win = globalThis.window) {
  const nodes = safeQueryAll(
    doc,
    '[role="dialog"], [aria-modal="true"], dialog[open], [class*="apply-modal"], [class*="easy-apply"], [class*="artdeco-modal"], [class*="drawer-open"]'
  ).filter((el) => isElementVisibleAndEnabled(el, win));
  if (nodes.length === 0) return { hasOpenModal: false, modalEl: null, fieldCount: 0 };

  let best = nodes[0];
  let bestFieldCount = 0;
  for (const node of nodes) {
    const fc = (node.querySelectorAll?.('input, select, textarea') || []).length;
    if (fc >= bestFieldCount) {
      bestFieldCount = fc;
      best = node;
    }
  }
  return { hasOpenModal: true, modalEl: best, fieldCount: bestFieldCount };
}

/**
 * Determines whether the current page is a job search / listing page
 * (multiple job cards, search URL, or pagination markers).
 */
export function isListingPageForAgent({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
} = {}) {
  const rawUrl = String(url || '');
  const titleText = cleanSafeText(doc?.title || '', 160);

  // If an active application form modal is open, treat it as form flow, not listing.
  const modal = detectOpenModalOrDrawer(doc, win);
  if (modal.hasOpenModal && modal.fieldCount >= 2) return false;

  if (JOB_DETAIL_URL_RE.test(rawUrl)) return false;

  const cards = discoverJobCardsOnPage({ doc, win, url });
  if (LISTING_URL_RE.test(rawUrl) && cards.length >= 1) return true;
  if (cards.length >= 3) return true;
  if (/\b(?:jobs?|internships?|openings?|vacancies)\s+in\s+[a-z\s]{2,}$/i.test(titleText) && cards.length >= 1) {
    return true;
  }

  return false;
}

function extractListingId(card, href = '') {
  const attrId =
    card?.getAttribute?.('data-job-id') ||
    card?.getAttribute?.('data-jk') ||
    card?.getAttribute?.('data-occludable-job-id') ||
    card?.getAttribute?.('data-id') ||
    '';
  if (attrId) return cleanSafeText(attrId, 80);
  if (href) {
    const m = /\/(?:view|job-listings-|job\/)[^/]*?(\d{5,})\b|[?&](?:jk|jobId|currentJobId)=([a-zA-Z0-9_-]+)/i.exec(href);
    if (m) return (m[1] || m[2] || '').slice(0, 80);
  }
  return '';
}

function extractCardMetadata(card, baseUrl = '') {
  if (!card) return null;
  if (isInsideAdvertisement(card)) return null;

  const cardText = cleanSafeText(card.textContent || '', 900);
  if (!cardText || cardText.length < 10) return null;
  if (/^\s*(?:sponsored|promoted|advertisement|ad)\b/i.test(cardText) && !card.getAttribute?.('data-job-id')) {
    return null;
  }

  const titleEl =
    card.querySelector?.('h2 a, h3 a, h2, h3, [class*="title"] a, [class*="jobTitle"], [data-testid*="title"], a[href*="/jobs/view/"], a[href*="/job-listings-"], a[href*="viewjob"]') ||
    card.querySelector?.('a[href]');

  const detailActionEl = Array.from(
    card.querySelectorAll?.('a[href], button, [role="button"]') || []
  ).find((el) => VIEW_JOB_ACTION_PATTERN.test(getAccessibleName(el)));

  const linkEl =
    (titleEl && String(titleEl.tagName || '').toLowerCase() === 'a' ? titleEl : null) ||
    detailActionEl ||
    (String(card.tagName || '').toLowerCase() === 'a' ? card : null) ||
    card.querySelector?.('a[href]');

  const title = cleanSafeText(
    (titleEl ? getAccessibleName(titleEl) || titleEl.textContent : '') || '',
    160
  );
  if (!title || title.length < 3) return null;

  const companyEl = card.querySelector?.(
    '[class*="company"], [class*="comp-name"], [data-testid*="company"], [class*="employer"], [class*="subtitle"]'
  );
  const locationEl = card.querySelector?.(
    '[class*="location"], [data-testid*="location"], [class*="loc"], [class*="place"]'
  );
  const expEl = card.querySelector?.(
    '[class*="exp"], [class*="experience"], [data-testid*="experience"]'
  );
  const descEl = card.querySelector?.(
    '[class*="desc"], [class*="snippet"], p'
  );

  let href = resolveHttpHref(linkEl, baseUrl);
  const listingId = extractListingId(card, href);
  // LinkedIn split-pane search cards sometimes omit direct /jobs/view/<id> hrefs
  // or point back to the search URL; synthesize the canonical job detail URL safely.
  if (listingId && (!href || /linkedin\.com\/jobs\/search/i.test(href)) && /linkedin\.com/i.test(baseUrl)) {
    const cleanId = String(listingId).replace(/\D+/g, '');
    if (cleanId.length >= 6) {
      href = `https://www.linkedin.com/jobs/view/${cleanId}/`;
    }
  }
  const company = cleanSafeText(
    companyEl?.textContent ||
      card.querySelector?.('.artdeco-entity-lockup__subtitle, .job-card-container__primary-description')?.textContent ||
      '',
    120
  );
  const location = cleanSafeText(
    locationEl?.textContent ||
      card.querySelector?.('.artdeco-entity-lockup__caption, .job-card-container__metadata-item')?.textContent ||
      '',
    120
  );
  const experienceRequirement = cleanSafeText(expEl?.textContent || '', 80);
  const descriptionExcerpt = cleanSafeText(descEl?.textContent || '', 300);

  return {
    title,
    company,
    location,
    experienceRequirement,
    url: href,
    listingId,
    descriptionExcerpt,
    cardEl: card,
    clickEl: titleEl || detailActionEl || linkEl || card,
    clickLabel: cleanSafeText(getAccessibleName(titleEl || detailActionEl || linkEl || card), 80),
  };
}

/**
 * Discovers real, non-ad job cards on a job search / listing page.
 */
export function discoverJobCardsOnPage({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
} = {}) {
  const seenCards = new Set();
  const seenKeys = new Set();
  const results = [];

  for (const selector of JOB_CARD_SELECTORS) {
    const nodes = safeQueryAll(doc, selector);
    for (const node of nodes) {
      if (seenCards.has(node)) continue;
      if (!isElementVisibleAndEnabled(node, win)) continue;
      if (isInsideAdvertisement(node) || isInsideJobDescription(node)) continue;
      seenCards.add(node);

      const meta = extractCardMetadata(node, url);
      if (!meta) continue;
      const dedupeKey = `${meta.listingId || meta.url || ''}::${normalizeMatchText(meta.title)}::${normalizeMatchText(meta.company)}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      results.push(meta);
      if (results.length >= 40) return results;
    }
  }

  // Fallback: detect repeated job links (e.g. generic custom job boards with no card classes)
  if (results.length === 0) {
    const jobLinks = safeQueryAll(
      doc,
      'a[href*="/jobs/view/"], a[href*="/job-listings-"], a[href*="/job/"], a[href*="viewjob"], a[href*="/careers/"]'
    );
    for (const a of jobLinks) {
      if (!isElementVisibleAndEnabled(a, win)) continue;
      if (isInsideAdvertisement(a) || isInsideJobDescription(a)) continue;
      const title = cleanSafeText(getAccessibleName(a) || a.textContent || '', 160);
      const href = resolveHttpHref(a, url);
      if (!title || title.length < 4 || !href) continue;
      if (/^(?:home|jobs|careers|sign\s*in|log\s*in|about|contact|privacy|terms)$/i.test(title)) continue;
      const dedupeKey = `${href}::${normalizeMatchText(title)}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      results.push({
        title,
        company: '',
        location: '',
        experienceRequirement: '',
        url: href,
        listingId: extractListingId(a, href),
        descriptionExcerpt: '',
        cardEl: a.parentElement || a,
        clickEl: a,
        clickLabel: title,
      });
      if (results.length >= 40) break;
    }
  }

  return results;
}

/**
 * Matches the intended job against discovered listing cards deterministically.
 * Never picks a random listing if identity cannot be established reliably.
 */
export function matchAndSelectJobCard(cards = [], targetJob = {}) {
  if (!Array.isArray(cards) || cards.length === 0) {
    return { card: null, score: 0, ambiguous: false, candidates: [], reason: 'no_cards' };
  }

  const targetTitle = String(targetJob.title || targetJob.jobTitle || '').trim();
  const targetCompany = String(targetJob.company || targetJob.companyName || '').trim();
  const targetLocation = String(targetJob.location || '').trim();
  const targetUrl = String(targetJob.url || '').split('#')[0].trim().toLowerCase();
  const targetId = String(targetJob.listingId || targetJob.externalId || targetJob.id || '').trim();

  const hasTargetIdentity = Boolean(targetTitle || targetCompany || targetUrl || targetId);
  if (!hasTargetIdentity) {
    // Only safe when a caller explicitly wants to browse with no pre-selected job
    return {
      card: null,
      score: 0,
      ambiguous: cards.length > 1,
      candidates: cards.slice(0, 8),
      reason: 'missing_target_identity',
    };
  }

  const scored = cards.map((card) => {
    let score = 0;
    const reasons = [];

    if (targetId && card.listingId && card.listingId === targetId) {
      score += 100;
      reasons.push('exact_id');
    }
    if (targetUrl && card.url) {
      const cardUrl = card.url.split('#')[0].trim().toLowerCase();
      if (cardUrl === targetUrl) {
        score += 95;
        reasons.push('exact_url');
      }
    }
    if (targetTitle) {
      const normTarget = normalizeMatchText(targetTitle);
      const normCard = normalizeMatchText(card.title);
      if (normTarget && normCard === normTarget) {
        score += 60;
        reasons.push('exact_title');
      } else {
        const overlap = tokenOverlapRatio(targetTitle, card.title);
        if (overlap >= 0.75) {
          score += Math.round(45 * overlap);
          reasons.push('strong_title');
        } else if (overlap >= 0.5) {
          score += Math.round(25 * overlap);
          reasons.push('partial_title');
        }
      }
    }
    if (targetCompany && card.company) {
      const normT = normalizeMatchText(targetCompany);
      const normC = normalizeMatchText(card.company);
      if (normT && normC && (normC === normT || normC.includes(normT) || normT.includes(normC))) {
        score += 35;
        reasons.push('company_match');
      }
    }
    if (targetLocation && card.location) {
      if (tokenOverlapRatio(targetLocation, card.location) >= 0.5) {
        score += 10;
        reasons.push('location_match');
      }
    }

    return { card, score, reasons };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  const second = scored[1];

  // Require reliable evidence (at least strong title/company/url/id score)
  if (!top || top.score < 35) {
    return {
      card: null,
      score: top?.score || 0,
      ambiguous: false,
      candidates: scored.slice(0, 6).map((s) => s.card),
      reason: 'no_reliable_match',
    };
  }

  // Flag genuine ambiguity when top 2 cards are very close and lack exact id/url
  const hasExactIdentity = top.reasons.includes('exact_id') || top.reasons.includes('exact_url');
  const isAmbiguous =
    !hasExactIdentity &&
    Boolean(second) &&
    second.score >= 35 &&
    top.score - second.score <= 8;

  return {
    card: isAmbiguous ? null : top.card,
    score: top.score,
    ambiguous: isAmbiguous,
    candidates: scored.slice(0, 6).map((s) => s.card),
    reason: isAmbiguous ? 'ambiguous_cards' : top.reasons.join(','),
  };
}

/**
 * Clicks or returns the URL of the verified matching job listing card.
 */
export function openMatchingJobCard({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
  targetJob = {},
  preferredTitle = '',
  preferredListingId = '',
} = {}) {
  const cards = discoverJobCardsOnPage({ doc, win, url });
  if (cards.length === 0) {
    return { ok: false, reason: 'no_job_cards', message: 'No job cards found on this page.' };
  }

  const effectiveTarget = preferredListingId || preferredTitle
    ? {
        ...targetJob,
        ...(preferredListingId ? { listingId: preferredListingId } : {}),
        ...(preferredTitle ? { title: preferredTitle } : {}),
      }
    : targetJob;

  const match = matchAndSelectJobCard(cards, effectiveTarget);
  if (!match.card) {
    return {
      ok: false,
      reason: match.reason,
      ambiguous: match.ambiguous,
      candidates: match.candidates.map((c) => ({
        title: c.title,
        company: c.company,
        location: c.location,
        url: c.url,
        listingId: c.listingId,
      })),
      message: match.ambiguous
        ? 'Multiple similar job listings matched — verifying intended job.'
        : 'Could not reliably match the intended job on this listing page.',
    };
  }

  const target = match.card;
  const clickEl = target.clickEl || target.cardEl;
  try {
    clickEl?.scrollIntoView?.({ behavior: 'auto', block: 'center' });
  } catch {
    // Ignore scroll errors in minimal DOMs.
  }

  const opensNewTab =
    String(clickEl?.tagName || '').toLowerCase() === 'a' &&
    clickEl?.getAttribute?.('target') === '_blank';

  if (target.url && target.url !== url && !opensNewTab) {
    // Prefer clicking if it's an SPA card handler (e.g. LinkedIn / Naukri split pane) when same-origin
    // otherwise navigate directly.
    const sameOrigin = !isExternalUrl(target.url, url);
    if (sameOrigin && typeof clickEl?.click === 'function') {
      clickEl.click();
      return {
        ok: true,
        action: 'clicked_card',
        label: target.clickLabel || target.title,
        targetUrl: target.url,
        opensNewTab: false,
        job: {
          title: target.title,
          company: target.company,
          location: target.location,
          experienceRequirement: target.experienceRequirement,
          url: target.url,
          listingId: target.listingId,
          descriptionExcerpt: target.descriptionExcerpt,
        },
      };
    }
    return {
      ok: true,
      action: 'navigate_url',
      label: target.clickLabel || target.title,
      targetUrl: target.url,
      opensNewTab,
      job: {
        title: target.title,
        company: target.company,
        location: target.location,
        experienceRequirement: target.experienceRequirement,
        url: target.url,
        listingId: target.listingId,
        descriptionExcerpt: target.descriptionExcerpt,
      },
    };
  }

  if (typeof clickEl?.click === 'function') {
    clickEl.click();
    return {
      ok: true,
      action: opensNewTab ? 'clicked_new_tab' : 'clicked_card',
      label: target.clickLabel || target.title,
      targetUrl: target.url || null,
      opensNewTab,
      job: {
        title: target.title,
        company: target.company,
        location: target.location,
        experienceRequirement: target.experienceRequirement,
        url: target.url || url,
        listingId: target.listingId,
        descriptionExcerpt: target.descriptionExcerpt,
      },
    };
  }

  return { ok: false, reason: 'unclickable_card', message: 'Matched job card could not be opened.' };
}

function getElementsForStrategy(doc, win, strategyIndex) {
  const interactiveSelector =
    'button, a[href], [role="button"], input[type="button"], input[type="submit"]';
  const queryWithin = (containerSelector) => {
    const containers = safeQueryAll(doc, containerSelector);
    const out = [];
    const seen = new Set();
    for (const c of containers) {
      if (!isElementVisibleAndEnabled(c, win)) continue;
      for (const el of Array.from(c.querySelectorAll?.(interactiveSelector) || [])) {
        if (!seen.has(el)) {
          seen.add(el);
          out.push(el);
        }
      }
    }
    return out;
  };

  switch (strategyIndex) {
    case 0: // 1. Main job details container
      return queryWithin(
        '.jobs-details, .job-details, [class*="job-detail"], [class*="jobDetail"], main, [role="main"], article'
      );
    case 1: // 2. Page header and sticky action area
      return queryWithin(
        'header, [class*="sticky"], [class*="action-bar"], [class*="top-card"], [class*="apply-box"], [class*="job-header"]'
      );
    case 2: // 3. Job-card action areas
      return queryWithin(JOB_CARD_SELECTORS.join(', '));
    case 3: // 4. Visible buttons & links via accessibility signals
      return safeQueryAll(doc, 'button, [role="button"], a[aria-label], a[title]');
    case 4: // 5. Application-related URL destinations
      return safeQueryAll(doc, 'a[href]');
    case 5: { // 6. Scroll relevant content safely and inspect additional elements
      try {
        const scrollTarget = doc?.querySelector?.('.jobs-details, .job-details, main, [role="main"]');
        if (scrollTarget && typeof scrollTarget.scrollTop === 'number') {
          scrollTarget.scrollTop = Math.min(600, (scrollTarget.scrollTop || 0) + 320);
        } else if (typeof win?.scrollBy === 'function') {
          win.scrollBy(0, 320);
        }
      } catch {
        // Ignore scroll errors in minimal DOMs.
      }
      return safeQueryAll(doc, interactiveSelector);
    }
    case 6: // 7. Dynamically loaded DOM elements (modals, dialogs, drawers, side panels)
      return queryWithin('[role="dialog"], [aria-modal="true"], dialog[open], [class*="modal"], [class*="drawer"], [class*="panel"]');
    case 7: // 8. External application links
      return safeQueryAll(doc, 'a[href]').filter((a) => {
        const href = a.getAttribute?.('href') || '';
        return EXTERNAL_ATS_HOST_RE.test(href) || APPLY_HREF_RE.test(href);
      });
    case 8: // 9. Final comprehensive full-root scan (including shadow DOM)
    default:
      return safeQueryAll(doc, interactiveSelector);
  }
}

/**
 * Multi-signal, multi-strategy universal CTA discovery.
 * Never clicks final submit controls, job-description text, ads, or unrelated links.
 */
export function discoverApplicationCtas({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
  strategyIndex = 8,
  targetJob = null,
  hasApplicationForm = false,
  inActiveWorkflow = false,
  visitedSignatures = [],
} = {}) {
  const safeStrategyIdx = Math.max(0, Math.min(DISCOVERY_STRATEGIES.length - 1, Number(strategyIndex) || 0));
  const strategyName = DISCOVERY_STRATEGIES[safeStrategyIdx];
  const visitedSet = new Set(Array.isArray(visitedSignatures) ? visitedSignatures : []);
  const candidates = [];
  const seenEls = new Set();

  const pool = getElementsForStrategy(doc, win, safeStrategyIdx);

  for (const el of pool) {
    if (seenEls.has(el)) continue;
    seenEls.add(el);
    if (!isElementVisibleAndEnabled(el, win)) continue;
    if (isInsideExcludedContainer(el)) continue;

    const label = getAccessibleName(el, doc);
    const href = resolveHttpHref(el, url);
    let ctaClass = classifyCtaLabel(label);

    // Strategy 4/7/8: also recognize explicit application/ATS URLs with short action labels
    if (!ctaClass && href && (EXTERNAL_ATS_HOST_RE.test(href) || APPLY_HREF_RE.test(href))) {
      if (label && !FINAL_SUBMIT_DENYLIST.test(label) && /\b(apply|application|start|proceed|open)\b/i.test(label)) {
        ctaClass = CTA_CLASSES.START;
      }
    }

    if (!ctaClass) continue;

    // Contextual gating rules:
    // - Never click `application_start` if an application form is already open on the page.
    // - Only consider `application_continuation` (`Next`, `Proceed`, `Continue`) inside an active workflow
    //   OR when the href is a verified application destination.
    if (ctaClass === CTA_CLASSES.START && hasApplicationForm) continue;
    if (
      ctaClass === CTA_CLASSES.CONTINUATION &&
      !inActiveWorkflow &&
      !(href && (APPLY_HREF_RE.test(href) || EXTERNAL_ATS_HOST_RE.test(href)))
    ) {
      continue;
    }

    const sig = buildActionSignature({ url, ctaClass, label, href });
    if (visitedSet.has(sig)) continue;

    let score = 0;
    if (ctaClass === CTA_CLASSES.START) score += 50;
    if (ctaClass === CTA_CLASSES.REVIEW) score += 45;
    if (ctaClass === CTA_CLASSES.CONTINUATION) score += 35;

    if (/^(?:easy\s+apply|quick\s+apply|apply\s+now|apply\s+for\s+this)/i.test(label)) score += 20;
    if (href && (EXTERNAL_ATS_HOST_RE.test(href) || APPLY_HREF_RE.test(href))) score += 15;
    const tag = String(el.tagName || '').toLowerCase();
    if (tag === 'button' || el.getAttribute?.('role') === 'button') score += 8;

    // Confirm job-card / container relevance when a target job is known
    const ctxText = getContainerText(el, 4);
    let jobMatched = false;
    if (targetJob?.title) {
      const titleOverlap = tokenOverlapRatio(targetJob.title, ctxText);
      if (titleOverlap >= 0.6) {
        score += 25;
        jobMatched = true;
      }
    }
    if (targetJob?.company) {
      const companyOverlap = tokenOverlapRatio(targetJob.company, ctxText);
      if (companyOverlap >= 0.6) {
        score += 15;
        jobMatched = true;
      }
    }

    // Prefer CTAs inside the primary details/header/modal area over sidebars
    if (el.closest?.('[role="dialog"], [aria-modal="true"], main, [role="main"], .jobs-details, header')) {
      score += 10;
    }

    const external = isExternalUrl(href, url);
    candidates.push({
      el,
      label,
      ctaClass,
      href,
      isExternal: external,
      opensNewTab: tag === 'a' && el.getAttribute?.('target') === '_blank',
      signature: sig,
      jobMatched,
      score,
      strategyName,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0] || null;
  const second = candidates[1] || null;
  const ambiguous = Boolean(
    best &&
      second &&
      best.ctaClass === second.ctaClass &&
      best.label.toLowerCase() !== second.label.toLowerCase() &&
      best.score - second.score <= 8
  );

  return {
    best,
    candidates: candidates.slice(0, 8),
    ambiguous,
    strategyName,
    strategyIndex: safeStrategyIdx,
    totalFound: candidates.length,
  };
}

/**
 * Clicks a classified CTA safely after verifying context, destination, and duplicate guards.
 */
export function clickDiscoveredCta(
  candidate,
  { currentUrl = '', inActiveWorkflow = false } = {}
) {
  if (!candidate?.el) {
    return { ok: false, reason: 'not_found', message: 'No application CTA found.' };
  }
  if (FINAL_SUBMIT_DENYLIST.test(candidate.label || '')) {
    return {
      ok: false,
      reason: 'final_submit_blocked',
      message: 'Stopped before a final submission control.',
    };
  }
  if (
    candidate.ctaClass === CTA_CLASSES.CONTINUATION &&
    !inActiveWorkflow &&
    !(candidate.href && (APPLY_HREF_RE.test(candidate.href) || EXTERNAL_ATS_HOST_RE.test(candidate.href)))
  ) {
    return {
      ok: false,
      reason: 'outside_workflow',
      message: 'Skipped continuation button outside an active application workflow.',
    };
  }

  try {
    candidate.el.scrollIntoView?.({ behavior: 'auto', block: 'center' });
  } catch {
    // Ignore scroll errors in minimal DOMs.
  }

  const tag = String(candidate.el.tagName || '').toLowerCase();
  const isNewTabLink = tag === 'a' && candidate.el.getAttribute?.('target') === '_blank';
  const targetUrl = candidate.href || '';

  // For direct same-tab href links (including external ATS portals), return navigate_url
  // so the orchestrator can transition cleanly and preserve job context.
  if (targetUrl && targetUrl !== currentUrl && !isNewTabLink) {
    return {
      ok: true,
      action: 'navigate_url',
      label: candidate.label,
      ctaClass: candidate.ctaClass,
      targetUrl,
      isExternal: candidate.isExternal,
      opensNewTab: false,
      signature: candidate.signature,
    };
  }

  if (typeof candidate.el.click === 'function') {
    candidate.el.click();
    return {
      ok: true,
      action: isNewTabLink ? 'clicked_new_tab' : 'clicked',
      label: candidate.label,
      ctaClass: candidate.ctaClass,
      targetUrl: targetUrl || null,
      isExternal: candidate.isExternal,
      opensNewTab: isNewTabLink,
      signature: candidate.signature,
    };
  }

  return { ok: false, reason: 'unclickable', message: 'Application CTA could not be clicked.' };
}

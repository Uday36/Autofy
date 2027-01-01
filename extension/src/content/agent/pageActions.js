import { selectAdapterForUrl } from '../adapters/index.js';
import { collectElementsAcrossRoots } from '../engine/domTraversal.js';
import { cleanSafeText } from '../engine/labelResolver.js';
import {
  findNavigationControl,
  inspectNavigationControls,
} from '../multipage/stepDetector.js';
import {
  CTA_CLASSES,
  DISCOVERY_STRATEGIES,
  FINAL_SUBMIT_DENYLIST as SHARED_SUBMIT_DENYLIST,
  clickDiscoveredCta,
  detectJobUnavailableOnPage,
  detectLoadingStateOnPage,
  detectOpenModalOrDrawer,
  detectOtpChallengeOnPage,
  discoverApplicationCtas,
  discoverJobCardsOnPage,
  isListingPageForAgent,
  openMatchingJobCard,
} from './ctaDiscovery.js';

// Never click any control matching final submission or destructive actions.
const FINAL_SUBMIT_DENYLIST = SHARED_SUBMIT_DENYLIST;

// Entry buttons that open an application form from a job listing page.
const APPLY_ENTRY_PATTERN =
  /^(?:easy\s+apply|apply\s+now|apply\s+for\s+this\s+job|apply\s+on\s+company\s+site|start\s+(?:my\s+)?application|apply\s+to\s+this\s+(?:role|job|position)|i['’]?m\s+interested|apply)(?:\b|[\s→>›»↗]|$)/i;

const LOGIN_PROMPT_PATTERN =
  /\b(sign\s+in\s+to\s+apply|log\s*in\s+to\s+apply|create\s+an?\s+account\s+to\s+apply|sign\s+in\s+to\s+continue|please\s+sign\s+in|log\s*in\s+or\s+(?:register|sign\s*up)|login\s*\/\s*sign\s*up|verify\s+your\s+email|enter\s+(?:your\s+)?(?:mobile|phone)\s+(?:no\.?|number)|sign\s+in\s+with\s+(?:mobile|phone|otp)|continue\s+with\s+(?:mobile|phone|otp)|send\s+otp|get\s+otp|enter\s+(?:the\s+)?otp|two[- ]factor|2fa)\b/i;

const CAPTCHA_SELECTOR = [
  'iframe[src*="recaptcha"]',
  'iframe[src*="hcaptcha"]',
  'iframe[src*="challenges.cloudflare.com"]',
  '.g-recaptcha',
  '.h-captcha',
  '.cf-turnstile',
  '[data-sitekey]',
].join(', ');

function isVisible(el, win) {
  if (!el) return false;
  if (el.hidden || el.getAttribute?.('aria-hidden') === 'true') return false;
  if (el.disabled || el.getAttribute?.('aria-disabled') === 'true') return false;
  if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return false;

  if (win && typeof win.getComputedStyle === 'function') {
    try {
      const style = win.getComputedStyle(el);
      if (style?.display === 'none' || style?.visibility === 'hidden') return false;
      if (style?.pointerEvents === 'none') return false;
    } catch {
      // Ignore detached nodes.
    }
  }

  let parent = el.parentElement;
  let depth = 0;
  while (parent && depth < 12) {
    if (parent.hidden || parent.getAttribute?.('aria-hidden') === 'true') return false;
    if (parent.style?.display === 'none' || parent.style?.visibility === 'hidden') return false;
    parent = parent.parentElement;
    depth += 1;
  }
  return true;
}

function getClickableText(el) {
  if (!el) return '';
  const tag = String(el.tagName || '').toLowerCase();
  const raw =
    tag === 'input'
      ? el.value || el.getAttribute?.('aria-label') || ''
      : el.getAttribute?.('aria-label') || el.textContent || el.value || '';
  return cleanSafeText(raw, 80);
}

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

export function detectCaptchaOnPage(doc = globalThis.document, win = globalThis.window) {
  for (const node of safeQueryAll(doc, CAPTCHA_SELECTOR)) {
    if (isVisible(node, win)) {
      return true;
    }
  }
  const bodyText = cleanSafeText(doc?.body?.textContent || '', 1500);
  return /\b(verify\s+you\s+are\s+human|checking\s+your\s+browser|security\s+check\s+required)\b/i.test(
    bodyText
  );
}

export function detectLoginWallOnPage(doc = globalThis.document, win = globalThis.window) {
  const passwordInputs = safeQueryAll(doc, 'input[type="password"]').filter((el) =>
    isVisible(el, win)
  );
  if (passwordInputs.length > 0) {
    return { loginRequired: true, reason: 'Sign in with your account on this page, then click Resume.' };
  }

  const headings = safeQueryAll(doc, 'h1, h2, h3, [role="heading"]')
    .filter((el) => isVisible(el, win))
    .map((el) => cleanSafeText(el.textContent || '', 100))
    .join(' ');
  const buttonsText = safeQueryAll(doc, 'button, a[role="button"], [role="button"], a[href]')
    .slice(0, 60)
    .filter((el) => isVisible(el, win))
    .map((el) => getClickableText(el))
    .join(' ');

  if (LOGIN_PROMPT_PATTERN.test(headings) || LOGIN_PROMPT_PATTERN.test(buttonsText)) {
    return {
      loginRequired: true,
      reason: 'Sign in required on this page. Complete login and Autofy will resume.',
    };
  }

  // Catch mobile-number / OTP login modals (e.g. Apna, Naukri, Unstop) that do not use input[type="password"].
  const modalNodes = safeQueryAll(
    doc,
    '[role="dialog"], [aria-modal="true"], dialog[open], [class*="login-modal"], [class*="auth-modal"], [class*="signin-modal"]'
  ).filter((el) => isVisible(el, win));
  for (const modal of modalNodes) {
    const modalText = cleanSafeText(modal.textContent || '', 600);
    const hasPhoneOrOtpInput = Boolean(
      modal.querySelector?.('input[type="tel"], input[name*="mobile" i], input[name*="phone" i], input[placeholder*="mobile" i], input[placeholder*="phone" i], input[autocomplete="one-time-code"]')
    );
    const isAuthHeading = /\b(?:log\s*in|sign\s*in|sign\s*up|verify\s+(?:mobile|phone)|enter\s+(?:your\s+)?(?:mobile|phone)|send\s+otp|get\s+otp)\b/i.test(
      modalText
    );
    if (hasPhoneOrOtpInput && isAuthHeading) {
      return {
        loginRequired: true,
        reason: 'Mobile/OTP login required. Sign in on this tab and Autofy will resume.',
      };
    }
    if (LOGIN_PROMPT_PATTERN.test(modalText)) {
      return {
        loginRequired: true,
        reason: 'Sign in required on this page. Complete login and Autofy will resume.',
      };
    }
  }

  return { loginRequired: false, reason: '' };
}

export function findBlockingValidationErrors(doc = globalThis.document, win = globalThis.window) {
  const errors = [];
  const invalidNodes = safeQueryAll(doc, '[aria-invalid="true"]').filter((el) =>
    isVisible(el, win)
  );
  for (const el of invalidNodes.slice(0, 8)) {
    const label = cleanSafeText(
      el.getAttribute?.('aria-label') || el.getAttribute?.('name') || el.id || 'Field',
      60
    );
    errors.push(label);
  }

  const requiredInputs = safeQueryAll(
    doc,
    'input[required], select[required], textarea[required], [aria-required="true"]'
  ).filter((el) => isVisible(el, win));

  const emptyRequired = [];
  const checkedRadioGroups = new Set();
  for (const el of requiredInputs) {
    const type = String(el.getAttribute?.('type') || '').toLowerCase();
    if (type === 'radio' && el.name && el.checked) {
      checkedRadioGroups.add(el.name);
    }
  }
  const seenEmptyRadioGroups = new Set();
  for (const el of requiredInputs) {
    const tag = String(el.tagName || '').toLowerCase();
    const type = String(el.getAttribute?.('type') || '').toLowerCase();
    if (type === 'hidden' || type === 'password' || type === 'file') continue;
    let isEmpty = false;
    if (type === 'radio') {
      if (el.name) {
        if (checkedRadioGroups.has(el.name) || seenEmptyRadioGroups.has(el.name)) continue;
        seenEmptyRadioGroups.add(el.name);
        isEmpty = true;
      } else {
        isEmpty = !el.checked;
      }
    } else if (type === 'checkbox') {
      isEmpty = !el.checked;
    } else {
      isEmpty = String(el.value || '').trim().length === 0 && tag !== 'div';
    }
    if (isEmpty) {
      emptyRequired.push(
        cleanSafeText(
          el.getAttribute?.('aria-label') || el.getAttribute?.('placeholder') || el.getAttribute?.('name') || el.id || 'Required field',
          60
        )
      );
    }
  }

  return {
    invalidFields: Array.from(new Set(errors)),
    emptyRequired: Array.from(new Set(emptyRequired)).slice(0, 12),
  };
}

export function findApplyEntryControl(doc = globalThis.document, win = globalThis.window, options = {}) {
  const discovered = discoverApplicationCtas({
    doc,
    win,
    url: options.url || globalThis.location?.href || '',
    strategyIndex: options.strategyIndex ?? 8,
    targetJob: options.targetJob || null,
    hasApplicationForm: false,
    inActiveWorkflow: false,
    visitedSignatures: options.visitedSignatures || [],
  });
  if (discovered.best?.el && discovered.best.ctaClass === CTA_CLASSES.START) {
    return {
      el: discovered.best.el,
      label: discovered.best.label,
      ctaClass: discovered.best.ctaClass,
      href: discovered.best.href,
      isExternal: discovered.best.isExternal,
      opensNewTab: discovered.best.opensNewTab,
      signature: discovered.best.signature,
    };
  }
  const candidates = safeQueryAll(
    doc,
    'button, a[href], [role="button"], input[type="button"], input[type="submit"]'
  );
  for (const el of candidates) {
    if (!isVisible(el, win)) continue;
    const label = getClickableText(el);
    if (!label || label.length > 55) continue;
    if (FINAL_SUBMIT_DENYLIST.test(label)) continue;
    if (!APPLY_ENTRY_PATTERN.test(label)) continue;
    return { el, label, ctaClass: CTA_CLASSES.START };
  }
  return null;
}

/**
 * Inspects the active webpage strictly read-only for the Autonomous Auto Apply Agent.
 */
export function inspectAgentPageState({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
  targetJob = null,
} = {}) {
  const adapter = selectAdapterForUrl(url);
  const scan = adapter.scan({ doc, win, url });
  const editableFields = Array.isArray(scan?.fields) ? scan.fields : [];
  const captchaDetected = detectCaptchaOnPage(doc, win) || Boolean(scan?.stepInfo?.captchaDetected);
  const otp = detectOtpChallengeOnPage(doc, win);
  const login = detectLoginWallOnPage(doc, win);
  const unavailable = detectJobUnavailableOnPage(doc, win);
  const loadingState = detectLoadingStateOnPage(doc, win);
  const modalInfo = detectOpenModalOrDrawer(doc, win);
  const controls = inspectNavigationControls(doc, win);
  const applyEntry = findApplyEntryControl(doc, win, { url, targetJob });
  const validation = findBlockingValidationErrors(doc, win);
  const isListingPage = !editableFields.length && isListingPageForAgent({ doc, win, url });

  const isUnsupported = adapter.supportTier === 'unsupported';
  const hasApplicationForm =
    editableFields.length >= 2 ||
    Boolean(scan?.isApplicationPage) ||
    (modalInfo.hasOpenModal && modalInfo.fieldCount >= 2);
  const isFinalReviewStep =
    hasApplicationForm && Boolean(controls.hasSubmitControl) && !controls.hasNextControl;

  const ctaDiscovery = !hasApplicationForm
    ? discoverApplicationCtas({
        doc,
        win,
        url,
        strategyIndex: 8,
        targetJob,
        hasApplicationForm: false,
        inActiveWorkflow: false,
      })
    : { candidates: [], ambiguous: false, strategyName: 'form_open' };

  const headings = safeQueryAll(doc, 'h1, h2, h3, [role="heading"]')
    .filter((el) => isVisible(el, win))
    .slice(0, 10)
    .map((el) => cleanSafeText(el.textContent || '', 120))
    .filter(Boolean);

  const visibleButtons = Array.from(
    new Set(
      safeQueryAll(doc, 'button, a[role="button"], [role="button"], input[type="button"], input[type="submit"], a[href]')
        .filter((el) => isVisible(el, win))
        .map((el) => getClickableText(el))
        .filter((txt) => txt && txt.length >= 2 && txt.length <= 60)
    )
  ).slice(0, 25);

  const fieldSummaries = editableFields.slice(0, 25).map((f) => ({
    label: cleanSafeText(f.label || f.name || f.id || 'Field', 90),
    type: String(f.type || 'text').slice(0, 32),
    required: Boolean(f.required),
    hasValue: Boolean(String(f.currentValue || '').trim()),
  }));

  const observation = {
    url: String(url || '').slice(0, 900),
    pageTitle: cleanSafeText(doc?.title || '', 200),
    headings,
    visibleButtons,
    fieldCount: editableFields.length,
    requiredEmptyCount: validation.emptyRequired.length,
    hasApplicationForm,
    hasOpenModal: modalInfo.hasOpenModal,
    isListingPage,
    loading: loadingState.loading,
    jobUnavailable: unavailable.unavailable,
    hasNextControl: Boolean(controls.hasNextControl),
    hasSubmitControl: Boolean(controls.hasSubmitControl),
    loginRequired: login.loginRequired,
    otpRequired: otp.otpRequired,
    captchaDetected,
    validationErrors: validation.invalidFields.slice(0, 8),
    fieldSummaries,
    ctaCandidates: ctaDiscovery.candidates.slice(0, 6).map((c) => ({
      label: c.label,
      ctaClass: c.ctaClass,
      isExternal: c.isExternal,
      score: c.score,
    })),
    stepFingerprint: String(scan?.stepInfo?.stepFingerprint || '').slice(0, 150),
  };

  return {
    ok: true,
    url,
    adapterId: adapter.id,
    adapterName: adapter.name,
    supportTier:
      adapter.supportTier || (adapter.genericVerified ? 'supported_generic' : 'partial'),
    unsupportedNote: isUnsupported ? adapter.atsHints?.note || 'Unsupported platform.' : '',
    isUnsupported,
    captchaDetected,
    otpRequired: otp.otpRequired,
    otpReason: otp.reason,
    loginRequired: login.loginRequired,
    loginReason: login.reason,
    jobUnavailable: unavailable.unavailable,
    jobUnavailableReason: unavailable.reason,
    loading: loadingState.loading,
    loadingReason: loadingState.reason,
    hasOpenModal: modalInfo.hasOpenModal,
    isListingPage,
    hasApplicationForm,
    fieldCount: editableFields.length,
    applyEntryLabel: applyEntry?.label || null,
    ctaCandidates: observation.ctaCandidates,
    ctaAmbiguous: Boolean(ctaDiscovery.ambiguous),
    controls,
    isFinalReviewStep,
    validation,
    observation,
    scan,
  };
}

/**
 * Discovers job cards on a listing/search page strictly read-only.
 */
export function discoverListingState({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
} = {}) {
  const isListing = isListingPageForAgent({ doc, win, url });
  const cards = discoverJobCardsOnPage({ doc, win, url }).map((c) => ({
    title: c.title,
    company: c.company,
    location: c.location,
    experienceRequirement: c.experienceRequirement,
    url: c.url,
    listingId: c.listingId,
    descriptionExcerpt: c.descriptionExcerpt,
  }));
  return {
    ok: true,
    isListingPage: isListing,
    cards,
    url,
  };
}

/**
 * Opens the verified job card matching `targetJob` on a listing page.
 */
export function openJobCardOnPage({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
  targetJob = {},
  preferredTitle = '',
  preferredListingId = '',
} = {}) {
  const unavailable = detectJobUnavailableOnPage(doc, win);
  if (unavailable.unavailable) {
    return { ok: false, reason: 'job_unavailable', message: unavailable.reason };
  }
  const captchaDetected = detectCaptchaOnPage(doc, win);
  if (captchaDetected) {
    return { ok: false, reason: 'captcha', message: 'Complete CAPTCHA verification manually.' };
  }
  return openMatchingJobCard({ doc, win, url, targetJob, preferredTitle, preferredListingId });
}

/**
 * Runs a targeted CTA discovery strategy (0..8) without clicking anything.
 */
export function discoverCtaForStrategy({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
  strategyIndex = 0,
  targetJob = null,
  inActiveWorkflow = false,
  visitedSignatures = [],
} = {}) {
  const state = inspectAgentPageState({ doc, win, url, targetJob });
  if (state.jobUnavailable) {
    return { ok: false, reason: 'job_unavailable', message: state.jobUnavailableReason, state };
  }
  if (state.captchaDetected) {
    return { ok: false, reason: 'captcha', message: 'CAPTCHA detected on page.', state };
  }
  if (state.otpRequired) {
    return { ok: false, reason: 'otp', message: state.otpReason, state };
  }
  if (state.loginRequired) {
    return { ok: false, reason: 'login', message: state.loginReason, state };
  }
  if (state.hasApplicationForm) {
    return { ok: true, found: false, formAlreadyVisible: true, strategyName: 'form_open', state };
  }

  const res = discoverApplicationCtas({
    doc,
    win,
    url,
    strategyIndex,
    targetJob,
    hasApplicationForm: false,
    inActiveWorkflow,
    visitedSignatures,
  });

  return {
    ok: true,
    found: Boolean(res.best),
    strategyIndex: res.strategyIndex,
    strategyName: res.strategyName || DISCOVERY_STRATEGIES[0],
    ambiguous: res.ambiguous,
    best: res.best
      ? {
          label: res.best.label,
          ctaClass: res.best.ctaClass,
          href: res.best.href,
          isExternal: res.best.isExternal,
          opensNewTab: res.best.opensNewTab,
          signature: res.best.signature,
          score: res.best.score,
          jobMatched: res.best.jobMatched,
        }
      : null,
    candidates: res.candidates.map((c) => ({
      label: c.label,
      ctaClass: c.ctaClass,
      href: c.href,
      isExternal: c.isExternal,
      opensNewTab: c.opensNewTab,
      signature: c.signature,
      score: c.score,
      jobMatched: c.jobMatched,
    })),
    loading: state.loading,
    isListingPage: state.isListingPage,
    hasOpenModal: state.hasOpenModal,
    state,
  };
}

/**
 * Clicks a classified CTA safely after verifying context, destination, and duplicate guard.
 */
export function clickClassifiedCtaOnPage({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
  strategyIndex = 8,
  preferredLabel = '',
  preferredSignature = '',
  targetJob = null,
  inActiveWorkflow = false,
  visitedSignatures = [],
} = {}) {
  const state = inspectAgentPageState({ doc, win, url, targetJob });
  if (state.isUnsupported) {
    return { ok: false, reason: 'unsupported', message: state.unsupportedNote };
  }
  if (state.jobUnavailable) {
    return { ok: false, reason: 'job_unavailable', message: state.jobUnavailableReason };
  }
  if (state.captchaDetected) {
    return { ok: false, reason: 'captcha', message: 'Complete CAPTCHA verification manually.' };
  }
  if (state.otpRequired) {
    return { ok: false, reason: 'otp', message: state.otpReason };
  }
  if (state.loginRequired) {
    return { ok: false, reason: 'login', message: state.loginReason };
  }

  const res = discoverApplicationCtas({
    doc,
    win,
    url,
    strategyIndex,
    targetJob,
    hasApplicationForm: state.hasApplicationForm,
    inActiveWorkflow,
    visitedSignatures,
  });

  let chosen = null;
  if (preferredSignature) {
    chosen = res.candidates.find((c) => c.signature === preferredSignature) || null;
  }
  if (!chosen && preferredLabel) {
    const targetLower = String(preferredLabel).trim().toLowerCase();
    chosen = res.candidates.find((c) => c.label.toLowerCase() === targetLower) || null;
  }
  if (!chosen) {
    chosen = res.best;
  }
  if (!chosen) {
    return {
      ok: false,
      reason: 'not_found',
      strategyName: res.strategyName,
      message: 'No matching safe application CTA found on this page.',
    };
  }

  return clickDiscoveredCta(chosen, { currentUrl: url, inActiveWorkflow });
}

/**
 * Clicks an entry Apply / Start Application button ONLY when:
 * - NOT on an unsupported platform
 * - NO login wall or CAPTCHA is detected
 * - NO application form is already visible on the page (prevents clicking final Apply/Submit!)
 * - Label is NOT in FINAL_SUBMIT_DENYLIST
 */
export function clickApplyEntryControl({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
} = {}) {
  const state = inspectAgentPageState({ doc, win, url });
  if (state.isUnsupported) {
    return { ok: false, reason: 'unsupported', message: state.unsupportedNote };
  }
  if (state.captchaDetected) {
    return { ok: false, reason: 'captcha', message: 'Complete CAPTCHA verification manually.' };
  }
  if (state.loginRequired) {
    return { ok: false, reason: 'login', message: state.loginReason };
  }
  if (state.hasApplicationForm) {
    return { ok: false, reason: 'form_already_visible', message: 'Application form is already open.' };
  }

  const found = findApplyEntryControl(doc, win);
  if (!found?.el) {
    return { ok: false, reason: 'not_found', message: 'No Apply button found on this page.' };
  }

  try {
    found.el.scrollIntoView?.({ behavior: 'auto', block: 'center' });
  } catch {
    // Ignore scroll errors in minimal DOMs.
  }

  // If this is an anchor pointing to an http(s) URL, return it cleanly as well so the
  // orchestrator can handle external ATS redirects/new tabs without losing context.
  const tag = String(found.el.tagName || '').toLowerCase();
  let targetUrl = null;
  if (tag === 'a') {
    const rawHref = found.el.getAttribute?.('href') || '';
    if (rawHref) {
      try {
        const resolved = new URL(rawHref, url || undefined);
        if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
          targetUrl = resolved.toString();
        }
      } catch {
        targetUrl = null;
      }
    }
  }

  if (targetUrl && targetUrl !== url) {
    return {
      ok: true,
      action: 'navigate_url',
      label: found.label,
      targetUrl,
    };
  }

  if (typeof found.el.click === 'function') {
    found.el.click();
    return {
      ok: true,
      action: 'clicked',
      label: found.label,
      targetUrl: null,
    };
  }

  return { ok: false, reason: 'unclickable', message: 'Found Apply control could not be clicked.' };
}

/**
 * Advances ONE multi-step form page via a verified non-submit Next/Continue control.
 * Refuses to click on final submit steps, CAPTCHAs, login walls, or validation errors.
 */
export function clickSafeNextStepControl({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
} = {}) {
  const state = inspectAgentPageState({ doc, win, url });
  if (state.isUnsupported) {
    return { ok: false, reason: 'unsupported', message: state.unsupportedNote };
  }
  if (state.captchaDetected) {
    return { ok: false, reason: 'captcha', message: 'Complete CAPTCHA verification manually.' };
  }
  if (state.loginRequired) {
    return { ok: false, reason: 'login', message: state.loginReason };
  }
  if (state.isFinalReviewStep) {
    return {
      ok: false,
      reason: 'final_step',
      message: 'Reached the final submission step. Review everything and click Submit manually.',
    };
  }
  if (state.validation.invalidFields.length > 0) {
    return {
      ok: false,
      reason: 'validation_error',
      message: `Fix validation error(s) before continuing: ${state.validation.invalidFields.slice(0, 3).join(', ')}.`,
      validation: state.validation,
    };
  }

  const nextEl = findNavigationControl('next', doc, win);
  if (!nextEl) {
    return { ok: false, reason: 'no_next_control', message: 'No Next/Continue control found.' };
  }
  const label = getClickableText(nextEl);
  if (FINAL_SUBMIT_DENYLIST.test(label)) {
    return {
      ok: false,
      reason: 'final_step',
      message: 'Stopped before a final submission control.',
    };
  }

  try {
    nextEl.scrollIntoView?.({ behavior: 'auto', block: 'center' });
  } catch {
    // Ignore scroll failures.
  }

  if (typeof nextEl.click === 'function') {
    nextEl.click();
    return { ok: true, action: 'clicked_next', label };
  }

  return { ok: false, reason: 'unclickable', message: 'Next button could not be clicked.' };
}

const SUBMISSION_CONFIRMATION_PATTERN =
  /\b(thank\s+you\s+for\s+(?:applying|your\s+application|submitting)|your\s+application\s+(?:has\s+been|was)\s+(?:submitted|received|sent)|application\s+(?:submitted|received|complete[d]?)\s*(?:successfully|!|\.|$)|successfully\s+applied|we(?:'ve|\s+have)\s+received\s+your\s+application|confirmation\s+(?:id|number|code)|applied\s+successfully)\b/i;

const NON_APPLICATION_UTILITY_PAGE_RE =
  /\/(?:help|support|faq|career-?guide|career-?guidance|career-?advice|salary-?guide|blog|articles?|privacy|terms|login|signin|signup|register)\b/i;

/**
 * Clicks the final Submit Application / Apply button ONLY inside Autonomous Apply.
 * Refuses unconditionally for Fill Application, Assisted Apply, CAPTCHA, OTP,
 * login walls, help/guidance/unrelated pages, validation errors, or empty required fields.
 */
export function clickAutonomousFinalSubmit({
  mode = '',
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
} = {}) {
  if (mode !== 'autonomous') {
    return {
      ok: false,
      reason: 'mode_forbidden',
      message: 'Automatic final submission is allowed only in Autonomous Apply.',
    };
  }
  try {
    const parsed = new URL(String(url || ''));
    if (NON_APPLICATION_UTILITY_PAGE_RE.test(parsed.pathname.toLowerCase())) {
      return {
        ok: false,
        reason: 'not_application_page',
        message: 'Refused to submit on a non-application utility/help page.',
      };
    }
  } catch {
    // Allow local/relative URLs in minimal DOM tests when not matching non-application paths.
  }

  const state = inspectAgentPageState({ doc, win, url });
  if (state.isUnsupported) {
    return { ok: false, reason: 'unsupported', message: state.unsupportedNote };
  }
  if (state.captchaDetected) {
    return { ok: false, reason: 'captcha', message: 'Complete CAPTCHA verification manually.' };
  }
  if (state.otpRequired) {
    return { ok: false, reason: 'otp', message: 'Complete OTP verification manually.' };
  }
  if (state.loginRequired) {
    return { ok: false, reason: 'login', message: state.loginReason };
  }
  if (!state.hasApplicationForm && !state.controls?.hasSubmitControl) {
    return {
      ok: false,
      reason: 'no_application_form',
      message: 'No active job application form found to submit.',
    };
  }
  if (state.validation?.invalidFields?.length > 0) {
    return {
      ok: false,
      reason: 'validation_error',
      message: `Cannot submit with validation errors: ${state.validation.invalidFields.slice(0, 3).join(', ')}.`,
    };
  }
  if (state.validation?.emptyRequired?.length > 0) {
    return {
      ok: false,
      reason: 'missing_required',
      message: `Required fields still empty: ${state.validation.emptyRequired.slice(0, 4).join(', ')}.`,
    };
  }

  const submitEl = findNavigationControl('submit', doc, win);
  if (!submitEl) {
    return {
      ok: false,
      reason: 'no_submit_control',
      message: 'No final Submit Application / Apply button found.',
    };
  }
  const label = getClickableText(submitEl);
  if (/\b(delete|withdraw|cancel|unsubscribe|report|save\s+job|bookmark|share)\b/i.test(label)) {
    return {
      ok: false,
      reason: 'unsafe_control',
      message: `Refused to click unsafe button "${label}".`,
    };
  }

  try {
    submitEl.scrollIntoView?.({ behavior: 'auto', block: 'center' });
  } catch {
    // Ignore scroll failures.
  }

  if (typeof submitEl.click === 'function') {
    submitEl.click();
    return { ok: true, action: 'clicked_submit', label };
  }

  return { ok: false, reason: 'unclickable', message: 'Final Submit button could not be clicked.' };
}

/**
 * Safely scrolls the active page and any visible scrollable modal/drawer container
 * (vertically and horizontally when overflow exists) to trigger lazy-loaded sections
 * and reveal below-the-fold fields or Apply/Next/Submit buttons.
 */
export async function scrollAndDiscoverElements({
  doc = globalThis.document,
  win = globalThis.window,
  maxSteps = 4,
  stepDelayMs = 180,
} = {}) {
  const safeSteps = Math.max(1, Math.min(8, Number(maxSteps) || 4));
  const wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
  const countInputs = () =>
    safeQueryAll(doc, 'input, select, textarea, button, a[href]').filter((el) =>
      isElementVisibleAndEnabledSafe(el, win)
    ).length;

  function isElementVisibleAndEnabledSafe(el, w) {
    return isVisible(el, w);
  }

  const beforeCount = countInputs();
  let scrolledWindow = false;
  let scrolledModal = false;
  let scrolledHorizontal = false;

  // 1. Scroll any visible open modal/drawer first (LinkedIn Easy Apply, Workday dialogs, etc.)
  const modal = detectOpenModalOrDrawer(doc, win);
  if (modal.hasOpenModal && modal.modalEl) {
    const candidates = [
      modal.modalEl,
      ...Array.from(modal.modalEl.querySelectorAll?.('div, section, form') || []).slice(0, 25),
    ];
    const scrollContainer = candidates.find(
      (el) => el && Number(el.scrollHeight) > Number(el.clientHeight) + 60
    );
    if (scrollContainer) {
      const prevTop = scrollContainer.scrollTop || 0;
      const maxTop = Math.max(0, scrollContainer.scrollHeight - scrollContainer.clientHeight);
      for (let i = 1; i <= safeSteps; i += 1) {
        try {
          scrollContainer.scrollTop = Math.round((maxTop * i) / safeSteps);
          scrollContainer.dispatchEvent?.(new Event('scroll', { bubbles: true }));
          scrolledModal = true;
        } catch {
          break;
        }
        await wait(stepDelayMs);
      }
      if (scrollContainer.scrollWidth > scrollContainer.clientWidth + 40) {
        try {
          scrollContainer.scrollLeft = Math.max(0, scrollContainer.scrollWidth - scrollContainer.clientWidth);
          scrolledHorizontal = true;
          await wait(Math.min(120, stepDelayMs));
          scrollContainer.scrollLeft = 0;
        } catch {
          // Ignore horizontal scroll error.
        }
      }
      if (prevTop === 0) {
        try {
          scrollContainer.scrollTop = maxTop;
        } catch {
          // Keep footer visible if controls live at bottom.
        }
      }
    }
  }

  // 2. Scroll the main document vertically (and horizontally if wide layout exists).
  const docEl = doc?.documentElement || doc?.body;
  const maxWinY = Math.max(0, Number(docEl?.scrollHeight || 0) - Number(win?.innerHeight || 0));
  if (maxWinY > 80 && typeof win?.scrollTo === 'function') {
    for (let i = 1; i <= safeSteps; i += 1) {
      try {
        win.scrollTo({ top: Math.round((maxWinY * i) / safeSteps), behavior: 'auto' });
        win.dispatchEvent?.(new Event('scroll'));
        scrolledWindow = true;
      } catch {
        break;
      }
      await wait(stepDelayMs);
    }
  }
  const maxWinX = Math.max(0, Number(docEl?.scrollWidth || 0) - Number(win?.innerWidth || 0));
  if (maxWinX > 60 && typeof win?.scrollTo === 'function') {
    try {
      win.scrollTo({ left: maxWinX, behavior: 'auto' });
      scrolledHorizontal = true;
      await wait(Math.min(120, stepDelayMs));
      win.scrollTo({ left: 0, behavior: 'auto' });
    } catch {
      // Ignore horizontal scroll error.
    }
  }

  const afterCount = countInputs();
  const controls = inspectNavigationControls(doc, win);
  return {
    ok: true,
    scrolledWindow,
    scrolledModal,
    scrolledHorizontal,
    beforeCount,
    afterCount,
    discoveredMore: afterCount > beforeCount,
    hasNextControl: Boolean(controls.hasNextControl),
    hasSubmitControl: Boolean(controls.hasSubmitControl),
  };
}

/**
 * Strictly read-only detection of genuine submission confirmation evidence.
 * NEVER treats a filled application form or review page as submitted.
 */
export function detectSubmissionConfirmation({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
} = {}) {
  const headings = safeQueryAll(doc, 'h1, h2, h3, [role="heading"], [role="alert"], [role="status"]')
    .filter((el) => isVisible(el, win))
    .map((el) => cleanSafeText(el.textContent || '', 160))
    .filter(Boolean);

  for (const h of headings) {
    if (SUBMISSION_CONFIRMATION_PATTERN.test(h)) {
      return {
        confirmed: true,
        confirmationText: h,
        url: String(url || '').slice(0, 900),
      };
    }
  }

  // Only inspect broader body text when NO active editable submit form remains on screen.
  const controls = inspectNavigationControls(doc, win);
  const passwordInputs = safeQueryAll(doc, 'input[type="password"]').filter((el) =>
    isVisible(el, win)
  );
  if (!controls.hasSubmitControl && passwordInputs.length === 0) {
    const bodyText = cleanSafeText(doc?.body?.textContent || '', 2400);
    const match = bodyText.match(SUBMISSION_CONFIRMATION_PATTERN);
    if (match?.[0]) {
      return {
        confirmed: true,
        confirmationText: cleanSafeText(match[0], 160),
        url: String(url || '').slice(0, 900),
      };
    }
  }

  return {
    confirmed: false,
    confirmationText: '',
    url: String(url || '').slice(0, 900),
  };
}

/**
 * Honest check of portal connection/session state on the current page.
 * Never extracts cookies, passwords, or session tokens.
 */
export function detectPortalConnectionState({
  doc = globalThis.document,
  win = globalThis.window,
  url = globalThis.location?.href || '',
} = {}) {
  if (detectCaptchaOnPage(doc, win)) {
    return { status: 'captcha_required', message: 'Complete verification check on the portal.' };
  }
  const login = detectLoginWallOnPage(doc, win);
  if (login.loginRequired) {
    return { status: 'login_required', message: login.reason || 'Sign in required.' };
  }

  // Positive signed-in cues (visible profile/account/logout controls)
  const navText = safeQueryAll(doc, 'a, button, [role="button"]')
    .slice(0, 80)
    .filter((el) => isVisible(el, win))
    .map((el) => getClickableText(el))
    .join(' ');
  if (/\b(logout|log\s*out|sign\s*out|my\s+profile|my\s+applications|account\s+settings|applied\s+jobs)\b/i.test(navText)) {
    return { status: 'connected', message: 'Signed in in this Chrome session.' };
  }

  // Public job board reachable without login wall
  return { status: 'ready', message: 'Accessible in Chrome.', url };
}

/**
 * Uses the portal's visible search input semantically (never hardcoded to one CSS class).
 */
export function runPortalSearchOnPage({
  query = '',
  doc = globalThis.document,
  win = globalThis.window,
} = {}) {
  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) {
    return { ok: false, reason: 'empty_query', message: 'No search query provided.' };
  }

  const inputs = safeQueryAll(
    doc,
    'input[type="search"], input[type="text"], input:not([type])'
  ).filter((el) => {
    if (!isVisible(el, win)) return false;
    const hint = `${el.getAttribute?.('placeholder') || ''} ${el.getAttribute?.('aria-label') || ''} ${el.getAttribute?.('name') || ''}`;
    return /\b(search|job|skill|role|title|keyword|designation|position)\b/i.test(hint);
  });

  const target = inputs[0];
  if (!target) {
    return { ok: false, reason: 'no_search_input', message: 'No search box found on this page.' };
  }

  try {
    target.focus?.();
    const proto = win?.HTMLInputElement?.prototype;
    const nativeSetter = proto ? Object.getOwnPropertyDescriptor(proto, 'value')?.set : null;
    if (nativeSetter) {
      nativeSetter.call(target, cleanQuery);
    } else {
      target.value = cleanQuery;
    }
    target.dispatchEvent?.(new Event('input', { bubbles: true }));
    target.dispatchEvent?.(new Event('change', { bubbles: true }));
  } catch {
    return { ok: false, reason: 'input_failed', message: 'Could not enter search query.' };
  }

  const searchBtn = safeQueryAll(doc, 'button[type="submit"], button, [role="button"]').find(
    (btn) => {
      if (!isVisible(btn, win)) return false;
      const label = getClickableText(btn);
      if (FINAL_SUBMIT_DENYLIST.test(label)) return false;
      return /\b(search|find\s+jobs|go)\b/i.test(label);
    }
  );

  if (searchBtn && typeof searchBtn.click === 'function') {
    searchBtn.click();
    return { ok: true, action: 'searched_button', query: cleanQuery };
  }

  try {
    target.dispatchEvent?.(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    target.dispatchEvent?.(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
    target.form?.requestSubmit?.();
  } catch {
    // Best-effort Enter submission.
  }
  return { ok: true, action: 'searched_enter', query: cleanQuery };
}

import { collectElementsAcrossRoots } from '../engine/domTraversal.js';
import { cleanSafeText } from '../engine/labelResolver.js';

const NEXT_CONTROL_PATTERN =
  /^(?:next|continue|proceed|save\s*(?:&|and)\s*continue|next\s*step|next\s*page|save\s*(?:&|and)\s*next|go\s*to\s*next)(?:\b|[\s→>›»]|$)/i;

const PREVIOUS_CONTROL_PATTERN =
  /^(?:back(?!\s+to\s+(?:jobs?|careers?|search|listings?|home|results?|board)\b)|previous|prev|previous\s*step|previous\s*page|go\s*back)(?:\b|[\s←<‹«]|$)/i;

const SUBMIT_CONTROL_PATTERN =
  /^(?:submit|submit\s*(?:application|form)|finish|complete\s*application|send\s*application|apply\s*now|review\s*(?:&|and)\s*submit|confirm\s*(?:&|and)\s*submit)(?:\b|$)/i;

const STEP_OF_TOTAL_PATTERN =
  /\b(?:step|page|stage|section)\s+(\d{1,2})\s*(?:of|\/)\s*(\d{1,2})\b/i;

const SLASH_STEP_PATTERN = /^\s*(\d{1,2})\s*(?:of|\/)\s*(\d{1,2})\s*$/i;

const STEP_ONLY_PATTERN = /\b(?:step|page|stage)\s+(\d{1,2})\b(?!\s*(?:of|\/))/i;

const SAFE_STEP_QUERY_PARAMS = new Set(['step', 'page', 'stage', 'tab', 'wizardstep', 'section']);

const CAPTCHA_SELECTOR = [
  'iframe[src*="recaptcha"]',
  'iframe[src*="hcaptcha"]',
  'iframe[src*="challenges.cloudflare.com"]',
  '.g-recaptcha',
  '.h-captcha',
  '.cf-turnstile',
  '[data-sitekey]',
].join(', ');

function isControlVisible(el, win) {
  if (!el) return false;
  if (el.hidden || el.getAttribute?.('aria-hidden') === 'true') return false;
  if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return false;

  if (win && typeof win.getComputedStyle === 'function') {
    try {
      const style = win.getComputedStyle(el);
      if (style?.display === 'none' || style?.visibility === 'hidden') return false;
    } catch {
      // Ignore styling lookup failures on detached/unusual DOM nodes.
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

function getControlLabel(el) {
  if (!el) return '';
  const tag = String(el.tagName || '').toLowerCase();
  if (tag === 'input') {
    return cleanSafeText(el.value || el.getAttribute?.('value') || el.getAttribute?.('aria-label') || '', 80);
  }
  return cleanSafeText(el.textContent || el.getAttribute?.('aria-label') || el.value || '', 80);
}

function classifyControlLabel(label) {
  const cleaned = String(label || '').trim();
  if (!cleaned || cleaned.length > 60) return null;

  // Check "Save & Continue" / "Next" before "Submit" so multi-step advance controls
  // are never confused with final submission.
  if (NEXT_CONTROL_PATTERN.test(cleaned) && !/\bsubmit\b/i.test(cleaned)) {
    return 'next';
  }
  if (PREVIOUS_CONTROL_PATTERN.test(cleaned)) {
    return 'previous';
  }
  if (SUBMIT_CONTROL_PATTERN.test(cleaned)) {
    return 'submit';
  }
  return null;
}

function queryNavigationCandidates(doc) {
  if (!doc || typeof doc.querySelectorAll !== 'function') {
    return [];
  }
  const selector =
    'button, input[type="submit"], input[type="button"], [role="button"], a[role="button"]';
  const entries = collectElementsAcrossRoots(doc, selector);
  const seen = new Set();
  const nodes = [];
  for (const entry of entries) {
    const el = entry?.el || entry;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    nodes.push(el);
  }
  return nodes;
}

/**
 * Inspects visible page controls in read-only mode.
 * NEVER clicks, focuses, dispatches events, or submits any control.
 */
export function inspectNavigationControls(doc = globalThis.document, win = globalThis.window) {
  const summary = {
    hasNextControl: false,
    hasPreviousControl: false,
    hasSubmitControl: false,
    nextControlLabel: null,
    previousControlLabel: null,
    submitControlLabel: null,
  };

  for (const el of queryNavigationCandidates(doc)) {
    if (!isControlVisible(el, win)) continue;
    const label = getControlLabel(el);
    const kind = classifyControlLabel(label);
    if (!kind) continue;

    if (kind === 'next' && !summary.hasNextControl) {
      summary.hasNextControl = true;
      summary.nextControlLabel = label;
    } else if (kind === 'previous' && !summary.hasPreviousControl) {
      summary.hasPreviousControl = true;
      summary.previousControlLabel = label;
    } else if (kind === 'submit' && !summary.hasSubmitControl) {
      summary.hasSubmitControl = true;
      summary.submitControlLabel = label;
    }
  }

  return summary;
}

/**
 * Finds the DOM element for a navigation control ('next' | 'previous' | 'submit')
 * strictly so the popup's "Take me there" action can scroll to and outline it.
 * NEVER clicks or submits the element.
 */
export function findNavigationControl(kind, doc = globalThis.document, win = globalThis.window) {
  if (!['next', 'previous', 'submit'].includes(kind)) {
    return null;
  }

  for (const el of queryNavigationCandidates(doc)) {
    if (!isControlVisible(el, win)) continue;
    const label = getControlLabel(el);
    if (classifyControlLabel(label) === kind) {
      return el;
    }
  }

  return null;
}

function parsePositiveInt(raw) {
  const num = Number(raw);
  return Number.isInteger(num) && num >= 1 && num <= 30 ? num : null;
}

function parseStepTextSignal(text) {
  if (!text) return null;
  const full = STEP_OF_TOTAL_PATTERN.exec(text) || SLASH_STEP_PATTERN.exec(text);
  if (full) {
    const currentStep = parsePositiveInt(full[1]);
    const totalSteps = parsePositiveInt(full[2]);
    if (currentStep && totalSteps && totalSteps >= 2 && currentStep <= totalSteps) {
      return { currentStep, totalSteps, label: cleanSafeText(text, 100) };
    }
  }

  const single = STEP_ONLY_PATTERN.exec(text);
  if (single) {
    const currentStep = parsePositiveInt(single[1]);
    if (currentStep) {
      return { currentStep, totalSteps: null, label: cleanSafeText(text, 100) };
    }
  }

  return null;
}

function safeQueryNodes(doc, selector) {
  if (!doc || typeof doc.querySelectorAll !== 'function') return [];
  try {
    return Array.from(doc.querySelectorAll(selector));
  } catch {
    return [];
  }
}

function extractStepperItems(doc, win) {
  // Workday active progress-bar step marker (e.g. "My Information", "My Experience", "Review").
  const wdSteps = safeQueryNodes(doc, '[data-automation-id="progressBar"] li, [data-automation-id="progressBarStep"]');
  if (wdSteps.length >= 2 && wdSteps.length <= 20) {
    const activeIdx = wdSteps.findIndex(
      (node) =>
        node.getAttribute?.('aria-current') === 'step' ||
        String(node.getAttribute?.('data-automation-id') || '').toLowerCase().includes('active') ||
        Boolean(node.querySelector?.('[data-automation-id="progressBarActiveStep"], [aria-current="step"]'))
    );
    if (activeIdx >= 0) {
      const stepList = wdSteps.map((node, idx) => ({
        index: idx + 1,
        label: cleanSafeText(node.textContent || node.getAttribute?.('aria-label') || `Step ${idx + 1}`, 80),
        status: idx < activeIdx ? 'completed' : idx === activeIdx ? 'current' : 'upcoming',
      }));
      return {
        currentStep: activeIdx + 1,
        totalSteps: wdSteps.length,
        stepLabel: stepList[activeIdx].label,
        stepList,
        reason: 'Detected active Workday stepper item.',
      };
    }
  }

  // Prefer explicit aria-current="step" markers on multi-item steppers.
  const currentMarkers = safeQueryNodes(doc, '[aria-current="step"]');
  if (currentMarkers.length === 1) {
    const activeEl = currentMarkers[0];
    const container = activeEl.parentElement;
    const siblings = container?.children ? Array.from(container.children) : [];
    const validSiblings = siblings.filter((node) => {
      if (!node || node.nodeType !== 1) return false;
      const text = cleanSafeText(node.textContent || node.getAttribute?.('aria-label') || '', 80);
      return Boolean(text);
    });

    if (validSiblings.length >= 2 && validSiblings.length <= 20) {
      const activeIdx = validSiblings.indexOf(activeEl);
      if (activeIdx >= 0) {
        const stepList = validSiblings.map((node, idx) => ({
          index: idx + 1,
          label: cleanSafeText(node.textContent || node.getAttribute?.('aria-label') || `Step ${idx + 1}`, 80),
          status: idx < activeIdx ? 'completed' : idx === activeIdx ? 'current' : 'upcoming',
        }));
        return {
          currentStep: activeIdx + 1,
          totalSteps: validSiblings.length,
          stepLabel: stepList[activeIdx].label,
          stepList,
          reason: 'Detected active stepper item via aria-current="step".',
        };
      }
    }

    const activeLabel = cleanSafeText(activeEl.textContent || activeEl.getAttribute?.('aria-label') || '', 80);
    const parsed = parseStepTextSignal(activeLabel);
    if (parsed) {
      return {
        ...parsed,
        stepLabel: parsed.label,
        stepList: [],
        reason: 'Detected step indicator via aria-current="step".',
      };
    }
  }

  // Next check [role="progressbar"] when explicit integer min/max/now values indicate steps.
  const progressBars = safeQueryNodes(doc, '[role="progressbar"], progress');
  for (const bar of progressBars) {
    if (!isControlVisible(bar, win)) continue;
    const ariaLabel = cleanSafeText(bar.getAttribute?.('aria-label') || '', 100);
    const fromLabel = parseStepTextSignal(ariaLabel);
    if (fromLabel && fromLabel.totalSteps) {
      return {
        currentStep: fromLabel.currentStep,
        totalSteps: fromLabel.totalSteps,
        stepLabel: fromLabel.label,
        stepList: [],
        reason: 'Detected step progress via progressbar aria-label.',
      };
    }

    const nowRaw = bar.getAttribute?.('aria-valuenow') ?? bar.value;
    const maxRaw = bar.getAttribute?.('aria-valuemax') ?? bar.max;
    const nowNum = parsePositiveInt(nowRaw);
    const maxNum = parsePositiveInt(maxRaw);
    // Avoid treating percentage bars (max=100) as 100-step wizards.
    if (nowNum && maxNum && maxNum >= 2 && maxNum <= 20 && nowNum <= maxNum) {
      return {
        currentStep: nowNum,
        totalSteps: maxNum,
        stepLabel: ariaLabel || null,
        stepList: [],
        reason: 'Detected step progress via progressbar attributes.',
      };
    }
  }

  // Inspect explicit step/progress text containers and headings.
  const stepTextNodes = safeQueryNodes(
    doc,
    '[data-step], [data-testid*="step"], [class*="step-indicator"], [class*="stepIndicator"], [class*="wizard-step"], [class*="progress-step"]'
  );
  for (const node of stepTextNodes) {
    if (!isControlVisible(node, win)) continue;
    const text = cleanSafeText(node.textContent || node.getAttribute?.('aria-label') || '', 100);
    const parsed = parseStepTextSignal(text);
    if (parsed) {
      return {
        currentStep: parsed.currentStep,
        totalSteps: parsed.totalSteps,
        stepLabel: parsed.label,
        stepList: [],
        reason: 'Detected explicit step indicator text.',
      };
    }
  }

  return null;
}

/**
 * Produces a sanitized URL retaining only origin, pathname, and known step query params
 * so tokens, session IDs, or tracking parameters are never persisted.
 */
export function sanitizeStepUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const cleanParams = new URLSearchParams();
    for (const [key, value] of parsed.searchParams.entries()) {
      if (SAFE_STEP_QUERY_PARAMS.has(key.toLowerCase())) {
        cleanParams.set(key.toLowerCase(), cleanSafeText(value, 32));
      }
    }
    const query = cleanParams.toString();
    return `${parsed.origin}${parsed.pathname}${query ? `?${query}` : ''}`;
  } catch {
    return null;
  }
}

/**
 * Builds a deterministic fingerprint identifying a step across both MPA navigations
 * and SPA DOM transitions where the URL may stay identical.
 */
export function buildStepFingerprint({
  url = '',
  currentStep = null,
  stepLabel = null,
  fields = [],
} = {}) {
  const sanitized = sanitizeStepUrl(url) || 'no-url';
  const stepPart = Number.isInteger(currentStep) ? `s${currentStep}` : 's?';
  const labelPart = stepLabel
    ? cleanSafeText(stepLabel, 60)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    : '';
  const fieldIds = fields
    .map((field) => String(field?.id || '').trim())
    .filter(Boolean)
    .sort()
    .slice(0, 40)
    .join(',');

  // Short stable FNV-1a hash of the field signature keeps keys compact and deterministic.
  let hash = 2166136261;
  const sigInput = `${sanitized}|${stepPart}|${labelPart}|${fieldIds}`;
  for (let i = 0; i < sigInput.length; i += 1) {
    hash ^= sigInput.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  return `${stepPart}:${hex}`;
}

function detectCaptchaPresence(doc, win) {
  const nodes = safeQueryNodes(doc, CAPTCHA_SELECTOR);
  for (const node of nodes) {
    if (isControlVisible(node, win)) {
      return true;
    }
  }
  return false;
}

/**
 * Detects whether the active page is part of a multi-page/multi-step job application.
 * Never fabricates step counts and never interacts with or clicks any page controls.
 */
export function detectFormStep({
  doc = globalThis.document,
  win = globalThis.window,
  url = '',
  fields = [],
  headings = [],
} = {}) {
  const controls = inspectNavigationControls(doc, win);
  const stepper = extractStepperItems(doc, win);

  let currentStep = stepper?.currentStep ?? null;
  let totalSteps = stepper?.totalSteps ?? null;
  let stepLabel = stepper?.stepLabel ?? null;
  let stepList = stepper?.stepList ?? [];
  const reasons = [];
  let confidence = 0;

  if (stepper) {
    reasons.push(stepper.reason);
    confidence += stepper.totalSteps ? 0.55 : 0.4;
  }

  // Check headings for explicit "Step X of Y" or "Step X" when stepper didn't find one.
  if (!currentStep) {
    for (const heading of headings) {
      const parsed = parseStepTextSignal(heading);
      if (parsed) {
        currentStep = parsed.currentStep;
        totalSteps = parsed.totalSteps;
        stepLabel = parsed.label;
        reasons.push('Detected step text in page heading.');
        confidence += totalSteps ? 0.5 : 0.35;
        break;
      }
    }
  }

  // Fall back to the first meaningful non-generic heading as a step label (never invents step numbers).
  if (!stepLabel && headings.length > 0) {
    const meaningfulHeading = headings.find((h) => {
      const cleaned = cleanSafeText(h, 80);
      return cleaned && !/^(?:careers?|apply|job\s+application|jobs?)$/i.test(cleaned);
    });
    stepLabel = cleanSafeText(meaningfulHeading || headings[0], 80) || null;
  }

  if (controls.hasNextControl) {
    reasons.push(`Found "${controls.nextControlLabel || 'Next'}" navigation control.`);
    confidence += 0.45;
  }
  if (controls.hasPreviousControl) {
    reasons.push(`Found "${controls.previousControlLabel || 'Back'}" navigation control.`);
    confidence += 0.25;
  }
  if (controls.hasSubmitControl && (controls.hasPreviousControl || (totalSteps && totalSteps >= 2))) {
    reasons.push(`Found final "${controls.submitControlLabel || 'Submit'}" control.`);
    confidence += 0.15;
  }

  const isMultiPage = Boolean(
    controls.hasNextControl ||
      controls.hasPreviousControl ||
      (totalSteps !== null && totalSteps >= 2) ||
      stepList.length >= 2 ||
      (currentStep !== null && currentStep >= 2)
  );

  // Never keep a bogus 1-of-1 indicator as multi-page.
  if (!isMultiPage) {
    currentStep = null;
    totalSteps = null;
    stepList = [];
  }

  const captchaDetected = detectCaptchaPresence(doc, win);
  const stepFingerprint = buildStepFingerprint({
    url,
    currentStep,
    stepLabel,
    fields,
  });

  return {
    isMultiPage,
    currentStep,
    totalSteps,
    stepLabel,
    stepFingerprint,
    sanitizedUrl: sanitizeStepUrl(url),
    hasNextControl: controls.hasNextControl,
    hasPreviousControl: controls.hasPreviousControl,
    hasSubmitControl: controls.hasSubmitControl,
    nextControlLabel: controls.nextControlLabel,
    previousControlLabel: controls.previousControlLabel,
    submitControlLabel: controls.submitControlLabel,
    captchaDetected,
    confidence: Math.min(1, Number(confidence.toFixed(2))),
    reasons,
    stepList,
  };
}

import { cleanSafeText } from './labelResolver.js';

const GOOGLE_FORMS_HOST_REGEX = /(?:^|\.)docs\.google\.com$/i;
const GOOGLE_FORMS_PATH_REGEX = /^\/forms(?:\/|$)/i;

const PLACEHOLDER_OPTION_REGEX = /^(?:choose|select(?:\s+an?\s+option)?|--\s*select\s*--|none)$/i;

/**
 * Returns true when the URL is a Google Forms document page.
 */
export function isGoogleFormsUrl(url = '') {
  try {
    const parsed = new URL(String(url || ''));
    return GOOGLE_FORMS_HOST_REGEX.test(parsed.hostname) && GOOGLE_FORMS_PATH_REGEX.test(parsed.pathname);
  } catch {
    return false;
  }
}

/**
 * Extracts Google Forms' stable numeric entry ID from the nearest ancestor
 * `data-params` attribute (format: `%.@.[123456789,"Question Title",...]`).
 */
export function extractGoogleFormsEntryId(el) {
  let current = el;
  let depth = 0;
  while (current && depth < 12) {
    const raw = current.getAttribute?.('data-params') || '';
    if (raw) {
      const match = raw.match(/^\s*%\.@\.\[\s*(\d{5,20})\s*,/);
      if (match) return match[1];
      const fallbackMatch = raw.match(/\[\s*(\d{6,20})\s*,\s*"/);
      if (fallbackMatch) return fallbackMatch[1];
    }
    current = current.parentElement;
    depth += 1;
  }
  return '';
}

/**
 * Finds the enclosing Google Forms question container (`[role="listitem"]` or `[data-params]`).
 */
export function getGoogleFormsItemContainer(el) {
  let current = el;
  let depth = 0;
  while (current && depth < 12) {
    const role = String(current.getAttribute?.('role') || '').toLowerCase();
    if (role === 'listitem' || current.hasAttribute?.('data-params')) {
      return current;
    }
    current = current.parentElement;
    depth += 1;
  }
  return null;
}

/**
 * Extracts the human-readable question heading and optional description inside a
 * Google Forms item container. Strips trailing required asterisk indicators.
 */
export function getGoogleFormsQuestionMeta(container) {
  if (!container) {
    return { label: '', headingId: '', description: '', required: false };
  }

  const headingEl = container.querySelector?.('[role="heading"]') || null;
  let rawHeading = '';
  let headingId = '';
  let required = false;

  if (headingEl) {
    headingId = cleanSafeText(headingEl.getAttribute?.('id') || '', 80);
    // Avoid pulling trailing "*" child text as part of label, while recording requiredness.
    const reqSpan = headingEl.querySelector?.('[aria-label*="Required" i], [aria-label*="required" i]');
    if (reqSpan) {
      required = true;
    }
    rawHeading = String(headingEl.textContent || '');
    if (/\*\s*$/.test(rawHeading.trim())) {
      required = true;
    }
  }

  const label = cleanSafeText(rawHeading, 240);

  let description = '';
  const descEl =
    container.querySelector?.('[data-description]') ||
    (headingEl?.nextElementSibling &&
    String(headingEl.nextElementSibling.getAttribute?.('role') || '').toLowerCase() !== 'radiogroup' &&
    String(headingEl.nextElementSibling.getAttribute?.('role') || '').toLowerCase() !== 'listbox'
      ? headingEl.nextElementSibling
      : null);
  if (descEl) {
    const descText = cleanSafeText(descEl.textContent || '', 240);
    if (descText && descText !== label && !/required question/i.test(descText)) {
      description = descText;
    }
  }

  return { label, headingId, description, required };
}

/**
 * Determines whether a Google Forms control or its container is marked required.
 */
export function isGoogleFormsRequired(el, container) {
  if (el?.required || el?.hasAttribute?.('required') || el?.getAttribute?.('aria-required') === 'true') {
    return true;
  }
  if (container) {
    const reqMarker = container.querySelector?.('[aria-label*="Required" i], [aria-required="true"]');
    if (reqMarker) return true;
    const heading = container.querySelector?.('[role="heading"]');
    if (heading && /\*\s*$/.test(String(heading.textContent || '').trim())) {
      return true;
    }
  }
  return false;
}

/**
 * Extracts Google Forms radio options from a `[role="radiogroup"]` element.
 */
export function getGoogleFormsRadioOptions(radioGroupEl) {
  if (!radioGroupEl?.querySelectorAll) return [];
  const nodes = Array.from(radioGroupEl.querySelectorAll('[role="radio"]'));
  const options = [];
  const seen = new Set();

  for (const node of nodes) {
    if (node?.disabled || node?.hasAttribute?.('disabled') || node?.getAttribute?.('aria-disabled') === 'true') {
      continue;
    }
    const dataValue = cleanSafeText(node.getAttribute?.('data-value') || '', 180);
    const ariaLabel = cleanSafeText(node.getAttribute?.('aria-label') || '', 180);
    const label = ariaLabel || dataValue || cleanSafeText(node.textContent || '', 180);
    const value = dataValue || label;
    if (!label || !value) continue;
    // Skip Google Forms' blank "other" sentinel value when it has no explicit text.
    if (value === '__other_option__') continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const checked = node.getAttribute?.('aria-checked') === 'true';
    options.push({ el: node, label, value, checked });
  }

  return options;
}

/**
 * Extracts Google Forms checkbox options inside a `[role="listitem"]` container.
 */
export function getGoogleFormsCheckboxOptions(containerEl) {
  if (!containerEl?.querySelectorAll) return [];
  const nodes = Array.from(containerEl.querySelectorAll('[role="checkbox"]'));
  const options = [];
  const seen = new Set();

  for (const node of nodes) {
    if (node?.disabled || node?.hasAttribute?.('disabled') || node?.getAttribute?.('aria-disabled') === 'true') {
      continue;
    }
    const dataValue = cleanSafeText(
      node.getAttribute?.('data-answer-value') || node.getAttribute?.('data-value') || '',
      180
    );
    const ariaLabel = cleanSafeText(node.getAttribute?.('aria-label') || '', 180);
    const label = ariaLabel || dataValue || cleanSafeText(node.textContent || '', 180);
    const value = dataValue || label;
    if (!label || !value) continue;
    if (value === '__other_option__') continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const checked = node.getAttribute?.('aria-checked') === 'true';
    options.push({ el: node, label, value, checked });
  }

  return options;
}

/**
 * Extracts selectable options from a Google Forms `[role="listbox"]` dropdown.
 * Ignores placeholder entries like "Choose".
 */
export function getGoogleFormsListboxOptions(listboxEl) {
  if (!listboxEl?.querySelectorAll) return [];
  const nodes = Array.from(listboxEl.querySelectorAll('[role="option"]'));
  const options = [];
  const seen = new Set();

  for (const node of nodes) {
    if (node?.disabled || node?.hasAttribute?.('disabled') || node?.getAttribute?.('aria-disabled') === 'true') {
      continue;
    }
    const dataValue = cleanSafeText(node.getAttribute?.('data-value') || '', 180);
    const text = cleanSafeText(node.textContent || node.getAttribute?.('aria-label') || '', 180);
    const label = text || dataValue;
    const value = dataValue || label;
    if (!label) continue;
    if (!dataValue && PLACEHOLDER_OPTION_REGEX.test(label)) continue;
    if (PLACEHOLDER_OPTION_REGEX.test(label) && !dataValue) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const selected = node.getAttribute?.('aria-selected') === 'true';
    options.push({ el: node, label, value, selected });
  }

  return options;
}

/**
 * Resolves a Google Forms `gfentry:` or `gfitem:` locator back to its exact live
 * interactive DOM element (or option-group container) without using indexes.
 */
export function findGoogleFormsControlByLocator(doc, parsed, expectedType = '') {
  if (!doc || !parsed) return null;

  const findContainer = () => {
    if (parsed.kind === 'gfentry') {
      const nodes = doc.querySelectorAll?.('[data-params]') || [];
      for (const node of nodes) {
        const raw = node.getAttribute?.('data-params') || '';
        const match =
          raw.match(/^\s*%\.@\.\[\s*(\d{5,20})\s*,/) ||
          raw.match(/\[\s*(\d{6,20})\s*,\s*"/);
        if (match && match[1] === parsed.entryId) {
          return node;
        }
      }
      return null;
    }

    if (parsed.kind === 'gfitem') {
      const headingEl = doc.getElementById?.(parsed.headingId) || null;
      if (headingEl) {
        return getGoogleFormsItemContainer(headingEl) || headingEl.parentElement;
      }
      return null;
    }

    return null;
  };

  const container = findContainer();
  if (!container) return null;

  // Respect expected control type first so an "Other:" text input inside a radio/checkbox
  // item never shadows the actual radiogroup, checkbox group, or listbox control.
  if (expectedType === 'radio-group') {
    return container.querySelector?.('[role="radiogroup"]') || null;
  }
  if (expectedType === 'custom-select') {
    return container.querySelector?.('[role="listbox"]') || null;
  }
  if (expectedType === 'checkbox-group') {
    return container.querySelector?.('[role="checkbox"]') ? container : null;
  }

  // Fallback priority: radio group / listbox / checkbox group / text input.
  const radioGroup = container.querySelector?.('[role="radiogroup"]');
  if (radioGroup) return radioGroup;

  const listbox = container.querySelector?.('[role="listbox"]');
  if (listbox) return listbox;

  const checkbox = container.querySelector?.('[role="checkbox"]');
  if (checkbox) return container;

  const textControl = container.querySelector?.(
    'input[type="text"], input[type="email"], input[type="url"], input[type="number"], input[type="tel"], input[type="date"], textarea'
  );
  if (textControl) return textControl;

  return null;
}

/**
 * Checks whether an element sits inside a Google Forms document context.
 */
export function isInsideGoogleFormsDom(doc) {
  if (!doc) return false;
  try {
    if (doc.querySelector?.('form[action*="docs.google.com/forms"], [data-params^="%."]')) {
      return true;
    }
    const href = String(doc.location?.href || '');
    return isGoogleFormsUrl(href);
  } catch {
    return false;
  }
}

/**
 * Dispatches realistic pointer/click sequence for ARIA widgets (Google Forms Closure/Wiz).
 */
export function clickAriaOption(el, EventImpl = globalThis.Event) {
  if (!el) return false;
  if (typeof el.scrollIntoView === 'function') {
    try {
      el.scrollIntoView({ block: 'nearest' });
    } catch {
      // Ignore layout errors in test stubs.
    }
  }
  if (typeof el.dispatchEvent === 'function' && typeof EventImpl === 'function') {
    const MouseCtor = typeof globalThis.MouseEvent === 'function' ? globalThis.MouseEvent : EventImpl;
    el.dispatchEvent(new MouseCtor('mousedown', { bubbles: true, cancelable: true }));
    el.dispatchEvent(new MouseCtor('mouseup', { bubbles: true, cancelable: true }));
  }
  if (typeof el.click === 'function') {
    el.click();
    return true;
  }
  if (typeof el.dispatchEvent === 'function' && typeof EventImpl === 'function') {
    el.dispatchEvent(new EventImpl('click', { bubbles: true, cancelable: true }));
    return true;
  }
  return false;
}

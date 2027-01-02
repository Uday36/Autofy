import { collectElementsAcrossRoots } from './domTraversal.js';
import { classifyField } from './fieldClassifier.js';
import { scoreApplicationForm } from './formScorer.js';
import {
  extractGoogleFormsEntryId,
  getGoogleFormsCheckboxOptions,
  getGoogleFormsItemContainer,
  getGoogleFormsListboxOptions,
  getGoogleFormsQuestionMeta,
  getGoogleFormsRadioOptions,
  isGoogleFormsRequired,
  isGoogleFormsUrl,
  isInsideGoogleFormsDom,
} from './googleFormsHelper.js';
import { cleanSafeText, resolveFieldLabel } from './labelResolver.js';
import { getNormalizedInputType, isSensitiveField } from './sensitivityFilter.js';
import { detectFormStep } from '../multipage/stepDetector.js';
import {
  discoverRepeatableSections,
  isElementInsideRepeatableSection,
} from '../repeatable/repeatableSectionEngine.js';

export { collectElementsAcrossRoots };

const SUPPORTED_INPUT_TYPES = new Set([
  'text',
  'email',
  'tel',
  'url',
  'number',
  'date',
  'file',
  'radio',
  'checkbox',
  'search',
]);

const FIELD_SELECTOR = 'input, textarea, select';

const SITE_CHROME_AUTOMATION_RE =
  /language[-_]?selector|locale[-_]?selector|utility[-_]?menu|sign[-_]?in|cookie[-_]?banner|notifications?[-_]?button|help[-_]?button|settings[-_]?button/i;

/**
 * Excludes non-form site chrome such as Workday's top-right `languageSelectorButton`,
 * header navigation menus, and locale switchers so they are never treated as
 * application questions to answer.
 */
function isNonFormChromeElement(el) {
  if (!el) return false;
  const selfProbe = [
    el.getAttribute?.('data-automation-id') || '',
    el.getAttribute?.('id') || '',
    el.getAttribute?.('name') || '',
    el.getAttribute?.('aria-label') || '',
  ].join(' ');
  if (SITE_CHROME_AUTOMATION_RE.test(selfProbe)) return true;

  let cur = el;
  let depth = 0;
  let insideForm = false;
  let insideChrome = false;
  while (cur && depth < 12) {
    const tag = String(cur.tagName || '').toLowerCase();
    const role = String(cur.getAttribute?.('role') || '').toLowerCase();
    const autoId = String(cur.getAttribute?.('data-automation-id') || '');
    if (SITE_CHROME_AUTOMATION_RE.test(autoId)) return true;
    if (tag === 'form' || /formfield/i.test(autoId)) {
      insideForm = true;
      break;
    }
    if (
      tag === 'header' ||
      tag === 'nav' ||
      tag === 'footer' ||
      role === 'banner' ||
      role === 'navigation' ||
      role === 'contentinfo'
    ) {
      insideChrome = true;
    }
    cur = cur.parentElement;
    depth += 1;
  }
  return insideChrome && !insideForm;
}

const COUNTRY_COMBOBOX_EXCLUDE_REGEX =
  /\b(?:residence|birth|citizenship|nationality|origin|work|location)\b/i;

const COUNTRY_COMBOBOX_LABEL_REGEX =
  /^(?:country|country\s*code|dial\s*code|phone\s*country)(?:\s*\*|\s*\(.+\))?$/i;

const CONTAINER_STOP_TAGS = new Set(['form', 'body', 'html', 'main', 'section', 'article', 'fieldset']);

function extractDialCodeDigits(rawText = '') {
  const text = String(rawText || '').trim();
  if (!text) return '';
  const parenMatch = text.match(/\(\+(\d{1,3})\)/);
  if (parenMatch) return parenMatch[1];
  const plusMatch = text.match(/(?:^|\s)\+(\d{1,3})(?:\b|$)/);
  if (plusMatch) return plusMatch[1];
  return '';
}

function readSelectedOptionText(selectEl) {
  try {
    if (selectEl.selectedOptions && selectEl.selectedOptions.length > 0) {
      return String(selectEl.selectedOptions[0]?.textContent || selectEl.selectedOptions[0]?.label || '');
    }
    if (selectEl.options && Number.isInteger(selectEl.selectedIndex) && selectEl.selectedIndex >= 0) {
      const opt = selectEl.options[selectEl.selectedIndex];
      return String(opt?.textContent || opt?.label || '');
    }
  } catch {
    // Ignore minimal stub lookup failures.
  }
  return '';
}

/**
 * Inspects whether a phone input sits next to a separate country-code selector or prefix
 * (e.g., Apna/Workable phone country dialog button, Greenhouse adjacent Country combobox,
 * Workday/react-phone-input prefixes). Strictly read-only — never clicks or opens dropdowns.
 *
 * Returns `{ hasSibling, dialCode, source }` where `dialCode` is digits-only (e.g. `'91'`)
 * or `''` if the currently selected dial code cannot be reliably verified.
 */
export function inspectCountryCodeSibling(el) {
  const empty = { hasSibling: false, dialCode: '', source: null };
  if (!el) return empty;
  const parent = el.parentElement;
  if (!parent) return empty;

  const inspectCountryCodeNode = (node) => {
    if (!node || node === el) return null;
    const tag = String(node.tagName || '').toLowerCase();
    const role = String(node.getAttribute?.('role') || '').toLowerCase();
    const hasPopup = String(node.getAttribute?.('aria-haspopup') || '').toLowerCase();
    const ariaLabel = String(node.getAttribute?.('aria-label') || '').trim();
    const probe = [
      node.getAttribute?.('name') || '',
      node.getAttribute?.('id') || '',
      ariaLabel,
      node.getAttribute?.('data-testid') || '',
    ]
      .join(' ')
      .replace(/[_-]+/g, ' ');

    if (/(?:country|dial|isd|phone)[\s_-]*(?:code|prefix)/i.test(probe)) {
      const rawSelectText = tag === 'select' ? `${node.value || ''} ${readSelectedOptionText(node)}` : '';
      const dialCode = extractDialCodeDigits(
        rawSelectText || ariaLabel || node.value || node.textContent || ''
      );
      return {
        hasSibling: true,
        dialCode,
        source: tag === 'select' ? 'select' : role === 'combobox' ? 'combobox' : 'unknown',
      };
    }

    // Workable / Apna accessible button label: e.g.
    // "Change country for phone number, currently selected India (+91)"
    if (/(?:change|select|choose)\s+country\b.*\b(?:phone|number)\b/i.test(probe)) {
      const dialCode = extractDialCodeDigits(ariaLabel || node.textContent || '');
      return { hasSibling: true, dialCode, source: 'button' };
    }
    if (
      (tag === 'button' || role === 'button' || hasPopup === 'dialog') &&
      (/\bcountry\b.*\(\+\d{1,3}\)/i.test(ariaLabel) || /\(\+\d{1,3}\)/.test(ariaLabel))
    ) {
      const dialCode = extractDialCodeDigits(ariaLabel);
      return { hasSibling: true, dialCode, source: 'button' };
    }

    // Workday pill-based "Country Phone Code" + listbox "items selected" containing e.g.
    // "India (+91), press delete to clear value." (strictly read-only inspection).
    const autoIdRaw = String(node.getAttribute?.('data-automation-id') || '');
    if (
      (role === 'listbox' || /country[-_]?phone[-_]?code|phone[-_]?country|selecteditem|multiselectcontainer/i.test(autoIdRaw)) &&
      (/\bitems?\s*selected\b|\bcountry\s*phone\s*code\b/i.test(probe) ||
        /country[-_]?phone[-_]?code|phone[-_]?country|selecteditem/i.test(autoIdRaw))
    ) {
      const text = String(node.textContent || ariaLabel || '');
      const dialCode = extractDialCodeDigits(text);
      if (dialCode) {
        return { hasSibling: true, dialCode, source: 'listbox_pill' };
      }
    }

    // Greenhouse adjacent "Country" combobox (strictly read-only recognition; excludes
    // unrelated fields like "Country of residence").
    if (role === 'combobox' && !COUNTRY_COMBOBOX_EXCLUDE_REGEX.test(probe)) {
      const labelCandidate = (
        ariaLabel ||
        node.getAttribute?.('placeholder') ||
        node.getAttribute?.('name') ||
        ''
      ).trim();
      if (COUNTRY_COMBOBOX_LABEL_REGEX.test(labelCandidate)) {
        const dialCode = extractDialCodeDigits(
          `${node.value || ''} ${node.textContent || ''}`
        );
        return { hasSibling: true, dialCode, source: 'combobox' };
      }
    }

    if (tag === 'select' && /\+\d{1,3}/.test(String(node.value || ''))) {
      const dialCode = extractDialCodeDigits(`${node.value || ''} ${readSelectedOptionText(node)}`);
      return { hasSibling: true, dialCode, source: 'select' };
    }
    if (tag === 'span' || tag === 'div' || tag === 'button') {
      const text = String(node.textContent || '').trim();
      const match = text.match(/^\+(\d{1,3})$/);
      if (match) {
        return { hasSibling: true, dialCode: match[1], source: 'prefix_text' };
      }
    }
    return null;
  };

  // Walk up to 4 compact wrapper levels (e.g., nested React phone-field rows)
  // stopping at semantic boundaries, large containers, or unrelated inputs.
  const isUnrelatedInputInside = (node) => {
    if (!node?.querySelectorAll) return false;
    try {
      const inputs = node.querySelectorAll('input, select, textarea');
      for (const other of inputs) {
        if (other === el) continue;
        const otherType = String(other.getAttribute?.('type') || other.type || '').toLowerCase();
        const otherRole = String(other.getAttribute?.('role') || '').toLowerCase();
        if (otherRole === 'combobox') continue;
        if (otherType === 'email' || otherType === 'tel' || otherType === 'password' || otherType === 'url') {
          return true;
        }
        const otherProbe = [
          other.getAttribute?.('name') || '',
          other.getAttribute?.('aria-label') || '',
          other.getAttribute?.('placeholder') || '',
        ]
          .join(' ')
          .toLowerCase();
        if (otherProbe && !/(?:country|dial|isd|phone|code|prefix)/.test(otherProbe)) {
          return true;
        }
      }
    } catch {
      return false;
    }
    return false;
  };

  // Check node itself plus compact nested children (depth 2) inside phone wrappers.
  const checkSubtree = (node, depth = 0) => {
    if (!node || node === el || depth > 2) return null;
    const direct = inspectCountryCodeNode(node);
    if (direct) return direct;
    if (node.children) {
      const kids = Array.from(node.children);
      if (kids.length <= 6) {
        for (const kid of kids) {
          const found = checkSubtree(kid, depth + 1);
          if (found) return found;
        }
      }
    }
    return null;
  };

  const prev = checkSubtree(el.previousElementSibling);
  if (prev) return prev;
  const next = checkSubtree(el.nextElementSibling);
  if (next) return next;

  // Walk up to 6 wrapper levels (e.g., nested React/Workday phone-field rows)
  // stopping at semantic boundaries unless it's a Workday form-field fieldset.
  let current = parent;
  let prevBranch = el;
  let ancestorDepth = 0;
  while (current && ancestorDepth < 6) {
    const tag = String(current.tagName || '').toLowerCase();
    const curAutoId = String(current.getAttribute?.('data-automation-id') || '');
    const isPhoneFieldset =
      tag === 'fieldset' && /phone|country/i.test(`${curAutoId} ${current.getAttribute?.('aria-label') || ''}`);
    if (ancestorDepth > 0 && CONTAINER_STOP_TAGS.has(tag) && !isPhoneFieldset) {
      break;
    }
    if (current.children) {
      const groupChildren = Array.from(current.children);
      if (groupChildren.length > 10 && !isPhoneFieldset) {
        break;
      }
      for (const sib of groupChildren) {
        if (sib === prevBranch || sib === el) continue;
        if (ancestorDepth > 0 && isUnrelatedInputInside(sib)) continue;
        const found = checkSubtree(sib, 0);
        if (found) return found;
      }
    }
    prevBranch = current;
    current = current.parentElement;
    ancestorDepth += 1;
  }

  return empty;
}

/**
 * Boolean wrapper preserved for callers that only need to know whether a separate
 * country-code selector exists next to the phone input.
 */
export function detectCountryCodeSibling(el) {
  return inspectCountryCodeSibling(el).hasSibling;
}

function isNativeComboboxInput(el, inputType) {
  if (!el || inputType !== 'text') return false;
  if (el.getAttribute?.('list')) return false;
  const role = String(el.getAttribute?.('role') || '').toLowerCase();
  const ariaAuto = String(el.getAttribute?.('aria-autocomplete') || '').toLowerCase();
  if (role === 'combobox' || ariaAuto === 'list' || ariaAuto === 'both') return true;
  // Lever's location autocomplete (`#location-input.location-input`) clears free-typed text
  // unless an autocomplete suggestion is chosen manually.
  const idAttr = String(el.getAttribute?.('id') || '').toLowerCase();
  const cls = String(el.getAttribute?.('class') || '').toLowerCase();
  if (idAttr === 'location-input' && cls.includes('location-input')) return true;
  return false;
}

const SR_ONLY_CLASS_REGEX = /\b(?:sr-only|visually-hidden|screen-reader-text|a11y-hidden|offscreen)\b/i;

function isClippedZero(style) {
  if (!style) return false;
  const clip = String(style.clip || '').replace(/\s+/g, '').toLowerCase();
  if (/rect\(0(?:px)?,0(?:px)?,0(?:px)?,0(?:px)?\)/.test(clip)) {
    return true;
  }
  const clipPath = String(style.clipPath || '').replace(/\s+/g, '').toLowerCase();
  if (/inset\((?:50|100)%/.test(clipPath)) {
    return true;
  }
  return false;
}

function parsePxValue(raw) {
  if (typeof raw !== 'string') return null;
  const match = raw.trim().match(/^(-?\d+(?:\.\d+)?)px$/i);
  return match ? Number(match[1]) : null;
}

function isOffScreenPosition(style) {
  if (!style) return false;
  const pos = String(style.position || '').toLowerCase();
  if (pos !== 'absolute' && pos !== 'fixed') return false;
  const left = parsePxValue(style.left);
  const top = parsePxValue(style.top);
  if ((left !== null && left <= -1000) || (top !== null && top <= -1000)) {
    return true;
  }
  return false;
}

function isTinyHiddenBox(style) {
  if (!style) return false;
  const overflow = String(style.overflow || '').toLowerCase();
  if (overflow !== 'hidden' && overflow !== 'clip') return false;
  const width = parsePxValue(style.width);
  const height = parsePxValue(style.height);
  return width !== null && height !== null && width <= 1 && height <= 1;
}

function hasVisuallyHiddenClass(node) {
  const cls = String(node?.getAttribute?.('class') || node?.className || '');
  return Boolean(cls && SR_ONLY_CLASS_REGEX.test(cls));
}

function isNodeCssHidden(node, win, { allowZeroOpacity = false } = {}) {
  if (!node) return false;
  if (node.hidden || node.getAttribute?.('aria-hidden') === 'true') {
    return true;
  }

  const checkStyleObj = (style) => {
    if (!style) return false;
    if (style.display === 'none' || style.visibility === 'hidden') return true;
    if (!allowZeroOpacity && style.opacity === '0') return true;
    if (isClippedZero(style) || isOffScreenPosition(style) || isTinyHiddenBox(style)) {
      return true;
    }
    return false;
  };

  if (checkStyleObj(node.style)) return true;

  if (win && typeof win.getComputedStyle === 'function') {
    try {
      if (checkStyleObj(win.getComputedStyle(node))) return true;
    } catch {
      // Fallback gracefully on unusual DOM nodes.
    }
  }

  if (!allowZeroOpacity && hasVisuallyHiddenClass(node)) {
    return true;
  }

  return false;
}

function isHiddenFileInputInsideVisibleDropzone(el, win) {
  if (!el || getNormalizedInputType(el) !== 'file') return false;
  const parent = el.parentElement;
  if (!parent) return false;
  // Walk up to 2 ancestor wrappers looking for a visible upload button/dropzone.
  let cur = parent;
  let depth = 0;
  let foundVisibleZone = false;
  let zoneText = '';
  while (cur && depth < 2) {
    const tag = String(cur.tagName || '').toLowerCase();
    if (tag === 'body' || tag === 'html' || tag === 'form') break;
    if (!isNodeCssHidden(cur, win, { allowZeroOpacity: false })) {
      foundVisibleZone = true;
      zoneText = `${zoneText} ${cur.textContent || ''}`;
      break;
    }
    cur = cur.parentElement;
    depth += 1;
  }
  if (!foundVisibleZone) return false;
  // Ensure remaining ancestors above the visible dropzone are also visible.
  let anc = cur.parentElement;
  let ancDepth = 0;
  while (anc && ancDepth < 10) {
    if (isNodeCssHidden(anc, win, { allowZeroOpacity: false })) return false;
    anc = anc.parentElement;
    ancDepth += 1;
  }
  const probe = [
    el.getAttribute?.('name') || '',
    el.getAttribute?.('id') || '',
    el.getAttribute?.('aria-label') || '',
    zoneText,
  ].join(' ');
  return /\b(?:resume|cv|curriculum\s*vitae|upload|attach|browse|file)\b/i.test(probe);
}

function isElementVisible(el, win) {
  if (!el) return false;

  const inputType = getNormalizedInputType(el);
  if (inputType === 'hidden') {
    return false;
  }

  // Allow file inputs disguised visually inside styled dropzones (common on Zoho Recruit,
  // Greenhouse, Lever, Workday — including display:none inputs inside visible upload buttons).
  const isFileInput = inputType === 'file';

  if (isNodeCssHidden(el, win, { allowZeroOpacity: isFileInput })) {
    return isFileInput ? isHiddenFileInputInsideVisibleDropzone(el, win) : false;
  }

  // Reject truly zero-size elements (honeypots / collapsed wrappers) when layout metrics exist.
  if (!isFileInput && typeof el.getBoundingClientRect === 'function') {
    try {
      const rect = el.getBoundingClientRect();
      if (rect && rect.width === 0 && rect.height === 0) {
        return false;
      }
    } catch {
      // Ignore layout failures on unusual DOM nodes.
    }
  }

  // Walk ancestors for display:none, visibility:hidden, clipped, off-screen, or sr-only wrappers.
  let parent = el.parentElement;
  let depth = 0;
  while (parent && depth < 12) {
    if (isNodeCssHidden(parent, win, { allowZeroOpacity: isFileInput })) {
      return false;
    }
    parent = parent.parentElement;
    depth += 1;
  }

  return true;
}

function isFieldEditable(el) {
  if (!el) return false;
  if (el.disabled || el.hasAttribute?.('disabled')) return false;
  if (el.readOnly || el.hasAttribute?.('readonly')) return false;
  if (el.getAttribute?.('aria-disabled') === 'true') return false;
  return true;
}

function isFieldRequired(el) {
  if (!el) return false;
  if (el.required || el.hasAttribute?.('required')) return true;
  if (el.getAttribute?.('aria-required') === 'true') return true;
  return false;
}

/**
 * Collects surrounding fieldset legend and nearby consent copy for a checkbox so
 * legal agreements with terse labels (e.g., "Yes" / "I confirm") stay protected.
 */
export function extractCheckboxLegalContext(el) {
  if (!el) return '';
  const parts = [];
  let current = el.parentElement;
  let depth = 0;

  while (current && depth < 4) {
    const tag = String(current.tagName || '').toLowerCase();
    if (tag === 'form' || tag === 'body' || tag === 'main') break;

    const legend = current.querySelector?.(':scope > legend');
    if (legend?.textContent) {
      parts.push(cleanSafeText(legend.textContent, 160));
    }

    if (tag === 'fieldset' && current.textContent) {
      const fsText = cleanSafeText(current.textContent, 240);
      if (fsText) parts.push(fsText);
      break;
    }

    const prev = current.previousElementSibling;
    if (prev?.textContent) {
      const prevTag = String(prev.tagName || '').toLowerCase();
      if (['p', 'legend', 'h3', 'h4', 'div', 'span'].includes(prevTag)) {
        const text = cleanSafeText(prev.textContent, 180);
        if (text && text.length <= 180) parts.push(text);
      }
    }

    current = current.parentElement;
    depth += 1;
  }

  return cleanSafeText(parts.join(' '), 300);
}

function getNearestSectionHeading(el) {
  let current = el;
  let depth = 0;
  while (current && depth < 6) {
    const prev = current.previousElementSibling;
    if (prev) {
      const tag = String(prev.tagName || '').toLowerCase();
      if (['h1', 'h2', 'h3', 'h4', 'legend'].includes(tag)) {
        const text = cleanSafeText(prev.textContent || '', 100);
        if (text) return text;
      }
    }

    const parent = current.parentElement;
    if (!parent) break;

    const legend = parent.querySelector?.(':scope > legend');
    if (legend) {
      const text = cleanSafeText(legend.textContent || '', 100);
      if (text) return text;
    }

    current = parent;
    depth += 1;
  }
  return '';
}

/**
 * Encodes a stable, colon-safe locator key using only real DOM attributes.
 * Never returns raw index-based `pos:<type>:<index>` keys for autofill.
 */
export function buildFieldLocatorKey({
  id = '',
  dataTestId = '',
  dataAutomationId = '',
  dataQa = '',
  name = '',
  value = '',
  inputType = 'text',
  index = 0,
  gfEntryId = '',
  uniqueAriaLabelledBy = '',
}) {
  const cleanId = cleanSafeText(id, 128);
  if (cleanId) return { key: `id:${cleanId}`, unstable: false };

  const cleanTid = cleanSafeText(dataTestId, 128);
  if (cleanTid) return { key: `tid:${cleanTid}`, unstable: false };

  const cleanName = cleanSafeText(name, 160);
  if (cleanName) {
    if (inputType === 'radio' || inputType === 'checkbox') {
      const cleanVal = cleanSafeText(value, 120);
      if (!cleanVal) {
        return { key: `manual:${inputType}:${index}`, unstable: true };
      }
      return {
        key: `nameval:${encodeURIComponent(cleanName)}|${encodeURIComponent(cleanVal)}`,
        unstable: false,
      };
    }
    return {
      key: `name:${encodeURIComponent(cleanName)}`,
      unstable: false,
    };
  }

  const cleanAutoId = cleanSafeText(dataAutomationId, 160);
  if (cleanAutoId) {
    return { key: `auto:${encodeURIComponent(cleanAutoId)}`, unstable: false };
  }

  const cleanQa = cleanSafeText(dataQa, 160);
  if (cleanQa) {
    return { key: `qa:${encodeURIComponent(cleanQa)}`, unstable: false };
  }

  const cleanGfEntry = String(gfEntryId || '').trim();
  if (/^\d{5,20}$/.test(cleanGfEntry)) {
    return { key: `gfentry:${cleanGfEntry}`, unstable: false };
  }

  const cleanAriaLb = String(uniqueAriaLabelledBy || '').trim();
  if (cleanAriaLb) {
    return { key: `arialabel:${encodeURIComponent(cleanAriaLb)}`, unstable: false };
  }

  return { key: `manual:${inputType}:${index}`, unstable: true };
}

function getUniqueAttrValue(el, attrName, rootDoc) {
  const raw = String(el?.getAttribute?.(attrName) || '').trim();
  if (!raw || !rootDoc?.querySelectorAll) return '';
  try {
    const safeVal = raw.replace(/["\\]/g, '\\$&');
    const matches = rootDoc.querySelectorAll(`[${attrName}="${safeVal}"]`);
    return matches && matches.length === 1 ? raw : '';
  } catch {
    return '';
  }
}

function getUniqueAriaLabelledBy(el, rootDoc) {
  return getUniqueAttrValue(el, 'aria-labelledby', rootDoc);
}

function readNativeSelectOptions(selectEl, maxOptions = 60) {
  if (!selectEl?.options) return [];
  const list = [];
  const seen = new Set();
  const len = Math.min(selectEl.options.length, 200);
  for (let i = 0; i < len; i += 1) {
    const opt = selectEl.options[i];
    if (!opt || opt.disabled) continue;
    const label = cleanSafeText(opt.textContent || opt.label || '', 120);
    const value = cleanSafeText(opt.value || '', 120);
    if (!label && !value) continue;
    if (!value && /^(?:select|choose|--)/i.test(label)) continue;
    const key = (label || value).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({ label: label || value, value: value || label });
    if (list.length >= maxOptions) break;
  }
  return list;
}

function buildStableFieldKey(el, inputType, index, ownerDoc, isGoogleForms) {
  const hasCoreId =
    Boolean(el.getAttribute?.('id')) ||
    Boolean(el.getAttribute?.('data-testid')) ||
    Boolean(el.getAttribute?.('name'));
  const dataAutomationId = hasCoreId ? '' : getUniqueAttrValue(el, 'data-automation-id', ownerDoc);
  const dataQa = hasCoreId || dataAutomationId ? '' : getUniqueAttrValue(el, 'data-qa', ownerDoc);
  const gfEntryId = !hasCoreId && isGoogleForms ? extractGoogleFormsEntryId(el) : '';
  const uniqueAriaLabelledBy =
    !hasCoreId && !dataAutomationId && !dataQa && !gfEntryId
      ? getUniqueAriaLabelledBy(el, ownerDoc)
      : '';

  return buildFieldLocatorKey({
    id: el.getAttribute?.('id') || '',
    dataTestId: el.getAttribute?.('data-testid') || '',
    dataAutomationId,
    dataQa,
    name: el.getAttribute?.('name') || '',
    value: el.getAttribute?.('value') || '',
    inputType,
    index,
    gfEntryId,
    uniqueAriaLabelledBy,
  });
}

function readSafeCurrentValue(el, inputType) {
  if (inputType === 'file') {
    return el.files && el.files.length > 0 ? '[file selected]' : '';
  }

  if (inputType === 'checkbox' || inputType === 'radio') {
    return el.checked ? cleanSafeText(el.value || 'selected', 80) : '';
  }

  // Handles standard DOM values and React-controlled elements consistently.
  const raw = typeof el.value === 'string' ? el.value : el.getAttribute?.('value') || '';
  return cleanSafeText(raw, 200);
}

/**
 * Extracts company name and job title ONLY from reliable structured JobPosting
 * JSON-LD metadata — never guesses from arbitrary page headings.
 */
function extractReliableJobMetadata(doc) {
  const result = { companyName: null, jobTitle: null };
  if (!doc?.querySelectorAll) {
    return result;
  }

  try {
    const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
    for (const script of scripts) {
      const raw = script?.textContent || '';
      if (!raw.trim() || raw.length > 100_000) continue;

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
          result.jobTitle = cleanSafeText(node.title, 120) || null;
        }
        const orgName =
          typeof node.hiringOrganization === 'string'
            ? node.hiringOrganization
            : node.hiringOrganization?.name;
        if (!result.companyName && typeof orgName === 'string') {
          result.companyName = cleanSafeText(orgName, 120) || null;
        }

        if (result.jobTitle && result.companyName) {
          return result;
        }
      }
    }
  } catch {
    return result;
  }

  return result;
}

function collectHeadings(doc) {
  if (!doc?.querySelectorAll) {
    return [];
  }

  const headings = [];
  const seen = new Set();

  try {
    const nodes = doc.querySelectorAll('h1, h2, h3, legend');
    for (const node of nodes) {
      const text = cleanSafeText(node.textContent || '', 120);
      if (!text) continue;
      const key = text.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      headings.push(text);
      if (headings.length >= 25) break;
    }
  } catch {
    return headings;
  }

  return headings;
}

function resolveNativeGroupLabel(el, ownerDoc, optionLabels = []) {
  const optSet = new Set(optionLabels.map((o) => String(o || '').trim().toLowerCase()));
  let cur = el?.parentElement;
  let depth = 0;
  while (cur && depth < 6) {
    const tag = String(cur.tagName || '').toLowerCase();
    const role = String(cur.getAttribute?.('role') || '').toLowerCase();
    if (tag === 'fieldset') {
      const legend = cur.querySelector?.('legend');
      const txt = cleanSafeText(legend?.textContent || '', 160);
      if (txt) return txt;
    }
    if (role === 'radiogroup' || role === 'group') {
      const ariaLabel = cleanSafeText(cur.getAttribute?.('aria-label') || '', 160);
      if (ariaLabel && !optSet.has(ariaLabel.toLowerCase())) return ariaLabel;
      const labelledBy = String(cur.getAttribute?.('aria-labelledby') || '').trim();
      if (labelledBy && ownerDoc?.getElementById) {
        const parts = labelledBy
          .split(/\s+/)
          .map((id) => cleanSafeText(ownerDoc.getElementById(id)?.textContent || '', 120))
          .filter(Boolean);
        const joined = cleanSafeText(parts.join(' '), 160);
        if (joined && !optSet.has(joined.toLowerCase())) return joined;
      }
    }
    const header = cur.querySelector?.(':scope > .question, :scope > .group-label, :scope > [data-question]');
    if (header) {
      const txt = cleanSafeText(header.textContent || '', 160);
      if (txt && !optSet.has(txt.toLowerCase())) return txt;
    }
    cur = cur.parentElement;
    depth += 1;
  }
  return '';
}

function buildNativeChoiceGroupMap(candidates, win) {
  const groupBuckets = new Map();
  for (const entry of candidates) {
    const el = entry?.el || entry;
    const ownerDoc = entry?.root || null;
    if (!el) continue;
    const inputType = getNormalizedInputType(el);
    if (inputType !== 'radio' && inputType !== 'checkbox') continue;
    if (!isElementVisible(el, win) || !isFieldEditable(el)) continue;
    const name = cleanSafeText(el.getAttribute?.('name') || '', 160);
    if (!name) continue;
    const formRef = el.form || null;
    let bucketKey = `${inputType}::${name}`;
    let formMap = groupBuckets.get(ownerDoc);
    if (!formMap) {
      formMap = new Map();
      groupBuckets.set(ownerDoc, formMap);
    }
    let nameMap = formMap.get(formRef);
    if (!nameMap) {
      nameMap = new Map();
      formMap.set(formRef, nameMap);
    }
    if (!nameMap.has(bucketKey)) nameMap.set(bucketKey, []);
    nameMap.get(bucketKey).push({ el, ownerDoc, inputType, name });
  }

  const infoByEl = new WeakMap();
  for (const [, formMap] of groupBuckets) {
    for (const [, nameMap] of formMap) {
      for (const [, items] of nameMap) {
        if (items.length < 2) continue;
        const options = [];
        for (const item of items) {
          const optLabel = resolveFieldLabel(item.el, item.ownerDoc).label;
          const optValue = cleanSafeText(item.el.getAttribute?.('value') || item.el.value || '', 120);
          options.push({
            label: optLabel && optLabel !== 'Unlabeled field' ? optLabel : optValue,
            value: optValue || optLabel,
            checked: Boolean(item.el.checked),
          });
        }
        const groupLabel = resolveNativeGroupLabel(
          items[0].el,
          items[0].ownerDoc,
          options.map((o) => o.label)
        );
        const info = {
          groupName: items[0].name,
          groupLabel,
          groupOptions: options,
          legalContext:
            items[0].inputType === 'checkbox'
              ? cleanSafeText(`${groupLabel} ${options.map((o) => o.label).join(' ')}`, 300)
              : '',
        };
        for (const item of items) {
          infoByEl.set(item.el, info);
        }
      }
    }
  }
  return infoByEl;
}

export function scanDocumentForms({
  doc = globalThis.document,
  win = globalThis.window,
  url = '',
  adapterId = 'generic',
} = {}) {
  if (!doc || typeof doc.querySelectorAll !== 'function') {
    return {
      ok: false,
      error: 'Document is unavailable for scanning.',
      fields: [],
      summary: { total: 0, required: 0, optional: 0, categories: {} },
      isApplicationPage: false,
      confidence: 0,
      reasons: ['Document unavailable.'],
      companyName: null,
      jobTitle: null,
      adapterId,
      scannedAt: new Date().toISOString(),
    };
  }

  const effectiveUrl = url || win?.location?.href || '';
  let domain = null;
  try {
    if (effectiveUrl) {
      domain = new URL(effectiveUrl).hostname.replace(/^www\./i, '');
    }
  } catch {
    domain = null;
  }

  const isGoogleForms =
    adapterId === 'google-forms' || isGoogleFormsUrl(effectiveUrl) || isInsideGoogleFormsDom(doc);
  const handledAriaWidgets = new WeakSet();
  const repeatableSections = isGoogleForms ? [] : discoverRepeatableSections(doc, win);

  const seenElements = new WeakSet();
  const seenById = new Map();
  const fields = [];
  let ignoredSensitiveCount = 0;

  let candidates = [];
  try {
    candidates = collectElementsAcrossRoots(doc, FIELD_SELECTOR);
  } catch {
    candidates = [];
  }

  const nativeChoiceGroups = buildNativeChoiceGroupMap(candidates, win);

  let index = 0;
  for (const entry of candidates) {
    const el = entry?.el || entry;
    const ownerDoc = entry?.root || doc;
    index += 1;
    if (!el || seenElements.has(el)) continue;
    seenElements.add(el);
    if (isNonFormChromeElement(el)) continue;

    const inputType = getNormalizedInputType(el);
    if (inputType === 'password') {
      if (isElementVisible(el, win) && isFieldEditable(el)) {
        ignoredSensitiveCount += 1;
      }
      continue;
    }

    if (inputType !== 'textarea' && inputType !== 'select' && !SUPPORTED_INPUT_TYPES.has(inputType)) {
      continue;
    }

    if (!isElementVisible(el, win)) continue;
    if (!isFieldEditable(el)) continue;

    let { label, method, labelConfidence, description = '' } = resolveFieldLabel(el, ownerDoc);
    let gfContainer = null;
    let gfMeta = null;
    if (isGoogleForms) {
      gfContainer = getGoogleFormsItemContainer(el);
      gfMeta = getGoogleFormsQuestionMeta(gfContainer);
      if (gfMeta.label && (method === 'none' || method === 'name_or_id' || method === 'aria-labelledby' || label === 'Unlabeled field')) {
        label = gfMeta.label;
        method = 'google_forms_heading';
        labelConfidence = 0.96;
      }
      if (!description && gfMeta.description) {
        description = gfMeta.description;
      }
    }

    const nativeGroupInfo =
      inputType === 'radio' || inputType === 'checkbox'
        ? nativeChoiceGroups.get(el) || null
        : null;
    if (isSensitiveField(el, nativeGroupInfo?.groupLabel ? `${nativeGroupInfo.groupLabel} ${label}` : label, { allowGender: true, allowDob: true, allowNationality: true, allowPassportStatus: true })) {
      ignoredSensitiveCount += 1;
      continue;
    }

    let { key: id, unstable: locatorUnstable } = buildStableFieldKey(
      el,
      inputType,
      index,
      ownerDoc,
      isGoogleForms
    );
    const sectionHeading = getNearestSectionHeading(el);
    if (seenById.has(id)) {
      const existingField = seenById.get(id);
      const isDistinctRepeatingEntry =
        existingField &&
        ((existingField.sectionHeading || '') !== sectionHeading || existingField.label !== label);
      if (!isDistinctRepeatingEntry) {
        continue;
      }
      // Preserve distinct repeating-section fields as unstable manual entries rather than dropping them.
      id = `manual:${inputType}:${index}`;
      locatorUnstable = true;
    }

    const name = cleanSafeText(el.getAttribute?.('name') || '', 160);
    const placeholder = cleanSafeText(el.getAttribute?.('placeholder') || '', 120);
    const autocomplete = cleanSafeText(el.getAttribute?.('autocomplete') || '', 60).toLowerCase();
    const rawMaxLen = el.getAttribute?.('maxlength');
    const parsedMaxLen = rawMaxLen !== null && rawMaxLen !== undefined ? Number(rawMaxLen) : Number(el.maxLength);
    const maxLength = Number.isInteger(parsedMaxLen) && parsedMaxLen > 0 ? parsedMaxLen : null;
    const inputMode = cleanSafeText(el.getAttribute?.('inputmode') || '', 30).toLowerCase();
    const pattern = cleanSafeText(el.getAttribute?.('pattern') || '', 160);
    const required = isGoogleForms
      ? isGoogleFormsRequired(el, gfContainer)
      : isFieldRequired(el);
    const currentValue = readSafeCurrentValue(el, inputType);
    const selectOptions = inputType === 'select' ? readNativeSelectOptions(el) : [];
    const isCombobox = isNativeComboboxInput(el, inputType);
    const legalContext = inputType === 'checkbox' ? extractCheckboxLegalContext(el) : '';
    const countryCodeInfo =
      inputType === 'tel' || /\b(?:phone|mobile|telephone|contact\s*number)\b/i.test(label)
        ? inspectCountryCodeSibling(el)
        : { hasSibling: false, dialCode: '', source: null };
    const hasCountryCodeSibling = countryCodeInfo.hasSibling;
    const sectionKind = /\beducation|school|university|academic\b/i.test(sectionHeading)
      ? 'education'
      : /\bexperience|employment|work\s*history|job\b/i.test(sectionHeading)
        ? 'experience'
        : /\bproject/i.test(sectionHeading)
          ? 'projects'
          : /\bcertificat|license/i.test(sectionHeading)
            ? 'certifications'
            : null;

    const { category, confidence } = classifyField({
      type: inputType,
      label,
      name,
      id: el.getAttribute?.('id') || '',
      placeholder,
      sectionHeading,
      labelConfidence,
    });

    const isAutofillHelperFile =
      inputType === 'file' && AUTOFILL_HELPER_FILE_REGEX.test(`${label} ${description} ${sectionHeading}`);

    const insideRepeatableSection = isElementInsideRepeatableSection(el, repeatableSections);
    const fieldEntry = {
      id,
      label,
      name,
      type: inputType,
      category,
      required,
      currentValue,
      confidence,
      detectionMethod: method,
      editable: true,
      ...(insideRepeatableSection ? { insideRepeatableSection: true } : {}),
      ...(isAutofillHelperFile ? { isAutofillHelperFile: true } : {}),
      ...(selectOptions.length > 0 ? { options: selectOptions } : {}),
      ...(description ? { description } : {}),
      ...(placeholder ? { placeholder } : {}),
      ...(maxLength ? { maxLength } : {}),
      ...(inputMode ? { inputMode } : {}),
      ...(pattern ? { pattern } : {}),
      ...(autocomplete && autocomplete !== 'off' && autocomplete !== 'on' ? { autocomplete } : {}),
      ...(sectionHeading ? { sectionHeading } : {}),
      ...(sectionKind ? { sectionKind } : {}),
      ...(legalContext ? { legalContext } : nativeGroupInfo?.legalContext ? { legalContext: nativeGroupInfo.legalContext } : {}),
      ...(nativeGroupInfo ? { groupName: nativeGroupInfo.groupName, groupOptions: nativeGroupInfo.groupOptions } : {}),
      ...(nativeGroupInfo?.groupLabel ? { groupLabel: nativeGroupInfo.groupLabel } : {}),
      ...(locatorUnstable ? { locatorUnstable: true } : {}),
      ...(isCombobox ? { isCombobox: true } : {}),
      ...(hasCountryCodeSibling ? { hasCountryCodeSibling: true } : {}),
      ...(countryCodeInfo.dialCode ? { detectedCountryCode: countryCodeInfo.dialCode } : {}),
    };
    seenById.set(id, fieldEntry);
    fields.push(fieldEntry);
  }

  // Google Forms custom ARIA controls (radio groups, checkbox groups, listbox dropdowns).
  if (isGoogleForms && typeof doc.querySelectorAll === 'function') {
    const gfItems = collectElementsAcrossRoots(doc, '[role="listitem"], [data-params]');
    const seenGfContainers = new WeakSet();

    for (const entry of gfItems) {
      const container = entry?.el || entry;
      const ownerDoc = entry?.root || doc;
      if (!container || seenGfContainers.has(container)) continue;
      const itemContainer = getGoogleFormsItemContainer(container) || container;
      if (seenGfContainers.has(itemContainer)) continue;
      seenGfContainers.add(itemContainer);

      if (!isElementVisible(itemContainer, win)) continue;

      const gfMeta = getGoogleFormsQuestionMeta(itemContainer);
      const entryId = extractGoogleFormsEntryId(itemContainer);
      const buildGfLocator = (fallbackEl, controlType) => {
        if (/^\d{5,20}$/.test(entryId)) {
          return { key: `gfentry:${entryId}`, unstable: false };
        }
        if (gfMeta.headingId) {
          return { key: `gfitem:${encodeURIComponent(gfMeta.headingId)}`, unstable: false };
        }
        const uniqueAria = getUniqueAriaLabelledBy(fallbackEl, ownerDoc);
        if (uniqueAria) {
          return { key: `arialabel:${encodeURIComponent(uniqueAria)}`, unstable: false };
        }
        index += 1;
        return { key: `manual:${controlType}:${index}`, unstable: true };
      };

      // 1. Radio group
      const radioGroupEl = itemContainer.querySelector?.('[role="radiogroup"]');
      if (radioGroupEl && !handledAriaWidgets.has(radioGroupEl) && isElementVisible(radioGroupEl, win)) {
        const options = getGoogleFormsRadioOptions(radioGroupEl);
        if (options.length > 0) {
          const label = gfMeta.label || resolveFieldLabel(radioGroupEl, ownerDoc).label;
          if (!isSensitiveField(radioGroupEl, label, { allowButtonTag: true, allowGender: true, allowDob: true })) {
            const { key: id, unstable: locatorUnstable } = buildGfLocator(radioGroupEl, 'radio-group');
            if (!seenById.has(id)) {
              handledAriaWidgets.add(radioGroupEl);
              for (const opt of options) handledAriaWidgets.add(opt.el);
              const checkedOpt = options.find((o) => o.checked);
              const { category, confidence } = classifyField({
                type: 'radio',
                label,
                name: entryId,
                id,
                placeholder: '',
                labelConfidence: gfMeta.label ? 0.96 : 0.75,
              });
              const fieldEntry = {
                id,
                label,
                name: entryId,
                type: 'radio-group',
                category,
                required: isGoogleFormsRequired(radioGroupEl, itemContainer),
                currentValue: checkedOpt ? checkedOpt.label : '',
                options: options.map(({ label: l, value: v, checked }) => ({ label: l, value: v, checked })),
                confidence,
                detectionMethod: 'google_forms_radiogroup',
                editable: true,
                ...(gfMeta.description ? { description: gfMeta.description } : {}),
                ...(locatorUnstable ? { locatorUnstable: true } : {}),
              };
              seenById.set(id, fieldEntry);
              fields.push(fieldEntry);
            }
          } else {
            ignoredSensitiveCount += 1;
            handledAriaWidgets.add(radioGroupEl);
          }
        }
        continue;
      }

      // 2. Listbox dropdown
      const listboxEl = itemContainer.querySelector?.('[role="listbox"]');
      if (listboxEl && !handledAriaWidgets.has(listboxEl) && isElementVisible(listboxEl, win)) {
        const options = getGoogleFormsListboxOptions(listboxEl);
        if (options.length > 0) {
          const label = gfMeta.label || resolveFieldLabel(listboxEl, ownerDoc).label;
          if (!isSensitiveField(listboxEl, label, { allowButtonTag: true, allowGender: true, allowDob: true })) {
            const { key: id, unstable: locatorUnstable } = buildGfLocator(listboxEl, 'custom-select');
            if (!seenById.has(id)) {
              handledAriaWidgets.add(listboxEl);
              const selectedOpt = options.find((o) => o.selected);
              const { category, confidence } = classifyField({
                type: 'select',
                label,
                name: entryId,
                id,
                placeholder: '',
                labelConfidence: gfMeta.label ? 0.96 : 0.75,
              });
              const fieldEntry = {
                id,
                label,
                name: entryId,
                type: 'custom-select',
                category,
                required: isGoogleFormsRequired(listboxEl, itemContainer),
                currentValue: selectedOpt ? selectedOpt.label : '',
                options: options.map(({ label: l, value: v, selected }) => ({ label: l, value: v, selected })),
                confidence,
                detectionMethod: 'google_forms_listbox',
                editable: true,
                ...(gfMeta.description ? { description: gfMeta.description } : {}),
                ...(locatorUnstable ? { locatorUnstable: true } : {}),
              };
              seenById.set(id, fieldEntry);
              fields.push(fieldEntry);
            }
          } else {
            ignoredSensitiveCount += 1;
            handledAriaWidgets.add(listboxEl);
          }
        }
        continue;
      }

      // 3. Checkbox group
      const checkboxOptions = getGoogleFormsCheckboxOptions(itemContainer);
      if (checkboxOptions.length > 0 && checkboxOptions.some((o) => !handledAriaWidgets.has(o.el))) {
        const label = gfMeta.label || resolveFieldLabel(checkboxOptions[0].el, ownerDoc).label;
        const legalContext = cleanSafeText(
          `${label} ${gfMeta.description || ''} ${checkboxOptions.map((o) => o.label).join(' ')}`,
          300
        );
        if (!isSensitiveField(checkboxOptions[0].el, label, { allowButtonTag: true, allowGender: true, allowDob: true })) {
          const { key: id, unstable: locatorUnstable } = buildGfLocator(checkboxOptions[0].el, 'checkbox-group');
          if (!seenById.has(id)) {
            for (const opt of checkboxOptions) handledAriaWidgets.add(opt.el);
            const checkedLabels = checkboxOptions.filter((o) => o.checked).map((o) => o.label);
            const { category, confidence } = classifyField({
              type: 'checkbox',
              label,
              name: entryId,
              id,
              placeholder: '',
              labelConfidence: gfMeta.label ? 0.96 : 0.75,
            });
            const fieldEntry = {
              id,
              label,
              name: entryId,
              type: 'checkbox-group',
              category,
              required: isGoogleFormsRequired(checkboxOptions[0].el, itemContainer),
              currentValue: checkedLabels.join(', '),
              options: checkboxOptions.map(({ label: l, value: v, checked }) => ({ label: l, value: v, checked })),
              confidence,
              detectionMethod: 'google_forms_checkboxgroup',
              editable: true,
              ...(gfMeta.description ? { description: gfMeta.description } : {}),
              ...(legalContext ? { legalContext } : {}),
              ...(locatorUnstable ? { locatorUnstable: true } : {}),
            };
            seenById.set(id, fieldEntry);
            fields.push(fieldEntry);
          }
        } else {
          ignoredSensitiveCount += 1;
          for (const opt of checkboxOptions) handledAriaWidgets.add(opt.el);
        }
      }
    }
  }

  // Generic ARIA radio groups, listbox dropdowns & checkbox groups across ALL ATS/career pages
  // (Greenhouse, Workday, Ashby, SmartRecruiters, LinkedIn Easy Apply, custom React apps).
  // Only promotes controls that have BOTH real selectable options AND a stable unique locator.
  if (!isGoogleForms && typeof doc.querySelectorAll === 'function') {
    const ariaNodes = collectElementsAcrossRoots(doc, '[role="radiogroup"], [role="listbox"], [role="group"]');
    for (const entry of ariaNodes) {
      const el = entry?.el || entry;
      const ownerDoc = entry?.root || doc;
      if (!el || handledAriaWidgets.has(el) || !isElementVisible(el, win)) continue;
      if (isNonFormChromeElement(el)) continue;
      const tag = String(el.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') continue;

      const role = String(el.getAttribute?.('role') || '').toLowerCase();
      if (role === 'radiogroup' && el.querySelector?.('input[type="radio"]')) continue;
      if (role === 'group' && el.querySelector?.('input[type="checkbox"]')) continue;

      const options =
        role === 'radiogroup'
          ? getGoogleFormsRadioOptions(el)
          : role === 'group'
            ? getGoogleFormsCheckboxOptions(el)
            : getGoogleFormsListboxOptions(el);
      if (role === 'group' ? options.length < 2 : options.length === 0) continue;

      const { label, labelConfidence, description = '' } = resolveFieldLabel(el, ownerDoc);
      if (!label || label === 'Unlabeled field') continue;

      if (isSensitiveField(el, label, { allowButtonTag: true, allowGender: true, allowDob: true })) {
        ignoredSensitiveCount += 1;
        handledAriaWidgets.add(el);
        continue;
      }

      const controlType =
        role === 'radiogroup'
          ? 'radio-group'
          : role === 'group'
            ? 'checkbox-group'
            : 'custom-select';

      const { key: id, unstable: locatorUnstable } = buildStableFieldKey(
        el,
        controlType,
        (index += 1),
        ownerDoc,
        false
      );
      if (locatorUnstable || seenById.has(id)) continue;

      handledAriaWidgets.add(el);
      for (const opt of options) {
        if (opt.el) handledAriaWidgets.add(opt.el);
      }

      const activeOpt =
        controlType === 'radio-group'
          ? options.find((o) => o.checked)
          : controlType === 'custom-select'
            ? options.find((o) => o.selected)
            : null;
      const checkedLabels =
        controlType === 'checkbox-group'
          ? options.filter((o) => o.checked).map((o) => o.label)
          : [];
      const legalContext =
        controlType === 'checkbox-group'
          ? cleanSafeText(`${label} ${description} ${options.map((o) => o.label).join(' ')}`, 300)
          : '';
      const { category, confidence } = classifyField({
        type: controlType === 'radio-group' ? 'radio' : controlType === 'checkbox-group' ? 'checkbox' : 'select',
        label,
        name: el.getAttribute?.('name') || '',
        id,
        placeholder: '',
        labelConfidence,
      });

      const fieldEntry = {
        id,
        label,
        name: cleanSafeText(el.getAttribute?.('name') || '', 160),
        type: controlType,
        category,
        required: isFieldRequired(el),
        currentValue:
          controlType === 'checkbox-group'
            ? checkedLabels.join(', ')
            : activeOpt
              ? activeOpt.label
              : '',
        options: options.map(({ label: l, value: v, checked, selected }) =>
          controlType === 'custom-select'
            ? { label: l, value: v, selected: Boolean(selected) }
            : { label: l, value: v, checked: Boolean(checked) }
        ),
        confidence,
        detectionMethod:
          controlType === 'radio-group'
            ? 'aria_radiogroup'
            : controlType === 'checkbox-group'
              ? 'aria_checkboxgroup'
              : 'aria_listbox',
        editable: true,
        ...(legalContext ? { legalContext } : {}),
        ...(description ? { description } : {}),
      };
      seenById.set(id, fieldEntry);
      fields.push(fieldEntry);
    }
  }

  const headings = collectHeadings(doc);
  const { isApplicationPage, confidence, reasons } = scoreApplicationForm({
    fields,
    headings,
    url: effectiveUrl,
  });

  const metadata = extractReliableJobMetadata(doc);
  const { items: unsupportedFields, summary: unsupportedSummary } =
    detectUnsupportedCustomFieldsWithSummary(doc, win, handledAriaWidgets);
  const stepInfo = detectFormStep({
    doc,
    win,
    url: effectiveUrl,
    fields,
    headings,
  });

  const categories = {};
  const sectionsSet = new Set();
  let requiredCount = 0;
  for (const field of fields) {
    categories[field.category] = (categories[field.category] || 0) + 1;
    if (field.required) requiredCount += 1;
    if (field.sectionHeading) sectionsSet.add(field.sectionHeading);
  }
  const sectionsDetected = Array.from(sectionsSet).slice(0, 20);

  return {
    ok: true,
    domain,
    adapterId,
    isApplicationPage,
    confidence,
    reasons,
    companyName: metadata.companyName,
    jobTitle: metadata.jobTitle,
    stepInfo,
    sectionsDetected,
    unsupportedFields,
    unsupportedSummary,
    fields,
    summary: {
      total: fields.length,
      required: requiredCount,
      optional: fields.length - requiredCount,
      ignoredSensitive: ignoredSensitiveCount,
      categories,
    },
    scannedAt: new Date().toISOString(),
  };
}

/**
 * Safely discovers lazy-loaded or collapsed application form sections ONLY when
 * explicitly requested by the user starting Fill Application.
 *
 * Strictly safe:
 * - Expands only native closed `<details>` elements containing form inputs (never clicks arbitrary buttons or Submit/Next).
 * - Steps gently through the scrollable document to reveal IntersectionObserver-gated lazy inputs, then restores scroll position.
 */
export async function expandAndDiscoverFormSections({
  doc = globalThis.document,
  win = globalThis.window,
  waitFn = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  maxSteps = 4,
} = {}) {
  const expandedCount = { value: 0 };
  try {
    const detailsNodes = doc?.querySelectorAll?.('details:not([open])') || [];
    for (const det of Array.from(detailsNodes).slice(0, 12)) {
      if (det.querySelector?.('input, textarea, select')) {
        det.open = true;
        expandedCount.value += 1;
      }
    }
  } catch {
    // Ignore read-only DOM nodes.
  }

  const startY = Number(win?.scrollY ?? 0);
  const scrollHeight = Number(doc?.documentElement?.scrollHeight || doc?.body?.scrollHeight || 0);
  const viewH = Number(win?.innerHeight || 800);
  if (typeof win?.scrollTo === 'function' && scrollHeight > viewH * 1.4) {
    const steps = Math.min(maxSteps, Math.ceil(scrollHeight / Math.max(viewH, 600)));
    for (let i = 1; i <= steps; i += 1) {
      const targetY = Math.min(scrollHeight - viewH, Math.round((scrollHeight / steps) * i));
      try {
        win.scrollTo({ top: targetY, behavior: 'instant' });
      } catch {
        win.scrollTo(0, targetY);
      }
      await waitFn(90);
    }
    try {
      win.scrollTo({ top: startY, behavior: 'instant' });
    } catch {
      win.scrollTo(0, startY);
    }
    await waitFn(60);
  }

  return { expandedDetails: expandedCount.value };
}

const AUTOFILL_HELPER_FILE_REGEX =
  /\b(?:autofill\s+(?:from|with)\s+resume|easy\s*apply|parse\s+resume|import\s+(?:from\s+)?resume|quick\s+apply)\b/i;

const UNSUPPORTED_WIDGET_SELECTOR = [
  '[role="combobox"]',
  '[aria-haspopup="listbox"]',
  '[aria-haspopup="menu"]',
  '[aria-haspopup="dialog"]',
  '[role="listbox"]',
  '[role="radiogroup"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="spinbutton"]',
  '[contenteditable="true"]',
].join(', ');

const MAX_REPORTED_UNSUPPORTED = 50;

const NON_FORM_POPUP_LABEL_REGEX =
  /^(?:close|dismiss|cancel|submit|apply|next|continue|back|previous|search|share|sign\s*in|log\s*in|log\s*out|account|profile|settings|help|cookies?|privacy\s*settings|main\s*menu|navigation|menu)$/i;

const FORM_RELEVANT_POPUP_REGEX =
  /\b(?:country|phone|dial|code|date|month|year|day|select|choose|dropdown|option|location|city|state|degree|school|university|skill|language|source|currency)\b/i;

function isInsideFormElement(el) {
  let current = el?.parentElement;
  let depth = 0;
  while (current && depth < 12) {
    if (String(current.tagName || '').toLowerCase() === 'form') {
      return true;
    }
    current = current.parentElement;
    depth += 1;
  }
  return false;
}

/**
 * Identifies visible custom ARIA widgets (custom dropdowns, comboboxes, Workday
 * spinbuttons, switches, checkboxes, rich-text editors, and form-relevant menu/dialog
 * pickers) that Autofy intentionally skips so users understand why they must complete
 * them manually. Never truncates silently — includes an accurate summary entry when
 * total exceeds MAX_REPORTED_UNSUPPORTED.
 */
function detectUnsupportedCustomFieldsWithSummary(doc, win, handledAriaWidgets = null) {
  const allItems = [];
  const seen = new WeakSet();
  let nodes = [];
  try {
    nodes = collectElementsAcrossRoots(doc, UNSUPPORTED_WIDGET_SELECTOR);
  } catch {
    return { items: [], summary: { total: 0, displayed: 0, omitted: 0 } };
  }

  for (const entry of nodes) {
    const el = entry?.el || entry;
    const ownerDoc = entry?.root || doc;
    if (!el || seen.has(el) || handledAriaWidgets?.has(el)) continue;
    seen.add(el);

    const tag = String(el.tagName || '').toLowerCase();
    // Skip native <input>/<select>/<textarea> already handled by the main scanner.
    if (tag === 'input' || tag === 'select' || tag === 'textarea') continue;
    if (!isElementVisible(el, win)) continue;

    const role = String(el.getAttribute?.('role') || '').toLowerCase();
    // Skip custom radiogroup wrappers that contain native radio inputs handled directly.
    if (role === 'radiogroup' && el.querySelector?.('input[type="radio"]')) continue;

    const { label } = resolveFieldLabel(el, ownerDoc);
    if (isSensitiveField(el, label, { allowButtonTag: true })) continue;

    const isContentEditable = el.getAttribute?.('contenteditable') === 'true';
    const hasPopup = String(el.getAttribute?.('aria-haspopup') || '').toLowerCase();

    // Avoid false positives on generic navigation/close/help menu or dialog triggers outside forms.
    if ((hasPopup === 'menu' || hasPopup === 'dialog') && role !== 'combobox' && role !== 'listbox') {
      const trimmedLabel = String(label || '').trim();
      if (NON_FORM_POPUP_LABEL_REGEX.test(trimmedLabel)) continue;
      if (!isInsideFormElement(el) && !FORM_RELEVANT_POPUP_REGEX.test(trimmedLabel)) {
        continue;
      }
    }

    let reason = 'Custom widget requires manual input.';
    let reportedRole = isContentEditable ? 'contenteditable' : role || hasPopup || 'listbox';

    if (isContentEditable) {
      reason = 'Rich-text editor is not autofilled automatically for safety.';
    } else if (role === 'spinbutton') {
      reason = 'Custom date/numeric spinbutton control — enter this value manually on the page.';
    } else if (role === 'checkbox') {
      reason = 'Custom checkbox control — review and toggle manually on the page.';
    } else if (role === 'switch') {
      reason = 'Custom switch control — review and toggle manually on the page.';
    } else if (role === 'radiogroup') {
      reason = 'Custom radio group is skipped — select the option manually on the page.';
    } else if (hasPopup === 'dialog') {
      reportedRole = 'dialog-picker';
      reason = 'Custom picker dialog is skipped to avoid selecting an incorrect option.';
    } else if (role === 'combobox' || role === 'listbox' || hasPopup === 'listbox' || hasPopup === 'menu') {
      reason = 'Custom dropdown is skipped to avoid selecting an incorrect option.';
    }

    allItems.push({
      label: label || 'Custom field',
      role: reportedRole,
      reason,
    });
  }

  // Detect non-ARIA plain Yes/No button toggle groups (common on Ashby forms).
  try {
    const groupNodes = collectElementsAcrossRoots(doc, 'div[role="group"], fieldset');
    for (const entry of groupNodes) {
      const groupEl = entry?.el || entry;
      const ownerDoc = entry?.root || doc;
      if (!groupEl || seen.has(groupEl) || handledAriaWidgets?.has(groupEl)) continue;
      if (!isElementVisible(groupEl, win)) continue;
      if (groupEl.querySelector?.('input, select, textarea, [role="radio"], [role="checkbox"]')) continue;
      const buttons = groupEl.querySelectorAll ? Array.from(groupEl.querySelectorAll('button')) : [];
      if (buttons.length === 2) {
        const texts = buttons.map((b) => String(b.textContent || b.getAttribute?.('aria-label') || '').trim().toLowerCase());
        if (texts.includes('yes') && texts.includes('no')) {
          const { label } = resolveFieldLabel(groupEl, ownerDoc);
          if (label && label !== 'Unlabeled field' && !isSensitiveField(groupEl, label, { allowButtonTag: true })) {
            seen.add(groupEl);
            allItems.push({
              label,
              role: 'button-group',
              reason: 'Custom Yes/No toggle buttons require manual selection on the page.',
            });
          }
        }
      }
    }
  } catch {
    // Ignore unsupported group query failures on minimal stubs.
  }

  const total = allItems.length;
  if (total <= MAX_REPORTED_UNSUPPORTED) {
    return { items: allItems, summary: { total, displayed: total, omitted: 0 } };
  }

  const omitted = total - MAX_REPORTED_UNSUPPORTED;
  const displayedItems = allItems.slice(0, MAX_REPORTED_UNSUPPORTED);
  displayedItems.push({
    label: `+${omitted} more custom control${omitted === 1 ? '' : 's'}`,
    role: 'summary',
    reason: `${total} total unsupported custom controls detected on this page (${omitted} omitted from list). Review the page manually.`,
  });

  return {
    items: displayedItems,
    summary: { total, displayed: MAX_REPORTED_UNSUPPORTED, omitted },
  };
}

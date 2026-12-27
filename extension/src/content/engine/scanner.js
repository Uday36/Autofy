import { collectElementsAcrossRoots } from './domTraversal.js';
import { classifyField } from './fieldClassifier.js';
import { scoreApplicationForm } from './formScorer.js';
import { cleanSafeText, resolveFieldLabel } from './labelResolver.js';
import { getNormalizedInputType, isSensitiveField } from './sensitivityFilter.js';
import { detectFormStep } from '../multipage/stepDetector.js';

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

  let current = parent;
  let prevBranch = el;
  let ancestorDepth = 0;
  while (current && ancestorDepth < 4) {
    const tag = String(current.tagName || '').toLowerCase();
    if (ancestorDepth > 0 && CONTAINER_STOP_TAGS.has(tag)) {
      break;
    }
    if (current.children) {
      const groupChildren = Array.from(current.children);
      if (groupChildren.length > 6) {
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
  return role === 'combobox' || ariaAuto === 'list' || ariaAuto === 'both';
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

function isElementVisible(el, win) {
  if (!el) return false;

  const inputType = getNormalizedInputType(el);
  if (inputType === 'hidden') {
    return false;
  }

  // Allow file inputs disguised visually inside styled dropzones (common on job boards).
  const isFileInput = inputType === 'file';

  if (isNodeCssHidden(el, win, { allowZeroOpacity: isFileInput })) {
    return false;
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
export function buildFieldLocatorKey({ id = '', dataTestId = '', name = '', value = '', inputType = 'text', index = 0 }) {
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

  return { key: `manual:${inputType}:${index}`, unstable: true };
}

function buildStableFieldKey(el, inputType, index) {
  return buildFieldLocatorKey({
    id: el.getAttribute?.('id') || '',
    dataTestId: el.getAttribute?.('data-testid') || '',
    name: el.getAttribute?.('name') || '',
    value: el.getAttribute?.('value') || '',
    inputType,
    index,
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

  let index = 0;
  for (const entry of candidates) {
    const el = entry?.el || entry;
    const ownerDoc = entry?.root || doc;
    index += 1;
    if (!el || seenElements.has(el)) continue;
    seenElements.add(el);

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

    const { label, method, labelConfidence, description = '' } = resolveFieldLabel(el, ownerDoc);

    if (isSensitiveField(el, label)) {
      ignoredSensitiveCount += 1;
      continue;
    }

    let { key: id, unstable: locatorUnstable } = buildStableFieldKey(el, inputType, index);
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
    const required = isFieldRequired(el);
    const currentValue = readSafeCurrentValue(el, inputType);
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
      ...(description ? { description } : {}),
      ...(autocomplete && autocomplete !== 'off' && autocomplete !== 'on' ? { autocomplete } : {}),
      ...(sectionHeading ? { sectionHeading } : {}),
      ...(sectionKind ? { sectionKind } : {}),
      ...(legalContext ? { legalContext } : {}),
      ...(locatorUnstable ? { locatorUnstable: true } : {}),
      ...(isCombobox ? { isCombobox: true } : {}),
      ...(hasCountryCodeSibling ? { hasCountryCodeSibling: true } : {}),
      ...(countryCodeInfo.dialCode ? { detectedCountryCode: countryCodeInfo.dialCode } : {}),
    };
    seenById.set(id, fieldEntry);
    fields.push(fieldEntry);
  }

  const headings = collectHeadings(doc);
  const { isApplicationPage, confidence, reasons } = scoreApplicationForm({
    fields,
    headings,
    url: effectiveUrl,
  });

  const metadata = extractReliableJobMetadata(doc);
  const { items: unsupportedFields, summary: unsupportedSummary } =
    detectUnsupportedCustomFieldsWithSummary(doc, win);
  const stepInfo = detectFormStep({
    doc,
    win,
    url: effectiveUrl,
    fields,
    headings,
  });

  const categories = {};
  let requiredCount = 0;
  for (const field of fields) {
    categories[field.category] = (categories[field.category] || 0) + 1;
    if (field.required) requiredCount += 1;
  }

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
function detectUnsupportedCustomFieldsWithSummary(doc, win) {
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
    if (!el || seen.has(el)) continue;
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

import { LEGAL_CHECKBOX_PATTERNS } from './autofillConstants.js';
import {
  clickAriaOption,
  getGoogleFormsCheckboxOptions,
  getGoogleFormsListboxOptions,
  getGoogleFormsRadioOptions,
} from '../engine/googleFormsHelper.js';
import { getNormalizedInputType } from '../engine/sensitivityFilter.js';
import { extractCheckboxLegalContext } from '../engine/scanner.js';
import { formatPhoneForElement, isPhoneField } from './phoneHelper.js';

const SELECT_SYNONYM_GROUPS = [
  // Gender (used strictly when matched from an approved Personal Answer Library answer)
  ['male', 'man'],
  ['female', 'woman'],
  ['non-binary', 'nonbinary', 'non binary'],
  ['prefer not to say', 'decline to answer', 'decline to self-identify'],
  // Months
  ['jan', 'january'],
  ['feb', 'february'],
  ['mar', 'march'],
  ['apr', 'april'],
  ['may', 'may'],
  ['jun', 'june'],
  ['jul', 'july'],
  ['aug', 'august'],
  ['sep', 'sept', 'september'],
  ['oct', 'october'],
  ['nov', 'november'],
  ['dec', 'december'],
  // Degrees
  ['btech', 'b tech', 'bachelor of technology', "bachelor's degree", 'bachelors degree', 'bachelor degree', 'undergraduate'],
  ['be', 'b e', 'bachelor of engineering'],
  ['bs', 'b s', 'bsc', 'b sc', 'bachelor of science'],
  ['ba', 'b a', 'bachelor of arts'],
  ['bca', 'bachelor of computer applications'],
  ['mtech', 'm tech', 'master of technology'],
  ['ms', 'm s', 'msc', 'm sc', 'master of science'],
  ['ma', 'm a', 'master of arts'],
  ['mca', 'master of computer applications'],
  ['mba', 'master of business administration'],
  ['phd', 'ph d', 'doctor of philosophy', 'doctorate'],
  // Countries
  ['us', 'usa', 'united states', 'united states of america'],
  ['uk', 'gb', 'gbr', 'united kingdom', 'great britain'],
  ['in', 'ind', 'india'],
  ['can', 'canada'],
  ['au', 'aus', 'australia'],
  ['de', 'deu', 'germany'],
  ['fr', 'fra', 'france'],
  ['sg', 'sgp', 'singapore'],
  // Common US & Indian states
  ['ca', 'california'],
  ['tx', 'texas'],
  ['ny', 'new york'],
  ['wa', 'washington'],
  ['fl', 'florida'],
  ['il', 'illinois'],
  ['ma', 'massachusetts'],
  ['nj', 'new jersey'],
  ['ga', 'georgia'],
  ['nc', 'north carolina'],
  ['va', 'virginia'],
  ['co', 'colorado'],
  ['ka', 'karnataka'],
  ['mh', 'maharashtra'],
  ['dl', 'delhi', 'new delhi'],
  ['tn', 'tamil nadu'],
  ['ts', 'tg', 'telangana'],
  ['up', 'uttar pradesh'],
  ['wb', 'west bengal'],
  ['gj', 'gujarat'],
  ['kl', 'kerala'],
  ['rj', 'rajasthan'],
];

function normalizeOptionText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeSynonymKey(value) {
  return normalizeOptionText(value)
    .replace(/[.,()]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function areSynonyms(targetKey, optionKey) {
  if (!targetKey || !optionKey) return false;
  if (targetKey === optionKey) return true;
  for (const group of SELECT_SYNONYM_GROUPS) {
    if (group.includes(targetKey) && group.includes(optionKey)) {
      return true;
    }
  }
  return false;
}

function isYesNoPhraseMatch(targetNorm, optionNorm) {
  if (!targetNorm || !optionNorm) return false;
  if (targetNorm === 'yes') {
    return /^yes(?:[,:;\s-]|$)/i.test(optionNorm);
  }
  if (targetNorm === 'no') {
    return /^no(?:[,:;\s-]|$)/i.test(optionNorm);
  }
  return false;
}

/**
 * Checks whether a single option label/value safely matches a desired answer
 * via exact equality, curated synonyms (Male<->Man, B.Tech<->Bachelor of Technology,
 * Jun<->June), or strict Yes/No phrase boundary (never weak substring matching).
 */
export function doesChoiceOptionMatch(optionText, targetValue) {
  const optNorm = normalizeOptionText(optionText);
  const targetNorm = normalizeOptionText(targetValue);
  if (!optNorm || !targetNorm) return false;
  if (optNorm === targetNorm) return true;
  if (areSynonyms(normalizeSynonymKey(targetNorm), normalizeSynonymKey(optNorm))) return true;
  if (isYesNoPhraseMatch(targetNorm, optNorm)) return true;
  return false;
}

function getNativeValueSetter(el, inputType) {
  if (typeof globalThis.Object?.getOwnPropertyDescriptor !== 'function') {
    return null;
  }

  let proto = null;
  if (inputType === 'textarea' && typeof globalThis.HTMLTextAreaElement !== 'undefined') {
    proto = globalThis.HTMLTextAreaElement.prototype;
  } else if (inputType === 'select' && typeof globalThis.HTMLSelectElement !== 'undefined') {
    proto = globalThis.HTMLSelectElement.prototype;
  } else if (typeof globalThis.HTMLInputElement !== 'undefined') {
    proto = globalThis.HTMLInputElement.prototype;
  }

  const descriptor = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;
  return typeof descriptor?.set === 'function' ? descriptor.set : null;
}

function dispatchValueEvents(el, inputType, EventImpl = globalThis.Event) {
  if (typeof EventImpl !== 'function' || typeof el.dispatchEvent !== 'function') {
    return;
  }

  el.dispatchEvent(new EventImpl('input', { bubbles: true }));
  el.dispatchEvent(new EventImpl('change', { bubbles: true }));
  el.dispatchEvent(new EventImpl('blur', { bubbles: false }));
}

function getNativeCheckedSetter() {
  if (
    typeof globalThis.Object?.getOwnPropertyDescriptor !== 'function' ||
    typeof globalThis.HTMLInputElement === 'undefined'
  ) {
    return null;
  }
  const descriptor = Object.getOwnPropertyDescriptor(
    globalThis.HTMLInputElement.prototype,
    'checked'
  );
  return typeof descriptor?.set === 'function' ? descriptor.set : null;
}

function resetReactValueTracker(el, previousValue) {
  try {
    const tracker = el?._valueTracker;
    if (tracker && typeof tracker.setValue === 'function') {
      tracker.setValue(previousValue);
    }
  } catch {
    // Ignore non-standard tracker implementations.
  }
}

function setElementValueSafely(el, inputType, value, EventImpl) {
  if (typeof EventImpl === 'function' && typeof el.dispatchEvent === 'function') {
    el.dispatchEvent(new EventImpl('focus', { bubbles: false }));
  }

  const previousValue = el.value;
  const nativeSetter = getNativeValueSetter(el, inputType);
  if (nativeSetter) {
    try {
      nativeSetter.call(el, value);
    } catch {
      el.value = value;
    }
  } else {
    el.value = value;
  }
  resetReactValueTracker(el, previousValue);
  dispatchValueEvents(el, inputType, EventImpl);
}

function setElementCheckedSafely(el, checked, EventImpl) {
  if (typeof EventImpl === 'function' && typeof el.dispatchEvent === 'function') {
    el.dispatchEvent(new EventImpl('focus', { bubbles: false }));
  }
  const previousChecked = String(Boolean(el.checked));
  const nativeSetter = getNativeCheckedSetter();
  if (nativeSetter) {
    try {
      nativeSetter.call(el, Boolean(checked));
    } catch {
      el.checked = Boolean(checked);
    }
  } else {
    el.checked = Boolean(checked);
  }
  resetReactValueTracker(el, previousChecked);
  dispatchValueEvents(el, 'checkbox', EventImpl);
}

/**
 * Matches targetValue strictly against actual <select> option values or labels.
 * Never selects arbitrary default options.
 */
export function findMatchingSelectOption(selectEl, targetValue) {
  const targetNorm = normalizeOptionText(targetValue);
  if (!targetNorm || !selectEl?.options) {
    return null;
  }

  const targetKey = normalizeSynonymKey(targetNorm);
  const canPartialMatch = targetNorm.length >= 4;
  let synonymMatch = null;
  let synonymCount = 0;
  let partialMatch = null;
  let partialCount = 0;

  // Single pass over live options: skip disabled entries, short-circuit immediately on exact match,
  // and collect unambiguous synonym/partial candidates without allocating intermediate arrays.
  const rawOptions = selectEl.options;
  const len = rawOptions.length;
  for (let i = 0; i < len; i += 1) {
    const option = rawOptions[i];
    if (!option || option.disabled) continue;

    const optVal = normalizeOptionText(option.value);
    const optText = normalizeOptionText(option.textContent || option.label);
    if (!optVal && !optText) continue;

    if ((optVal && optVal === targetNorm) || (optText && optText === targetNorm)) {
      return option;
    }

    if (targetKey && synonymCount < 2) {
      const optValKey = normalizeSynonymKey(optVal);
      const optTextKey = normalizeSynonymKey(optText);
      if (areSynonyms(targetKey, optValKey) || areSynonyms(targetKey, optTextKey)) {
        synonymMatch = option;
        synonymCount += 1;
      }
    }

    if (canPartialMatch && partialCount < 2 && optText && optText.startsWith(`${targetNorm} `)) {
      partialMatch = option;
      partialCount += 1;
    } else if (
      (targetNorm === 'yes' || targetNorm === 'no') &&
      partialCount < 2 &&
      optText &&
      isYesNoPhraseMatch(targetNorm, optText)
    ) {
      partialMatch = option;
      partialCount += 1;
    }
  }

  if (synonymCount === 1) {
    return synonymMatch;
  }
  if (partialCount === 1) {
    return partialMatch;
  }

  return null;
}

function findBestAriaOption(options = [], targetValue = '') {
  const targetNorm = normalizeOptionText(targetValue);
  if (!targetNorm || !options.length) return null;
  const targetKey = normalizeSynonymKey(targetNorm);

  // 1. Exact label or value match
  for (const opt of options) {
    if (normalizeOptionText(opt.label) === targetNorm || normalizeOptionText(opt.value) === targetNorm) {
      return opt;
    }
  }
  // 2. Unambiguous synonym match
  const synMatches = options.filter(
    (opt) => areSynonyms(targetKey, normalizeSynonymKey(opt.label)) || areSynonyms(targetKey, normalizeSynonymKey(opt.value))
  );
  if (synMatches.length === 1) return synMatches[0];
  // 3. Strict Yes/No phrase match (e.g. "Yes" -> "Yes, I agree", never "Yesterday" or "None")
  if (targetNorm === 'yes' || targetNorm === 'no') {
    const ynMatches = options.filter(
      (opt) =>
        isYesNoPhraseMatch(targetNorm, normalizeOptionText(opt.label)) ||
        isYesNoPhraseMatch(targetNorm, normalizeOptionText(opt.value))
    );
    if (ynMatches.length === 1) return ynMatches[0];
  }
  // 4. Unambiguous prefix/substring match for longer values
  if (targetNorm.length >= 3) {
    const partialMatches = options.filter((opt) => {
      const optNorm = normalizeOptionText(opt.label);
      return optNorm.startsWith(`${targetNorm} `) || optNorm.includes(`(${targetNorm})`);
    });
    if (partialMatches.length === 1) return partialMatches[0];
  }
  return null;
}

/**
 * Matches multi-select checkbox target values (array or comma/newline-separated string)
 * strictly against real checkbox options.
 */
export function matchAriaCheckboxOptions(options = [], rawValue = '') {
  const targets = Array.isArray(rawValue)
    ? rawValue.map((v) => String(v || '').trim()).filter(Boolean)
    : String(rawValue || '')
        .split(/[\n,;]+/)
        .map((v) => v.trim())
        .filter(Boolean);

  if (!targets.length || !options.length) return [];
  const matched = [];
  const seen = new Set();

  for (const target of targets) {
    const hit = findBestAriaOption(options, target);
    if (hit && !seen.has(hit.el)) {
      seen.add(hit.el);
      matched.push(hit);
    }
  }
  return matched;
}

/**
 * Applies a single approved value to a non-sensitive, editable element (including
 * Google Forms ARIA radio groups, checkbox groups, and listbox dropdowns).
 * Returns { applied, expectedValue, reason } — never reports success without
 * subsequent verification via fillVerifier.js.
 */
export function applyValueToElement(
  el,
  value,
  {
    label = '',
    expectedType = '',
    EventImpl = globalThis.Event,
    hasCountryCodeSibling = false,
  } = {}
) {
  if (!el) {
    return { applied: false, reason: 'Field element is no longer present on the page.' };
  }

  const inputType = expectedType || getNormalizedInputType(el);
  const strValue = String(value ?? '').trim();

  // Google Forms / ARIA radio group
  if (inputType === 'radio-group') {
    const options = getGoogleFormsRadioOptions(el);
    const matched = findBestAriaOption(options, strValue);
    if (!matched) {
      return {
        applied: false,
        manualRequired: true,
        reason: 'No matching radio option found for this answer.',
      };
    }
    if (matched.checked) {
      return {
        applied: true,
        alreadySelected: true,
        expectedValue: matched.label,
        controlKind: 'radio-group',
        targetEl: matched.el,
      };
    }
    clickAriaOption(matched.el, EventImpl);
    return {
      applied: true,
      expectedValue: matched.label,
      controlKind: 'radio-group',
      targetEl: matched.el,
    };
  }

  // Google Forms / ARIA checkbox group
  if (inputType === 'checkbox-group') {
    const probe = `${label} ${el.textContent || ''}`.slice(0, 400);
    if (LEGAL_CHECKBOX_PATTERNS.test(probe)) {
      return {
        applied: false,
        manualRequired: true,
        reason: 'Legal agreements and declarations must be checked manually.',
      };
    }
    const options = getGoogleFormsCheckboxOptions(el);
    const matchedOptions = matchAriaCheckboxOptions(options, value);
    if (matchedOptions.length === 0) {
      return {
        applied: false,
        manualRequired: true,
        reason: 'No matching checkbox option found for this answer.',
      };
    }
    for (const opt of matchedOptions) {
      if (!opt.checked) {
        clickAriaOption(opt.el, EventImpl);
      }
    }
    return {
      applied: true,
      expectedValue: matchedOptions.map((o) => o.label).join(', '),
      controlKind: 'checkbox-group',
      targetEls: matchedOptions.map((o) => o.el),
    };
  }

  // Google Forms / ARIA listbox dropdown
  if (inputType === 'custom-select') {
    const options = getGoogleFormsListboxOptions(el);
    const matched = findBestAriaOption(options, strValue);
    if (!matched) {
      return {
        applied: false,
        manualRequired: true,
        reason: 'No matching option found in this dropdown.',
      };
    }
    if (matched.selected) {
      return {
        applied: true,
        alreadySelected: true,
        expectedValue: matched.label,
        controlKind: 'custom-select',
        targetEl: matched.el,
      };
    }
    // Open the listbox first (required by Google Forms Closure/Wiz menus) then click option.
    if (el.getAttribute?.('aria-expanded') !== 'true') {
      clickAriaOption(el, EventImpl);
    }
    clickAriaOption(matched.el, EventImpl);
    return {
      applied: true,
      expectedValue: matched.label,
      controlKind: 'custom-select',
      targetEl: matched.el,
    };
  }

  if (inputType === 'file') {
    return {
      applied: false,
      manualRequired: true,
      reason: 'Browser security requires selecting resume files manually.',
    };
  }

  // Native inputs configured as ARIA combobox / autocomplete dropdowns often wipe
  // free-typed text on blur unless an option is chosen manually from the popup list.
  const roleAttr = String(el.getAttribute?.('role') || '').toLowerCase();
  const ariaAuto = String(el.getAttribute?.('aria-autocomplete') || '').toLowerCase();
  const hasNativeDatalist = Boolean(el.getAttribute?.('list'));
  if (
    inputType === 'text' &&
    !hasNativeDatalist &&
    (roleAttr === 'combobox' || ariaAuto === 'list' || ariaAuto === 'both')
  ) {
    return {
      applied: false,
      manualRequired: true,
      reason: 'Autocomplete dropdown requires selecting an option manually on the page.',
    };
  }

  if (inputType === 'select') {
    const matchedOption = findMatchingSelectOption(el, strValue);
    if (!matchedOption) {
      return {
        applied: false,
        manualRequired: true,
        reason: 'No matching option found in this dropdown.',
      };
    }

    setElementValueSafely(el, inputType, matchedOption.value, EventImpl);
    return { applied: true, expectedValue: String(matchedOption.value) };
  }

  if (inputType === 'radio') {
    if (
      !strValue ||
      (!doesChoiceOptionMatch(el.value, strValue) && !doesChoiceOptionMatch(label, strValue))
    ) {
      return {
        applied: false,
        manualRequired: true,
        reason: 'Radio option does not clearly match the saved profile value.',
      };
    }

    setElementCheckedSafely(el, true, EventImpl);
    return { applied: true, expectedValue: true, isBoolean: true };
  }

  if (inputType === 'checkbox') {
    const legalContext = extractCheckboxLegalContext(el);
    const probe = `${label} ${el.getAttribute?.('name') || ''} ${el.getAttribute?.('id') || ''} ${legalContext}`;
    if (LEGAL_CHECKBOX_PATTERNS.test(probe)) {
      return {
        applied: false,
        manualRequired: true,
        reason: 'Legal agreements and declarations must be checked manually.',
      };
    }

    const labelNorm = normalizeOptionText(label);
    const targetNorm = normalizeOptionText(strValue);
    if (!targetNorm || (labelNorm !== targetNorm && normalizeOptionText(el.value) !== targetNorm)) {
      return {
        applied: false,
        manualRequired: true,
        reason: 'Checkbox meaning does not clearly match a saved profile value.',
      };
    }

    setElementCheckedSafely(el, true, EventImpl);
    return { applied: true, expectedValue: true, isBoolean: true };
  }

  if (inputType === 'number' && !/^-?\d+(?:\.\d+)?$/.test(strValue)) {
    return {
      applied: false,
      manualRequired: true,
      reason: 'Value is not valid for a numeric field.',
    };
  }

  // Date inputs require strict ISO YYYY-MM-DD (never guess ambiguous MM/DD vs DD/MM).
  if (inputType === 'date') {
    const isoMatch = strValue.match(/^(\d{4}-\d{2}-\d{2})/);
    if (!isoMatch) {
      return {
        applied: false,
        manualRequired: true,
        reason: 'Date format is ambiguous or unsupported; select the date manually.',
      };
    }
    setElementValueSafely(el, inputType, isoMatch[1], EventImpl);
    return { applied: true, expectedValue: isoMatch[1] };
  }

  const phoneField = isPhoneField(el, label);
  let valueToApply = phoneField
    ? formatPhoneForElement(strValue, el, { hasCountryCodeSibling })
    : strValue;

  if (
    !phoneField &&
    inputType === 'url' &&
    valueToApply &&
    !/^https?:\/\//i.test(valueToApply) &&
    /^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*$/i.test(valueToApply)
  ) {
    valueToApply = `https://${valueToApply}`;
  }

  setElementValueSafely(el, inputType, valueToApply, EventImpl);
  return {
    applied: true,
    expectedValue: valueToApply,
    isPhone: phoneField,
    rawExpected: phoneField ? strValue : '',
  };
}

/**
 * Scrolls to and visually highlights a field so the user can complete it manually
 * (never clicks or submits the field).
 */
export function highlightFieldElement(el) {
  if (!el) {
    return false;
  }

  try {
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (typeof el.focus === 'function') {
      el.focus({ preventScroll: true });
    }
    if (el.style) {
      const prevOutline = el.style.outline;
      const prevOutlineOffset = el.style.outlineOffset;
      el.setAttribute?.('data-autofy-highlight', '1');
      el.style.outline = '2px solid #4f46e5';
      el.style.outlineOffset = '2px';
      setTimeout(() => {
        if (el.style) {
          el.style.outline = prevOutline;
          el.style.outlineOffset = prevOutlineOffset;
        }
        el.removeAttribute?.('data-autofy-highlight');
      }, 2500);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Pure phone normalization & verification helpers for international and national
 * phone inputs (including portals with separate country-code selectors or maxlength=10).
 * Never fabricates digits or invents a country code that the user did not provide.
 */

const KNOWN_DIAL_CODES = [
  '971', // UAE
  '966', // Saudi Arabia
  '353', // Ireland
  '91', // India
  '44', // UK
  '61', // Australia
  '65', // Singapore
  '49', // Germany
  '33', // France
  '31', // Netherlands
  '81', // Japan
  '86', // China
  '55', // Brazil
  '52', // Mexico
  '1', // US / Canada
];

const PHONE_LABEL_REGEX =
  /\b(?:phone|mobile|telephone|cell|contact\s*number|whatsapp)\b/i;

export function isPhoneField(el, label = '') {
  if (!el) return false;
  const type = String(el.getAttribute?.('type') || el.type || '').trim().toLowerCase();
  if (type === 'tel') return true;
  const autocomplete = String(el.getAttribute?.('autocomplete') || '').toLowerCase();
  if (autocomplete.includes('tel')) return true;

  const probe = [
    label,
    el.getAttribute?.('name') || '',
    el.getAttribute?.('id') || '',
    el.getAttribute?.('aria-label') || '',
    el.getAttribute?.('placeholder') || '',
  ]
    .join(' ')
    .replace(/[_-]+/g, ' ');

  return PHONE_LABEL_REGEX.test(probe);
}

/**
 * Extracts digits and separates a known leading country dial code only when
 * the value unmistakably carries one (either explicit "+" prefix or extra length).
 */
export function parsePhoneParts(rawPhone = '') {
  const cleaned = String(rawPhone || '').trim();
  const digits = cleaned.replace(/\D/g, '');
  const hasPlus = /^\s*\+/.test(cleaned);

  if (!digits) {
    return { raw: cleaned, digits: '', dialCode: '', nationalDigits: '', hasPlus: false };
  }

  for (const code of KNOWN_DIAL_CODES) {
    if (hasPlus && digits.startsWith(code) && digits.length >= code.length + 7) {
      return {
        raw: cleaned,
        digits,
        dialCode: code,
        nationalDigits: digits.slice(code.length),
        hasPlus: true,
      };
    }
    // Without "+", only strip a known dial code when total length exceeds 10 digits
    // (e.g. "919876543210" -> dialCode "91", nationalDigits "9876543210").
    if (!hasPlus && code.length >= 2 && digits.startsWith(code) && digits.length === code.length + 10) {
      return {
        raw: cleaned,
        digits,
        dialCode: code,
        nationalDigits: digits.slice(code.length),
        hasPlus: false,
      };
    }
    if (!hasPlus && code === '1' && digits.startsWith('1') && digits.length === 11) {
      return {
        raw: cleaned,
        digits,
        dialCode: '1',
        nationalDigits: digits.slice(1),
        hasPlus: false,
      };
    }
  }

  return {
    raw: cleaned,
    digits,
    dialCode: '',
    nationalDigits: digits,
    hasPlus,
  };
}

function getNumericMaxLength(el) {
  const rawAttr = el?.getAttribute?.('maxlength');
  const parsed = rawAttr !== null && rawAttr !== undefined ? Number(rawAttr) : Number(el?.maxLength);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function patternRequiresDigitsOnly(el) {
  const pattern = String(el?.getAttribute?.('pattern') || el?.pattern || '');
  if (!pattern) return false;
  return /^(?:\^)?(?:\[0-9\]|\\d)(?:\{\d+(?:,\d*)?\}|\+)(?:\$)?$/.test(pattern.trim());
}

/**
 * Formats a user's real phone number safely to match target input constraints:
 * - If maxlength === 10, digits-only pattern, or an adjacent country-code control exists,
 *   uses national digits (e.g. "+91 98765 43210" -> "9876543210").
 * - Otherwise preserves the user's cleaned original phone string.
 */
export function formatPhoneForElement(rawPhone, el, { hasCountryCodeSibling = false } = {}) {
  const parts = parsePhoneParts(rawPhone);
  if (!parts.raw) return '';

  const maxLength = getNumericMaxLength(el);
  const inputMode = String(el?.getAttribute?.('inputmode') || '').toLowerCase();
  const digitsOnly = patternRequiresDigitsOnly(el) || inputMode === 'numeric';

  if (hasCountryCodeSibling && parts.nationalDigits) {
    return parts.nationalDigits;
  }

  if (maxLength !== null && parts.raw.length > maxLength) {
    if (parts.nationalDigits && parts.nationalDigits.length <= maxLength) {
      return parts.nationalDigits;
    }
    if (parts.digits && parts.digits.length <= maxLength) {
      return parts.digits;
    }
  }

  if (maxLength === 10 && parts.nationalDigits.length === 10) {
    return parts.nationalDigits;
  }

  if (digitsOnly) {
    return parts.nationalDigits.length === 10 ? parts.nationalDigits : parts.digits;
  }

  return parts.raw;
}

/**
 * Checks whether a detected adjacent country-code selector reliably matches the
 * dial code in the user's saved phone number. Never modifies or clicks the selector.
 */
export function checkPhoneCountryCodeMatch(rawPhone, countryCodeInfo = null) {
  if (!countryCodeInfo?.hasSibling) {
    return { ok: true, verifiable: true, matchedDialCode: '' };
  }

  const detectedDialCode = String(countryCodeInfo.dialCode || '').replace(/\D/g, '');
  const expectedDialCode = parsePhoneParts(rawPhone).dialCode;

  if (!detectedDialCode) {
    return {
      ok: false,
      verifiable: false,
      reason:
        'Separate country-code selector is present and its selected value could not be verified. Confirm the country code and phone number manually.',
    };
  }

  if (!expectedDialCode) {
    return {
      ok: false,
      verifiable: false,
      reason: `Separate country-code selector (+${detectedDialCode}) is present, but your saved phone number has no country code to verify against it. Fill manually.`,
    };
  }

  if (detectedDialCode !== expectedDialCode) {
    return {
      ok: false,
      verifiable: false,
      reason: `Country-code selector is set to +${detectedDialCode}, which does not match your saved phone number (+${expectedDialCode}). Select the matching country code manually.`,
    };
  }

  return { ok: true, verifiable: true, matchedDialCode: detectedDialCode };
}

/**
 * Compares an existing phone field value against the user's saved phone number
 * using normalized digit equality while preserving Priority 8A country-code safety.
 */
export function arePhoneValuesEquivalent(existingPhone, desiredPhone, countryCodeInfo = null) {
  const existingRaw = String(existingPhone ?? '').trim();
  const desiredRaw = String(desiredPhone ?? '').trim();

  if (!existingRaw || !desiredRaw) {
    return { match: false, normalizedMatch: false, countryMismatch: false };
  }

  if (countryCodeInfo?.hasSibling) {
    const countryCheck = checkPhoneCountryCodeMatch(desiredRaw, countryCodeInfo);
    if (!countryCheck.ok) {
      return {
        match: false,
        normalizedMatch: false,
        countryMismatch: true,
        reason: countryCheck.reason,
      };
    }
  }

  if (existingRaw.toLowerCase() === desiredRaw.toLowerCase()) {
    return { match: true, normalizedMatch: false, countryMismatch: false };
  }

  const existingParts = parsePhoneParts(existingRaw);
  const desiredParts = parsePhoneParts(desiredRaw);

  if (!existingParts.digits || !desiredParts.digits) {
    return { match: false, normalizedMatch: false, countryMismatch: false };
  }

  if (existingParts.digits === desiredParts.digits) {
    return { match: true, normalizedMatch: true, countryMismatch: false };
  }

  if (
    desiredParts.nationalDigits.length >= 7 &&
    existingParts.nationalDigits === desiredParts.nationalDigits &&
    (!existingParts.dialCode ||
      !desiredParts.dialCode ||
      existingParts.dialCode === desiredParts.dialCode)
  ) {
    return { match: true, normalizedMatch: true, countryMismatch: false };
  }

  return { match: false, normalizedMatch: false, countryMismatch: false };
}

/**
 * Verifies a filled phone field strictly by normalized digit equality and,
 * when a separate country-code selector is present, requires a verified matching
 * dial code before returning verified: true.
 */
export function verifyPhoneValue(
  actualValue,
  expectedFormatted,
  rawOriginal = '',
  { hasCountryCodeSibling = false, detectedCountryCode = '' } = {}
) {
  const actualRaw = String(actualValue ?? '').trim();
  const expectedRaw = String(expectedFormatted ?? '').trim();

  if (!actualRaw) {
    return { verified: false, actualValue: actualRaw, reason: 'Page cleared the phone field.' };
  }

  if (hasCountryCodeSibling) {
    const countryCheck = checkPhoneCountryCodeMatch(rawOriginal || expectedRaw, {
      hasSibling: true,
      dialCode: detectedCountryCode,
    });
    if (!countryCheck.ok) {
      return {
        verified: false,
        actualValue: actualRaw,
        reason: countryCheck.reason,
      };
    }
  }

  if (actualRaw === expectedRaw) {
    return { verified: true, actualValue: actualRaw, normalizedMatch: false };
  }

  const actualParts = parsePhoneParts(actualRaw);
  const expectedParts = parsePhoneParts(expectedRaw);
  const originalParts = parsePhoneParts(rawOriginal || expectedRaw);

  if (!actualParts.digits) {
    return {
      verified: false,
      actualValue: actualRaw,
      reason: 'Phone field does not contain valid digits after fill.',
    };
  }

  // Exact digit match ignoring formatting characters (spaces, hyphens, parentheses).
  if (
    actualParts.digits === expectedParts.digits ||
    actualParts.digits === originalParts.digits
  ) {
    return { verified: true, actualValue: actualRaw, normalizedMatch: true };
  }

  // Accept when site stripped a known country dial code (leaving exact national digits).
  // When a separate country-code control exists, the check above already ensured its
  // selected dial code matches originalParts.dialCode.
  if (
    originalParts.nationalDigits.length >= 7 &&
    actualParts.nationalDigits === originalParts.nationalDigits &&
    (!actualParts.dialCode || actualParts.dialCode === originalParts.dialCode)
  ) {
    return { verified: true, actualValue: actualRaw, normalizedMatch: true };
  }

  return {
    verified: false,
    actualValue: actualRaw,
    reason: 'Phone number was modified or rejected by the page format rules.',
  };
}

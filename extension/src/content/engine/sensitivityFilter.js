const SENSITIVE_INPUT_TYPES = new Set(['password', 'hidden', 'submit', 'button', 'reset', 'image']);

const SENSITIVE_AUTOCOMPLETE_PATTERNS = [
  'password',
  'one-time-code',
  'cc-',
  'credit-card',
  'card-',
  'webauthn',
  'bday',
  'sex',
];

const SENSITIVE_TEXT_REGEX = new RegExp(
  [
    '\\bpassword\\b',
    '\\bpasscode\\b',
    '\\bpassphrase\\b',
    '\\bpin\\b',
    '\\botp\\b',
    '\\bverification\\s*code\\b',
    '\\bone[\\s-]*time[\\s-]*code\\b',
    '\\b2fa\\b',
    '\\bmfa\\b',
    '\\bsecurity\\s*code\\b',
    '\\bauth(?:entication)?\\s*code\\b',
    '\\bcvv\\b',
    '\\bcvc\\b',
    '\\bcard\\s*number\\b',
    '\\bcredit\\s*card\\b',
    '\\bdebit\\s*card\\b',
    '\\bcardholder\\b',
    '\\bexpir(?:y|ation)\\s*date\\b',
    // Government / international identifiers
    '\\bssn\\b',
    '\\bsocial\\s*security\\b',
    '\\bsocial\\s*insurance\\b',
    '\\bsin\\b',
    '\\bnational\\s*(?:id|identifier|insurance|number)\\b',
    '\\bnin\\b',
    '\\bbvn\\b',
    '\\btax\\s*(?:id|identification|number)\\b',
    '\\btin\\b',
    '\\bein\\b',
    '\\baadhaar\\b',
    '\\bpan\\s*(?:card|number|no|id)\\b',
    '\\bpassport\\s*(?:number|no|id)\\b',
    '\\bdriver[\'s\\s]*license\\b',
    '\\bbank\\s*account\\b',
    '\\brouting\\s*number\\b',
    '\\biban\\b',
    '\\bswift\\s*code\\b',
    // Secrets & tokens
    '\\bapi[\\s_-]*key\\b',
    '\\bsecret[\\s_-]*key\\b',
    '\\baccess[\\s_-]*token\\b',
    '\\brefresh[\\s_-]*token\\b',
    // Protected personal, demographic & legal history attributes
    '\\bdate\\s*of\\s*birth\\b',
    '\\bdob\\b',
    '\\bbirth\\s*date\\b',
    '\\bbirthdate\\b',
    '\\bbirthday\\b',
    '\\bgender\\b',
    '\\bsex\\b',
    '\\bnationality\\b',
    '\\bethnicity\\b',
    '\\brace\\b',
    '\\bhispanic\\b',
    '\\blatin[oax]\\b',
    '\\bsexual\\s*orientation\\b',
    '\\blgbtq\\+?\\b',
    '\\btransgender\\b',
    '\\bmarital\\s*status\\b',
    '\\bcivil\\s*status\\b',
    '\\bcriminal\\s*(?:history|record|background|conviction|offense)\\b',
    '\\bcriminal\\b',
    '\\bfelony\\b',
    '\\bmisdemeanor\\b',
    '\\bconviction\\b',
    '\\barrest\\s*(?:history|record)\\b',
  ].join('|'),
  'i'
);

export function getNormalizedInputType(el) {
  const tag = String(el?.tagName || '').toLowerCase();
  if (tag === 'textarea') return 'textarea';
  if (tag === 'select') return 'select';
  if (tag === 'input') {
    return String(el.getAttribute?.('type') || el.type || 'text').trim().toLowerCase();
  }
  return tag;
}

const GENDER_ONLY_REGEX = /\bgender\b/i;
const DOB_ONLY_REGEX = /\b(?:date\s*of\s*birth|dob|birth\s*date|birthdate|birthday)\b/i;
const NATIONALITY_ONLY_REGEX = /\b(?:nationality|citizenship)\b/i;
const PASSPORT_STATUS_ONLY_REGEX = /\bpassport\s*status\b|\bdo\s+you\s+(?:have|hold)\s+a?\s*(?:valid\s+)?passport\b|\bvalid\s+passport\b/i;
const PASSPORT_BLOCKED_REGEX = /\bpassport\s*(?:number|no\.?|id|expir(?:y|ation)|issue|copy|scan|file|upload)\b/i;

const NON_GENDER_SENSITIVE_TEXT_REGEX = new RegExp(
  SENSITIVE_TEXT_REGEX.source.replace('\\bgender\\b|', ''),
  'i'
);

const NON_DOB_SENSITIVE_TEXT_REGEX = new RegExp(
  SENSITIVE_TEXT_REGEX.source
    .replace('\\bdate\\s*of\\s*birth\\b|', '')
    .replace('\\bdob\\b|', '')
    .replace('\\bbirth\\s*date\\b|', '')
    .replace('\\bbirthdate\\b|', '')
    .replace('\\bbirthday\\b|', ''),
  'i'
);

const NON_NATIONALITY_SENSITIVE_TEXT_REGEX = new RegExp(
  SENSITIVE_TEXT_REGEX.source.replace('\\bnationality\\b|', ''),
  'i'
);

function buildSensitivityProbe(el, labelText = '') {
  return [
    el?.getAttribute?.('name') || '',
    el?.getAttribute?.('id') || '',
    el?.name || '',
    el?.id || '',
    el?.getAttribute?.('data-testid') || '',
    el?.getAttribute?.('aria-label') || '',
    el?.getAttribute?.('placeholder') || '',
    labelText || '',
  ]
    .join(' ')
    .replace(/[_-]+/g, ' ');
}

/**
 * Returns true when a field asks ONLY about gender (not biological sex,
 * sexual orientation, DOB, race/ethnicity, gov IDs, passwords, or other
 * strictly blocked sensitive attributes).
 */
export function isGenderOnlyField(el, labelText = '') {
  const probe = buildSensitivityProbe(el, labelText);
  const autocomplete = String(el?.getAttribute?.('autocomplete') || el?.autocomplete || '').toLowerCase();
  if (
    autocomplete &&
    SENSITIVE_AUTOCOMPLETE_PATTERNS.some((pattern) => autocomplete.includes(pattern))
  ) {
    return false;
  }

  return GENDER_ONLY_REGEX.test(probe) && !NON_GENDER_SENSITIVE_TEXT_REGEX.test(probe);
}

/**
 * Returns true when a field asks ONLY about date of birth (not passwords,
 * gov IDs, payment cards, demographics, or other strictly blocked fields).
 */
export function isDobOnlyField(el, labelText = '') {
  const probe = buildSensitivityProbe(el, labelText);
  const autocomplete = String(el?.getAttribute?.('autocomplete') || el?.autocomplete || '').toLowerCase();
  const nonBdayBlocked =
    autocomplete &&
    SENSITIVE_AUTOCOMPLETE_PATTERNS.some((pattern) => pattern !== 'bday' && autocomplete.includes(pattern));
  if (nonBdayBlocked) return false;
  if (autocomplete.includes('bday')) {
    return !NON_DOB_SENSITIVE_TEXT_REGEX.test(probe);
  }
  return DOB_ONLY_REGEX.test(probe) && !NON_DOB_SENSITIVE_TEXT_REGEX.test(probe);
}

export function isNationalityOnlyField(el, labelText = '') {
  const probe = buildSensitivityProbe(el, labelText);
  return NATIONALITY_ONLY_REGEX.test(probe) && !NON_NATIONALITY_SENSITIVE_TEXT_REGEX.test(probe);
}

export function isPassportStatusOnlyField(el, labelText = '') {
  const probe = buildSensitivityProbe(el, labelText);
  if (PASSPORT_BLOCKED_REGEX.test(probe)) return false;
  return PASSPORT_STATUS_ONLY_REGEX.test(probe) && !SENSITIVE_TEXT_REGEX.test(probe);
}

/**
 * Determines whether an element is a sensitive authentication, secret, payment,
 * government/international ID, demographic, or criminal-history field that
 * Autofy must never inspect, store, or autofill.
 *
 * `allowGender`, `allowDob`, `allowNationality`, and `allowPassportStatus` are
 * strictly opt-in for approved Personal Answer Library flows only.
 * Passport numbers and expiry dates remain strictly blocked always.
 */
export function isSensitiveField(
  el,
  labelText = '',
  {
    allowButtonTag = false,
    allowGender = false,
    allowDob = false,
    allowNationality = false,
    allowPassportStatus = false,
  } = {}
) {
  if (!el) {
    return true;
  }

  const inputType = getNormalizedInputType(el);
  if (SENSITIVE_INPUT_TYPES.has(inputType)) {
    if (!(allowButtonTag && inputType === 'button')) {
      return true;
    }
  }

  const autocomplete = String(el.getAttribute?.('autocomplete') || '').toLowerCase();
  if (
    autocomplete &&
    SENSITIVE_AUTOCOMPLETE_PATTERNS.some((pattern) => {
      if (allowDob && pattern === 'bday') return false;
      return autocomplete.includes(pattern);
    })
  ) {
    return true;
  }

  const probe = buildSensitivityProbe(el, labelText);

  if (allowGender && GENDER_ONLY_REGEX.test(probe) && !NON_GENDER_SENSITIVE_TEXT_REGEX.test(probe)) {
    return false;
  }

  if (
    allowDob &&
    (DOB_ONLY_REGEX.test(probe) || autocomplete.includes('bday')) &&
    !NON_DOB_SENSITIVE_TEXT_REGEX.test(probe)
  ) {
    return false;
  }

  if (
    allowNationality &&
    NATIONALITY_ONLY_REGEX.test(probe) &&
    !NON_NATIONALITY_SENSITIVE_TEXT_REGEX.test(probe)
  ) {
    return false;
  }

  if (
    allowPassportStatus &&
    !PASSPORT_BLOCKED_REGEX.test(probe) &&
    PASSPORT_STATUS_ONLY_REGEX.test(probe) &&
    !SENSITIVE_TEXT_REGEX.test(probe)
  ) {
    return false;
  }

  return SENSITIVE_TEXT_REGEX.test(probe);
}

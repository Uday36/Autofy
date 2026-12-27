import { verifyPhoneValue } from './phoneHelper.js';

export const DEFAULT_INITIAL_SETTLE_MS = 20;
export const DEFAULT_CONFIRM_DELAY_MS = 180;

export function detectValidationError(el) {
  if (!el) return null;
  if (el.getAttribute?.('aria-invalid') === 'true') {
    const msg = String(el.validationMessage || '').trim();
    return msg || 'Page marked this field invalid after fill.';
  }
  if (el.validity && el.validity.valid === false) {
    const msg = String(el.validationMessage || '').trim();
    return msg || 'Value failed native form validation.';
  }
  return null;
}

function checkElementValueOnce(
  el,
  expectedValue,
  {
    isBoolean = false,
    isPhone = false,
    rawExpected = '',
    hasCountryCodeSibling = false,
    detectedCountryCode = '',
  }
) {
  if (!el) {
    return { verified: false, actualValue: '', reason: 'Field element was removed after fill.' };
  }

  if (isBoolean) {
    const actualChecked = Boolean(el.checked);
    return actualChecked === Boolean(expectedValue)
      ? { verified: true, actualValue: actualChecked }
      : {
          verified: false,
          actualValue: actualChecked,
          reason: 'Page rejected or reset the selection.',
        };
  }

  const actualValue = typeof el.value === 'string' ? el.value : '';
  const expectedStr = String(expectedValue ?? '');

  if (isPhone) {
    const phoneCheck = verifyPhoneValue(actualValue, expectedStr, rawExpected || expectedStr, {
      hasCountryCodeSibling,
      detectedCountryCode,
    });
    if (!phoneCheck.verified) return phoneCheck;
    const validationErr = detectValidationError(el);
    if (validationErr) {
      return {
        verified: false,
        validationError: true,
        actualValue,
        reason: validationErr,
      };
    }
    return phoneCheck;
  }

  if (actualValue === expectedStr || actualValue.trim() === expectedStr.trim()) {
    const validationErr = detectValidationError(el);
    if (validationErr) {
      return {
        verified: false,
        validationError: true,
        actualValue,
        reason: validationErr,
      };
    }
    return { verified: true, actualValue };
  }

  return {
    verified: false,
    actualValue,
    reason: 'Page rejected or overwrote the filled value.',
  };
}

/**
 * Multi-stage post-fill verification:
 * Stage 1 checks shortly after writing (`settleMs`, default 20ms).
 * Stage 2 re-reads the live DOM after an additional delay (`confirmDelayMs`, default 180ms,
 * ~200ms total) to catch asynchronous React/Formik/ATS validation clears or resets.
 *
 * Fails immediately on Stage 1 mismatch without waiting for Stage 2, and honors `shouldStop()`
 * so Stop stays responsive and aborted checks never claim `verified: true`.
 */
export async function verifyFilledElement(
  el,
  expectedValue,
  {
    isBoolean = false,
    isPhone = false,
    rawExpected = '',
    hasCountryCodeSibling = false,
    detectedCountryCode = '',
    recheckCountryCode = null,
    settleMs = DEFAULT_INITIAL_SETTLE_MS,
    confirmDelayMs,
    shouldStop = null,
    waitFn,
  } = {}
) {
  const wait =
    waitFn ||
    ((ms) =>
      new Promise((resolve) => {
        setTimeout(resolve, ms);
      }));

  const effectiveConfirmDelay =
    typeof confirmDelayMs === 'number'
      ? Math.max(0, confirmDelayMs)
      : settleMs > 0
        ? DEFAULT_CONFIRM_DELAY_MS
        : 0;

  if (settleMs > 0) {
    await wait(settleMs);
  }

  const currentDialCode = () =>
    typeof recheckCountryCode === 'function'
      ? String(recheckCountryCode() || '')
      : detectedCountryCode;

  const firstCheck = checkElementValueOnce(el, expectedValue, {
    isBoolean,
    isPhone,
    rawExpected,
    hasCountryCodeSibling,
    detectedCountryCode: currentDialCode(),
  });

  if (!firstCheck.verified) {
    return { ...firstCheck, stage: 1 };
  }

  if (effectiveConfirmDelay <= 0) {
    return { ...firstCheck, stage: 1 };
  }

  if (typeof shouldStop === 'function' && shouldStop()) {
    return {
      verified: false,
      stoppedEarly: true,
      stage: 1,
      actualValue: firstCheck.actualValue,
      reason: 'Stopped before delayed verification completed.',
    };
  }

  await wait(effectiveConfirmDelay);

  if (typeof shouldStop === 'function' && shouldStop()) {
    return {
      verified: false,
      stoppedEarly: true,
      stage: 2,
      actualValue: isBoolean ? Boolean(el?.checked) : typeof el?.value === 'string' ? el.value : '',
      reason: 'Stopped before delayed verification completed.',
    };
  }

  const secondCheck = checkElementValueOnce(el, expectedValue, {
    isBoolean,
    isPhone,
    rawExpected,
    hasCountryCodeSibling,
    detectedCountryCode: currentDialCode(),
  });

  if (!secondCheck.verified) {
    return {
      ...secondCheck,
      stage: 2,
      reason:
        secondCheck.reason ||
        'Value was cleared or rejected during delayed page validation.',
    };
  }

  return { ...secondCheck, stage: 2 };
}

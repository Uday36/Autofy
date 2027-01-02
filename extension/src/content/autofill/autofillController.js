import {
  findGoogleFormsControlByLocator,
  getGoogleFormsQuestionMeta,
} from '../engine/googleFormsHelper.js';
import { resolveFieldLabel } from '../engine/labelResolver.js';
import {
  collectElementsAcrossRoots,
  extractCheckboxLegalContext,
  inspectCountryCodeSibling,
} from '../engine/scanner.js';
import { getNormalizedInputType, isSensitiveField } from '../engine/sensitivityFilter.js';
import { FILL_OUTCOME, LEGAL_CHECKBOX_PATTERNS } from './autofillConstants.js';
import { applyValueToElement, doesChoiceOptionMatch } from './fieldFiller.js';
import { verifyFilledElement } from './fillVerifier.js';
import {
  arePhoneValuesEquivalent,
  checkPhoneCountryCodeMatch,
  isPhoneField,
} from './phoneHelper.js';
import { validateValueForField } from './valueValidator.js';

function normalizeOptionMatchText(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function escapeAttrValue(value) {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return String(value).replace(/["\\]/g, '\\$&');
}

function safeDecodeComponent(raw) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function normalizeIdentityText(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s*\*+\s*$/g, '')
    .replace(/[:\s]+$/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Parses a field locator strictly without corrupting colons in `name` or `value`.
 * Returns `null` for unsafe/unstable locators (`pos:`, `manual:`).
 */
export function parseFieldLocator(fieldId) {
  if (typeof fieldId !== 'string' || !fieldId) {
    return null;
  }
  if (fieldId.startsWith('pos:') || fieldId.startsWith('manual:')) {
    return null;
  }
  if (fieldId.startsWith('id:')) {
    const id = fieldId.slice(3);
    return id ? { kind: 'id', id } : null;
  }
  if (fieldId.startsWith('tid:')) {
    const tid = fieldId.slice(4);
    return tid ? { kind: 'tid', tid } : null;
  }
  if (fieldId.startsWith('nameval:')) {
    const body = fieldId.slice(8);
    const sepIndex = body.indexOf('|');
    if (sepIndex <= 0) return null;
    const name = safeDecodeComponent(body.slice(0, sepIndex));
    const value = safeDecodeComponent(body.slice(sepIndex + 1));
    if (!name || !value) return null;
    return { kind: 'nameval', name, value };
  }
  if (fieldId.startsWith('auto:')) {
    const automationId = safeDecodeComponent(fieldId.slice(5));
    return automationId ? { kind: 'auto', automationId } : null;
  }
  if (fieldId.startsWith('qa:')) {
    const qaId = safeDecodeComponent(fieldId.slice(3));
    return qaId ? { kind: 'qa', qaId } : null;
  }
  if (fieldId.startsWith('gfentry:')) {
    const entryId = fieldId.slice(8).trim();
    return /^\d{5,20}$/.test(entryId) ? { kind: 'gfentry', entryId } : null;
  }
  if (fieldId.startsWith('gfitem:')) {
    const headingId = safeDecodeComponent(fieldId.slice(7));
    return headingId ? { kind: 'gfitem', headingId } : null;
  }
  if (fieldId.startsWith('arialabel:')) {
    const ariaLabelledBy = safeDecodeComponent(fieldId.slice(10));
    return ariaLabelledBy ? { kind: 'arialabel', ariaLabelledBy } : null;
  }
  if (fieldId.startsWith('name:')) {
    // Preserve ALL colons inside name (e.g., Workday/Rails identifiers like `wd:form:0:phone`).
    const rawName = fieldId.slice(5);
    const name = safeDecodeComponent(rawName);
    return name ? { kind: 'name', name } : null;
  }
  return null;
}

export function isUnstableLocatorId(fieldId) {
  return (
    typeof fieldId === 'string' &&
    (fieldId.startsWith('pos:') || fieldId.startsWith('manual:'))
  );
}

/**
 * Resolves a live DOM element from a stable field identifier.
 * Never resolves index-only `pos:` / `manual:` locators and never falls back
 * silently to an unrelated option when `nameval:` does not match exactly.
 */
export function findElementByFieldId(fieldId, doc = globalThis.document, { expectedType = '' } = {}) {
  const parsed = parseFieldLocator(fieldId);
  if (!doc || !parsed) {
    return null;
  }

  const lookupInRoot = (root) => {
    if (!root) return null;

    if (parsed.kind === 'id') {
      if (typeof root.getElementById === 'function') {
        const found = root.getElementById(parsed.id);
        if (found) return found;
      }
      return root.querySelector?.(`[id="${escapeAttrValue(parsed.id)}"]`) || null;
    }

    if (parsed.kind === 'tid') {
      return root.querySelector?.(`[data-testid="${escapeAttrValue(parsed.tid)}"]`) || null;
    }

    if (parsed.kind === 'nameval') {
      if (root.querySelectorAll) {
        const candidates = root.querySelectorAll(`[name="${escapeAttrValue(parsed.name)}"]`);
        for (const el of candidates) {
          const elVal = String(el.getAttribute?.('value') ?? el.value ?? '');
          if (elVal === parsed.value) {
            return el;
          }
        }
      }
      // Never fall back to the first element sharing `name` if exact value is missing.
      return null;
    }

    if (parsed.kind === 'auto') {
      if (root.querySelectorAll) {
        const safeVal = String(parsed.automationId).replace(/["\\]/g, '\\$&');
        const matches = root.querySelectorAll(`[data-automation-id="${safeVal}"]`);
        return matches && matches.length === 1 ? matches[0] : null;
      }
      return null;
    }

    if (parsed.kind === 'qa') {
      if (root.querySelectorAll) {
        const safeVal = String(parsed.qaId).replace(/["\\]/g, '\\$&');
        const matches = root.querySelectorAll(`[data-qa="${safeVal}"]`);
        return matches && matches.length === 1 ? matches[0] : null;
      }
      return null;
    }

    if (parsed.kind === 'gfentry' || parsed.kind === 'gfitem') {
      return findGoogleFormsControlByLocator(root, parsed, expectedType);
    }

    if (parsed.kind === 'arialabel') {
      if (root.querySelectorAll) {
        const safeVal = String(parsed.ariaLabelledBy).replace(/["\\]/g, '\\$&');
        const matches = root.querySelectorAll(`[aria-labelledby="${safeVal}"]`);
        return matches && matches.length === 1 ? matches[0] : null;
      }
      return null;
    }

    if (parsed.kind === 'name') {
      return root.querySelector?.(`[name="${escapeAttrValue(parsed.name)}"]`) || null;
    }

    return null;
  };

  const direct = lookupInRoot(doc);
  if (direct) return direct;

  // Fallback across open Shadow DOM and same-origin iframes (using the SAME stable locator).
  const all = collectElementsAcrossRoots(doc, 'input, textarea, select');
  const seenRoots = new Set([doc]);
  for (const entry of all) {
    const root = entry?.root;
    if (!root || seenRoots.has(root)) continue;
    seenRoots.add(root);
    const found = lookupInRoot(root);
    if (found) return found;
  }

  return null;
}

/**
 * Verifies that a resolved element still matches the scanned field's identity
 * evidence (type, name, label) before writing any user value.
 */
function verifyElementIdentity(el, item, liveInputType, liveLabel) {
  if (item.expectedType && liveInputType !== String(item.expectedType).toLowerCase()) {
    return {
      ok: false,
      reason: 'Resolved element type no longer matches the scanned field. Rescan the page before filling.',
    };
  }

  if (item.expectedName) {
    const liveName = String(el.getAttribute?.('name') || el.name || '').trim();
    if (liveName !== String(item.expectedName).trim()) {
      return {
        ok: false,
        reason: 'Resolved field identifier changed since scan. Rescan the page before filling.',
      };
    }
  }

  if (item.expectedLabel && liveLabel) {
    const expectedNorm = normalizeIdentityText(item.expectedLabel);
    const liveNorm = normalizeIdentityText(liveLabel);
    if (expectedNorm && liveNorm && expectedNorm !== liveNorm) {
      return {
        ok: false,
        reason: 'Resolved field label changed since scan. Rescan the page before filling.',
      };
    }
  }

  return { ok: true };
}

function isEditableLiveElement(el) {
  if (!el) return false;
  if (el.hidden || el.getAttribute?.('aria-hidden') === 'true') return false;
  if (el.disabled || el.hasAttribute?.('disabled')) return false;
  if (el.readOnly || el.hasAttribute?.('readonly')) return false;
  if (el.getAttribute?.('aria-disabled') === 'true') return false;
  if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return false;
  return true;
}

/**
 * Stateful controller ensuring no overlapping fills, safe Stop interruption,
 * strict sensitivity/readonly re-validation, and zero application submission.
 */
export function createAutofillController({
  doc = globalThis.document,
  resolveElement = findElementByFieldId,
  EventImpl = globalThis.Event,
  settleMs = 20,
  confirmDelayMs,
  waitFn,
  onProgress = null,
  onFieldVerified = null,
} = {}) {
  let running = false;
  let stopRequested = false;

  const emitProgress = (payload) => {
    if (typeof onProgress === 'function') {
      try {
        onProgress(payload);
      } catch {
        // Never allow UI progress observers to abort filling.
      }
    }
  };

  return {
    isRunning() {
      return running;
    },

    requestStop() {
      stopRequested = true;
    },

    async execute(approvedItems = []) {
      if (running) {
        return {
          ok: false,
          error: 'An autofill operation is already in progress.',
        };
      }

      running = true;
      stopRequested = false;

      const results = [];
      const seenFieldIds = new Set();
      const summary = {
        filled: 0,
        alreadyPopulated: 0,
        skipped: 0,
        manualActionRequired: 0,
        failedVerification: 0,
        stoppedEarly: false,
      };

      const uniqueItems = [];
      const seenInitIds = new Set();
      for (const it of approvedItems) {
        if (it?.fieldId && !seenInitIds.has(it.fieldId)) {
          seenInitIds.add(it.fieldId);
          uniqueItems.push(it);
        }
      }
      const uniqueCount = uniqueItems.length;
      const tileStatusMap = new Map(
        uniqueItems.map((it) => [
          it.fieldId,
          {
            fieldId: it.fieldId,
            kind:
              it.matchSource === 'resume_upload' || it.expectedType === 'file'
                ? 'file'
                : it.matchSource === 'open_ended_question'
                  ? 'ai'
                  : 'field',
            status: 'pending',
          },
        ])
      );
      const setTileStatus = (fieldId, status) => {
        const entry = tileStatusMap.get(fieldId);
        if (entry) entry.status = status;
      };
      let processedCount = 0;

      const snapshotProgress = (stage, currentItem = null) => {
        const unresolved = summary.manualActionRequired + summary.failedVerification;
        return {
          stage,
          total: uniqueCount,
          currentIndex: processedCount,
          currentLabel: currentItem?.label || '',
          sectionHeading: currentItem?.sectionHeading || '',
          filled: summary.filled,
          alreadyPopulated: summary.alreadyPopulated,
          unresolved,
          skipped: summary.skipped,
          pending: Math.max(0, uniqueCount - processedCount),
          stoppedEarly: summary.stoppedEarly,
          statuses: Array.from(tileStatusMap.values()).slice(0, 60),
        };
      };

      emitProgress(snapshotProgress('filling', approvedItems[0] || null));

      try {
        for (const item of approvedItems) {
          if (stopRequested) {
            summary.stoppedEarly = true;
            summary.skipped += 1;
            processedCount += 1;
            results.push({
              fieldId: item.fieldId,
              label: item.label || item.fieldId,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.SKIPPED,
              verified: false,
              reason: 'Stopped by user.',
            });
            continue;
          }

          if (!item?.fieldId || seenFieldIds.has(item.fieldId)) {
            continue;
          }
          seenFieldIds.add(item.fieldId);

          if (!item.approved) {
            summary.skipped += 1;
            processedCount += 1;
            const isManualHint =
              item.matchSource === 'manual_only_question' ||
              item.matchSource === 'legal_declaration' ||
              item.matchSource === 'resume_upload' ||
              item.expectedType === 'file';
            setTileStatus(item.fieldId, isManualHint ? 'needs_input' : 'skipped');
            results.push({
              fieldId: item.fieldId,
              label: item.label || item.fieldId,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.SKIPPED,
              verified: false,
              reason: item.reason || 'Not approved by user.',
            });
            emitProgress(snapshotProgress('filling', item));
            continue;
          }

          setTileStatus(item.fieldId, 'active');
          emitProgress({
            ...snapshotProgress('filling', item),
            currentIndex: Math.min(uniqueCount, processedCount + 1),
          });

          if (isUnstableLocatorId(item.fieldId)) {
            summary.manualActionRequired += 1;
            processedCount += 1;
            setTileStatus(item.fieldId, 'needs_input');
            results.push({
              fieldId: item.fieldId,
              label: item.label || item.fieldId,
              matchSource: item.matchSource || 'unstable_locator',
              outcome: FILL_OUTCOME.MANUAL_ACTION_REQUIRED,
              verified: false,
              reason: 'Field has no stable identifier and must be filled manually to avoid targeting the wrong input.',
            });
            emitProgress(snapshotProgress('filling', item));
            continue;
          }

          const el = resolveElement(item.fieldId, doc, { expectedType: item.expectedType || '' });
          if (!el) {
            summary.failedVerification += 1;
            processedCount += 1;
            setTileStatus(item.fieldId, 'needs_input');
            results.push({
              fieldId: item.fieldId,
              label: item.label || item.fieldId,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.FAILED_VERIFICATION,
              verified: false,
              reason: 'Field could not be found on the page.',
            });
            emitProgress(snapshotProgress('filling', item));
            continue;
          }

          const rawInputType = getNormalizedInputType(el);
          const isCustomGroup =
            item.expectedType === 'radio-group' ||
            item.expectedType === 'checkbox-group' ||
            item.expectedType === 'custom-select';
          const inputType = isCustomGroup ? item.expectedType : rawInputType;
          const resolvedLabel = resolveFieldLabel(el, doc).label;
          const gfMeta = isCustomGroup || String(item.fieldId || '').startsWith('gf')
            ? getGoogleFormsQuestionMeta(el.closest?.('[role="listitem"], [data-params]') || el)
            : null;
          const label =
            gfMeta?.label && (!resolvedLabel || resolvedLabel === 'Unlabeled field')
              ? gfMeta.label
              : resolvedLabel || gfMeta?.label || item.label;

          const identityCheck = isCustomGroup
            ? { ok: true }
            : verifyElementIdentity(el, item, inputType, label);
          if (!identityCheck.ok) {
            summary.failedVerification += 1;
            processedCount += 1;
            setTileStatus(item.fieldId, 'needs_input');
            results.push({
              fieldId: item.fieldId,
              label: label || item.label,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.FAILED_VERIFICATION,
              verified: false,
              reason: identityCheck.reason,
            });
            emitProgress(snapshotProgress('filling', item));
            continue;
          }

          if (inputType === 'file') {
            summary.manualActionRequired += 1;
            processedCount += 1;
            setTileStatus(item.fieldId, 'needs_input');
            results.push({
              fieldId: item.fieldId,
              label: label || item.label,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.MANUAL_ACTION_REQUIRED,
              verified: false,
              reason: 'Select your resume file manually.',
            });
            emitProgress(snapshotProgress('filling', item));
            continue;
          }

          // Re-check sensitivity & editability immediately before writing.
          // Gender & DOB may ONLY be written when the item came from an approved Personal Answer Library match.
          if (
            isSensitiveField(el, label, {
              allowGender: item.matchSource === 'personal_library',
              allowDob: item.matchSource === 'personal_library',
              allowNationality: item.matchSource === 'personal_library',
              allowPassportStatus: item.matchSource === 'personal_library',
            }) ||
            !isEditableLiveElement(el)
          ) {
            summary.skipped += 1;
            processedCount += 1;
            setTileStatus(item.fieldId, 'skipped');
            results.push({
              fieldId: item.fieldId,
              label: label || item.label,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.SKIPPED,
              verified: false,
              reason: 'Field is sensitive, hidden, disabled, or read-only.',
            });
            emitProgress(snapshotProgress('filling', item));
            continue;
          }

          if (
            (inputType === 'checkbox' || inputType === 'checkbox-group') &&
            LEGAL_CHECKBOX_PATTERNS.test(
              `${label} ${item.label || ''} ${el.getAttribute?.('name') || ''} ${extractCheckboxLegalContext(el)}`
            )
          ) {
            summary.manualActionRequired += 1;
            processedCount += 1;
            setTileStatus(item.fieldId, 'needs_input');
            results.push({
              fieldId: item.fieldId,
              label: label || item.label,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.MANUAL_ACTION_REQUIRED,
              verified: false,
              reason: 'Legal agreements and declarations must be checked manually.',
            });
            emitProgress(snapshotProgress('filling', item));
            continue;
          }

          let desiredValue = String(item.value ?? '').trim();
          if (!desiredValue) {
            summary.skipped += 1;
            processedCount += 1;
            setTileStatus(item.fieldId, 'skipped');
            results.push({
              fieldId: item.fieldId,
              label: label || item.label,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.SKIPPED,
              verified: false,
              reason: 'No value provided.',
            });
            emitProgress(snapshotProgress('filling', item));
            continue;
          }

          // Final semantic safety barrier right before writing to the live DOM.
          if (!isCustomGroup && inputType !== 'checkbox' && inputType !== 'radio' && inputType !== 'select') {
            const liveCheck = validateValueForField({
              field: {
                type: inputType,
                label: label || item.label,
                name: el.getAttribute?.('name') || '',
                id: el.getAttribute?.('id') || '',
              },
              value: desiredValue,
              matchSource: item.matchSource || '',
            });
            if (!liveCheck.valid) {
              summary.manualActionRequired += 1;
              processedCount += 1;
              setTileStatus(item.fieldId, 'needs_input');
              results.push({
                fieldId: item.fieldId,
                label: label || item.label,
                matchSource: item.matchSource || null,
                outcome: FILL_OUTCOME.MANUAL_ACTION_REQUIRED,
                verified: false,
                reason: liveCheck.reason,
              });
              emitProgress(snapshotProgress('filling', item));
              continue;
            }
            desiredValue = liveCheck.normalizedValue;
          }

          const countryCodeInfo = inspectCountryCodeSibling(el);
          const hasCountryCodeSibling = countryCodeInfo.hasSibling;
          const phoneField = isPhoneField(el, label || item.label);

          // Preserve Priority 8A country-code safety BEFORE any duplicate check or write.
          if (phoneField && hasCountryCodeSibling) {
            const countryCheck = checkPhoneCountryCodeMatch(desiredValue, countryCodeInfo);
            if (!countryCheck.ok) {
              summary.manualActionRequired += 1;
              processedCount += 1;
              setTileStatus(item.fieldId, 'needs_input');
              results.push({
                fieldId: item.fieldId,
                label: label || item.label,
                matchSource: item.matchSource || null,
                outcome: FILL_OUTCOME.MANUAL_ACTION_REQUIRED,
                verified: false,
                reason: countryCheck.reason,
              });
              emitProgress(snapshotProgress('filling', item));
              continue;
            }
          }

          // Check existing value to avoid duplicate filling or silent overwrites.
          if (!isCustomGroup && inputType !== 'checkbox' && inputType !== 'radio') {
            const existingVal = typeof el.value === 'string' ? el.value.trim() : '';
            if (existingVal) {
              const phoneEq = phoneField
                ? arePhoneValuesEquivalent(existingVal, desiredValue, countryCodeInfo)
                : null;
              const isExactMatch =
                existingVal.toLowerCase() === desiredValue.toLowerCase() ||
                Boolean(phoneEq?.match);

              if (isExactMatch) {
                summary.alreadyPopulated += 1;
                processedCount += 1;
                setTileStatus(item.fieldId, 'filled');
                results.push({
                  fieldId: item.fieldId,
                  label: label || item.label,
                  matchSource: item.matchSource || null,
                  outcome: FILL_OUTCOME.ALREADY_POPULATED,
                  verified: true,
                  reason: phoneEq?.normalizedMatch
                    ? 'Phone number already matches your profile (normalized format).'
                    : 'Field already has this value.',
                });
                emitProgress(snapshotProgress('filling', item));
                continue;
              }
              if (!item.allowOverwrite) {
                summary.skipped += 1;
                processedCount += 1;
                setTileStatus(item.fieldId, 'skipped');
                results.push({
                  fieldId: item.fieldId,
                  label: label || item.label,
                  matchSource: item.matchSource || null,
                  outcome: FILL_OUTCOME.SKIPPED,
                  verified: false,
                  reason: 'Skipped to preserve existing user-entered value.',
                });
                emitProgress(snapshotProgress('filling', item));
                continue;
              }
            }
          } else if (!isCustomGroup && el.checked) {
            const matchesIntended =
              Boolean(desiredValue) &&
              (doesChoiceOptionMatch(el.getAttribute?.('value') ?? el.value, desiredValue) ||
                doesChoiceOptionMatch(label, desiredValue));

            if (matchesIntended) {
              summary.alreadyPopulated += 1;
              processedCount += 1;
              setTileStatus(item.fieldId, 'filled');
              results.push({
                fieldId: item.fieldId,
                label: label || item.label,
                matchSource: item.matchSource || null,
                outcome: FILL_OUTCOME.ALREADY_POPULATED,
                verified: true,
                reason: 'Option is already selected and matches your profile value.',
              });
            } else {
              summary.manualActionRequired += 1;
              processedCount += 1;
              setTileStatus(item.fieldId, 'needs_input');
              results.push({
                fieldId: item.fieldId,
                label: label || item.label,
                matchSource: item.matchSource || null,
                outcome: FILL_OUTCOME.MANUAL_ACTION_REQUIRED,
                verified: false,
                reason:
                  'Existing selection differs from or cannot be verified against the intended value. Review manually.',
              });
            }
            emitProgress(snapshotProgress('filling', item));
            continue;
          }

          const fillAttempt = applyValueToElement(el, desiredValue, {
            label,
            expectedType: isCustomGroup ? inputType : '',
            EventImpl,
            hasCountryCodeSibling,
          });

          if (!fillAttempt.applied) {
            processedCount += 1;
            setTileStatus(item.fieldId, 'needs_input');
            if (fillAttempt.manualRequired) {
              summary.manualActionRequired += 1;
              results.push({
                fieldId: item.fieldId,
                label: label || item.label,
                matchSource: item.matchSource || null,
                outcome: FILL_OUTCOME.MANUAL_ACTION_REQUIRED,
                verified: false,
                reason: fillAttempt.reason,
              });
            } else {
              summary.failedVerification += 1;
              results.push({
                fieldId: item.fieldId,
                label: label || item.label,
                matchSource: item.matchSource || null,
                outcome: FILL_OUTCOME.FAILED_VERIFICATION,
                verified: false,
                reason: fillAttempt.reason,
              });
            }
            emitProgress(snapshotProgress('filling', item));
            continue;
          }

          let verification = await verifyFilledElement(el, fillAttempt.expectedValue, {
            isBoolean: Boolean(fillAttempt.isBoolean),
            isPhone: Boolean(fillAttempt.isPhone),
            rawExpected: fillAttempt.rawExpected || desiredValue,
            hasCountryCodeSibling,
            detectedCountryCode: countryCodeInfo.dialCode,
            recheckCountryCode: hasCountryCodeSibling
              ? () => inspectCountryCodeSibling(el).dialCode
              : null,
            controlKind: fillAttempt.controlKind || '',
            targetEl: fillAttempt.targetEl || null,
            targetEls: fillAttempt.targetEls || null,
            settleMs,
            confirmDelayMs,
            shouldStop: () => stopRequested,
            waitFn,
          });

          // Safe single retry when an input is silently cleared immediately (e.g., React hydration),
          // NEVER retrying validation errors or after Stop is requested.
          if (
            !verification.verified &&
            !verification.stoppedEarly &&
            !verification.validationError &&
            !fillAttempt.isBoolean &&
            !stopRequested &&
            verification.stage === 1 &&
            String(verification.actualValue ?? '').trim() === ''
          ) {
            const retryAttempt = applyValueToElement(el, desiredValue, {
              label,
              expectedType: isCustomGroup ? inputType : '',
              EventImpl,
              hasCountryCodeSibling,
            });
            if (retryAttempt.applied) {
              verification = await verifyFilledElement(el, retryAttempt.expectedValue, {
                isBoolean: Boolean(retryAttempt.isBoolean),
                isPhone: Boolean(retryAttempt.isPhone),
                rawExpected: retryAttempt.rawExpected || desiredValue,
                hasCountryCodeSibling,
                detectedCountryCode: countryCodeInfo.dialCode,
                recheckCountryCode: hasCountryCodeSibling
                  ? () => inspectCountryCodeSibling(el).dialCode
                  : null,
                settleMs,
                confirmDelayMs,
                shouldStop: () => stopRequested,
                waitFn,
              });
            }
          }

          processedCount += 1;
          if (verification.stoppedEarly) {
            summary.stoppedEarly = true;
            summary.failedVerification += 1;
            setTileStatus(item.fieldId, 'needs_input');
            results.push({
              fieldId: item.fieldId,
              label: label || item.label,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.FAILED_VERIFICATION,
              verified: false,
              reason: verification.reason,
            });
          } else if (verification.verified && fillAttempt.alreadySelected) {
            summary.alreadyPopulated += 1;
            setTileStatus(item.fieldId, item.matchSource === 'open_ended_question' ? 'ai' : 'filled');
            results.push({
              fieldId: item.fieldId,
              label: label || item.label,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.ALREADY_POPULATED,
              verified: true,
              reason: 'Option is already selected and matches your profile value.',
            });
          } else if (verification.verified) {
            summary.filled += 1;
            setTileStatus(item.fieldId, item.matchSource === 'open_ended_question' ? 'ai' : 'filled');
            if (typeof onFieldVerified === 'function') {
              try {
                onFieldVerified(el, item);
              } catch {
                // Never break autofill on visual highlight failures.
              }
            }
            results.push({
              fieldId: item.fieldId,
              label: label || item.label,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.FILLED,
              verified: true,
              reason: verification.normalizedMatch
                ? 'Filled and verified (normalized phone format).'
                : 'Filled and verified.',
            });
          } else {
            summary.failedVerification += 1;
            setTileStatus(item.fieldId, 'needs_input');
            results.push({
              fieldId: item.fieldId,
              label: label || item.label,
              matchSource: item.matchSource || null,
              outcome: FILL_OUTCOME.FAILED_VERIFICATION,
              verified: false,
              reason: verification.reason,
            });
          }
          emitProgress(snapshotProgress('filling', item));
        }

        emitProgress(snapshotProgress(summary.stoppedEarly ? 'stopped' : 'completed', null));
        return { ok: true, summary, results };
      } finally {
        running = false;
        stopRequested = false;
      }
    },
  };
}

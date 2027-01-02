import { getNormalizedInputType, isSensitiveField } from '../engine/sensitivityFilter.js';
import { resolveFieldLabel } from '../engine/labelResolver.js';
import { inspectCountryCodeSibling } from '../engine/scanner.js';
import { FILL_OUTCOME, LEGAL_CHECKBOX_PATTERNS } from './autofillConstants.js';
import { applyValueToElement } from './fieldFiller.js';
import { buildAutofillPlan } from './fieldMatcher.js';
import { verifyFilledElement } from './fillVerifier.js';
import { findElementByFieldId } from './autofillController.js';

const CHOICE_TYPES = new Set(['select', 'custom-select', 'radio', 'radio-group', 'checkbox', 'checkbox-group']);
const RELEVANT_NODE_TAGS = new Set(['form', 'input', 'textarea', 'select', 'fieldset']);

function readControlState(el, inputType) {
  if (!el) return { isEmpty: false, value: '' };
  if (inputType === 'checkbox' || inputType === 'radio') {
    return { isEmpty: !el.checked, value: el.checked ? 'true' : 'false' };
  }
  const raw = typeof el.value === 'string' ? el.value : '';
  return { isEmpty: raw.trim() === '', value: raw.trim() };
}

function isElementAvailableForRefill(el) {
  if (!el) return false;
  if (el.isConnected === false) return false;
  if (el.hidden || el.getAttribute?.('aria-hidden') === 'true') return false;
  if (el.disabled || el.hasAttribute?.('disabled')) return false;
  if (el.readOnly || el.hasAttribute?.('readonly')) return false;
  if (el.getAttribute?.('aria-disabled') === 'true') return false;
  return true;
}

function nodeHasFormControls(node) {
  if (!node || node.nodeType !== 1) return false;
  const tag = String(node.tagName || '').toLowerCase();
  if (RELEVANT_NODE_TAGS.has(tag)) return true;
  if (typeof node.querySelector === 'function') {
    return Boolean(node.querySelector('form, input, textarea, select'));
  }
  return false;
}

/**
 * Continuous Fill Application monitor that safely extends the existing autofill engine.
 *
 * Behaviour guarantees:
 * - Tracks Autofy-filled fields and refills ONLY when an Autofy-filled text/email/tel/url/number/textarea/date
 *   field is cleared back to empty (`""`).
 * - NEVER overwrites any non-empty value entered manually by the user.
 * - NEVER overrides a user's manual dropdown, radio button, or checkbox selection.
 * - Detects dynamically added form fields via debounced MutationObserver and fills safe matches
 *   when `dataContext` is provided.
 * - Never steals keyboard focus, prevents infinite refill loops (per-field cooldown + max cap),
 *   and stops immediately when the user invokes Stop Here or Take Me There.
 */
export function createDynamicFieldMonitor({
  doc = globalThis.document,
  EventImpl = globalThis.Event,
  MutationObserverImpl = globalThis.MutationObserver,
  resolveElement = findElementByFieldId,
  scanFn = null,
  onFieldRefilled = null,
  onFieldAdded = null,
  onStateChange = null,
  refillDebounceMs = 350,
  dynamicScanDebounceMs = 350,
  minRefillCooldownMs = 500,
  maxRefillsPerField = 5,
  setTimeoutFn = setTimeout,
  clearTimeoutFn = clearTimeout,
  nowFn = () => Date.now(),
} = {}) {
  let active = false;
  let stoppedByUser = false;
  let isRefilling = false;
  let listenersBound = false;
  let observer = null;
  let scanTimer = null;
  let totalRefills = 0;
  let totalDynamicFills = 0;
  let dataContext = null;

  // Map<fieldId, ManagedFieldEntry>
  const managedFields = new Map();
  // Map<HTMLElement, fieldId> for O(1) lookup on input/change/blur events
  let elementToFieldId = new WeakMap();
  // Map<fieldId, timerHandle>
  const pendingRefillTimers = new Map();

  const emitState = () => {
    if (typeof onStateChange === 'function') {
      try {
        onStateChange({
          active,
          stoppedByUser,
          managedCount: managedFields.size,
          refillCount: totalRefills,
          dynamicFillCount: totalDynamicFills,
        });
      } catch {
        // Never allow observer callbacks to break monitoring.
      }
    }
  };

  const clearTimers = () => {
    for (const timer of pendingRefillTimers.values()) {
      clearTimeoutFn(timer);
    }
    pendingRefillTimers.clear();
    if (scanTimer !== null) {
      clearTimeoutFn(scanTimer);
      scanTimer = null;
    }
  };

  const findManagedEntryForElement = (el) => {
    if (!el) return null;
    const mappedId = elementToFieldId.get(el);
    if (mappedId && managedFields.has(mappedId)) {
      return managedFields.get(mappedId);
    }
    for (const entry of managedFields.values()) {
      const resolved = resolveElement(entry.fieldId, doc, { expectedType: entry.expectedType });
      if (resolved === el) {
        elementToFieldId.set(el, entry.fieldId);
        return entry;
      }
    }
    return null;
  };

  const executeRefillForEntry = async (entry) => {
    if (!active || stoppedByUser || !entry || isRefilling) return false;
    if (CHOICE_TYPES.has(entry.expectedType)) return false;
    if (!entry.filledByAutofy || entry.userEditedNonEmpty || entry.userChangedChoice) return false;
    if (entry.refillCount >= maxRefillsPerField) return false;

    const now = nowFn();
    if (entry.lastRefillAt && now - entry.lastRefillAt < minRefillCooldownMs) return false;

    const el = resolveElement(entry.fieldId, doc, { expectedType: entry.expectedType });
    if (!el || !isElementAvailableForRefill(el)) return false;

    const inputType = entry.expectedType || getNormalizedInputType(el);
    const { isEmpty } = readControlState(el, inputType);
    if (!isEmpty) return false;

    const { label } = resolveFieldLabel(el, doc);
    if (
      isSensitiveField(el, label || entry.label, {
        allowGender: entry.matchSource === 'personal_library',
        allowDob: entry.matchSource === 'personal_library',
      })
    ) {
      return false;
    }

    const countryCodeInfo = inspectCountryCodeSibling(el);
    isRefilling = true;
    try {
      const applied = applyValueToElement(el, entry.value, {
        label: label || entry.label,
        expectedType: inputType,
        EventImpl,
        hasCountryCodeSibling: countryCodeInfo.hasSibling,
      });
      if (!applied.applied) return false;

      const check = await verifyFilledElement(el, applied.expectedValue, {
        isBoolean: Boolean(applied.isBoolean),
        isPhone: Boolean(applied.isPhone),
        rawExpected: applied.rawExpected || entry.value,
        hasCountryCodeSibling: countryCodeInfo.hasSibling,
        settleMs: 10,
        confirmDelayMs: 0,
      });
      if (check.verified) {
        entry.lastRefillAt = nowFn();
        entry.refillCount += 1;
        entry.lastKnownValue = String(applied.expectedValue ?? entry.value).trim();
        totalRefills += 1;
        elementToFieldId.set(el, entry.fieldId);
        if (typeof onFieldRefilled === 'function') {
          try {
            onFieldRefilled(el, entry);
          } catch {
            // Ignore highlight callback failures.
          }
        }
        emitState();
        return true;
      }
      return false;
    } finally {
      isRefilling = false;
    }
  };

  const scheduleRefill = (entry, delayMs = refillDebounceMs) => {
    if (!active || stoppedByUser || !entry) return;
    if (pendingRefillTimers.has(entry.fieldId)) {
      clearTimeoutFn(pendingRefillTimers.get(entry.fieldId));
    }
    const timer = setTimeoutFn(() => {
      pendingRefillTimers.delete(entry.fieldId);
      executeRefillForEntry(entry).catch(() => {});
    }, delayMs);
    pendingRefillTimers.set(entry.fieldId, timer);
  };

  const handleUserFieldEvent = (event) => {
    if (!active || stoppedByUser || isRefilling) return;
    const target = event?.target;
    if (!target || target.nodeType !== 1) return;
    const tag = String(target.tagName || '').toLowerCase();
    if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') return;

    const entry = findManagedEntryForElement(target);
    if (!entry) return;

    const inputType = entry.expectedType || getNormalizedInputType(target);
    if (CHOICE_TYPES.has(inputType)) {
      // Any user change on a dropdown, radio, or checkbox is preserved forever for this session.
      entry.userChangedChoice = true;
      if (pendingRefillTimers.has(entry.fieldId)) {
        clearTimeoutFn(pendingRefillTimers.get(entry.fieldId));
        pendingRefillTimers.delete(entry.fieldId);
      }
      return;
    }

    const { isEmpty, value } = readControlState(target, inputType);
    if (!isEmpty) {
      if (value.toLowerCase() !== String(entry.lastKnownValue || entry.value || '').trim().toLowerCase()) {
        // User typed a different non-empty value — preserve it!
        entry.userEditedNonEmpty = true;
      }
      if (pendingRefillTimers.has(entry.fieldId)) {
        clearTimeoutFn(pendingRefillTimers.get(entry.fieldId));
        pendingRefillTimers.delete(entry.fieldId);
      }
      return;
    }

    // Field became empty! If it was filled by Autofy and not locked by a manual non-empty override, refill it.
    if (entry.filledByAutofy && !entry.userEditedNonEmpty && !entry.userChangedChoice) {
      scheduleRefill(entry, event.type === 'blur' ? 80 : refillDebounceMs);
    }
  };

  const scanAndFillDynamicFields = async () => {
    if (!active || stoppedByUser || isRefilling) return 0;
    if (typeof scanFn !== 'function' || !dataContext?.profile) return 0;

    let scanRes;
    try {
      scanRes = scanFn();
    } catch {
      return 0;
    }
    const fields = Array.isArray(scanRes?.fields) ? scanRes.fields : [];
    const unseenEmptyFields = fields.filter((f) => {
      if (!f?.id || managedFields.has(f.id)) return false;
      if (f.type === 'file' || f.type === 'hidden' || f.type === 'password') return false;
      if (f.currentValue && String(f.currentValue).trim() !== '') return false;
      return true;
    });
    if (unseenEmptyFields.length === 0) return 0;

    let plan = [];
    try {
      plan = buildAutofillPlan({
        fields: unseenEmptyFields,
        profile: dataContext.profile,
        answerMemories: dataContext.answerMemories || [],
        personalLibrary: dataContext.personalLibrary || null,
        jobContext: dataContext.jobContext || {},
        hasUploadedResume: Boolean(dataContext.hasUploadedResume),
      });
    } catch {
      return 0;
    }

    let filledNow = 0;
    for (const item of plan) {
      if (!active || stoppedByUser) break;
      const proposedValue = String(item?.proposedValue ?? item?.value ?? '').trim();
      const isEligible = Boolean(
        item?.approved || (item?.status === 'ready' && Number(item?.confidence || 0) >= 0.75)
      );
      if (!isEligible || !proposedValue || !item.fieldId || managedFields.has(item.fieldId)) continue;
      if (item.expectedType === 'file' || item.type === 'file') continue;

      const el = resolveElement(item.fieldId, doc, { expectedType: item.expectedType || item.type });
      if (!el || !isElementAvailableForRefill(el)) continue;

      // Never steal keyboard focus from the element the user is actively typing inside.
      if (doc?.activeElement === el && !readControlState(el, item.expectedType || item.type).isEmpty) continue;

      const inputType = item.expectedType || item.type || getNormalizedInputType(el);
      const { label } = resolveFieldLabel(el, doc);
      if (
        (inputType === 'checkbox' || inputType === 'checkbox-group') &&
        LEGAL_CHECKBOX_PATTERNS.test(`${label} ${item.label || ''}`)
      ) {
        continue;
      }

      const { isEmpty } = readControlState(el, inputType);
      if (!isEmpty) continue;

      const countryCodeInfo = inspectCountryCodeSibling(el);
      isRefilling = true;
      try {
        const applied = applyValueToElement(el, proposedValue, {
          label: label || item.label,
          expectedType: inputType,
          EventImpl,
          hasCountryCodeSibling: countryCodeInfo.hasSibling,
        });
        if (!applied.applied) continue;

        const check = await verifyFilledElement(el, applied.expectedValue, {
          isBoolean: Boolean(applied.isBoolean),
          isPhone: Boolean(applied.isPhone),
          rawExpected: applied.rawExpected || proposedValue,
          hasCountryCodeSibling: countryCodeInfo.hasSibling,
          settleMs: 10,
          confirmDelayMs: 0,
        });
        if (check.verified) {
          const entry = {
            fieldId: item.fieldId,
            label: label || item.label,
            expectedType: inputType,
            expectedName: item.expectedName || '',
            expectedLabel: item.expectedLabel || label || item.label || '',
            value: proposedValue,
            lastKnownValue: String(applied.expectedValue ?? proposedValue).trim(),
            matchSource: item.matchSource || null,
            filledByAutofy: true,
            userEditedNonEmpty: false,
            userChangedChoice: false,
            lastRefillAt: nowFn(),
            refillCount: 0,
          };
          managedFields.set(entry.fieldId, entry);
          elementToFieldId.set(el, entry.fieldId);
          filledNow += 1;
          totalDynamicFills += 1;
          if (typeof onFieldAdded === 'function') {
            try {
              onFieldAdded(el, entry);
            } catch {
              // Ignore callback failures.
            }
          }
        }
      } finally {
        isRefilling = false;
      }
    }

    if (filledNow > 0) emitState();
    return filledNow;
  };

  const scheduleDynamicScan = () => {
    if (!active || stoppedByUser || isRefilling) return;
    if (scanTimer !== null) {
      clearTimeoutFn(scanTimer);
    }
    scanTimer = setTimeoutFn(() => {
      scanTimer = null;
      scanAndFillDynamicFields().catch(() => {});
    }, dynamicScanDebounceMs);
  };

  const bindListeners = () => {
    if (listenersBound || !doc?.addEventListener) return;
    doc.addEventListener('input', handleUserFieldEvent, true);
    doc.addEventListener('change', handleUserFieldEvent, true);
    doc.addEventListener('blur', handleUserFieldEvent, true);
    listenersBound = true;
  };

  const unbindListeners = () => {
    if (!listenersBound || !doc?.removeEventListener) return;
    doc.removeEventListener('input', handleUserFieldEvent, true);
    doc.removeEventListener('change', handleUserFieldEvent, true);
    doc.removeEventListener('blur', handleUserFieldEvent, true);
    listenersBound = false;
  };

  const startObserver = () => {
    const root = doc?.body || doc?.documentElement;
    if (!root || typeof MutationObserverImpl !== 'function') return;
    if (observer) return;
    try {
      observer = new MutationObserverImpl((mutations) => {
        if (!active || stoppedByUser || isRefilling) return;
        for (const m of mutations || []) {
          if (m.type === 'childList') {
            for (const node of m.addedNodes || []) {
              if (nodeHasFormControls(node)) {
                scheduleDynamicScan();
                return;
              }
            }
          }
        }
      });
      observer.observe(root, { childList: true, subtree: true });
    } catch {
      observer = null;
    }
  };

  const stopObserver = () => {
    if (observer) {
      try {
        observer.disconnect();
      } catch {
        // Ignore.
      }
      observer = null;
    }
  };

  return {
    isActive() {
      return active;
    },
    isStoppedByUser() {
      return stoppedByUser;
    },
    getRefillCount() {
      return totalRefills;
    },
    getDynamicFillCount() {
      return totalDynamicFills;
    },
    getManagedCount() {
      return managedFields.size;
    },
    notifyDomChange() {
      if (active && !stoppedByUser) {
        scheduleDynamicScan();
      }
    },
    start({ items = [], results = [], monitorContext = null } = {}) {
      stoppedByUser = false;
      if (monitorContext && typeof monitorContext === 'object') {
        dataContext = monitorContext;
      }

      const filledSet = new Set(
        (Array.isArray(results) ? results : [])
          .filter((r) => r && (r.outcome === FILL_OUTCOME.FILLED || r.verified === true))
          .map((r) => r.fieldId)
      );

      for (const item of Array.isArray(items) ? items : []) {
        if (!item?.fieldId || !item.approved || !filledSet.has(item.fieldId)) continue;
        const value = String(item.value ?? '').trim();
        if (!value) continue;
        const el = resolveElement(item.fieldId, doc, { expectedType: item.expectedType });
        const inputType = item.expectedType || (el ? getNormalizedInputType(el) : 'text');
        const entry = {
          fieldId: item.fieldId,
          label: item.label || '',
          expectedType: inputType,
          expectedName: item.expectedName || '',
          expectedLabel: item.expectedLabel || item.label || '',
          value,
          lastKnownValue: el ? readControlState(el, inputType).value || value : value,
          matchSource: item.matchSource || null,
          filledByAutofy: true,
          userEditedNonEmpty: false,
          userChangedChoice: false,
          lastRefillAt: 0,
          refillCount: 0,
        };
        managedFields.set(entry.fieldId, entry);
        if (el) {
          elementToFieldId.set(el, entry.fieldId);
        }
      }

      active = true;
      bindListeners();
      startObserver();
      emitState();
      return true;
    },
    stop({ byUser = true } = {}) {
      active = false;
      if (byUser) stoppedByUser = true;
      clearTimers();
      stopObserver();
      unbindListeners();
      emitState();
      return true;
    },
    reset() {
      this.stop({ byUser: false });
      stoppedByUser = false;
      managedFields.clear();
      elementToFieldId = new WeakMap();
      totalRefills = 0;
      totalDynamicFills = 0;
      dataContext = null;
      emitState();
    },
    // Exposed for deterministic unit testing
    __runDynamicScanNow: scanAndFillDynamicFields,
    __runRefillCheckNow: async (fieldId) => {
      const entry = managedFields.get(fieldId);
      return entry ? executeRefillForEntry(entry) : false;
    },
  };
}

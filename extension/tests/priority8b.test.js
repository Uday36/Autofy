import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FIELD_CATEGORIES } from '../../shared/constants.js';
import { FILL_OUTCOME, MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { createAutofillController } from '../src/content/autofill/autofillController.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import {
  DEFAULT_CONFIRM_DELAY_MS,
  DEFAULT_INITIAL_SETTLE_MS,
  verifyFilledElement,
} from '../src/content/autofill/fillVerifier.js';
import { arePhoneValuesEquivalent } from '../src/content/autofill/phoneHelper.js';

class FakeEvent {
  constructor(type, options = {}) {
    this.type = type;
    this.bubbles = Boolean(options.bubbles);
  }
}

function makeEl({
  tagName = 'input',
  type = 'text',
  attrs = {},
  value = '',
  checked = false,
  textContent = '',
  parentElement = null,
  previousElementSibling = null,
} = {}) {
  const attrMap = { type, ...attrs };
  if (tagName.toLowerCase() === 'input' && !('value' in attrMap) && value) {
    attrMap.value = value;
  }
  let internalVal = value;
  let internalChecked = checked;
  const events = [];

  return {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    id: attrMap.id || '',
    name: attrMap.name || '',
    type: attrMap.type || type,
    textContent,
    hidden: false,
    disabled: false,
    readOnly: false,
    style: {},
    parentElement,
    previousElementSibling,
    events,
    get value() {
      return internalVal;
    },
    set value(next) {
      internalVal = next;
    },
    get checked() {
      return internalChecked;
    },
    set checked(next) {
      internalChecked = Boolean(next);
    },
    getAttribute(k) {
      return Object.prototype.hasOwnProperty.call(attrMap, k) ? attrMap[k] : null;
    },
    hasAttribute(k) {
      return Object.prototype.hasOwnProperty.call(attrMap, k);
    },
    querySelector() {
      return null;
    },
    dispatchEvent(evt) {
      events.push(evt.type);
      return true;
    },
  };
}

describe('Priority 8B — Multi-stage post-fill verification', () => {
  it('catches delayed async clearing and overwriting after initial settle passes', async () => {
    const delays = [];
    const el = makeEl({ value: 'jane@example.com' });

    const clearedResult = await verifyFilledElement(el, 'jane@example.com', {
      settleMs: DEFAULT_INITIAL_SETTLE_MS,
      confirmDelayMs: DEFAULT_CONFIRM_DELAY_MS,
      waitFn: async (ms) => {
        delays.push(ms);
        if (ms === DEFAULT_CONFIRM_DELAY_MS) {
          el.value = '';
        }
      },
    });

    assert.deepEqual(delays, [DEFAULT_INITIAL_SETTLE_MS, DEFAULT_CONFIRM_DELAY_MS]);
    assert.equal(clearedResult.verified, false);
    assert.equal(clearedResult.stage, 2);

    const changedEl = makeEl({ value: 'Austin, TX' });
    const changedResult = await verifyFilledElement(changedEl, 'Austin, TX', {
      settleMs: 20,
      confirmDelayMs: 180,
      waitFn: async (ms) => {
        if (ms === 180) {
          changedEl.value = 'Unknown';
        }
      },
    });
    assert.equal(changedResult.verified, false);
    assert.equal(changedResult.stage, 2);
  });

  it('catches delayed country-code reset on phone inputs during stage 2', async () => {
    let dialCode = '91';
    const el = makeEl({ type: 'tel', value: '9876543210' });

    const res = await verifyFilledElement(el, '9876543210', {
      isPhone: true,
      rawExpected: '+91 98765 43210',
      hasCountryCodeSibling: true,
      detectedCountryCode: '91',
      recheckCountryCode: () => dialCode,
      settleMs: 20,
      confirmDelayMs: 180,
      waitFn: async (ms) => {
        if (ms === 180) {
          dialCode = '1';
        }
      },
    });

    assert.equal(res.verified, false);
    assert.equal(res.stage, 2);
    assert.match(res.reason, /\+1.*\+91/);
  });

  it('fails immediately on stage 1 without waiting for stage 2', async () => {
    const delays = [];
    const el = makeEl({ value: 'wrong' });

    const res = await verifyFilledElement(el, 'expected', {
      settleMs: 20,
      confirmDelayMs: 180,
      waitFn: async (ms) => {
        delays.push(ms);
      },
    });

    assert.equal(res.verified, false);
    assert.equal(res.stage, 1);
    assert.deepEqual(delays, [20]);
  });

  it('verifies values that stay consistent across both stages and honors Stop without false verification', async () => {
    const delays = [];
    const el = makeEl({ value: 'Jane Doe' });

    const okRes = await verifyFilledElement(el, 'Jane Doe', {
      settleMs: 20,
      confirmDelayMs: 180,
      waitFn: async (ms) => {
        delays.push(ms);
      },
    });
    assert.equal(okRes.verified, true);
    assert.equal(okRes.stage, 2);
    assert.deepEqual(delays, [20, 180]);

    // Stop triggered during stage 1 must skip stage 2 and never claim verified: true.
    const stopDelays = [];
    let stopFlag = false;
    const stopEl = makeEl({ attrs: { id: 'name', 'aria-label': 'Full Name' } });
    const controller = createAutofillController({
      resolveElement: () => stopEl,
      EventImpl: FakeEvent,
      settleMs: 20,
      confirmDelayMs: 180,
      waitFn: async (ms) => {
        stopDelays.push(ms);
        controller.requestStop();
        stopFlag = true;
      },
    });

    const outcome = await controller.execute([
      { fieldId: 'id:name', label: 'Full Name', approved: true, value: 'Jane Doe' },
    ]);

    assert.equal(stopFlag, true);
    assert.deepEqual(stopDelays, [20]);
    assert.equal(outcome.summary.stoppedEarly, true);
    assert.equal(outcome.summary.filled, 0);
    assert.equal(outcome.summary.failedVerification, 1);
    assert.equal(outcome.results[0].verified, false);
  });
});

describe('Priority 8B — Duplicate-prevention correctness', () => {
  it('never marks a mismatched or ambiguous checked radio/checkbox as already_populated', async () => {
    const wrongRadio = makeEl({
      type: 'radio',
      attrs: { id: 'opt_no', name: 'relocate', value: 'no', 'aria-label': 'No' },
      checked: true,
    });
    const matchingCheckbox = makeEl({
      type: 'checkbox',
      attrs: { id: 'cb_eng', name: 'lang', value: 'English', 'aria-label': 'English' },
      checked: true,
    });
    const legalChecked = makeEl({
      type: 'checkbox',
      attrs: { id: 'cb_tos', name: 'terms_agree', value: 'yes', 'aria-label': 'I agree to terms' },
      checked: true,
    });

    const byId = {
      'id:opt_no': wrongRadio,
      'id:cb_eng': matchingCheckbox,
      'id:cb_tos': legalChecked,
    };
    const controller = createAutofillController({
      resolveElement: (id) => byId[id] || null,
      EventImpl: FakeEvent,
      settleMs: 0,
    });

    const outcome = await controller.execute([
      { fieldId: 'id:opt_no', label: 'No', approved: true, value: 'yes' },
      { fieldId: 'id:cb_eng', label: 'English', approved: true, value: 'English' },
      { fieldId: 'id:cb_tos', label: 'I agree to terms', approved: true, value: 'yes' },
    ]);

    assert.equal(outcome.results[0].outcome, FILL_OUTCOME.MANUAL_ACTION_REQUIRED);
    assert.equal(outcome.results[0].verified, false);
    assert.equal(wrongRadio.checked, true); // Never mutated.

    assert.equal(outcome.results[1].outcome, FILL_OUTCOME.ALREADY_POPULATED);
    assert.equal(outcome.results[1].verified, true);

    assert.equal(outcome.results[2].outcome, FILL_OUTCOME.MANUAL_ACTION_REQUIRED);
    assert.equal(outcome.results[2].verified, false);
  });

  it('normalizes formatted phone numbers for duplicate comparison without triggering overwrite prompts', async () => {
    assert.equal(
      arePhoneValuesEquivalent('(555) 123-4567', '+1 555 123 4567').match,
      true
    );
    assert.equal(
      arePhoneValuesEquivalent('9876543210', '+91 98765 43210', {
        hasSibling: true,
        dialCode: '91',
      }).match,
      true
    );
    assert.equal(
      arePhoneValuesEquivalent('9876543210', '9876543211').match,
      false
    );

    const plan = buildAutofillPlan({
      fields: [
        {
          id: 'id:phone',
          label: 'Phone Number',
          name: 'phone',
          type: 'tel',
          category: FIELD_CATEGORIES.CONTACT,
          currentValue: '(555) 123-4567',
        },
      ],
      profile: { personal: { phone: '+1 555 123 4567' } },
    });
    assert.equal(plan[0].status, MATCH_STATUS.ALREADY_POPULATED);

    const phoneEl = makeEl({
      attrs: { id: 'phone', name: 'phone', type: 'tel', 'aria-label': 'Phone Number' },
      value: '(555) 123-4567',
    });
    const controller = createAutofillController({
      resolveElement: () => phoneEl,
      EventImpl: FakeEvent,
      settleMs: 0,
    });
    const outcome = await controller.execute([
      { fieldId: 'id:phone', label: 'Phone Number', approved: true, value: '+1 555 123 4567' },
    ]);
    assert.equal(outcome.summary.alreadyPopulated, 1);
    assert.equal(outcome.summary.filled, 0);
    assert.equal(outcome.results[0].outcome, FILL_OUTCOME.ALREADY_POPULATED);
    assert.equal(outcome.results[0].verified, true);
    assert.equal(phoneEl.value, '(555) 123-4567');
  });

  it('preserves Priority 8A country-code safety on pre-filled phone numbers', async () => {
    const wrongCountryBtn = makeEl({
      tagName: 'button',
      type: 'button',
      attrs: {
        'aria-haspopup': 'dialog',
        'aria-label': 'Change country for phone number, currently selected United States (+1)',
      },
    });
    const phoneEl = makeEl({
      attrs: { id: 'phone', name: 'phone', type: 'tel', 'aria-label': 'Phone Number' },
      value: '9876543210',
      previousElementSibling: wrongCountryBtn,
    });
    phoneEl.parentElement = { children: [wrongCountryBtn, phoneEl] };

    const plan = buildAutofillPlan({
      fields: [
        {
          id: 'id:phone',
          label: 'Phone Number',
          name: 'phone',
          type: 'tel',
          category: FIELD_CATEGORIES.CONTACT,
          currentValue: '9876543210',
          hasCountryCodeSibling: true,
          detectedCountryCode: '1',
        },
      ],
      profile: { personal: { phone: '+91 98765 43210' } },
    });
    assert.equal(plan[0].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(plan[0].approved, false);

    const controller = createAutofillController({
      resolveElement: () => phoneEl,
      EventImpl: FakeEvent,
      settleMs: 0,
    });
    const outcome = await controller.execute([
      { fieldId: 'id:phone', label: 'Phone Number', approved: true, value: '+91 98765 43210' },
    ]);
    assert.equal(outcome.summary.alreadyPopulated, 0);
    assert.equal(outcome.summary.manualActionRequired, 1);
    assert.equal(outcome.results[0].verified, false);
  });
});

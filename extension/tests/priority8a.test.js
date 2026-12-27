import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FIELD_CATEGORIES } from '../../shared/constants.js';
import { FILL_OUTCOME, MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import {
  createAutofillController,
  findElementByFieldId,
  parseFieldLocator,
} from '../src/content/autofill/autofillController.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import {
  checkPhoneCountryCodeMatch,
  verifyPhoneValue,
} from '../src/content/autofill/phoneHelper.js';
import {
  buildFieldLocatorKey,
  inspectCountryCodeSibling,
  scanDocumentForms,
} from '../src/content/engine/scanner.js';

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
  nextElementSibling = null,
  children = null,
} = {}) {
  const attrMap = { type, ...attrs };
  if (tagName.toLowerCase() === 'input' && !('value' in attrMap) && value) {
    attrMap.value = value;
  }
  let internalVal = value;
  let internalChecked = checked;
  let clicked = false;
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
    required: Boolean(attrMap.required),
    style: {},
    parentElement,
    previousElementSibling,
    nextElementSibling,
    children,
    events,
    get clicked() {
      return clicked;
    },
    click() {
      clicked = true;
    },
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

describe('Priority 8A — Phone country-code verification safety', () => {
  it('blocks verification and refuses write when Workable country-code button mismatches profile dial code', async () => {
    const countryBtn = makeEl({
      tagName: 'button',
      type: 'button',
      attrs: {
        'aria-haspopup': 'dialog',
        'aria-label': 'Change country for phone number, currently selected United States (+1)',
      },
    });
    const phoneInput = makeEl({
      attrs: { id: 'phone', name: 'phone', type: 'tel', 'aria-label': 'Phone number' },
      previousElementSibling: countryBtn,
    });
    phoneInput.parentElement = { children: [countryBtn, phoneInput] };

    const siblingInfo = inspectCountryCodeSibling(phoneInput);
    assert.deepEqual(siblingInfo, { hasSibling: true, dialCode: '1', source: 'button' });
    assert.equal(checkPhoneCountryCodeMatch('+91 98765 43210', siblingInfo).ok, false);

    const controller = createAutofillController({
      resolveElement: () => phoneInput,
      EventImpl: FakeEvent,
      settleMs: 0,
    });

    const outcome = await controller.execute([
      {
        fieldId: 'id:phone',
        label: 'Phone number',
        approved: true,
        value: '+91 98765 43210',
      },
    ]);

    assert.equal(outcome.summary.filled, 0);
    assert.equal(outcome.summary.manualActionRequired, 1);
    assert.equal(outcome.results[0].outcome, FILL_OUTCOME.MANUAL_ACTION_REQUIRED);
    assert.equal(outcome.results[0].verified, false);
    assert.match(outcome.results[0].reason, /\+1.*\+91/);
    assert.equal(phoneInput.value, '');
    assert.equal(countryBtn.clicked, false);
  });

  it('refuses auto-fill when Greenhouse adjacent Country combobox value cannot be verified', async () => {
    const countryCombo = makeEl({
      tagName: 'input',
      type: 'text',
      attrs: { role: 'combobox', 'aria-label': 'Country', placeholder: 'Select country' },
      value: '',
    });
    const phoneInput = makeEl({
      attrs: { id: 'phone', name: 'phone', type: 'tel', 'aria-label': 'Phone' },
    });
    const comboWrap = makeEl({ tagName: 'div', children: [countryCombo] });
    const phoneWrap = makeEl({ tagName: 'div', children: [phoneInput] });
    const row = makeEl({ tagName: 'div', children: [comboWrap, phoneWrap] });
    comboWrap.parentElement = row;
    phoneWrap.parentElement = row;
    countryCombo.parentElement = comboWrap;
    phoneInput.parentElement = phoneWrap;

    const siblingInfo = inspectCountryCodeSibling(phoneInput);
    assert.deepEqual(siblingInfo, { hasSibling: true, dialCode: '', source: 'combobox' });

    const controller = createAutofillController({
      resolveElement: () => phoneInput,
      EventImpl: FakeEvent,
      settleMs: 0,
    });
    const outcome = await controller.execute([
      { fieldId: 'id:phone', label: 'Phone', approved: true, value: '+91 98765 43210' },
    ]);

    assert.equal(outcome.summary.filled, 0);
    assert.equal(outcome.summary.manualActionRequired, 1);
    assert.equal(outcome.results[0].verified, false);
    assert.equal(phoneInput.value, '');
  });

  it('rejects verifyPhoneValue solely from national digits when country-code sibling is mismatched or unreadable', () => {
    assert.equal(
      verifyPhoneValue('9876543210', '9876543210', '+91 98765 43210', {
        hasCountryCodeSibling: true,
        detectedCountryCode: '1',
      }).verified,
      false
    );
    assert.equal(
      verifyPhoneValue('9876543210', '9876543210', '+91 98765 43210', {
        hasCountryCodeSibling: true,
        detectedCountryCode: '',
      }).verified,
      false
    );
    assert.equal(
      verifyPhoneValue('9876543210', '9876543210', '+91 98765 43210', {
        hasCountryCodeSibling: true,
        detectedCountryCode: '91',
      }).verified,
      true
    );
    // Without a separate country-code control, existing safe formatting verification stays intact.
    assert.equal(
      verifyPhoneValue('9876543210', '+91 98765 43210', '+91 98765 43210').verified,
      true
    );
  });

  it('marks phone manual when sibling exists but saved phone lacks a dial code', () => {
    const check = checkPhoneCountryCodeMatch('9876543210', {
      hasSibling: true,
      dialCode: '91',
      source: 'button',
    });
    assert.equal(check.ok, false);
    assert.match(check.reason, /no country code/i);
  });
});

describe('Priority 8A — Unsafe positional locators & pre-write identity verification', () => {
  it('never emits pos:<type>:<index> and routes unstable locators to manual_action_required', async () => {
    const bareEmail = makeEl({
      attrs: { type: 'email', 'aria-label': 'Email Address' },
    });
    const doc = {
      querySelectorAll(sel) {
        if (sel === 'input, textarea, select') return [bareEmail];
        return [];
      },
      querySelector() {
        return null;
      },
      getElementById() {
        return null;
      },
    };

    const scan = scanDocumentForms({ doc, url: 'https://example.com/apply' });
    assert.equal(scan.fields.length, 1);
    assert.equal(scan.fields[0].id.startsWith('pos:'), false);
    assert.equal(scan.fields[0].id.startsWith('manual:'), true);
    assert.equal(scan.fields[0].locatorUnstable, true);

    const plan = buildAutofillPlan({
      fields: scan.fields,
      profile: { personal: { email: 'user@example.com' } },
    });
    assert.equal(plan[0].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(plan[0].matchSource, 'unstable_locator');
    assert.equal(plan[0].approved, false);

    assert.equal(findElementByFieldId('pos:email:1', doc), null);
    assert.equal(findElementByFieldId(scan.fields[0].id, doc), null);

    const controller = createAutofillController({
      doc,
      EventImpl: FakeEvent,
      settleMs: 0,
    });
    const outcome = await controller.execute([
      { fieldId: 'pos:email:1', label: 'Email Address', approved: true, value: 'user@example.com' },
      { fieldId: scan.fields[0].id, label: 'Email Address', approved: true, value: 'user@example.com' },
    ]);

    assert.equal(outcome.summary.filled, 0);
    assert.equal(outcome.summary.manualActionRequired, 2);
    assert.equal(bareEmail.value, '');
  });

  it('refuses to write when resolved element type, name, or label changed since scan', async () => {
    const swappedToEmail = makeEl({
      attrs: { id: 'field_a', name: 'different_name', type: 'email', 'aria-label': 'Reference Email' },
    });
    const controller = createAutofillController({
      resolveElement: () => swappedToEmail,
      EventImpl: FakeEvent,
      settleMs: 0,
    });

    const typeMismatch = await controller.execute([
      {
        fieldId: 'id:field_a',
        label: 'First Name',
        expectedType: 'text',
        expectedName: 'different_name',
        expectedLabel: 'Reference Email',
        approved: true,
        value: 'Jane',
      },
    ]);
    assert.equal(typeMismatch.summary.filled, 0);
    assert.equal(typeMismatch.summary.failedVerification, 1);
    assert.equal(swappedToEmail.value, '');

    const labelMismatch = await controller.execute([
      {
        fieldId: 'id:field_a',
        label: 'Email Address',
        expectedType: 'email',
        expectedName: 'different_name',
        expectedLabel: 'Email Address',
        approved: true,
        value: 'jane@example.com',
      },
    ]);
    assert.equal(labelMismatch.summary.filled, 0);
    assert.equal(labelMismatch.summary.failedVerification, 1);
    assert.equal(swappedToEmail.value, '');
  });
});

describe('Priority 8A — Colon-containing Workday-style field identifiers', () => {
  it('encodes and parses multi-colon names, values, and pipes losslessly', () => {
    const wdName = 'wd:section:0:contact:phoneNumber';
    const textKey = buildFieldLocatorKey({ name: wdName, inputType: 'tel', index: 1 });
    assert.equal(textKey.unstable, false);
    assert.deepEqual(parseFieldLocator(textKey.key), { kind: 'name', name: wdName });

    const wdRadioName = 'wd:question:3:auth';
    const wdRadioVal = 'opt:yes:v1|primary';
    const radioKey = buildFieldLocatorKey({
      name: wdRadioName,
      value: wdRadioVal,
      inputType: 'radio',
      index: 2,
    });
    assert.equal(radioKey.unstable, false);
    assert.deepEqual(parseFieldLocator(radioKey.key), {
      kind: 'nameval',
      name: wdRadioName,
      value: wdRadioVal,
    });

    // Legacy unencoded multi-colon name is still preserved intact without splitting on ':'.
    assert.deepEqual(parseFieldLocator('name:wd:form:0:email'), {
      kind: 'name',
      name: 'wd:form:0:email',
    });

    // Unsafe locators are always rejected.
    assert.equal(parseFieldLocator('pos:text:1'), null);
    assert.equal(parseFieldLocator('manual:text:1'), null);
  });

  it('resolves exact multi-colon elements without falling back to an unrelated radio option', async () => {
    const wdInput = makeEl({
      attrs: {
        name: 'wd:step:1:personalInfo:email',
        type: 'email',
        'aria-label': 'Email Address',
      },
    });
    const radioOpt1 = makeEl({
      attrs: {
        name: 'wd:step:2:q:10',
        type: 'radio',
        value: 'choice:a:1',
        'aria-label': 'Option A',
      },
    });
    const radioOpt2 = makeEl({
      attrs: {
        name: 'wd:step:2:q:10',
        type: 'radio',
        value: 'choice:b:2',
        'aria-label': 'Option B',
      },
    });

    const doc = {
      querySelectorAll(sel) {
        if (sel === 'input, textarea, select') return [wdInput, radioOpt1, radioOpt2];
        if (sel === '[name="wd:step:2:q:10"]') return [radioOpt1, radioOpt2];
        return [];
      },
      querySelector(sel) {
        if (sel === '[name="wd:step:1:personalInfo:email"]') return wdInput;
        if (sel === '[name="wd:step:2:q:10"]') return radioOpt1;
        return null;
      },
      getElementById() {
        return null;
      },
    };

    const scan = scanDocumentForms({ doc, url: 'https://acme.wd3.myworkdayjobs.com/apply' });
    const emailField = scan.fields.find((f) => f.category === FIELD_CATEGORIES.CONTACT);
    const opt2Field = scan.fields.find((f) => f.label === 'Option B');

    assert.ok(emailField);
    assert.ok(opt2Field);
    assert.equal(findElementByFieldId(emailField.id, doc), wdInput);
    assert.equal(findElementByFieldId(opt2Field.id, doc), radioOpt2);

    // Non-existent exact radio value must NOT fall back to radioOpt1.
    const missingKey = buildFieldLocatorKey({
      name: 'wd:step:2:q:10',
      value: 'choice:z:999',
      inputType: 'radio',
      index: 9,
    });
    assert.equal(findElementByFieldId(missingKey.key, doc), null);

    // End-to-end autofill resolves and verifies the multi-colon Workday email field.
    const controller = createAutofillController({
      doc,
      EventImpl: FakeEvent,
      settleMs: 0,
    });
    const outcome = await controller.execute([
      {
        fieldId: emailField.id,
        label: emailField.label,
        expectedType: emailField.type,
        expectedName: emailField.name,
        expectedLabel: emailField.label,
        approved: true,
        value: 'jane@example.com',
      },
    ]);
    assert.equal(outcome.summary.filled, 1);
    assert.equal(outcome.results[0].verified, true);
    assert.equal(wdInput.value, 'jane@example.com');
  });
});

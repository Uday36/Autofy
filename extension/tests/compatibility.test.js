import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { FIELD_CATEGORIES } from '../../shared/constants.js';
import { selectAdapterForUrl } from '../src/content/adapters/index.js';
import { FILL_OUTCOME, MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { createAutofillController, findElementByFieldId } from '../src/content/autofill/autofillController.js';
import { applyValueToElement } from '../src/content/autofill/fieldFiller.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import {
  formatPhoneForElement,
  parsePhoneParts,
  verifyPhoneValue,
} from '../src/content/autofill/phoneHelper.js';
import {
  collectElementsAcrossRoots,
  detectCountryCodeSibling,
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
  shadowRoot = null,
  contentDocument = null,
  throwOnContentDoc = false,
  onSetValue = null,
  tracker = null,
} = {}) {
  const attrMap = { type, ...attrs };
  let internalVal = value;
  let internalChecked = checked;
  const events = [];
  const el = {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    id: attrMap.id || '',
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
    shadowRoot,
    events,
    _valueTracker: tracker,
    get value() {
      return internalVal;
    },
    set value(next) {
      internalVal = onSetValue ? onSetValue(next) : next;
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

  if (throwOnContentDoc) {
    Object.defineProperty(el, 'contentDocument', {
      get() {
        throw new Error('Blocked cross-origin frame access');
      },
    });
  } else if (contentDocument) {
    el.contentDocument = contentDocument;
  }

  return el;
}

describe('Priority 4 phone normalization & strict verification', () => {
  it('parses dial codes safely without fabricating missing digits', () => {
    assert.deepEqual(parsePhoneParts('+91 98765 43210'), {
      raw: '+91 98765 43210',
      digits: '919876543210',
      dialCode: '91',
      nationalDigits: '9876543210',
      hasPlus: true,
    });
    assert.equal(parsePhoneParts('919876543210').nationalDigits, '9876543210');
    assert.equal(parsePhoneParts('+1 (555) 123-4567').nationalDigits, '5551234567');
    assert.equal(parsePhoneParts('9876543210').dialCode, '');
    assert.equal(parsePhoneParts('').digits, '');
  });

  it('formats phone numbers for maxlength=10, digits-only patterns, and country-code siblings', () => {
    const max10 = makeEl({ attrs: { type: 'tel', maxlength: '10' } });
    assert.equal(formatPhoneForElement('+91 98765 43210', max10), '9876543210');

    const digitsOnly = makeEl({ attrs: { type: 'tel', pattern: '^[0-9]{10}$' } });
    assert.equal(formatPhoneForElement('+1 (555) 123-4567', digitsOnly), '5551234567');

    const plainTel = makeEl({ attrs: { type: 'tel' } });
    assert.equal(formatPhoneForElement('+91 98765 43210', plainTel), '+91 98765 43210');
    assert.equal(
      formatPhoneForElement('+91 98765 43210', plainTel, { hasCountryCodeSibling: true }),
      '9876543210'
    );

    const countrySelect = makeEl({ tagName: 'select', value: '+91', attrs: { name: 'country_code' } });
    const phoneInWrapper = makeEl({ attrs: { type: 'tel', name: 'phone' }, previousElementSibling: countrySelect });
    phoneInWrapper.parentElement = { children: [countrySelect, phoneInWrapper] };
    assert.equal(detectCountryCodeSibling(phoneInWrapper), true);
  });

  it('accepts formatted/country-code-stripped phone numbers while rejecting empty, wrong, or dropped digits', () => {
    assert.equal(verifyPhoneValue('9876543210', '9876543210', '+91 98765 43210').verified, true);
    assert.equal(verifyPhoneValue('9876543210', '+91 98765 43210', '+91 98765 43210').verified, true);
    assert.equal(verifyPhoneValue('9876543210', '+91 98765 43210', '+91 98765 43210').normalizedMatch, true);
    assert.equal(verifyPhoneValue('(555) 123-4567', '5551234567', '+1 555 123 4567').verified, true);

    assert.equal(verifyPhoneValue('', '9876543210', '+91 98765 43210').verified, false);
    assert.equal(verifyPhoneValue('987654321', '9876543210', '+91 98765 43210').verified, false);
    assert.equal(verifyPhoneValue('9876543211', '9876543210', '+91 98765 43210').verified, false);
  });

  it('verifies phone autofill end-to-end when page auto-strips country code & resets React _valueTracker', async () => {
    let trackerResetTo = null;
    const prefixSpan = makeEl({ tagName: 'span', textContent: '+91' });
    const phoneInput = makeEl({
      attrs: { id: 'phone', name: 'phone', type: 'tel', maxlength: '10' },
      previousElementSibling: prefixSpan,
      onSetValue: (v) => String(v).replace(/\D/g, '').slice(0, 10),
      tracker: {
        setValue(val) {
          trackerResetTo = val;
        },
      },
    });
    phoneInput.parentElement = { children: [prefixSpan, phoneInput] };

    const controller = createAutofillController({
      resolveElement: () => phoneInput,
      EventImpl: FakeEvent,
      settleMs: 0,
    });

    const outcome = await controller.execute([
      {
        fieldId: 'id:phone',
        label: 'Phone Number',
        approved: true,
        value: '+91 98765 43210',
      },
    ]);

    assert.equal(outcome.ok, true);
    assert.equal(outcome.summary.filled, 1);
    assert.equal(phoneInput.value, '9876543210');
    assert.equal(trackerResetTo, '');
    assert.equal(outcome.results[0].outcome, FILL_OUTCOME.FILLED);
    assert.equal(outcome.results[0].verified, true);
  });
});

describe('Priority 4 comboboxes, custom radiogroups, Shadow DOM & iframes', () => {
  it('flags native <input role="combobox"> for manual selection instead of blindly typing', () => {
    const comboboxInput = makeEl({
      attrs: { id: 'city_ac', name: 'city', type: 'text', role: 'combobox', 'aria-autocomplete': 'list', 'aria-label': 'City' },
    });
    const doc = {
      querySelectorAll(sel) {
        if (sel === 'input, textarea, select') return [comboboxInput];
        return [];
      },
      querySelector() {
        return null;
      },
      getElementById() {
        return null;
      },
    };

    const scan = scanDocumentForms({ doc, url: 'https://boards.greenhouse.io/acme/jobs/1' });
    assert.equal(scan.fields.length, 1);
    assert.equal(scan.fields[0].isCombobox, true);

    const plan = buildAutofillPlan({
      fields: scan.fields,
      profile: { personal: { location: 'Austin, TX, USA' } },
    });
    assert.equal(plan[0].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(plan[0].matchSource, 'custom_combobox');
    assert.equal(plan[0].approved, false);

    const attempt = applyValueToElement(comboboxInput, 'Austin', { label: 'City', EventImpl: FakeEvent });
    assert.equal(attempt.applied, false);
    assert.equal(attempt.manualRequired, true);
  });

  it('traverses open Shadow DOM and same-origin iframes while safely skipping cross-origin iframes', () => {
    const shadowInput = makeEl({ attrs: { id: 'shadow_email', type: 'email', 'aria-label': 'Email' } });
    const shadowRoot = {
      querySelectorAll(sel) {
        if (sel === 'input, textarea, select') return [shadowInput];
        return [];
      },
      querySelector(sel) {
        if (sel === '[id="shadow_email"]') return shadowInput;
        return null;
      },
      getElementById(id) {
        return id === 'shadow_email' ? shadowInput : null;
      },
    };
    const hostEl = makeEl({ tagName: 'div', shadowRoot });

    const frameInput = makeEl({ attrs: { id: 'frame_phone', type: 'tel', 'aria-label': 'Phone' } });
    const sameOriginFrameDoc = {
      querySelectorAll(sel) {
        if (sel === 'input, textarea, select') return [frameInput];
        return [];
      },
      getElementById(id) {
        return id === 'frame_phone' ? frameInput : null;
      },
    };
    const goodFrame = makeEl({ tagName: 'iframe', contentDocument: sameOriginFrameDoc });
    const crossOriginFrame = makeEl({ tagName: 'iframe', throwOnContentDoc: true });

    const rootDoc = {
      querySelectorAll(sel) {
        if (sel === 'iframe') return [goodFrame, crossOriginFrame];
        if (sel === '*') return [hostEl];
        return [];
      },
      getElementById() {
        return null;
      },
      querySelector() {
        return null;
      },
    };

    const collected = collectElementsAcrossRoots(rootDoc, 'input, textarea, select');
    assert.equal(collected.length, 2);
    assert.equal(findElementByFieldId('id:shadow_email', rootDoc), shadowInput);
    assert.equal(findElementByFieldId('id:frame_phone', rootDoc), frameInput);
  });

  it('reports standalone custom [role="radiogroup"] widgets honestly as unsupported', () => {
    const customRadioGroup = makeEl({
      tagName: 'div',
      attrs: { role: 'radiogroup', 'aria-label': 'Relocation Preference' },
    });
    const doc = {
      querySelectorAll(sel) {
        if (sel.includes('[role="radiogroup"]')) return [customRadioGroup];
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
    assert.equal(scan.unsupportedFields.length, 1);
    assert.equal(scan.unsupportedFields[0].role, 'radiogroup');
    assert.match(scan.unsupportedFields[0].reason, /radio/i);
  });

  it('keeps address overwrite protection strict and unverified ATS adapters honestly marked untested', () => {
    const plan = buildAutofillPlan({
      fields: [
        {
          id: 'id:addr',
          label: 'Address',
          name: 'address',
          type: 'text',
          category: FIELD_CATEGORIES.LOCATION,
          currentValue: 'Existing Saved Address',
        },
      ],
      profile: { personal: { location: 'Bengaluru, Karnataka' } },
    });
    assert.equal(plan[0].status, MATCH_STATUS.CONFLICT_EXISTING);
    assert.equal(plan[0].approved, false);
    assert.equal(plan[0].allowOverwrite, false);

    const gh = selectAdapterForUrl('https://boards.greenhouse.io/acme/jobs/1');
    const lv = selectAdapterForUrl('https://jobs.lever.co/acme/1');
    const wd = selectAdapterForUrl('https://acme.myworkdayjobs.com/careers');
    const wk = selectAdapterForUrl('https://careers.apna.co/jobs/1');
    assert.equal(gh.tested, false);
    assert.equal(gh.genericVerified, true);
    assert.equal(gh.adapterVerified, false);
    assert.equal(lv.tested, false);
    assert.equal(lv.genericVerified, true);
    assert.equal(lv.adapterVerified, false);
    assert.equal(wd.tested, false);
    assert.equal(wd.genericVerified, true);
    assert.equal(wd.adapterVerified, false);
    assert.equal(wk.id, 'workable');
    assert.equal(wk.tested, false);
    assert.equal(wk.genericVerified, true);
    assert.equal(wk.adapterVerified, false);
  });

  it('regression: detects Workable phone country dialog button and Greenhouse adjacent Country combobox read-only', () => {
    // 1. Workable / Apna Careers accessible button label
    let clicked = false;
    const workableBtn = makeEl({
      tagName: 'button',
      attrs: {
        'aria-haspopup': 'dialog',
        'aria-label': 'Change country for phone number, currently selected India (+91)',
      },
    });
    workableBtn.click = () => {
      clicked = true;
    };
    const workablePhone = makeEl({
      attrs: { type: 'tel', name: 'phone' },
      previousElementSibling: workableBtn,
    });
    workablePhone.parentElement = { children: [workableBtn, workablePhone] };
    assert.equal(detectCountryCodeSibling(workablePhone), true);
    assert.equal(formatPhoneForElement('+91 98765 43210', workablePhone, { hasCountryCodeSibling: true }), '9876543210');
    assert.equal(clicked, false);

    // 2. Greenhouse wrapped adjacent "Country" combobox (read-only)
    const ghCombo = makeEl({
      attrs: {
        role: 'combobox',
        'aria-label': 'Country',
        'aria-autocomplete': 'list',
        'aria-haspopup': 'menu',
      },
    });
    ghCombo.click = () => {
      clicked = true;
    };
    const ghComboWrap = makeEl({ tagName: 'div', children: [ghCombo] });
    const ghPhone = makeEl({ attrs: { type: 'tel', name: 'phone' } });
    const ghPhoneWrap = makeEl({ tagName: 'div', children: [ghPhone] });
    const ghRow = makeEl({ tagName: 'div', children: [ghComboWrap, ghPhoneWrap] });
    ghComboWrap.parentElement = ghRow;
    ghPhoneWrap.parentElement = ghRow;
    ghPhone.parentElement = ghPhoneWrap;
    assert.equal(detectCountryCodeSibling(ghPhone), true);
    assert.equal(clicked, false);

    // 3. Must NOT match unrelated "Country of residence" combobox or form-level siblings
    const residenceCombo = makeEl({
      attrs: {
        role: 'combobox',
        'aria-label': 'Country of residence',
        'aria-autocomplete': 'list',
      },
    });
    const standalonePhone = makeEl({
      attrs: { type: 'tel', name: 'phone' },
      previousElementSibling: residenceCombo,
    });
    standalonePhone.parentElement = { children: [residenceCombo, standalonePhone] };
    assert.equal(detectCountryCodeSibling(standalonePhone), false);

    const formParent = makeEl({ tagName: 'form' });
    const farCountryWrap = makeEl({ tagName: 'div', children: [ghCombo] });
    const phoneOnlyWrap = makeEl({ tagName: 'div' });
    const phoneInForm = makeEl({ attrs: { type: 'tel', name: 'phone' }, parentElement: phoneOnlyWrap });
    phoneOnlyWrap.children = [phoneInForm];
    phoneOnlyWrap.parentElement = formParent;
    formParent.children = [farCountryWrap, phoneOnlyWrap];
    assert.equal(detectCountryCodeSibling(phoneInForm), false);
  });

  it('regression: wires onUnauthorized (401) consistently across App, DocsScreen, panels, and FillScreen', () => {
    const extRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const read = (rel) => fs.readFileSync(path.resolve(extRoot, rel), 'utf8');

    const appSrc = read('src/popup/App.jsx');
    const docsSrc = read('src/popup/components/docs/DocsScreen.jsx');
    const fillSrc = read('src/popup/components/fill/FillScreen.jsx');
    const analysisSrc = read('src/popup/components/assistant/JobAnalysisPanel.jsx');
    const optSrc = read('src/popup/components/assistant/OptimizedResumePanel.jsx');
    const coverSrc = read('src/popup/components/assistant/CoverLetterPanel.jsx');

    assert.match(appSrc, /<FillScreen[\s\S]*onUnauthorized=\{handleUnauthorized\}/);
    assert.match(appSrc, /<DocsScreen[\s\S]*onUnauthorized=\{handleUnauthorized\}/);
    assert.match(docsSrc, /<JobAnalysisPanel[\s\S]*onUnauthorized=\{onUnauthorized\}/);
    assert.match(docsSrc, /<OptimizedResumePanel[\s\S]*onUnauthorized=\{onUnauthorized\}/);
    assert.match(docsSrc, /<CoverLetterPanel[\s\S]*onUnauthorized=\{onUnauthorized\}/);

    for (const [name, src] of [
      ['FillScreen', fillSrc],
      ['JobAnalysisPanel', analysisSrc],
      ['OptimizedResumePanel', optSrc],
      ['CoverLetterPanel', coverSrc],
    ]) {
      assert.match(src, /=== 401/, `${name} must handle HTTP 401`);
      assert.match(src, /onUnauthorized\(/, `${name} must invoke onUnauthorized`);
    }
  });
});

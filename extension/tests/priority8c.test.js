import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FIELD_CATEGORIES, MULTIPAGE_SESSION_STATUS } from '../../shared/constants.js';
import { FILL_OUTCOME, MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { createAutofillController } from '../src/content/autofill/autofillController.js';
import { applyValueToElement } from '../src/content/autofill/fieldFiller.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import {
  extractCheckboxLegalContext,
  inspectCountryCodeSibling,
  scanDocumentForms,
} from '../src/content/engine/scanner.js';
import { isSensitiveField } from '../src/content/engine/sensitivityFilter.js';
import {
  createMultiPageSession,
  recordStepFillOutcome,
  recordStepScan,
} from '../src/content/multipage/progressStore.js';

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
  style = {},
  className = '',
  textContent = '',
  value = '',
  checked = false,
  rect = null,
  parentElement = null,
  previousElementSibling = null,
  children = null,
  legendEl = null,
  nestedInputs = null,
} = {}) {
  const attrMap = { ...attrs };
  if (tagName.toLowerCase() === 'input' && !('type' in attrMap)) {
    attrMap.type = type;
  }
  if (className) attrMap.class = className;
  let internalVal = value;
  let internalChecked = Boolean(checked);
  let clicked = false;
  let focused = false;

  const el = {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    id: attrMap.id || '',
    name: attrMap.name || '',
    type: attrMap.type || type,
    className,
    textContent,
    hidden: false,
    disabled: false,
    readOnly: false,
    style,
    parentElement,
    previousElementSibling,
    children,
    get clicked() {
      return clicked;
    },
    get focused() {
      return focused;
    },
    click() {
      clicked = true;
    },
    focus() {
      focused = true;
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
    querySelector(sel) {
      if (sel === ':scope > legend') return legendEl;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === 'input, select, textarea' && Array.isArray(nestedInputs)) {
        return nestedInputs;
      }
      return [];
    },
    dispatchEvent() {
      return true;
    },
  };

  if (rect) {
    el.getBoundingClientRect = () => rect;
  }
  return el;
}

describe('Priority 8C — Hidden & honeypot input filtering', () => {
  it('filters zero-size, clipped, off-screen, tiny hidden box, and sr-only inputs while keeping legitimate fields', () => {
    const zeroSize = makeEl({
      attrs: { id: 'hp_zero', 'aria-label': 'Company Website' },
      rect: { width: 0, height: 0 },
    });
    const clipped = makeEl({
      attrs: { id: 'hp_clip', 'aria-label': 'Leave blank' },
      style: { clip: 'rect(0px, 0px, 0px, 0px)' },
    });
    const clipPath = makeEl({
      attrs: { id: 'hp_cpath', 'aria-label': 'Trap' },
      style: { clipPath: 'inset(50%)' },
    });
    const offscreen = makeEl({
      attrs: { id: 'hp_off', 'aria-label': 'Bot trap' },
      style: { position: 'absolute', left: '-9999px', top: '-9999px' },
    });
    const tinyBox = makeEl({
      attrs: { id: 'hp_tiny', 'aria-label': 'Hidden box' },
      style: { overflow: 'hidden', width: '1px', height: '1px' },
    });
    const srOnlyParent = makeEl({ tagName: 'div', className: 'sr-only' });
    const srOnlyInput = makeEl({
      attrs: { id: 'hp_sr', 'aria-label': 'Screen reader trap' },
      parentElement: srOnlyParent,
    });

    // Legitimate visible controls that MUST remain detected.
    const validEmail = makeEl({
      attrs: { id: 'email', type: 'email', 'aria-label': 'Email', 'aria-describedby': 'email-hint' },
      rect: { width: 240, height: 36 },
    });
    const styledFileDropzone = makeEl({
      attrs: { id: 'resume', type: 'file', 'aria-label': 'Upload Resume' },
      style: { opacity: '0' },
      rect: { width: 0, height: 0 },
    });

    const doc = {
      querySelectorAll(sel) {
        if (sel === 'input, textarea, select') {
          return [
            zeroSize,
            clipped,
            clipPath,
            offscreen,
            tinyBox,
            srOnlyInput,
            validEmail,
            styledFileDropzone,
          ];
        }
        return [];
      },
      querySelector: () => null,
      getElementById: () => null,
    };

    const scan = scanDocumentForms({ doc, url: 'https://example.com/apply' });
    const ids = scan.fields.map((f) => f.id);
    assert.deepEqual(ids, ['id:email', 'id:resume']);
  });
});

describe('Priority 8C — Repeating sections & sectionHeading scoping', () => {
  it('preserves distinct repeating entries with identical names and blocks mapping entry #1 into entry #2', () => {
    const h1 = makeEl({ tagName: 'h3', textContent: 'Education 1' });
    const wrap1 = makeEl({ tagName: 'div', previousElementSibling: h1 });
    const school1 = makeEl({
      attrs: { name: 'school', 'aria-label': 'University' },
      parentElement: wrap1,
    });

    const h2 = makeEl({ tagName: 'h3', textContent: 'Education 2' });
    const wrap2 = makeEl({ tagName: 'div', previousElementSibling: h2 });
    const school2 = makeEl({
      attrs: { name: 'school', 'aria-label': 'University' },
      parentElement: wrap2,
    });

    const doc = {
      querySelectorAll(sel) {
        if (sel === 'input, textarea, select') return [school1, school2];
        return [];
      },
      querySelector: () => null,
      getElementById: () => null,
    };

    const scan = scanDocumentForms({ doc, url: 'https://example.com/apply' });
    assert.equal(scan.fields.length, 2);
    assert.equal(scan.fields[0].sectionHeading, 'Education 1');
    assert.equal(scan.fields[1].sectionHeading, 'Education 2');
    assert.equal(scan.fields[1].id.startsWith('manual:'), true);
    assert.equal(scan.fields[1].locatorUnstable, true);

    // Even when a secondary section has a stable unique ID, sectionHeading prevents #1 -> #2 copy.
    const plan = buildAutofillPlan({
      fields: [
        {
          id: 'id:edu1_school',
          label: 'University',
          name: 'edu1_school',
          type: 'text',
          sectionHeading: 'Education 1',
          category: FIELD_CATEGORIES.EDUCATION,
        },
        {
          id: 'id:edu2_school',
          label: 'University',
          name: 'edu2_school',
          type: 'text',
          sectionHeading: 'Education 2',
          category: FIELD_CATEGORIES.EDUCATION,
        },
        {
          id: 'id:city_in_additional',
          label: 'City',
          name: 'city',
          type: 'text',
          sectionHeading: 'Additional Information',
          category: FIELD_CATEGORIES.LOCATION,
        },
      ],
      profile: {
        personal: { location: 'Austin, TX, USA' },
        education: [{ institution: 'State University' }],
      },
    });

    assert.equal(plan[0].status, MATCH_STATUS.READY);
    assert.equal(plan[0].proposedValue, 'State University');
    assert.equal(plan[1].status, MATCH_STATUS.SKIPPED);
    assert.equal(plan[1].approved, false);
    // Negative check: "Additional Information" heading must NOT block non-open-ended City field.
    assert.equal(plan[2].status, MATCH_STATUS.READY);
    assert.equal(plan[2].proposedValue, 'Austin');
  });
});

describe('Priority 8C — Progress store preservation across reruns', () => {
  it('never downgrades verified fields on ordinary reruns while allowing explicit user corrections', () => {
    let session = createMultiPageSession({ tabId: 1, url: 'https://example.com/apply?step=1' });
    session = recordStepScan(session, {
      ok: true,
      domain: 'example.com',
      fields: [{ id: 'id:email', label: 'Email', required: true }],
      stepInfo: { stepFingerprint: 's1:abc', currentStep: 1, sanitizedUrl: 'https://example.com/apply?step=1' },
    });

    session = recordStepFillOutcome(session, 's1:abc', [
      { fieldId: 'id:email', label: 'Email', outcome: FILL_OUTCOME.FILLED, verified: true },
    ]);
    assert.equal(session.steps['s1:abc'].filledFields['id:email'].verified, true);

    // Ordinary non-stopped rerun reporting skipped/failed/manual must NOT erase verified status.
    for (const outcome of [
      FILL_OUTCOME.SKIPPED,
      FILL_OUTCOME.FAILED_VERIFICATION,
      FILL_OUTCOME.MANUAL_ACTION_REQUIRED,
    ]) {
      session = recordStepFillOutcome(
        session,
        's1:abc',
        [{ fieldId: 'id:email', label: 'Email', outcome, verified: false }],
        { stoppedEarly: false }
      );
      assert.equal(session.steps['s1:abc'].filledFields['id:email'].verified, true);
      assert.equal(session.steps['s1:abc'].filledFields['id:email'].outcome, FILL_OUTCOME.FILLED);
    }

    // Deliberate user-approved correction CAN update the record.
    session = recordStepFillOutcome(
      session,
      's1:abc',
      [
        {
          fieldId: 'id:email',
          label: 'Email',
          outcome: FILL_OUTCOME.FAILED_VERIFICATION,
          verified: false,
          userApprovedOverwrite: true,
        },
      ],
      { stoppedEarly: false }
    );
    assert.equal(session.steps['s1:abc'].filledFields['id:email'].verified, false);
    assert.equal(session.steps['s1:abc'].filledFields['id:email'].outcome, FILL_OUTCOME.FAILED_VERIFICATION);

    // Stop still pauses session honestly.
    session = recordStepFillOutcome(session, 's1:abc', [], { stoppedEarly: true });
    assert.equal(session.status, MULTIPAGE_SESSION_STATUS.PAUSED);
  });
});

describe('Priority 8C — Unsupported custom controls & accurate summary', () => {
  it('detects spinbutton, checkbox, switch, radiogroup, form dialog/menu pickers, ignores nav chrome, and summarizes >50', () => {
    const formEl = makeEl({ tagName: 'form' });
    const spinMonth = makeEl({
      tagName: 'div',
      attrs: { role: 'spinbutton', 'aria-label': 'Start Month' },
      parentElement: formEl,
    });
    const customCb = makeEl({
      tagName: 'div',
      attrs: { role: 'checkbox', 'aria-label': 'Notify me of jobs' },
      parentElement: formEl,
    });
    const customSwitch = makeEl({
      tagName: 'button',
      type: 'button',
      attrs: { role: 'switch', 'aria-label': 'Remote only' },
      parentElement: formEl,
    });
    const customDialog = makeEl({
      tagName: 'button',
      type: 'button',
      attrs: { 'aria-haspopup': 'dialog', 'aria-label': 'Change country for phone number' },
      parentElement: formEl,
    });
    // Non-form navigation buttons MUST NOT produce false positives.
    const navMenu = makeEl({
      tagName: 'button',
      type: 'button',
      attrs: { 'aria-haspopup': 'menu', 'aria-label': 'Account' },
    });
    const navHelp = makeEl({
      tagName: 'button',
      type: 'button',
      attrs: { 'aria-haspopup': 'dialog', 'aria-label': 'Help' },
    });

    const extras = Array.from({ length: 50 }, (_, idx) =>
      makeEl({
        tagName: 'div',
        attrs: { role: 'combobox', 'aria-label': `Custom Select ${idx + 1}` },
        parentElement: formEl,
      })
    );

    const allWidgets = [spinMonth, customCb, customSwitch, customDialog, navMenu, navHelp, ...extras];
    const doc = {
      querySelectorAll(sel) {
        if (sel.includes('spinbutton')) return allWidgets;
        return [];
      },
      querySelector: () => null,
      getElementById: () => null,
    };

    const scan = scanDocumentForms({ doc, url: 'https://acme.wd3.myworkdayjobs.com/apply' });
    assert.equal(scan.unsupportedSummary.total, 54);
    assert.equal(scan.unsupportedSummary.displayed, 50);
    assert.equal(scan.unsupportedSummary.omitted, 4);
    assert.equal(scan.unsupportedFields.length, 51); // 50 + 1 summary entry
    assert.equal(scan.unsupportedFields[0].role, 'spinbutton');
    assert.equal(scan.unsupportedFields[1].role, 'checkbox');
    assert.equal(scan.unsupportedFields[2].role, 'switch');
    assert.equal(scan.unsupportedFields[3].role, 'dialog-picker');
    assert.equal(scan.unsupportedFields[50].role, 'summary');
    assert.match(scan.unsupportedFields[50].label, /\+4 more/);
  });
});

describe('Priority 8C — Sensitive-field & legal-context protection', () => {
  it('blocks expanded personal, international ID, demographic, and criminal-history fields without false positives', () => {
    const mustBlock = [
      'Date of Birth',
      'DOB',
      'Gender',
      'Biological Sex',
      'Nationality',
      'Tax ID',
      'TIN',
      'EIN',
      'Social Insurance Number (SIN)',
      'BVN',
      'NIN',
      'National ID Number',
      'Ethnicity',
      'Hispanic or Latino',
      'Sexual Orientation',
      'LGBTQ+ Identity',
      'Marital Status',
      'Criminal History',
      'Have you ever been convicted of a felony?',
    ];
    for (const label of mustBlock) {
      const el = makeEl({ attrs: { name: 'q' } });
      assert.equal(isSensitiveField(el, label), true, `Expected sensitive block for "${label}"`);
    }

    const mustAllow = [
      'Full Name',
      'Business Email',
      'Design Portfolio',
      'Company Name',
      'GitHub Profile',
      'Starting City',
      'International Experience',
      'LinkedIn URL',
      'Years of Coding',
    ];
    for (const label of mustAllow) {
      const el = makeEl({ attrs: { name: 'field' } });
      assert.equal(isSensitiveField(el, label), false, `False positive sensitive block for "${label}"`);
    }
  });

  it('protects terse checkboxes inside legal/consent fieldsets across matcher, filler, and controller', async () => {
    const legend = makeEl({ tagName: 'legend', textContent: 'Background Check & GDPR Declaration' });
    const fieldset = makeEl({
      tagName: 'fieldset',
      legendEl: legend,
      textContent: 'I certify that all statements are truthful and accurate.',
    });
    const cb = makeEl({
      type: 'checkbox',
      attrs: { id: 'agree_1', name: 'q_99', value: 'yes', 'aria-label': 'Yes' },
      parentElement: fieldset,
    });

    const legalContext = extractCheckboxLegalContext(cb);
    assert.match(legalContext, /Background Check|GDPR|Declaration/i);

    const plan = buildAutofillPlan({
      fields: [
        {
          id: 'id:agree_1',
          label: 'Yes',
          name: 'q_99',
          type: 'checkbox',
          legalContext,
          category: FIELD_CATEGORIES.UNKNOWN,
        },
      ],
      profile: { personal: { fullName: 'Jane Doe' } },
    });
    assert.equal(plan[0].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(plan[0].matchSource, 'legal_declaration');

    const attempt = applyValueToElement(cb, 'yes', { label: 'Yes', EventImpl: FakeEvent });
    assert.equal(attempt.applied, false);
    assert.equal(attempt.manualRequired, true);

    const controller = createAutofillController({
      resolveElement: () => cb,
      EventImpl: FakeEvent,
      settleMs: 0,
    });
    const res = await controller.execute([
      { fieldId: 'id:agree_1', label: 'Yes', approved: true, value: 'yes' },
    ]);
    assert.equal(res.summary.manualActionRequired, 1);
    assert.equal(cb.checked, false);
  });
});

describe('Priority 8C — Deep phone wrapper read-only inspection', () => {
  it('finds a country-code picker nested in deeper React wrappers without interacting and ignores unrelated fields', () => {
    const btn = makeEl({
      tagName: 'button',
      type: 'button',
      attrs: {
        'aria-haspopup': 'dialog',
        'aria-label': 'Change country for phone number, currently selected India (+91)',
      },
    });
    const pickerInner = makeEl({ tagName: 'div', children: [btn] });
    const pickerOuter = makeEl({ tagName: 'div', children: [pickerInner] });
    const phoneInner = makeEl({ tagName: 'div' });
    const phoneOuter = makeEl({ tagName: 'div', children: [phoneInner] });
    const row = makeEl({ tagName: 'div', children: [pickerOuter, phoneOuter] });

    const phone = makeEl({
      attrs: { id: 'tel_deep', name: 'phone', type: 'tel', 'aria-label': 'Phone number' },
      parentElement: phoneInner,
    });
    phoneInner.children = [phone];
    phoneInner.parentElement = phoneOuter;
    phoneOuter.parentElement = row;
    pickerOuter.parentElement = row;
    pickerInner.parentElement = pickerOuter;
    btn.parentElement = pickerInner;

    const info = inspectCountryCodeSibling(phone);
    assert.deepEqual(info, { hasSibling: true, dialCode: '91', source: 'button' });
    assert.equal(btn.clicked, false);
    assert.equal(btn.focused, false);

    // Negative test: unrelated "Country of residence" combobox beside another text input must NOT match.
    const residenceCombo = makeEl({
      tagName: 'input',
      type: 'text',
      attrs: { role: 'combobox', 'aria-label': 'Country of residence' },
    });
    const otherWrap = makeEl({
      tagName: 'div',
      children: [residenceCombo],
      nestedInputs: [residenceCombo],
    });
    const lonePhoneWrap = makeEl({ tagName: 'div' });
    const section = makeEl({ tagName: 'div', children: [otherWrap, lonePhoneWrap] });
    const lonePhone = makeEl({
      attrs: { id: 'tel_solo', type: 'tel', 'aria-label': 'Phone' },
      parentElement: lonePhoneWrap,
    });
    lonePhoneWrap.children = [lonePhone];
    lonePhoneWrap.parentElement = section;
    otherWrap.parentElement = section;

    assert.equal(inspectCountryCodeSibling(lonePhone).hasSibling, false);
  });
});

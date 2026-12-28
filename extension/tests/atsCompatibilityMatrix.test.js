import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { selectAdapterForUrl } from '../src/content/adapters/index.js';
import { createAutofillController } from '../src/content/autofill/autofillController.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import { scanDocumentForms, inspectCountryCodeSibling } from '../src/content/engine/scanner.js';
import { resolveFieldLabel } from '../src/content/engine/labelResolver.js';
import { buildDirectAutofillPayload } from '../src/popup/utils/fillWorkflow.js';

function createNode(tag, attrs = {}, { textContent = '', children = [] } = {}) {
  const map = new Map(Object.entries(attrs).map(([k, v]) => [k, String(v)]));
  const el = {
    tagName: tag.toUpperCase(),
    value: attrs.value ?? '',
    checked: Boolean(attrs.checked),
    disabled: Boolean(attrs.disabled),
    readOnly: Boolean(attrs.readOnly),
    required: Boolean(attrs.required),
    hidden: false,
    style: {},
    parentElement: null,
    children: [],
    textContent,
    getAttribute: (k) => (map.has(k) ? map.get(k) : null),
    setAttribute: (k, v) => map.set(k, String(v)),
    hasAttribute: (k) => map.has(k),
    removeAttribute: (k) => map.delete(k),
    dispatchEvent: () => true,
    click() {
      if (this._onClick) this._onClick();
    },
    getBoundingClientRect: () => ({ width: 220, height: 34 }),
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of n.children || []) {
          if (matches(c, sel)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    },
  };
  for (const c of children) {
    c.parentElement = el;
    el.children.push(c);
  }
  return el;
}

function matches(el, selector) {
  return String(selector || '')
    .split(',')
    .map((s) => s.trim())
    .some((part) => {
      if (part === 'input') return el.tagName === 'INPUT';
      if (part === 'textarea') return el.tagName === 'TEXTAREA';
      if (part === 'select') return el.tagName === 'SELECT';
      if (part === 'button') return el.tagName === 'BUTTON';
      if (part === 'input[type="radio"]') return el.tagName === 'INPUT' && el.getAttribute('type') === 'radio';
      const eq = part.match(/^\[([a-zA-Z-]+)="([^"]*)"\]$/);
      return eq ? el.getAttribute(eq[1]) === eq[2] : false;
    });
}

function wrapDoc(root, url) {
  return {
    location: { href: url },
    querySelectorAll: (sel) => root.querySelectorAll(sel),
    querySelector: (sel) => root.querySelector(sel),
    getElementById: (id) => root.querySelector(`[id="${id}"]`),
  };
}

describe('Cross-ATS compatibility matrix (fixture tests — NOT live browser runs)', () => {
  it('selects the right adapter across all 9 platforms and falls back to generic for custom career pages', () => {
    const cases = [
      ['https://job-boards.greenhouse.io/acme/jobs/123', 'greenhouse'],
      ['https://jobs.lever.co/acme/abc-123/apply', 'lever'],
      ['https://acme.wd5.myworkdayjobs.com/careers/job/123/apply', 'workday'],
      ['https://jobs.ashbyhq.com/acme/role/application', 'ashby'],
      ['https://careers-acme.icims.com/jobs/1234/job', 'icims'],
      ['https://jobs.smartrecruiters.com/Acme/12345', 'smartrecruiters'],
      ['https://www.linkedin.com/jobs/view/1234567890/', 'linkedin'],
      ['https://careers.acme-custom-company.com/apply/swe', 'generic'],
      ['https://docs.google.com/forms/d/e/test/viewform', 'google-forms'],
    ];
    for (const [url, expectedId] of cases) {
      assert.equal(selectAdapterForUrl(url).id, expectedId, `Expected ${expectedId} for ${url}`);
    }
    assert.equal(selectAdapterForUrl('https://www.linkedin.com/jobs/view/1/').adapterVerified, false);
  });

  it('fills Workday data-automation-id, Lever data-qa, and Ashby/generic ARIA radiogroup controls cleanly', async () => {
    const profile = {
      personal: { fullName: 'Aarav Sharma', email: 'aarav@example.com', phone: '+919876543210' },
      education: [{ institution: 'IIT Delhi', degree: 'B.Tech', endYear: '2026' }],
    };

    // 1. Workday fixture (no id/name, only unique data-automation-id)
    const wdName = createNode('input', { type: 'text', 'data-automation-id': 'legalNameSection_fullName', 'aria-label': 'Full Name' });
    const wdEmail = createNode('input', { type: 'email', 'data-automation-id': 'emailAddress', 'aria-label': 'Email' });
    const wdDoc = wrapDoc(createNode('form', {}, { children: [wdName, wdEmail] }), 'https://acme.wd5.myworkdayjobs.com/apply');
    const wdScan = scanDocumentForms({ doc: wdDoc, url: wdDoc.location.href, adapterId: 'workday-generic' });
    assert.deepEqual(wdScan.fields.map((f) => f.id), ['auto:legalNameSection_fullName', 'auto:emailAddress']);
    const wdExec = await createAutofillController({ doc: wdDoc, settleMs: 0, confirmDelayMs: 0 }).execute(
      buildDirectAutofillPayload(buildAutofillPlan({ fields: wdScan.fields, profile }))
    );
    assert.equal(wdExec.summary.filled, 2);
    assert.equal(wdName.value, 'Aarav Sharma');
    assert.equal(wdEmail.value, 'aarav@example.com');

    // 2. Lever fixture (unique data-qa)
    const lvName = createNode('input', { type: 'text', 'data-qa': 'name-input', 'aria-label': 'Full name' });
    const lvDoc = wrapDoc(createNode('form', {}, { children: [lvName] }), 'https://jobs.lever.co/acme/1/apply');
    const lvScan = scanDocumentForms({ doc: lvDoc, url: lvDoc.location.href, adapterId: 'lever-generic' });
    assert.deepEqual(lvScan.fields.map((f) => f.id), ['qa:name-input']);
    const lvExec = await createAutofillController({ doc: lvDoc, settleMs: 0, confirmDelayMs: 0 }).execute(
      buildDirectAutofillPayload(buildAutofillPlan({ fields: lvScan.fields, profile }))
    );
    assert.equal(lvExec.summary.filled, 1);
    assert.equal(lvName.value, 'Aarav Sharma');

    // 3. Ashby / LinkedIn / Custom React site fixture (generic ARIA radiogroup, NOT Google Forms!)
    const rBtech = createNode('div', { role: 'radio', 'data-value': 'B.Tech', 'aria-label': 'B.Tech', 'aria-checked': 'false' });
    const rMs = createNode('div', { role: 'radio', 'data-value': 'MS', 'aria-label': 'MS', 'aria-checked': 'false' });
    for (const r of [rBtech, rMs]) {
      r._onClick = () => {
        rBtech.setAttribute('aria-checked', r === rBtech ? 'true' : 'false');
        rMs.setAttribute('aria-checked', r === rMs ? 'true' : 'false');
      };
    }
    const rg = createNode('div', { id: 'deg-group', role: 'radiogroup', 'aria-label': 'Highest Degree' }, { children: [rBtech, rMs] });
    const ashbyDoc = wrapDoc(createNode('div', { role: 'dialog' }, { children: [rg] }), 'https://jobs.ashbyhq.com/acme/1/application');
    const ashbyScan = scanDocumentForms({ doc: ashbyDoc, url: ashbyDoc.location.href, adapterId: 'ashby-generic' });
    assert.equal(ashbyScan.fields.length, 1);
    assert.equal(ashbyScan.fields[0].id, 'id:deg-group');
    assert.equal(ashbyScan.fields[0].type, 'radio-group');
    assert.equal(ashbyScan.fields[0].detectionMethod, 'aria_radiogroup');
    assert.equal(ashbyScan.unsupportedFields.length, 0);

    const ashbyExec = await createAutofillController({ doc: ashbyDoc, settleMs: 0, confirmDelayMs: 0 }).execute(
      buildDirectAutofillPayload(buildAutofillPlan({ fields: ashbyScan.fields, profile }))
    );
    assert.equal(ashbyExec.summary.filled, 1);
    assert.equal(rBtech.getAttribute('aria-checked'), 'true');
    assert.equal(rMs.getAttribute('aria-checked'), 'false');
  });

  it('handles live-audit discoveries: Lever generic placeholder, Workday pill dial code, Ashby helper file & Yes/No buttons', () => {
    // 1. Lever: generic placeholder "Type your response" walks up to real question heading.
    const promptHeading = createNode('div', {}, { textContent: 'Preferred Name' });
    const innerInput = createNode('input', { type: 'text', placeholder: 'Type your response' });
    const fieldWrap = createNode('div', {}, { children: [innerInput] });
    const qRow = createNode('div', {}, { children: [promptHeading, fieldWrap] });
    fieldWrap.previousElementSibling = promptHeading;
    const leverResolved = resolveFieldLabel(innerInput, { querySelector: () => null, getElementById: () => null });
    assert.equal(leverResolved.label, 'Preferred Name');
    assert.equal(leverResolved.method, 'nearby_text');
    assert.ok(qRow);

    // 2. Workday: pill listbox "items selected" containing "India (+91), press delete to clear value."
    const pillListbox = createNode('div', { role: 'listbox', 'aria-label': 'items selected' }, { textContent: 'India (+91), press delete to clear value.' });
    const wdPhone = createNode('input', { type: 'tel', 'aria-label': 'Phone Number' });
    const wdRow = createNode('div', {}, { children: [pillListbox, wdPhone] });
    wdPhone.previousElementSibling = pillListbox;
    const cc = inspectCountryCodeSibling(wdPhone);
    assert.equal(cc.hasSibling, true);
    assert.equal(cc.dialCode, '91');
    assert.equal(cc.source, 'listbox_pill');
    assert.ok(wdRow);

    // 3. Ashby/SmartRecruiters: distinguish "Autofill from resume" helper dropzone from required "Resume*"
    const helperFile = createNode('input', { id: 'f_auto', type: 'file', 'aria-label': 'Autofill from resume' });
    const realResume = createNode('input', { id: 'f_cv', type: 'file', 'aria-label': 'Resume' });
    const yesBtn = createNode('button', {}, { textContent: 'Yes' });
    const noBtn = createNode('button', {}, { textContent: 'No' });
    const toggleGroup = createNode('div', { role: 'group', 'aria-label': 'Based in US timezone?' }, { children: [yesBtn, noBtn] });
    const ashbyRoot = createNode('div', {}, { children: [helperFile, realResume, toggleGroup] });
    const scan = scanDocumentForms({
      doc: {
        location: { href: 'https://jobs.ashbyhq.com/linear/1/application' },
        querySelectorAll(sel) {
          if (sel === 'input, textarea, select') return [helperFile, realResume];
          if (sel === 'div[role="group"], fieldset') return [toggleGroup];
          return [];
        },
        querySelector: (sel) => ashbyRoot.querySelector(sel),
        getElementById: () => null,
      },
      url: 'https://jobs.ashbyhq.com/linear/1/application',
      adapterId: 'ashby-generic',
    });
    const byId = Object.fromEntries(scan.fields.map((f) => [f.id, f]));
    assert.equal(byId['id:f_auto'].isAutofillHelperFile, true);
    assert.equal(byId['id:f_cv'].isAutofillHelperFile, undefined);
    const plan = buildAutofillPlan({ fields: scan.fields, hasUploadedResume: true });
    assert.match(plan.find((p) => p.fieldId === 'id:f_auto').reason, /Optional resume-parser shortcut/);
    assert.equal(scan.unsupportedFields.some((u) => u.role === 'button-group' && u.label === 'Based in US timezone?'), true);
  });

  it('prevents real live Palantir Lever regressions: Name Pronunciation, wrapping label noise, favorite project & location autocomplete', () => {
    // 1. "Name Pronunciation | How do you pronounce your name?" must NOT match personal.fullName.
    // 2. "What has been your favorite project or proudest accomplishment? Why?" must route to open_ended_question.
    const plan = buildAutofillPlan({
      profile: {
        personal: { fullName: 'Aarav Test', email: 'a@example.com' },
        projects: [{ name: 'Autofy', description: 'Built extension.' }],
      },
      fields: [
        { id: 'name:pronounce', label: 'Name Pronunciation | How do you pronounce your name?', type: 'text' },
        { id: 'name:fav_proj', label: 'What has been your favorite project or proudest accomplishment? Why?', type: 'textarea' },
        { id: 'id:location-input', label: 'Current location', type: 'text', isCombobox: true },
        { id: 'id:transcript', label: 'Upload Official Transcript', type: 'file', category: 'unknown' },
        { id: 'id:cv', label: 'Resume/CV', type: 'file', category: 'resume_upload' },
      ],
    });
    const byId = Object.fromEntries(plan.map((p) => [p.fieldId, p]));
    assert.notEqual(byId['name:pronounce'].matchSource, 'personal.fullName');
    assert.equal(byId['name:fav_proj'].matchSource, 'open_ended_question');
    assert.equal(byId['id:location-input'].matchSource, 'custom_combobox');
    assert.equal(byId['id:location-input'].status, 'manual_action_required');
    assert.equal(byId['id:transcript'].matchSource, 'other_file_upload');
    assert.equal(byId['id:cv'].matchSource, 'resume_upload');

    // 3. Lever heavy asterisk ✱ is stripped cleanly from labels and wrapping <label> ignores nested <select> options.
    const statusDiv = createNode('div', { class: 'status-msg' }, { textContent: 'Analyzing resume...' });
    const innerSelect = createNode('select', {}, { textContent: 'Select ... Veteran Not veteran' });
    const wrappedLabel = createNode('label', {}, { children: [statusDiv, innerSelect] });
    wrappedLabel.childNodes = [
      { nodeType: 3, textContent: 'Veteran status ✱' },
      { nodeType: 1, tagName: 'DIV', className: 'status-msg', textContent: 'Analyzing resume...' },
      { nodeType: 1, tagName: 'SELECT', className: '', textContent: 'Select ... Veteran Not veteran' },
    ];
    const targetInput = createNode('input', { type: 'text' });
    targetInput.parentElement = wrappedLabel;
    const resolved = resolveFieldLabel(targetInput, { querySelector: () => null, getElementById: () => null });
    assert.equal(resolved.label, 'Veteran status');
  });
});

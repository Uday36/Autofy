import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveFieldLabel } from '../src/content/engine/labelResolver.js';
import { scanDocumentForms } from '../src/content/engine/scanner.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import { createAutofillController } from '../src/content/autofill/autofillController.js';
import { resolveFieldFromPersonalLibrary } from '../src/content/autofill/personalLibraryResolver.js';
import { validateValueForField } from '../src/content/autofill/valueValidator.js';
import { FILL_OUTCOME, MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';

function makeNode(tag, attrs = {}, extra = {}) {
  const node = {
    tagName: tag.toUpperCase(),
    nodeType: 1,
    value: attrs.value || '',
    checked: false,
    textContent: extra.textContent || '',
    children: extra.children || [],
    childNodes: extra.childNodes || [],
    parentElement: null,
    previousElementSibling: null,
    nextElementSibling: null,
    style: extra.style || {},
    attrs: { ...attrs },
    getAttribute(k) {
      return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null;
    },
    hasAttribute(k) {
      return Object.prototype.hasOwnProperty.call(this.attrs, k);
    },
    querySelector(sel) {
      if (!sel) return null;
      const scopeMatch = sel.startsWith(':scope > ');
      const target = scopeMatch ? sel.slice(9).trim() : sel.trim();
      const list = scopeMatch ? this.children : this._descendants();
      for (const child of list) {
        if (matchesSimpleSelector(child, target)) return child;
      }
      return null;
    },
    querySelectorAll(sel) {
      const target = sel.trim();
      return this._descendants().filter((c) => matchesSimpleSelector(c, target));
    },
    _descendants() {
      const out = [];
      for (const c of this.children) {
        out.push(c);
        if (typeof c._descendants === 'function') out.push(...c._descendants());
      }
      return out;
    },
    dispatchEvent() {
      return true;
    },
  };
  for (let i = 0; i < node.children.length; i += 1) {
    const ch = node.children[i];
    ch.parentElement = node;
    ch.previousElementSibling = i > 0 ? node.children[i - 1] : null;
    ch.nextElementSibling = i < node.children.length - 1 ? node.children[i + 1] : null;
  }
  return node;
}

function matchesSimpleSelector(el, sel) {
  if (!el) return false;
  const parts = sel.split(',').map((s) => s.trim());
  return parts.some((p) => {
    if (p === 'input:not([type="hidden"])') {
      return el.tagName === 'INPUT' && String(el.getAttribute('type') || 'text').toLowerCase() !== 'hidden';
    }
    return el.tagName.toLowerCase() === p.toLowerCase();
  });
}

const SAMPLE_PROFILE = {
  personal: {
    fullName: 'UDAY SAHU',
    email: 'uday.sahu@example.com',
    phone: '+91 9876543210',
    location: 'Bhopal, Madhya Pradesh, India',
  },
  links: {
    linkedin: 'https://linkedin.com/in/udaysahu',
    github: 'https://github.com/udaysahu',
  },
  summary:
    'I am a motivated software developer passionate about building scalable web applications. Strong background in JavaScript, React, and Node.js seeking an opportunity to leverage my skills.',
  skills: {
    programming: ['JavaScript', 'Python', 'SQL'],
    frameworks: ['React', 'Node.js', 'Express'],
    tools: ['Git', 'MongoDB'],
  },
  education: [
    {
      institution: 'RGPV Bhopal',
      degree: 'B.Tech',
      field: 'Computer Science',
      startYear: '2022',
      endYear: '2026',
    },
  ],
  experience: [],
  internships: [
    {
      company: 'Ypsilon IT Solution',
      jobTitle: 'Web Design Intern',
      startDate: 'Jul 2023',
      endDate: 'Aug 2023',
      current: false,
    },
  ],
};

describe('labelResolver off-by-one shift prevention', () => {
  const emptyDoc = { querySelector: () => null, getElementById: () => null };

  it('never leaks previous row label when parentPrev contains another form control', () => {
    const fnLabel = makeNode('label', {}, { textContent: 'First Name' });
    const fnInput = makeNode('input', { id: 'rec_fn', type: 'text' });
    const row1 = makeNode('div', {}, { children: [fnLabel, fnInput] });

    const lnInput = makeNode('input', { id: 'rec_ln', type: 'text' });
    const lnWrap = makeNode('div', {}, { children: [lnInput] });
    const row2 = makeNode('div', {}, { children: [lnWrap] });
    makeNode('form', {}, { children: [row1, row2] });

    const resolved = resolveFieldLabel(lnInput, emptyDoc);
    assert.notEqual(resolved.label, 'First Name');
    assert.equal(resolved.method, 'name_or_id');
  });

  it('resolves Zoho/classic table rows <tr><td>Label</td><td><input></td></tr> accurately', () => {
    const tdFnLabel = makeNode('td', {}, { textContent: 'First Name *' });
    const fnInput = makeNode('input', { id: 'f1', type: 'text' });
    const tdFnVal = makeNode('td', {}, { children: [fnInput] });
    const tr1 = makeNode('tr', {}, { children: [tdFnLabel, tdFnVal] });

    const tdLnLabel = makeNode('td', {}, { textContent: 'Last Name *' });
    const lnInput = makeNode('input', { id: 'f2', type: 'text' });
    const tdLnVal = makeNode('td', {}, { children: [lnInput] });
    const tr2 = makeNode('tr', {}, { children: [tdLnLabel, tdLnVal] });

    const tdEmailLabel = makeNode('td', {}, { textContent: 'Email *' });
    const emailInput = makeNode('input', { id: 'f3', type: 'text' });
    const tdEmailVal = makeNode('td', {}, { children: [emailInput] });
    const tr3 = makeNode('tr', {}, { children: [tdEmailLabel, tdEmailVal] });

    makeNode('table', {}, { children: [tr1, tr2, tr3] });

    assert.equal(resolveFieldLabel(fnInput, emptyDoc).label, 'First Name');
    assert.equal(resolveFieldLabel(lnInput, emptyDoc).label, 'Last Name');
    assert.equal(resolveFieldLabel(emailInput, emptyDoc).label, 'Email');
  });

  it('does not assign first label of a multi-control container to later inputs', () => {
    const lbl1 = makeNode('label', {}, { textContent: 'First Name' });
    const inp1 = makeNode('input', { id: 'i1', type: 'text' });
    const sep = makeNode('br');
    const inp2 = makeNode('input', { id: 'i2', type: 'text' });
    makeNode('div', {}, { children: [lbl1, inp1, sep, inp2] });

    assert.equal(resolveFieldLabel(inp1, emptyDoc).label, 'First Name');
    assert.notEqual(resolveFieldLabel(inp2, emptyDoc).label, 'First Name');
  });
});

describe('semantic valueValidator & cross-type blocking', () => {
  it('blocks email in Name, phone in Email, prose in Key Skills, and non-numeric in Experience in Years', () => {
    assert.equal(
      validateValueForField({ field: { label: 'First Name', type: 'text' }, value: 'uday@example.com' }).valid,
      false
    );
    assert.equal(
      validateValueForField({ field: { label: 'Last Name', type: 'text' }, value: 'uday@example.com' }).valid,
      false
    );
    assert.equal(
      validateValueForField({ field: { label: 'Email', type: 'text' }, value: '+91 9876543210' }).valid,
      false
    );
    assert.equal(
      validateValueForField({ field: { label: 'Mobile', type: 'text' }, value: 'uday@example.com' }).valid,
      false
    );
    assert.equal(
      validateValueForField({ field: { label: 'Key Skills', type: 'textarea' }, value: SAMPLE_PROFILE.summary }).valid,
      false
    );
    assert.equal(
      validateValueForField({ field: { label: 'Key Skills', type: 'textarea' }, value: 'JavaScript, React, Node.js, MongoDB' }).valid,
      true
    );
    assert.equal(
      validateValueForField({ field: { label: 'Experience in Years', type: 'text' }, value: 'Web Design Intern' }).valid,
      false
    );
    assert.equal(
      validateValueForField({ field: { label: 'Experience in Years', type: 'text' }, value: '0' }).valid,
      true
    );
  });

  it('conservatively splits full name into First Name and Last Name parts', () => {
    const first = validateValueForField({ field: { label: 'First Name', type: 'text' }, value: 'UDAY SAHU' });
    const last = validateValueForField({ field: { label: 'Last Name', type: 'text' }, value: 'UDAY SAHU' });
    assert.equal(first.valid, true);
    assert.equal(first.normalizedValue, 'UDAY');
    assert.equal(last.valid, true);
    assert.equal(last.normalizedValue, 'SAHU');
  });
});

describe('personalLibraryResolver skills preference & type validation', () => {
  it('prefers concise skills answer over detailed bio paragraph even on textarea Key Skills', () => {
    const snapshot = {
      questions: [
        { id: 'q_skills', questionText: 'Key Skills', active: true },
        { id: 'q_email', questionText: 'Email Address', active: true },
      ],
      answers: [
        {
          id: 'a_bio',
          answerText: SAMPLE_PROFILE.summary,
          answerType: 'detailed',
          active: true,
          approved: true,
          priority: 10,
        },
        {
          id: 'a_skills',
          answerText: 'JavaScript, React, Node.js, MongoDB',
          answerType: 'skills',
          active: true,
          approved: true,
          priority: 5,
        },
        {
          id: 'a_email_wrong',
          answerText: 'uday.sahu@example.com',
          answerType: 'short',
          active: true,
          approved: true,
          priority: 10,
        },
      ],
      links: [
        { questionId: 'q_skills', answerId: 'a_bio', priority: 10 },
        { questionId: 'q_skills', answerId: 'a_skills', priority: 5 },
      ],
    };

    const hit = resolveFieldFromPersonalLibrary({
      field: { label: 'Key Skills', type: 'textarea' },
      librarySnapshot: snapshot,
    });
    assert.ok(hit);
    assert.equal(hit.value, 'JavaScript, React, Node.js, MongoDB');
  });
});

describe('Zoho Recruit fieldMatcher plan accuracy', () => {
  it('maps names, email, mobile, current location, skills, UG accurately while refusing invented values & legal consent', () => {
    const fields = [
      { id: 'id:fn', label: 'First Name', type: 'text', name: 'firstName' },
      { id: 'id:ln', label: 'Last Name', type: 'text', name: 'lastName' },
      { id: 'id:em', label: 'Email', type: 'text', name: 'email' },
      { id: 'id:mb', label: 'Mobile', type: 'tel', name: 'mobile', maxLength: 10 },
      { id: 'id:cl', label: 'Current Location', type: 'select', name: 'currentLocation', options: [{ label: 'Bhopal', value: 'Bhopal' }, { label: 'Pune', value: 'Pune' }] },
      { id: 'id:pl', label: 'Preferred Location', type: 'text', name: 'preferredLocation' },
      { id: 'id:ks', label: 'Key Skills', type: 'textarea', name: 'keySkills' },
      { id: 'id:ey', label: 'Experience in Years', type: 'text', name: 'expYears' },
      { id: 'id:cd', label: 'Current Designation', type: 'text', name: 'currentDesignation' },
      { id: 'id:ug', label: 'UG', type: 'text', name: 'ug' },
      { id: 'id:nat', label: 'Nationality', type: 'text', name: 'nationality' },
      { id: 'id:ps', label: 'Passport Status', type: 'select', name: 'passportStatus', options: [{ label: 'Yes', value: 'Yes' }, { label: 'No', value: 'No' }] },
      { id: 'id:pe', label: 'Passport Expiry Date', type: 'text', name: 'passportExpiry' },
      { id: 'id:tc', label: 'I agree to Terms & Conditions', type: 'checkbox', name: 'terms' },
    ];

    const plan = buildAutofillPlan({ fields, profile: SAMPLE_PROFILE });
    const byId = Object.fromEntries(plan.map((p) => [p.fieldId, p]));

    assert.equal(byId['id:fn'].proposedValue, 'UDAY');
    assert.equal(byId['id:ln'].proposedValue, 'SAHU');
    assert.equal(byId['id:em'].proposedValue, 'uday.sahu@example.com');
    assert.equal(byId['id:mb'].proposedValue, '9876543210');
    assert.equal(byId['id:cl'].proposedValue, 'Bhopal');
    assert.equal(byId['id:pl'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:pl'].proposedValue, '');
    assert.equal(byId['id:ks'].proposedValue, 'JavaScript, Python, SQL, React, Node.js, Express, Git, MongoDB');
    assert.equal(byId['id:ey'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.match(byId['id:ey'].reason, /does not invent/i);
    assert.equal(byId['id:cd'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:ug'].proposedValue, 'B.Tech');
    assert.equal(byId['id:nat'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:ps'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:pe'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:tc'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
  });

  it('autofillController blocks invalid cross-type writes even if handed a malformed plan item', async () => {
    const emailEl = makeNode('input', { id: 'em', type: 'text', name: 'email' });
    const fnEl = makeNode('input', { id: 'fn', type: 'text', name: 'firstName' });
    const controller = createAutofillController({
      doc: {
        getElementById(id) {
          return id === 'em' ? emailEl : id === 'fn' ? fnEl : null;
        },
        querySelector: () => null,
        querySelectorAll: () => [],
      },
      settleMs: 0,
      confirmDelayMs: 0,
    });

    const exec = await controller.execute([
      { fieldId: 'id:em', label: 'Email', expectedType: 'text', expectedName: 'email', value: '+91 9876543210', approved: true },
      { fieldId: 'id:fn', label: 'First Name', expectedType: 'text', expectedName: 'firstName', value: 'uday.sahu@example.com', approved: true },
    ]);

    assert.equal(emailEl.value, '');
    assert.equal(fnEl.value, '');
    assert.equal(exec.summary.filled, 0);
    assert.equal(exec.summary.manualActionRequired, 2);
    assert.equal(exec.results[0].outcome, FILL_OUTCOME.MANUAL_ACTION_REQUIRED);
    assert.equal(exec.results[1].outcome, FILL_OUTCOME.MANUAL_ACTION_REQUIRED);
  });

  it('scanner detects hidden display:none resume file input inside a visible dropzone', () => {
    const fileInput = makeNode(
      'input',
      { id: 'resumeFile', type: 'file', name: 'resume' },
      { style: { display: 'none' } }
    );
    const dropzone = makeNode(
      'div',
      { class: 'upload-zone' },
      { textContent: 'Upload Resume', children: [fileInput] }
    );
    const form = makeNode('form', {}, { children: [dropzone] });
    const doc = {
      location: { href: 'https://careers.example.com/apply' },
      querySelectorAll(sel) {
        if (sel === 'input, textarea, select') return [fileInput];
        return [];
      },
      querySelector: (sel) => form.querySelector(sel),
      getElementById: () => null,
    };
    const scan = scanDocumentForms({ doc, url: 'https://careers.example.com/apply' });
    assert.equal(scan.fields.length, 1);
    assert.equal(scan.fields[0].type, 'file');
    assert.equal(scan.fields[0].id, 'id:resumeFile');
  });
});

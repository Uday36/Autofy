import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  discoverRepeatableSections,
  executeRepeatableSections,
  formatDateForInput,
  getProfileRecordsForSection,
} from '../src/content/repeatable/repeatableSectionEngine.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extRoot = path.resolve(currentDir, '..');

/**
 * Minimal real-behavior DOM stub supporting parent/children trees, querySelectorAll,
 * disabled attributes, click handlers, and async DOM mutations.
 */
function createEl(tag, attrs = {}, text = '') {
  const el = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    name: attrs.name || '',
    type: attrs.type || '',
    value: attrs.value || '',
    checked: Boolean(attrs.checked),
    disabled: Boolean(attrs.disabled),
    readOnly: Boolean(attrs.readOnly),
    hidden: Boolean(attrs.hidden),
    style: {},
    className: attrs.className || '',
    classList: {
      contains(cls) {
        return String(el.className || '').split(/\s+/).includes(cls);
      },
    },
    children: [],
    parentElement: null,
    _text: text,
    _attrs: { ...attrs },
    _onClick: null,
    get textContent() {
      if (el._text) return el._text;
      return el.children.map((c) => c.textContent).join(' ');
    },
    set textContent(v) {
      el._text = String(v);
    },
    getAttribute(k) {
      if (k === 'disabled') return el.disabled ? '' : null;
      return Object.prototype.hasOwnProperty.call(el._attrs, k) ? String(el._attrs[k]) : null;
    },
    setAttribute(k, v) {
      el._attrs[k] = String(v);
      if (k === 'disabled') el.disabled = true;
      if (k === 'id') el.id = String(v);
      if (k === 'name') el.name = String(v);
      if (k === 'type') el.type = String(v);
    },
    removeAttribute(k) {
      delete el._attrs[k];
      if (k === 'disabled') el.disabled = false;
    },
    hasAttribute(k) {
      if (k === 'disabled') return el.disabled;
      return Object.prototype.hasOwnProperty.call(el._attrs, k);
    },
    appendChild(child) {
      child.parentElement = el;
      el.children.push(child);
      return child;
    },
    removeChild(child) {
      el.children = el.children.filter((c) => c !== child);
      child.parentElement = null;
      return child;
    },
    addEventListener(type, fn) {
      if (type === 'click') el._onClick = fn;
    },
    click() {
      if (el.disabled) return;
      if (el._onClick) el._onClick();
    },
    dispatchEvent() {
      return true;
    },
    focus() {},
    blur() {},
    querySelectorAll(selector) {
      const results = [];
      const selectors = selector.split(',').map((s) => s.trim()).filter(Boolean);
      const matches = (node, sel) => {
        if (sel === 'input') return node.tagName === 'INPUT';
        if (sel === 'textarea') return node.tagName === 'TEXTAREA';
        if (sel === 'select') return node.tagName === 'SELECT';
        if (sel === 'button') return node.tagName === 'BUTTON';
        if (sel === 'input[type="button"]') return node.tagName === 'INPUT' && node.type === 'button';
        if (sel === '[role="button"]') return node.getAttribute('role') === 'button';
        if (sel === '[role="heading"]') return node.getAttribute('role') === 'heading';
        if (/^h[1-5]$/.test(sel)) return node.tagName === sel.toUpperCase();
        if (sel === 'legend' || sel === 'fieldset' || sel === 'article' || sel === 'li' || sel === 'div') {
          return node.tagName === sel.toUpperCase();
        }
        if (sel === '[data-repeatable-editor]') return node.hasAttribute('data-repeatable-editor');
        if (sel === '[data-repeatable-entry]') return node.hasAttribute('data-repeatable-entry');
        if (sel === '[data-saved-entry]') return node.hasAttribute('data-saved-entry');
        if (sel === '[data-entry]') return node.hasAttribute('data-entry');
        if (sel === '.editor-card') return node.classList.contains('editor-card');
        if (sel === '.saved-entry') return node.classList.contains('saved-entry');
        if (sel === '.repeatable-entry') return node.classList.contains('repeatable-entry');
        if (sel === '[data-action="edit"]') return node.getAttribute('data-action') === 'edit';
        if (sel === '[data-action="delete"]') return node.getAttribute('data-action') === 'delete';
        const attrFor = sel.match(/^label\[for="(.+)"\]$/);
        if (attrFor) return node.tagName === 'LABEL' && node.getAttribute('for') === attrFor[1];
        return false;
      };
      const walk = (node) => {
        for (const child of node.children) {
          if (selectors.some((sel) => matches(child, sel))) {
            results.push(child);
          }
          walk(child);
        }
      };
      walk(el);
      return results;
    },
    querySelector(selector) {
      return el.querySelectorAll(selector)[0] || null;
    },
  };
  return el;
}

function makeDoc(root) {
  return {
    body: root,
    querySelectorAll: (s) => root.querySelectorAll(s),
    querySelector: (s) => root.querySelector(s),
    getElementById(id) {
      const walk = (node) => {
        if (node.id === id) return node;
        for (const c of node.children) {
          const hit = walk(c);
          if (hit) return hit;
        }
        return null;
      };
      return walk(root);
    },
  };
}

/**
 * Builds a realistic Workable-style `editor_commit` repeatable section:
 * - Single open inline editor with `Update` button
 * - `+ Add` button disabled while editor is open
 * - Clicking `Update` commits editor into a read-only saved summary card & re-enables `+ Add`
 * - Clicking `+ Add` spawns a fresh blank editor (optionally asynchronously!)
 */
function buildWorkableSection({ headingText, fieldSpecs, initialOpen = true, initialSaved = [], addDelayMs = 0, breakAdd = false }) {
  const section = createEl('section');
  const h = createEl('h3', {}, headingText);
  const addBtn = createEl('button', { type: 'button', disabled: initialOpen }, '+ Add');
  section.appendChild(h);
  section.appendChild(addBtn);

  const savedList = createEl('div');
  section.appendChild(savedList);
  const editorsHost = createEl('div');
  section.appendChild(editorsHost);

  let addClicks = 0;
  let commitClicks = 0;
  let nextSeq = 1;

  const addSavedCard = (text) => {
    const card = createEl('div', { 'data-saved-entry': 'true', className: 'saved-entry' }, text);
    const editBtn = createEl('button', { type: 'button', 'aria-label': 'Edit' }, 'Edit');
    card.appendChild(editBtn);
    savedList.appendChild(card);
  };

  for (const txt of initialSaved) addSavedCard(txt);

  const mountEditor = () => {
    const seq = nextSeq++;
    const editor = createEl('div', { 'data-repeatable-editor': 'true', className: 'editor-card' });
    const inputs = {};
    for (const spec of fieldSpecs) {
      const fid = `${headingText.toLowerCase()}_${seq}_${spec.key}`;
      const lbl = createEl('label', { for: fid }, spec.label);
      const input =
        spec.type === 'textarea'
          ? createEl('textarea', { id: fid, name: spec.key })
          : createEl('input', {
              id: fid,
              name: spec.key,
              type: spec.type || 'text',
              ...(spec.placeholder ? { placeholder: spec.placeholder } : {}),
            });
      editor.appendChild(lbl);
      editor.appendChild(input);
      inputs[spec.key] = input;
    }
    const updateBtn = createEl('button', { type: 'button' }, 'Update');
    updateBtn.addEventListener('click', () => {
      commitClicks += 1;
      const summary = Object.values(inputs)
        .map((i) => (i.type === 'checkbox' ? (i.checked ? 'Current' : '') : i.value))
        .filter(Boolean)
        .join(' | ');
      editorsHost.removeChild(editor);
      addSavedCard(summary);
      addBtn.removeAttribute('disabled');
    });
    editor.appendChild(updateBtn);
    editorsHost.appendChild(editor);
    addBtn.setAttribute('disabled', '');
    return inputs;
  };

  let firstInputs = null;
  if (initialOpen) {
    firstInputs = mountEditor();
  }

  addBtn.addEventListener('click', () => {
    addClicks += 1;
    if (breakAdd) return;
    if (addDelayMs > 0) {
      setTimeout(mountEditor, addDelayMs);
    } else {
      mountEditor();
    }
  });

  return {
    section,
    savedList,
    editorsHost,
    addBtn,
    firstInputs,
    getAddClicks: () => addClicks,
    getCommitClicks: () => commitClicks,
    getSavedTexts: () => savedList.children.map((c) => c.textContent),
  };
}

const EDU_SPECS = [
  { key: 'school', label: 'School' },
  { key: 'degree', label: 'Degree' },
  { key: 'field', label: 'Field of study' },
  { key: 'start_date', label: 'Start date', placeholder: 'MM/YYYY' },
  { key: 'end_date', label: 'End date', placeholder: 'MM/YYYY' },
];

const EXP_SPECS = [
  { key: 'title', label: 'Title' },
  { key: 'company', label: 'Company' },
  { key: 'summary', label: 'Summary', type: 'textarea' },
  { key: 'start_date', label: 'Start date', placeholder: 'MM/YYYY' },
  { key: 'end_date', label: 'End date', placeholder: 'MM/YYYY' },
  { key: 'current', label: 'I currently work here', type: 'checkbox' },
];

describe('Dynamic Repeatable Section Automation (All 8 Required Scenarios)', () => {
  it('Test 1: creates second Education row via + Add when resume has 2 entries and form shows 1', async () => {
    const root = createEl('main');
    const edu = buildWorkableSection({ headingText: 'Education', fieldSpecs: EDU_SPECS, initialOpen: true });
    root.appendChild(edu.section);

    const res = await executeRepeatableSections({
      doc: makeDoc(root),
      win: {},
      settleMs: 0,
      confirmDelayMs: 0,
      MutationObserverImpl: undefined,
      profile: {
        education: [
          { institution: 'Oriental College of Technology', degree: 'B.Tech', field: 'IT', startYear: '2022', endYear: '2026' },
          { institution: 'Bright Career Convent H.S. School', degree: '12th', field: 'Science', startYear: '2020', endYear: '2022' },
        ],
      },
    });

    assert.equal(res.ok, true);
    assert.equal(edu.getAddClicks(), 1);
    assert.equal(edu.getCommitClicks(), 2);
    assert.equal(edu.getSavedTexts().length, 2);
    assert.match(edu.getSavedTexts()[0], /Oriental College of Technology/);
    assert.match(edu.getSavedTexts()[1], /Bright Career Convent/);
    assert.equal(res.summary.entriesFilled, 2);
    assert.equal(res.summary.entriesAdded, 1);
    assert.equal(res.summary.entriesFailed, 0);
  });

  it('Test 2: creates 2 extra Experience rows for 3 combined resume Experience + Internship entries', async () => {
    const root = createEl('main');
    const exp = buildWorkableSection({ headingText: 'Experience', fieldSpecs: EXP_SPECS, initialOpen: true });
    root.appendChild(exp.section);

    const res = await executeRepeatableSections({
      doc: makeDoc(root),
      win: {},
      settleMs: 0,
      confirmDelayMs: 0,
      MutationObserverImpl: undefined,
      profile: {
        experience: [
          { company: 'Codentrixx Solutions', jobTitle: 'Software Developer', startDate: 'Aug 2026', current: true, responsibilities: ['Built React UI'] },
          { company: 'Apex Labs', jobTitle: 'Backend Engineer', startDate: 'Jan 2025', endDate: 'Jul 2026', current: false, responsibilities: ['Node APIs'] },
        ],
        internships: [
          { company: 'Ypsilon IT', jobTitle: 'Web Design Intern', startDate: 'Jul 2023', endDate: 'Aug 2023', current: false, responsibilities: ['HTML/CSS'] },
        ],
      },
    });

    assert.equal(res.ok, true);
    assert.equal(exp.getAddClicks(), 2);
    assert.equal(exp.getCommitClicks(), 3);
    assert.equal(exp.getSavedTexts().length, 3);
    assert.match(exp.getSavedTexts()[0], /Codentrixx Solutions/);
    assert.match(exp.getSavedTexts()[1], /Apex Labs/);
    assert.match(exp.getSavedTexts()[2], /Ypsilon IT/);
    assert.equal(res.summary.entriesAdded, 2);
    assert.equal(res.summary.entriesFilled, 3);
  });

  it('Test 3: does NOT click + Add unnecessarily when all required entries already exist', async () => {
    const root = createEl('main');
    const edu = buildWorkableSection({
      headingText: 'Education',
      fieldSpecs: EDU_SPECS,
      initialOpen: false,
      initialSaved: [
        'IIT Delhi | B.Tech | Computer Science',
        'DPS RK Puram | 12th | PCM',
      ],
    });
    root.appendChild(edu.section);

    const res = await executeRepeatableSections({
      doc: makeDoc(root),
      win: {},
      settleMs: 0,
      confirmDelayMs: 0,
      MutationObserverImpl: undefined,
      profile: {
        education: [
          { institution: 'IIT Delhi', degree: 'B.Tech', field: 'Computer Science' },
          { institution: 'DPS RK Puram', degree: '12th', field: 'PCM' },
        ],
      },
    });

    assert.equal(edu.getAddClicks(), 0);
    assert.equal(res.summary.entriesAdded, 0);
    assert.equal(res.summary.entriesSkippedExisting, 2);
    assert.equal(res.summary.entriesFailed, 0);
  });

  it('Test 4: waits safely for asynchronously rendered rows after clicking + Add', async () => {
    const root = createEl('main');
    const edu = buildWorkableSection({
      headingText: 'Education',
      fieldSpecs: EDU_SPECS,
      initialOpen: true,
      addDelayMs: 80,
    });
    root.appendChild(edu.section);

    const res = await executeRepeatableSections({
      doc: makeDoc(root),
      win: {},
      settleMs: 0,
      confirmDelayMs: 0,
      addTimeoutMs: 1200,
      MutationObserverImpl: undefined,
      profile: {
        education: [
          { institution: 'NIT Trichy', degree: 'B.Tech' },
          { institution: 'Kendriya Vidyalaya', degree: 'HSC' },
        ],
      },
    });

    assert.equal(edu.getAddClicks(), 1);
    assert.equal(edu.getSavedTexts().length, 2);
    assert.equal(res.summary.entriesFilled, 2);
  });

  it('Test 5: clicks + Add only once when no new row appears and reports honest partial status', async () => {
    const root = createEl('main');
    const edu = buildWorkableSection({
      headingText: 'Education',
      fieldSpecs: EDU_SPECS,
      initialOpen: true,
      breakAdd: true,
    });
    root.appendChild(edu.section);

    const res = await executeRepeatableSections({
      doc: makeDoc(root),
      win: {},
      settleMs: 0,
      confirmDelayMs: 0,
      addTimeoutMs: 180,
      MutationObserverImpl: undefined,
      profile: {
        education: [
          { institution: 'IIIT Hyderabad', degree: 'B.Tech' },
          { institution: 'St Xaviers School', degree: '12th' },
        ],
      },
    });

    assert.equal(edu.getAddClicks(), 1); // NEVER spam-clicks Add!
    assert.equal(res.summary.entriesFilled, 1);
    assert.equal(res.summary.entriesFailed, 1);
    assert.equal(res.sections[0].status, 'partial');
    assert.match(res.sections[0].reason, /did not appear/i);
  });

  it('Test 6: preserves existing populated open editor belonging to a different entry without overwriting', async () => {
    const root = createEl('main');
    const edu = buildWorkableSection({
      headingText: 'Education',
      fieldSpecs: EDU_SPECS,
      initialOpen: true,
    });
    edu.firstInputs.school.value = 'User Custom University';
    root.appendChild(edu.section);

    const res = await executeRepeatableSections({
      doc: makeDoc(root),
      win: {},
      settleMs: 0,
      confirmDelayMs: 0,
      MutationObserverImpl: undefined,
      profile: {
        education: [{ institution: 'MIT', degree: 'BS' }],
      },
    });

    assert.equal(edu.firstInputs.school.value, 'User Custom University');
    assert.equal(edu.getAddClicks(), 0);
    assert.equal(res.summary.entriesFailed, 1);
    assert.equal(res.sections[0].status, 'partial');
  });

  it('Test 7: handles multiple repeatable sections (Education + Experience) on the same page independently', async () => {
    const root = createEl('main');
    const edu = buildWorkableSection({ headingText: 'Education', fieldSpecs: EDU_SPECS, initialOpen: true });
    const exp = buildWorkableSection({ headingText: 'Experience', fieldSpecs: EXP_SPECS, initialOpen: true });
    root.appendChild(edu.section);
    root.appendChild(exp.section);

    const discovered = discoverRepeatableSections(makeDoc(root), {});
    assert.deepEqual(discovered.map((d) => d.kind), ['education', 'experience']);

    const res = await executeRepeatableSections({
      doc: makeDoc(root),
      win: {},
      settleMs: 0,
      confirmDelayMs: 0,
      MutationObserverImpl: undefined,
      profile: {
        education: [
          { institution: 'VIT Vellore', degree: 'B.Tech' },
          { institution: 'DAV Public School', degree: '12th' },
        ],
        experience: [
          { company: 'Acme Corp', jobTitle: 'SDE', startDate: '2025-06', current: true },
          { company: 'Beta Inc', jobTitle: 'Intern', startDate: '2024-05', endDate: '2024-08', current: false },
        ],
      },
    });

    assert.equal(res.summary.sectionsProcessed, 2);
    assert.equal(res.summary.entriesAdded, 2);
    assert.equal(res.summary.entriesFilled, 4);
    assert.equal(edu.getSavedTexts().length, 2);
    assert.equal(exp.getSavedTexts().length, 2);
  });

  it('Test 8: formats factual dates honestly without inventing months and wires into FillScreen/contentScript', () => {
    const mmYyyyInput = createEl('input', { type: 'text', placeholder: 'MM/YYYY' });
    const yearInput = createEl('input', { type: 'text', placeholder: 'YYYY' });
    const monthInput = createEl('input', { type: 'month' });

    assert.equal(formatDateForInput('Aug 2026', mmYyyyInput, 'Start date'), '08/2026');
    assert.equal(formatDateForInput('2026', mmYyyyInput, 'Start date'), ''); // Never invent month!
    assert.equal(formatDateForInput('2026-07', monthInput, 'Start date'), '2026-07');
    assert.equal(formatDateForInput('2026', yearInput, 'Graduation year'), '2026');
    assert.equal(formatDateForInput('Present', mmYyyyInput, 'End date'), '');

    const recs = getProfileRecordsForSection(
      {
        experience: [{ company: 'Acme', jobTitle: 'Dev', startDate: 'Jan 2025' }],
        internships: [{ company: 'Acme', jobTitle: 'Dev', startDate: 'Jan 2025' }],
      },
      'experience'
    );
    assert.equal(recs.length, 1);

    const csSrc = fs.readFileSync(path.resolve(extRoot, 'src/content/contentScript.js'), 'utf8');
    const fillSrc = fs.readFileSync(path.resolve(extRoot, 'src/popup/components/fill/FillScreen.jsx'), 'utf8');
    const apiSvc = fs.readFileSync(path.resolve(extRoot, 'src/services/autofill.js'), 'utf8');
    assert.match(csSrc, /AUTOFILL_FILL_REPEATABLE/);
    assert.match(csSrc, /executeRepeatableSections/);
    assert.match(apiSvc, /export async function executeRepeatableSectionsOnTab/);
    assert.match(fillSrc, /executeRepeatableSectionsOnTab/);
    assert.match(fillSrc, /deferRepeatableSections:\s*hasMultiEntries/);
  });

  it('Test 9: verifies exact record-to-record mapping (no repeat of record 1) across Edu, Exp, Projects, Certifications, and same-company roles', async () => {
    const root = createEl('main');
    const edu = buildWorkableSection({
      headingText: 'Education',
      fieldSpecs: [
        { key: 'school', label: 'School' },
        { key: 'degree', label: 'Degree' },
        { key: 'field', label: 'Field of study' },
        { key: 'start_year', label: 'Start year', placeholder: 'YYYY' },
        { key: 'end_year', label: 'End year', placeholder: 'YYYY' },
      ],
      initialOpen: true,
    });
    const exp = buildWorkableSection({
      headingText: 'Experience',
      fieldSpecs: [
        { key: 'title', label: 'Title' },
        { key: 'company', label: 'Company' },
        { key: 'location', label: 'Location' },
        { key: 'summary', label: 'Summary', type: 'textarea' },
        { key: 'start_date', label: 'Start date', placeholder: 'MM/YYYY' },
        { key: 'end_date', label: 'End date', placeholder: 'MM/YYYY' },
      ],
      initialOpen: true,
    });
    const proj = buildWorkableSection({
      headingText: 'Projects',
      fieldSpecs: [
        { key: 'name', label: 'Project Name' },
        { key: 'desc', label: 'Description', type: 'textarea' },
        { key: 'tech', label: 'Technologies' },
      ],
      initialOpen: true,
    });
    const cert = buildWorkableSection({
      headingText: 'Certifications',
      fieldSpecs: [
        { key: 'name', label: 'Certification Name' },
        { key: 'issuer', label: 'Issuer' },
        { key: 'date', label: 'Issue Date', placeholder: 'YYYY' },
      ],
      initialOpen: true,
    });

    root.appendChild(edu.section);
    root.appendChild(exp.section);
    root.appendChild(proj.section);
    root.appendChild(cert.section);

    const res = await executeRepeatableSections({
      doc: makeDoc(root),
      win: {},
      settleMs: 0,
      confirmDelayMs: 0,
      MutationObserverImpl: undefined,
      profile: {
        education: [
          { institution: 'Oriental College of Technology', degree: 'B.Tech', field: 'IT', startYear: '2022', endYear: '2026' },
          { institution: 'ABC Higher Secondary School', degree: 'Class XII', field: 'Science', startYear: '2020', endYear: '2022' },
        ],
        experience: [
          { company: 'Company Alpha', jobTitle: 'Frontend Developer', location: 'Bengaluru', startDate: '2025-01', current: true, responsibilities: ['React apps'] },
          { company: 'Company Beta', jobTitle: 'Software Engineer', location: 'Pune', startDate: '2023-06', endDate: '2024-12', current: false, responsibilities: ['Node APIs'] },
        ],
        internships: [
          { company: 'Company Gamma', jobTitle: 'Intern', location: 'Remote', startDate: '2022-05', endDate: '2022-08', current: false, responsibilities: ['Testing'] },
          // Same company as Experience 1, DIFFERENT role — MUST NOT be deduplicated!
          { company: 'Company Alpha', jobTitle: 'UI Intern', location: 'Bengaluru', startDate: '2024-01', endDate: '2024-04', current: false, responsibilities: ['CSS'] },
        ],
        projects: [
          { name: 'SettleUp', description: 'Expense splitter', technologies: ['React', 'MongoDB'] },
          { name: 'Autofy', description: 'Job assistant', technologies: ['Node.js', 'Vite'] },
        ],
        certifications: [
          { name: 'AWS Cloud Practitioner', issuer: 'Amazon', date: '2025' },
          { name: 'Meta Frontend Developer', issuer: 'Coursera', date: '2024' },
        ],
      },
    });

    assert.equal(res.summary.sectionsProcessed, 4);
    assert.equal(res.summary.entriesFailed, 0);

    // Education 1 vs 2 exact distinct values
    assert.equal(edu.getSavedTexts().length, 2);
    assert.match(edu.getSavedTexts()[0], /Oriental College of Technology.*B\.Tech.*2022.*2026/);
    assert.match(edu.getSavedTexts()[1], /ABC Higher Secondary School.*Class XII.*2020.*2022/);
    assert.doesNotMatch(edu.getSavedTexts()[1], /Oriental College/);

    // Experience 1, 2, 3, and same-company different-role 4 exact distinct values
    assert.equal(exp.getSavedTexts().length, 4);
    assert.match(exp.getSavedTexts()[0], /Frontend Developer.*Company Alpha.*Bengaluru.*React apps.*01\/2025/);
    assert.match(exp.getSavedTexts()[1], /Software Engineer.*Company Beta.*Pune.*Node APIs.*06\/2023.*12\/2024/);
    assert.match(exp.getSavedTexts()[2], /Intern.*Company Gamma.*Remote.*Testing.*05\/2022.*08\/2022/);
    assert.match(exp.getSavedTexts()[3], /UI Intern.*Company Alpha.*Bengaluru.*CSS.*01\/2024.*04\/2024/);
    assert.doesNotMatch(exp.getSavedTexts()[1], /Company Alpha/);
    assert.doesNotMatch(exp.getSavedTexts()[2], /Company Alpha/);

    // Projects 1 & 2 exact distinct values
    assert.equal(proj.getSavedTexts().length, 2);
    assert.match(proj.getSavedTexts()[0], /SettleUp.*Expense splitter.*React, MongoDB/);
    assert.match(proj.getSavedTexts()[1], /Autofy.*Job assistant.*Node\.js, Vite/);

    // Certifications 1 & 2 exact distinct values
    assert.equal(cert.getSavedTexts().length, 2);
    assert.match(cert.getSavedTexts()[0], /AWS Cloud Practitioner.*Amazon.*2025/);
    assert.match(cert.getSavedTexts()[1], /Meta Frontend Developer.*Coursera.*2024/);
  });

  it('Test 10: refuses to commit Update or mark verified when a required field has no profile data', async () => {
    const root = createEl('main');
    const edu = buildWorkableSection({
      headingText: 'Education',
      fieldSpecs: [
        { key: 'school', label: 'School' },
        { key: 'degree', label: 'Degree' },
      ],
      initialOpen: true,
    });
    edu.firstInputs.school.required = true;
    root.appendChild(edu.section);

    const res = await executeRepeatableSections({
      doc: makeDoc(root),
      win: {},
      settleMs: 0,
      confirmDelayMs: 0,
      MutationObserverImpl: undefined,
      profile: {
        education: [{ institution: '', degree: 'B.Tech' }],
      },
    });

    assert.equal(edu.getCommitClicks(), 0); // Must NOT commit incomplete required entry!
    assert.equal(res.summary.entriesFailed, 1);
    assert.equal(res.sections[0].status, 'partial');
    assert.equal(res.sections[0].entries[0].status, 'incomplete');
  });
});

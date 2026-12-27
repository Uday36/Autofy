import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ANSWER_STATUS } from '../../shared/constants.js';
import { selectAdapterForUrl } from '../src/content/adapters/index.js';
import { createAutofillController } from '../src/content/autofill/autofillController.js';
import { FILL_OUTCOME, MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import { isGoogleFormsUrl } from '../src/content/engine/googleFormsHelper.js';
import { scanDocumentForms } from '../src/content/engine/scanner.js';
import {
  buildDirectAutofillPayload,
  mergeAiAnswersIntoPlan,
  partitionPlanForMinimalUi,
  selectEligibleAiQuestions,
} from '../src/popup/utils/fillWorkflow.js';
import {
  findBestSavedAnswerMatch,
  getLocalSavedAnswers,
  isBlockedFromLocalMemory,
  saveLocalSavedAnswer,
} from '../src/services/userAnswersStore.js';

function createEl(tag, attrs = {}, { textContent = '', children = [] } = {}) {
  const attrMap = new Map(Object.entries(attrs).map(([k, v]) => [k, String(v)]));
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
    _events: [],
    _clickCount: 0,
    getAttribute(name) {
      return attrMap.has(name) ? attrMap.get(name) : null;
    },
    setAttribute(name, val) {
      attrMap.set(name, String(val));
    },
    hasAttribute(name) {
      return attrMap.has(name);
    },
    removeAttribute(name) {
      attrMap.delete(name);
    },
    dispatchEvent(evt) {
      this._events.push(evt.type);
      return true;
    },
    click() {
      this._clickCount += 1;
      if (this._onClick) this._onClick();
    },
    getBoundingClientRect() {
      return { width: 200, height: 32 };
    },
    querySelectorAll(selector) {
      const results = [];
      const visit = (node) => {
        for (const child of node.children || []) {
          if (matchesSimpleSelector(child, selector)) results.push(child);
          visit(child);
        }
      };
      visit(this);
      return results;
    },
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    },
    closest(selector) {
      let cur = this;
      while (cur) {
        if (matchesSimpleSelector(cur, selector)) return cur;
        cur = cur.parentElement;
      }
      return null;
    },
  };

  for (const child of children) {
    child.parentElement = el;
    el.children.push(child);
  }
  return el;
}

function matchesSimpleSelector(el, selector) {
  const parts = String(selector || '').split(',').map((s) => s.trim()).filter(Boolean);
  return parts.some((part) => {
    if (part === 'input, textarea, select') return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
    if (part === 'input') return el.tagName === 'INPUT';
    if (part === 'textarea') return el.tagName === 'TEXTAREA';
    if (part === 'select') return el.tagName === 'SELECT';
    if (part === 'input[type="text"]') return el.tagName === 'INPUT' && (el.getAttribute('type') || 'text') === 'text';
    if (part === 'input[type="email"]') return el.tagName === 'INPUT' && el.getAttribute('type') === 'email';
    if (part === 'input[type="url"]') return el.tagName === 'INPUT' && el.getAttribute('type') === 'url';
    if (part === 'input[type="number"]') return el.tagName === 'INPUT' && el.getAttribute('type') === 'number';
    if (part === 'input[type="tel"]') return el.tagName === 'INPUT' && el.getAttribute('type') === 'tel';
    if (part === 'input[type="date"]') return el.tagName === 'INPUT' && el.getAttribute('type') === 'date';
    if (part === 'input[type="radio"]') return el.tagName === 'INPUT' && el.getAttribute('type') === 'radio';
    if (part === '[data-params]') return el.hasAttribute('data-params');
    if (part === '[data-params^="%."]') return (el.getAttribute('data-params') || '').startsWith('%.');
    const attrEq = part.match(/^\[([a-zA-Z-]+)="([^"]*)"\]$/);
    if (attrEq) return el.getAttribute(attrEq[1]) === attrEq[2];
    const attrStar = part.match(/^\[([a-zA-Z-]+)\*="([^"]*)"(?:\s*i)?\]$/);
    if (attrStar) {
      return String(el.getAttribute(attrStar[1]) || '').toLowerCase().includes(attrStar[2].toLowerCase());
    }
    return false;
  });
}

function buildGoogleFormFixture() {
  // 1. Short text: Full Name
  const nameHeading = createEl('div', { role: 'heading', id: 'i1' }, { textContent: 'Full Name *' });
  const nameInput = createEl('input', { type: 'text', 'aria-labelledby': 'i1', 'aria-required': 'true' });
  const nameItem = createEl('div', {
    role: 'listitem',
    'data-params': '%.@.[100001,"Full Name",null,0]]',
  }, { children: [nameHeading, nameInput] });

  // 2. Short text: WhatsApp Number
  const phoneHeading = createEl('div', { role: 'heading', id: 'i2' }, { textContent: 'WhatsApp Number *' });
  const phoneInput = createEl('input', { type: 'text', 'aria-labelledby': 'i2' });
  const phoneItem = createEl('div', {
    role: 'listitem',
    'data-params': '%.@.[100002,"WhatsApp Number",null,0]]',
  }, { children: [phoneHeading, phoneInput] });

  // 3. Paragraph: Why should we hire you?
  const whyHeading = createEl('div', { role: 'heading', id: 'i3' }, { textContent: 'Tell us about your key project' });
  const whyArea = createEl('textarea', { 'aria-labelledby': 'i3' });
  const whyItem = createEl('div', {
    role: 'listitem',
    'data-params': '%.@.[100003,"Tell us about your key project",null,1]]',
  }, { children: [whyHeading, whyArea] });

  // 4. Radio group: Highest Qualification
  const radioHeading = createEl('div', { role: 'heading', id: 'i4' }, { textContent: 'Highest Qualification *' });
  const radioBtech = createEl('div', { role: 'radio', 'data-value': 'B.Tech', 'aria-label': 'B.Tech', 'aria-checked': 'false' });
  const radioMca = createEl('div', { role: 'radio', 'data-value': 'MCA', 'aria-label': 'MCA', 'aria-checked': 'false' });
  for (const r of [radioBtech, radioMca]) {
    r._onClick = () => {
      radioBtech.setAttribute('aria-checked', r === radioBtech ? 'true' : 'false');
      radioMca.setAttribute('aria-checked', r === radioMca ? 'true' : 'false');
    };
  }
  const radioGroup = createEl('div', { role: 'radiogroup', 'aria-labelledby': 'i4' }, { children: [radioBtech, radioMca] });
  const radioItem = createEl('div', {
    role: 'listitem',
    'data-params': '%.@.[100004,"Highest Qualification",null,2]]',
  }, { children: [radioHeading, radioGroup] });

  // 5. Checkbox group: Technical Skills
  const cbHeading = createEl('div', { role: 'heading', id: 'i5' }, { textContent: 'Which skills do you know?' });
  const cbReact = createEl('div', { role: 'checkbox', 'data-answer-value': 'React', 'aria-label': 'React', 'aria-checked': 'false' });
  const cbNode = createEl('div', { role: 'checkbox', 'data-answer-value': 'Node.js', 'aria-label': 'Node.js', 'aria-checked': 'false' });
  const cbRust = createEl('div', { role: 'checkbox', 'data-answer-value': 'Rust', 'aria-label': 'Rust', 'aria-checked': 'false' });
  for (const cb of [cbReact, cbNode, cbRust]) {
    cb._onClick = () => {
      cb.setAttribute('aria-checked', cb.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
    };
  }
  const cbItem = createEl('div', {
    role: 'listitem',
    'data-params': '%.@.[100005,"Which skills do you know?",null,4]]',
  }, { children: [cbHeading, cbReact, cbNode, cbRust] });

  // 6. Listbox dropdown: Year of Passing
  const lbHeading = createEl('div', { role: 'heading', id: 'i6' }, { textContent: 'Year of Passing' });
  const optChoose = createEl('div', { role: 'option', 'data-value': '', 'aria-selected': 'true' }, { textContent: 'Choose' });
  const opt2025 = createEl('div', { role: 'option', 'data-value': '2025', 'aria-selected': 'false' }, { textContent: '2025' });
  const opt2026 = createEl('div', { role: 'option', 'data-value': '2026', 'aria-selected': 'false' }, { textContent: '2026' });
  const listbox = createEl('div', { role: 'listbox', 'aria-labelledby': 'i6', 'aria-expanded': 'false' }, { children: [optChoose, opt2025, opt2026] });
  listbox._onClick = () => listbox.setAttribute('aria-expanded', 'true');
  for (const opt of [opt2025, opt2026]) {
    opt._onClick = () => {
      optChoose.setAttribute('aria-selected', 'false');
      opt2025.setAttribute('aria-selected', opt === opt2025 ? 'true' : 'false');
      opt2026.setAttribute('aria-selected', opt === opt2026 ? 'true' : 'false');
      listbox.textContent = opt.textContent;
      listbox.setAttribute('aria-expanded', 'false');
    };
  }
  const lbItem = createEl('div', {
    role: 'listitem',
    'data-params': '%.@.[100006,"Year of Passing",null,3]]',
  }, { children: [lbHeading, listbox] });

  // 7. Legal consent checkbox group (must stay manual!)
  const legalHeading = createEl('div', { role: 'heading', id: 'i7' }, { textContent: 'I agree to the terms and certify this info is accurate' });
  const legalCb = createEl('div', { role: 'checkbox', 'data-answer-value': 'Yes', 'aria-label': 'Yes', 'aria-checked': 'false' });
  legalCb._onClick = () => legalCb.setAttribute('aria-checked', 'true');
  const legalItem = createEl('div', {
    role: 'listitem',
    'data-params': '%.@.[100007,"I agree to the terms and certify this info is accurate",null,4]]',
  }, { children: [legalHeading, legalCb] });

  const form = createEl('form', { action: 'https://docs.google.com/forms/d/e/test/formResponse' }, {
    children: [nameItem, phoneItem, whyItem, radioItem, cbItem, lbItem, legalItem],
  });
  const doc = {
    location: { href: 'https://docs.google.com/forms/d/e/test/viewform' },
    querySelectorAll: (sel) => form.querySelectorAll(sel),
    querySelector: (sel) => form.querySelector(sel),
    getElementById: (id) => {
      const all = [nameHeading, phoneHeading, whyHeading, radioHeading, cbHeading, lbHeading, legalHeading];
      return all.find((n) => n.getAttribute('id') === id) || null;
    },
  };
  return {
    doc,
    els: { nameInput, phoneInput, whyArea, radioBtech, radioMca, cbReact, cbNode, cbRust, listbox, opt2026, legalCb },
  };
}

describe('Google Forms detection, matching, filling, verification & memory reuse', () => {
  it('recognizes Google Forms URLs, extracts stable gfentry locators, and fills all control types directly', async () => {
    const url = 'https://docs.google.com/forms/d/e/test/viewform';
    assert.equal(isGoogleFormsUrl(url), true);
    assert.equal(selectAdapterForUrl(url).id, 'google-forms');

    const { doc, els } = buildGoogleFormFixture();
    const scan = scanDocumentForms({ doc, win: { location: { href: url } }, url, adapterId: 'google-forms' });

    assert.equal(scan.ok, true);
    assert.equal(scan.fields.length, 7);
    assert.equal(scan.unsupportedFields.length, 0, 'Supported Google Forms ARIA controls must not be duplicated in unsupportedFields');

    const byId = Object.fromEntries(scan.fields.map((f) => [f.id, f]));
    assert.ok(byId['gfentry:100001'], 'Expected stable gfentry locator for text input');
    assert.equal(byId['gfentry:100001'].required, true);
    assert.equal(byId['gfentry:100004'].type, 'radio-group');
    assert.deepEqual(byId['gfentry:100004'].options.map((o) => o.label), ['B.Tech', 'MCA']);
    assert.equal(byId['gfentry:100005'].type, 'checkbox-group');
    assert.equal(byId['gfentry:100006'].type, 'custom-select');
    assert.deepEqual(byId['gfentry:100006'].options.map((o) => o.label), ['2025', '2026']);

    const profile = {
      personal: { fullName: 'Aarav Sharma', email: 'aarav@example.com', phone: '+919876543210' },
      education: [{ institution: 'IIT Delhi', degree: 'B.Tech', field: 'Computer Science', endYear: '2026' }],
      skills: { frameworks: ['React', 'Node.js'] },
      projects: [{ name: 'Autofy', description: 'Built AI Chrome extension.' }],
    };

    const basePlan = buildAutofillPlan({ fields: scan.fields, profile });
    const planById = Object.fromEntries(basePlan.map((p) => [p.fieldId, p]));

    assert.equal(planById['gfentry:100001'].status, MATCH_STATUS.READY);
    assert.equal(planById['gfentry:100002'].status, MATCH_STATUS.READY);
    assert.equal(planById['gfentry:100004'].status, MATCH_STATUS.READY);
    assert.equal(planById['gfentry:100004'].proposedValue, 'B.Tech');
    assert.equal(planById['gfentry:100006'].status, MATCH_STATUS.READY);
    assert.equal(planById['gfentry:100006'].proposedValue, '2026');
    assert.equal(planById['gfentry:100007'].matchSource, 'legal_declaration');

    // AI selects skills checkboxes + answers paragraph project question, never receives legal checkbox!
    const aiQuestions = selectEligibleAiQuestions(basePlan);
    assert.deepEqual(
      aiQuestions.map((q) => q.fieldId).sort(),
      ['gfentry:100003', 'gfentry:100005']
    );
    assert.deepEqual(
      aiQuestions.find((q) => q.fieldId === 'gfentry:100005').options,
      ['React', 'Node.js', 'Rust']
    );

    const mergedPlan = mergeAiAnswersIntoPlan(basePlan, [
      {
        fieldId: 'gfentry:100003',
        status: ANSWER_STATUS.READY,
        answer: 'I built Autofy, an AI-powered Chrome extension in JavaScript.',
        confidence: 0.92,
        evidenceSources: ['profile.projects'],
        warnings: [],
      },
      {
        fieldId: 'gfentry:100005',
        status: ANSWER_STATUS.READY,
        answer: 'React, Node.js',
        confidence: 0.95,
        evidenceSources: ['profile.skills'],
        warnings: [],
      },
    ]);

    const payload = buildDirectAutofillPayload(mergedPlan, { allowAiAnswers: true });
    const controller = createAutofillController({
      doc,
      settleMs: 0,
      confirmDelayMs: 0,
    });
    const exec = await controller.execute(payload);

    assert.equal(exec.ok, true);
    assert.equal(exec.summary.filled, 6);
    assert.equal(els.nameInput.value, 'Aarav Sharma');
    assert.equal(els.phoneInput.value, '+919876543210');
    assert.equal(els.whyArea.value, 'I built Autofy, an AI-powered Chrome extension in JavaScript.');
    assert.equal(els.radioBtech.getAttribute('aria-checked'), 'true');
    assert.equal(els.radioMca.getAttribute('aria-checked'), 'false');
    assert.equal(els.cbReact.getAttribute('aria-checked'), 'true');
    assert.equal(els.cbNode.getAttribute('aria-checked'), 'true');
    assert.equal(els.cbRust.getAttribute('aria-checked'), 'false');
    assert.equal(els.opt2026.getAttribute('aria-selected'), 'true');
    assert.equal(els.legalCb.getAttribute('aria-checked'), 'false', 'Legal checkbox must never be auto-checked');

    const ui = partitionPlanForMinimalUi({ plan: mergedPlan, fillResults: exec.results });
    assert.equal(ui.filled.length, 6);
    assert.deepEqual(ui.needsInput.map((i) => i.fieldId), ['gfentry:100007']);
  });

  it('reuses saved answers & local user preferences while blocking regulated secrets/IDs/EEO', async () => {
    const store = {};
    const chromeApi = {
      storage: {
        local: {
          async get(key) {
            return { [key]: store[key] };
          },
          async set(obj) {
            Object.assign(store, obj);
          },
          async remove(key) {
            delete store[key];
          },
        },
      },
    };

    assert.equal(isBlockedFromLocalMemory('SSN'), true);
    assert.equal(isBlockedFromLocalMemory('Gender identity'), true);
    assert.equal(isBlockedFromLocalMemory('I agree to terms'), true);

    const savedBlocked = await saveLocalSavedAnswer(
      'u1',
      { questionText: 'Aadhaar Number', answerText: '1234' },
      { chromeApi }
    );
    assert.equal(savedBlocked.ok, false);

    await saveLocalSavedAnswer(
      'u1',
      { questionText: 'Willing to relocate?', answerText: 'Yes' },
      { chromeApi }
    );
    await saveLocalSavedAnswer(
      'u1',
      { questionText: 'Phone Number', answerText: '+919999988888' },
      { chromeApi }
    );

    const savedList = await getLocalSavedAnswers('u1', { chromeApi });
    assert.equal(savedList.length, 2);
    assert.equal(findBestSavedAnswerMatch('Are you willing to relocate?', savedList)?.entry.answerText, 'Yes');

    const plan = buildAutofillPlan({
      profile: { personal: { fullName: 'Jane Doe' } }, // Phone is missing from profile!
      answerMemories: savedList,
      fields: [
        { id: 'gfentry:200001', label: 'Phone Number', type: 'text' },
        { id: 'gfentry:200002', label: 'Are you willing to relocate?', type: 'radio-group', options: [{ label: 'Yes', value: 'Yes' }, { label: 'No', value: 'No' }] },
        { id: 'gfentry:200003', label: 'Expected CTC', type: 'text' },
      ],
    });
    const byId = Object.fromEntries(plan.map((p) => [p.fieldId, p]));
    assert.equal(byId['gfentry:200001'].status, MATCH_STATUS.READY);
    assert.equal(byId['gfentry:200001'].proposedValue, '+919999988888');
    assert.equal(byId['gfentry:200001'].matchSource, 'answer_memory');
    assert.equal(byId['gfentry:200002'].status, MATCH_STATUS.READY);
    assert.equal(byId['gfentry:200002'].proposedValue, 'Yes');
    assert.equal(byId['gfentry:200003'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
  });
});

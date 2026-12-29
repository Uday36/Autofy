import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createAutofillController } from '../src/content/autofill/autofillController.js';
import { MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import { createProgressOverlay } from '../src/content/ui/progressOverlay.js';
import {
  deleteLocalSavedAnswer,
  findBestSavedAnswerMatch,
  getLocalSavedAnswers,
  saveLocalSavedAnswer,
  updateLocalSavedAnswer,
} from '../src/services/userAnswersStore.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extRoot = path.resolve(currentDir, '..');

function makeMemoryStorage() {
  const store = {};
  return {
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
}

function makeFakeElement(tag, attrs = {}) {
  const el = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    name: attrs.name || '',
    type: attrs.type || '',
    value: attrs.value || '',
    checked: Boolean(attrs.checked),
    className: '',
    textContent: '',
    style: {},
    children: [],
    parentNode: null,
    isConnected: true,
    listeners: {},
    setAttribute(k, v) {
      attrs[k] = String(v);
      if (k === 'id') this.id = String(v);
      if (k === 'name') this.name = String(v);
      if (k === 'type') this.type = String(v);
    },
    getAttribute(k) {
      return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null;
    },
    hasAttribute(k) {
      return Object.prototype.hasOwnProperty.call(attrs, k);
    },
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    removeChild(child) {
      this.children = this.children.filter((c) => c !== child);
      child.parentNode = null;
      return child;
    },
    get firstChild() {
      return this.children[0] || null;
    },
    remove() {
      this.isConnected = false;
      if (this.parentNode) {
        this.parentNode.removeChild(this);
      }
    },
    addEventListener(type, fn) {
      this.listeners[type] = fn;
    },
    dispatchEvent() {
      return true;
    },
    focus() {},
    blur() {},
    attachShadow() {
      return this;
    },
  };
  return el;
}

describe('Fill Application experience — contextual matching, Answer Memory, live progress & overlay', () => {
  it('maps current company strictly to current:true experience and previous company to prior entry', () => {
    const profileWithBoth = {
      experience: [
        { company: 'Acme Corp', jobTitle: 'Software Engineer', current: true },
        { company: 'OldTech Inc', jobTitle: 'Intern', current: false },
      ],
      personal: { headline: 'Full Stack Developer' },
      education: [{ institution: 'IIT Delhi', degree: 'B.Tech', field: 'CS', startYear: '2021', endYear: '2025' }],
    };

    const plan = buildAutofillPlan({
      profile: profileWithBoth,
      fields: [
        { id: 'id:cur', label: 'Current Company', type: 'text', category: 'experience', required: false, currentValue: '' },
        { id: 'id:prev', label: 'Previous Company', type: 'text', category: 'experience', required: false, currentValue: '' },
        { id: 'id:head', label: 'Professional Headline', type: 'text', category: 'personal', required: false, currentValue: '' },
        { id: 'id:edu_start', label: 'Start Year', type: 'text', category: 'education', sectionHeading: 'Education', sectionKind: 'education', required: false, currentValue: '' },
      ],
    });

    assert.equal(plan[0].proposedValue, 'Acme Corp');
    assert.equal(plan[0].status, MATCH_STATUS.READY);
    assert.equal(plan[1].proposedValue, 'OldTech Inc');
    assert.equal(plan[1].status, MATCH_STATUS.READY);
    assert.equal(plan[2].proposedValue, 'Full Stack Developer');
    assert.equal(plan[3].proposedValue, '2021');

    // Never put previous employer into Current Company when no entry is marked current:true
    const noCurrentPlan = buildAutofillPlan({
      profile: {
        experience: [{ company: 'OldTech Inc', jobTitle: 'Intern', current: false }],
      },
      fields: [
        { id: 'id:cur2', label: 'Current Company', type: 'text', category: 'experience', required: false, currentValue: '' },
      ],
    });
    assert.equal(noCurrentPlan[0].proposedValue, '');
    assert.equal(noCurrentPlan[0].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
  });

  it('stores, updates, deletes, and semantically reuses confirmed local answers without cross-context bleed', async () => {
    const chromeApi = makeMemoryStorage();

    const saved = await saveLocalSavedAnswer(
      'user_1',
      { questionText: 'Are you legally authorized to work in India?', answerText: 'Yes' },
      { chromeApi }
    );
    assert.equal(saved.ok, true);
    assert.equal(saved.entry.category, 'work_authorization');
    assert.equal(saved.entry.contextKey, 'country:india');
    assert.equal(saved.entry.verificationStatus, 'user_confirmed');

    const all = await getLocalSavedAnswers('user_1', { chromeApi });
    assert.equal(all.length, 1);

    // Semantically equivalent question for India matches
    const matchIn = findBestSavedAnswerMatch('Do you have valid work authorization for India?', all);
    assert.ok(matchIn);
    assert.equal(matchIn.entry.answerText, 'Yes');

    // Different country & sponsorship MUST NOT match
    assert.equal(findBestSavedAnswerMatch('Are you legally authorized to work in United States?', all), null);
    assert.equal(findBestSavedAnswerMatch('Do you require visa sponsorship in India?', all), null);

    // Update & delete lifecycle
    const updated = await updateLocalSavedAnswer(
      'user_1',
      saved.entry.id,
      { answerText: 'Yes, citizen' },
      { chromeApi }
    );
    assert.equal(updated.ok, true);
    assert.equal(updated.entry.verificationStatus, 'edited');
    assert.equal((await getLocalSavedAnswers('user_1', { chromeApi }))[0].answerText, 'Yes, citizen');

    await deleteLocalSavedAnswer('user_1', saved.entry.id, { chromeApi });
    assert.equal((await getLocalSavedAnswers('user_1', { chromeApi })).length, 0);
  });

  it('emits real per-field progress events from autofillController and verifies completion', async () => {
    const nameEl = makeFakeElement('input', { id: 'name', type: 'text' });
    const emailEl = makeFakeElement('input', { id: 'email', type: 'email' });
    const elements = { 'id:name': nameEl, 'id:email': emailEl };

    const events = [];
    const verifiedNodes = [];
    const controller = createAutofillController({
      resolveElement: (id) => elements[id] || null,
      settleMs: 0,
      confirmDelayMs: 0,
      onProgress: (p) => events.push({ ...p }),
      onFieldVerified: (el) => verifiedNodes.push(el.id),
    });

    const res = await controller.execute([
      { fieldId: 'id:name', label: 'Full Name', sectionHeading: 'Personal', approved: true, value: 'Jane Doe' },
      { fieldId: 'id:email', label: 'Email', sectionHeading: 'Contact', approved: true, value: 'jane@example.com' },
      { fieldId: 'id:skip', label: 'Optional Note', approved: false, value: '' },
    ]);

    assert.equal(res.ok, true);
    assert.equal(res.summary.filled, 2);
    assert.equal(res.summary.skipped, 1);
    assert.deepEqual(verifiedNodes, ['name', 'email']);
    assert.ok(events.length >= 4);
    assert.equal(events[0].stage, 'filling');
    assert.equal(events[0].total, 3);
    assert.equal(events[events.length - 1].stage, 'completed');
    assert.equal(events[events.length - 1].filled, 2);
    assert.equal(events[events.length - 1].skipped, 1);
    assert.equal(events[events.length - 1].pending, 0);
    assert.deepEqual(
      events[events.length - 1].statuses.map((s) => s.status),
      ['filled', 'filled', 'skipped']
    );
  });

  it('mounts compact bottom progress pill, wires Stop & Answer-it attention highlight, and removes cleanly', () => {
    const body = makeFakeElement('body');
    const byId = new Map();
    const doc = {
      body,
      createElement(tag) {
        return makeFakeElement(tag);
      },
      getElementById(id) {
        return byId.get(id) || null;
      },
    };
    let stopClicked = false;
    const overlay = createProgressOverlay({ doc, onStop: () => { stopClicked = true; } });

    overlay.update({ stage: 'scanning', total: 8, sectionHeading: 'Personal Info' });
    assert.equal(overlay.isVisible(), true);
    assert.equal(body.children.length, 1);

    overlay.update({
      stage: 'filling',
      total: 8,
      currentIndex: 3,
      currentLabel: 'Email Address',
      sectionHeading: 'Contact',
      filled: 2,
      pending: 5,
      unresolved: 1,
      skipped: 0,
    });
    const card = body.children[0].children.find((c) => c.className === 'card');
    const top = card.children.find((c) => c.className === 'top');
    const stopBtn = top.children.find((c) => c.className === 'stop-btn');
    assert.ok(stopBtn.listeners.click);
    stopBtn.listeners.click({ stopPropagation() {} });
    assert.equal(stopClicked, true);

    const targetInput = makeFakeElement('input', { id: 'ctc' });
    overlay.showAttentionField(targetInput, { chipLabel: 'Answer it' });
    assert.match(targetInput.style.outline, /#c25e18/);
    overlay.clearAttention();
    assert.equal(targetInput.style.outline, '');

    overlay.hide();
    assert.equal(overlay.isVisible(), false);
    assert.equal(body.children.length, 0);
  });

  it('wires contentScript, autofill service, LiveFillProgressCard, and FillScreen together cleanly', () => {
    const csSrc = fs.readFileSync(path.resolve(extRoot, 'src/content/contentScript.js'), 'utf8');
    const fillSrc = fs.readFileSync(path.resolve(extRoot, 'src/popup/components/fill/FillScreen.jsx'), 'utf8');
    const progressSrc = fs.readFileSync(path.resolve(extRoot, 'src/popup/components/fill/LiveFillProgressCard.jsx'), 'utf8');
    const apiSvc = fs.readFileSync(path.resolve(extRoot, 'src/services/autofill.js'), 'utf8');

    assert.match(csSrc, /createProgressOverlay/);
    assert.match(csSrc, /AUTOFILL_PREPARE_SCAN/);
    assert.match(csSrc, /AUTOFILL_PROGRESS/);
    assert.match(csSrc, /AUTOFILL_HIDE_OVERLAY/);
    assert.match(csSrc, /expandAndDiscoverFormSections/);
    assert.match(csSrc, /showAttentionField/);
    assert.match(csSrc, /onFieldVerified/);
    assert.match(apiSvc, /export async function prepareFormScanOnTab/);
    assert.match(apiSvc, /export async function hideOverlayOnTab/);
    assert.match(fillSrc, /prepareFormScanOnTab/);
    assert.match(fillSrc, /EXTENSION_MESSAGES\.AUTOFILL_PROGRESS/);
    assert.match(fillSrc, /handleFillAndRemember/);
    assert.match(fillSrc, /handleHideOnPage/);
    assert.match(fillSrc, /handleJumpToNextTarget/);
    assert.match(fillSrc, /<LiveFillProgressCard/);
    assert.match(fillSrc, /<MissingQuestionsCard/);
    assert.match(progressSrc, /Field progress grid/);
    assert.match(progressSrc, /All questions/);
    assert.match(progressSrc, /Said for you/);
    assert.match(progressSrc, /Take me there/);
    assert.match(progressSrc, /Hide on page/);
  });
});

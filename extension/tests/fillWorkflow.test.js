import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ANSWER_STATUS, AUTOFILL_MODES } from '../../shared/constants.js';
import { FILL_OUTCOME, MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import {
  AI_ANSWERS_AVAILABLE,
  PERMISSION_MODE_OPTIONS,
  buildDirectAutofillPayload,
  canAutoFillAiAnswers,
  canRunDirectAutofill,
  getEffectiveAutofillMode,
  mergeAiAnswersIntoPlan,
  partitionPlanForMinimalUi,
  selectAutoFillItems,
  selectEligibleAiQuestions,
  shouldAutoScanOnOpen,
  validateManualInlineValue,
} from '../src/popup/utils/fillWorkflow.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

describe('Priority 2 & 3 permission, consent & AI opt-in enforcement', () => {
  it('requires separate aiAnswersOptIn for auto_with_ai_answers and blocks direct fill before consent', () => {
    assert.equal(AI_ANSWERS_AVAILABLE, true);

    const aiOption = PERMISSION_MODE_OPTIONS.find(
      (opt) => opt.id === AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS
    );
    assert.equal(aiOption.disabled, false);
    assert.equal(aiOption.requiresAiOptIn, true);

    // Never allow auto-fill before first-run consent.
    assert.equal(
      canRunDirectAutofill({
        autofillMode: AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE,
        autofillConsentGranted: false,
      }),
      false
    );
    assert.equal(
      canAutoFillAiAnswers({
        autofillMode: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS,
        aiAnswersOptIn: true,
        autofillConsentGranted: false,
      }),
      false
    );

    // Without separate AI opt-in, auto_with_ai_answers downgrades safely.
    assert.equal(
      getEffectiveAutofillMode({
        autofillMode: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS,
        aiAnswersOptIn: false,
        autofillConsentGranted: true,
      }),
      AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE
    );
    assert.equal(
      canAutoFillAiAnswers({
        autofillMode: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS,
        aiAnswersOptIn: false,
        autofillConsentGranted: true,
      }),
      false
    );

    // Ask mode never runs direct autofill even with AI opt-in.
    assert.equal(
      canRunDirectAutofill({
        autofillMode: AUTOFILL_MODES.ASK_FIRST,
        aiAnswersOptIn: true,
        autofillConsentGranted: true,
      }),
      false
    );

    // Auto mode fills standard fields only; AI stays off.
    assert.equal(
      canRunDirectAutofill({
        autofillMode: AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE,
        autofillConsentGranted: true,
      }),
      true
    );
    assert.equal(
      canAutoFillAiAnswers({
        autofillMode: AUTOFILL_MODES.AUTO_HIGH_CONFIDENCE,
        aiAnswersOptIn: true,
        autofillConsentGranted: true,
      }),
      false
    );

    // Auto + AI requires consent + explicit opt-in + mode.
    assert.equal(
      canAutoFillAiAnswers({
        autofillMode: AUTOFILL_MODES.AUTO_WITH_AI_ANSWERS,
        aiAnswersOptIn: true,
        autofillConsentGranted: true,
      }),
      true
    );
  });
});

describe('Priority 3 AI question selection, merging & confidence >= 0.85 gate', () => {
  const BASE_PLAN = [
    {
      fieldId: 'id:fn',
      label: 'First Name',
      type: 'text',
      status: MATCH_STATUS.READY,
      confidence: 0.94,
      proposedValue: 'Jane',
      matchSource: 'personal.firstName',
    },
    {
      fieldId: 'id:why',
      label: 'Why should we hire you?',
      type: 'textarea',
      status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
      confidence: 0,
      proposedValue: '',
      matchSource: 'open_ended_question',
    },
    {
      fieldId: 'id:str',
      label: 'What are your strengths?',
      type: 'textarea',
      status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
      confidence: 0,
      proposedValue: '',
      matchSource: 'open_ended_question',
    },
    {
      fieldId: 'id:sal',
      label: 'Expected Salary',
      type: 'number',
      status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
      confidence: 0,
      proposedValue: '',
      matchSource: 'manual_only_question',
    },
    {
      fieldId: 'id:k8s',
      label: 'Describe your Kubernetes experience',
      type: 'textarea',
      status: MATCH_STATUS.MANUAL_ACTION_REQUIRED,
      confidence: 0,
      proposedValue: '',
      matchSource: 'open_ended_question',
    },
  ];

  it('selects only open-ended questions, gates AI autofill at >= 0.85 with zero warnings, and blocks saving sensitive fields', () => {
    const eligible = selectEligibleAiQuestions(BASE_PLAN);
    assert.deepEqual(
      eligible.map((q) => q.fieldId),
      ['id:why', 'id:str', 'id:k8s']
    );

    const merged = mergeAiAnswersIntoPlan(BASE_PLAN, [
      {
        fieldId: 'id:why',
        status: ANSWER_STATUS.READY,
        answer: 'I built Node.js REST APIs at Acme Corp.',
        confidence: 0.9,
        evidenceSources: ['profile.experience'],
        warnings: [],
      },
      {
        fieldId: 'id:str',
        status: ANSWER_STATUS.READY,
        answer: 'Debugging performance issues.',
        confidence: 0.72, // below 0.85 threshold -> must stay for review!
        evidenceSources: ['profile.skills'],
        warnings: [],
      },
      {
        fieldId: 'id:k8s',
        status: ANSWER_STATUS.NEEDS_INPUT,
        answer: '',
        confidence: 0,
        missingInformation: ['No Kubernetes evidence found.'],
      },
    ]);

    // With allowAiAnswers=false, only standard field is selected.
    assert.deepEqual(
      selectAutoFillItems(merged, { allowAiAnswers: false }).map((i) => i.fieldId),
      ['id:fn']
    );

    // With allowAiAnswers=true, only id:fn + id:why (>=0.85, zero warnings) are selected.
    const autoIds = selectAutoFillItems(merged, { allowAiAnswers: true }).map((i) => i.fieldId);
    assert.deepEqual(autoIds, ['id:fn', 'id:why']);

    const payload = buildDirectAutofillPayload(merged, { allowAiAnswers: true });
    const whyPayload = payload.find((p) => p.fieldId === 'id:why');
    assert.equal(whyPayload.approved, true);
    assert.equal(whyPayload.value, 'I built Node.js REST APIs at Acme Corp.');
    assert.equal(whyPayload.allowOverwrite, false);

    // Sensitive fields never get Save to Memory; open-ended drafts do (unchecked by default in UI).
    const ui = partitionPlanForMinimalUi({
      plan: merged,
      fillResults: [
        { fieldId: 'id:fn', outcome: FILL_OUTCOME.FILLED, verified: true },
        { fieldId: 'id:why', outcome: FILL_OUTCOME.FILLED, verified: true },
      ],
    });
    assert.deepEqual(ui.filled.map((i) => i.fieldId), ['id:fn', 'id:why']);
    const byId = Object.fromEntries(ui.needsInput.map((i) => [i.fieldId, i]));
    assert.equal(byId['id:str'].badgeLabel, 'AI draft');
    assert.equal(byId['id:str'].allowSaveToMemory, true);
    assert.equal(byId['id:k8s'].badgeLabel, 'Needs info');
    assert.equal(byId['id:k8s'].initialDraft, '');
    assert.equal(byId['id:sal'].allowSaveToMemory, false);
  });

  it('never auto-fills AI answers when warnings exist even if confidence >= 0.85', () => {
    const merged = mergeAiAnswersIntoPlan(BASE_PLAN, [
      {
        fieldId: 'id:why',
        status: ANSWER_STATUS.READY,
        answer: 'I increased revenue 500%.',
        confidence: 0.92,
        evidenceSources: ['profile.experience'],
        warnings: ['Metric "500%" not found in verified profile.'],
      },
    ]);
    assert.deepEqual(
      selectAutoFillItems(merged, { allowAiAnswers: true }).map((i) => i.fieldId),
      ['id:fn']
    );
  });
});

describe('Priority 2 & 3 validation, auto-scan & minimal popup wiring', () => {
  it('validates inline manual values and blocks files, legal checkboxes, and invalid numbers', () => {
    assert.equal(
      validateManualInlineValue({ fieldId: 'id:cv', type: 'file', matchSource: 'resume_upload' }, 'C:\\cv.pdf').ok,
      false
    );
    assert.equal(
      validateManualInlineValue(
        { fieldId: 'id:tos', type: 'checkbox', label: 'I agree to terms', matchSource: 'legal_declaration' },
        'true'
      ).ok,
      false
    );
    assert.equal(
      validateManualInlineValue({ fieldId: 'id:sal', type: 'number', label: 'Expected Salary' }, 'abc').ok,
      false
    );
    assert.deepEqual(
      validateManualInlineValue({ fieldId: 'id:sal', type: 'number', label: 'Expected Salary' }, ' 120000 '),
      { ok: true, value: '120000' }
    );
  });

  it('auto-scans on web pages without cached results and rescans active multi-page sessions', () => {
    assert.equal(shouldAutoScanOnOpen({ pageContext: { pageType: 'browser_page' }, cachedDetection: null }), false);
    assert.equal(
      shouldAutoScanOnOpen({
        pageContext: { pageType: 'web', url: 'https://example.com/apply' },
        cachedDetection: null,
      }),
      true
    );
    assert.equal(
      shouldAutoScanOnOpen({
        pageContext: { pageType: 'web', url: 'https://example.com/apply?step=2' },
        cachedDetection: { ok: true, fields: [] },
        restoredSession: { steps: { 's1:abc': { status: 'completed' } } },
      }),
      true
    );
  });

  it('wires 4 minimal tabs, real AnswerMemorySection, API exports, and least-privilege manifest', () => {
    const appSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/popup/App.jsx'), 'utf8');
    const navSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/popup/components/layout/BottomNav.jsx'), 'utf8');
    const profileHubSrc = fs.readFileSync(
      path.resolve(extensionRoot, 'src/popup/components/profile/ProfileHubScreen.jsx'),
      'utf8'
    );
    const apiSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/services/api.js'), 'utf8');
    const manifest = JSON.parse(fs.readFileSync(path.resolve(extensionRoot, 'public/manifest.json'), 'utf8'));

    assert.match(appSrc, /useState\('fill'\)/);
    assert.match(navSrc, /grid-cols-2/);
    assert.match(profileHubSrc, /AnswerMemorySection/);
    assert.equal(/^export\s+(?:async\s+)?function\s+generateApplicationAnswers\s*\(/m.test(apiSrc), true);
    assert.equal(/^export\s+(?:async\s+)?function\s+fetchAnswerMemories\s*\(/m.test(apiSrc), true);
    assert.equal(/^export\s+(?:async\s+)?function\s+createAnswerMemory\s*\(/m.test(apiSrc), true);
    assert.equal(/^export\s+(?:async\s+)?function\s+updateAnswerMemory\s*\(/m.test(apiSrc), true);
    assert.equal(/^export\s+(?:async\s+)?function\s+deleteAnswerMemory\s*\(/m.test(apiSrc), true);
    assert.deepEqual(manifest.permissions.slice().sort(), [
      'activeTab',
      'alarms',
      'identity',
      'scripting',
      'sidePanel',
      'storage',
    ]);
    assert.equal(manifest.side_panel?.default_path, 'index.html?view=sidepanel');
  });
});

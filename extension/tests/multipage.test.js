import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MULTIPAGE_SESSION_STATUS,
  STEP_STATUS,
} from '../../shared/constants.js';
import { FILL_OUTCOME, MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { createAutofillController } from '../src/content/autofill/autofillController.js';
import { scanDocumentForms } from '../src/content/engine/scanner.js';
import {
  applySessionProgressToPlan,
  computeStepStatus,
  createMultiPageSession,
  findNextAttentionTarget,
  getSessionProgressSummary,
  recordStepFillOutcome,
  recordStepScan,
  setSessionStatus,
} from '../src/content/multipage/progressStore.js';
import {
  buildStepFingerprint,
  detectFormStep,
  findNavigationControl,
  sanitizeStepUrl,
} from '../src/content/multipage/stepDetector.js';
import { waitForStepTransition } from '../src/content/multipage/transitionWatcher.js';
import {
  clearMultiPageSession,
  loadMultiPageSession,
  navigateTabToSavedStep,
  saveMultiPageSession,
} from '../src/services/multipageSession.js';

function makeEl({
  tagName = 'div',
  attrs = {},
  textContent = '',
  value = undefined,
  hidden = false,
  disabled = false,
  readOnly = false,
  required = false,
  style = {},
  parentElement = null,
  children = [],
  clickTracker = null,
} = {}) {
  const attrMap = { ...attrs };
  let liveValue = value !== undefined ? value : (attrMap.value ?? '');
  return {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    id: attrMap.id || '',
    type: attrMap.type || (tagName === 'input' ? 'text' : ''),
    textContent,
    hidden,
    disabled,
    readOnly,
    required,
    style,
    parentElement,
    children,
    get value() {
      return liveValue;
    },
    set value(next) {
      liveValue = next;
    },
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(attrMap, name) ? attrMap[name] : null;
    },
    hasAttribute(name) {
      return Object.prototype.hasOwnProperty.call(attrMap, name);
    },
    querySelector() {
      return null;
    },
    click() {
      if (clickTracker) clickTracker.clicks += 1;
    },
    dispatchEvent() {
      return true;
    },
  };
}

function makeDoc(map = {}) {
  return {
    querySelectorAll(selector) {
      return map[selector] || [];
    },
    querySelector() {
      return null;
    },
    getElementById(id) {
      return (map['__byId'] || {})[id] || null;
    },
  };
}

describe('Phase 8 multi-page step detector', () => {
  it('detects aria-current="step" stepper, controls, and never clicks navigation buttons', () => {
    const clickTracker = { clicks: 0 };
    const step1 = makeEl({ textContent: 'Personal Info' });
    const step2 = makeEl({ textContent: 'Experience', attrs: { 'aria-current': 'step' } });
    const step3 = makeEl({ textContent: 'Review' });
    const stepper = makeEl({ tagName: 'ol', children: [step1, step2, step3] });
    step1.parentElement = stepper;
    step2.parentElement = stepper;
    step3.parentElement = stepper;

    const backBtn = makeEl({ tagName: 'button', textContent: 'Back', clickTracker });
    const saveContinueBtn = makeEl({
      tagName: 'button',
      textContent: 'Save & Continue',
      clickTracker,
    });

    const doc = makeDoc({
      '[aria-current="step"]': [step2],
      'button, input[type="submit"], input[type="button"], [role="button"], a[role="button"]': [
        backBtn,
        saveContinueBtn,
      ],
    });

    const info = detectFormStep({
      doc,
      url: 'https://jobs.example.com/apply?step=2&token=secret123',
      fields: [{ id: 'id:company' }],
      headings: ['Work Experience'],
    });

    assert.equal(info.isMultiPage, true);
    assert.equal(info.currentStep, 2);
    assert.equal(info.totalSteps, 3);
    assert.equal(info.stepLabel, 'Experience');
    assert.equal(info.hasNextControl, true);
    assert.equal(info.nextControlLabel, 'Save & Continue');
    assert.equal(info.hasPreviousControl, true);
    assert.equal(info.hasSubmitControl, false);
    assert.equal(info.sanitizedUrl, 'https://jobs.example.com/apply?step=2');
    assert.deepEqual(
      info.stepList.map((s) => s.status),
      ['completed', 'current', 'upcoming']
    );
    assert.equal(clickTracker.clicks, 0);

    const nextEl = findNavigationControl('next', doc);
    assert.equal(nextEl, saveContinueBtn);
    assert.equal(clickTracker.clicks, 0);
  });

  it('detects progressbar steps while ignoring 0-100 percentage bars', () => {
    const stepBar = makeEl({
      attrs: { role: 'progressbar', 'aria-valuenow': '2', 'aria-valuemax': '4' },
    });
    const res = detectFormStep({
      doc: makeDoc({ '[role="progressbar"], progress': [stepBar] }),
      url: 'https://jobs.example.com/apply',
    });
    assert.equal(res.isMultiPage, true);
    assert.equal(res.currentStep, 2);
    assert.equal(res.totalSteps, 4);

    const percentBar = makeEl({
      attrs: { role: 'progressbar', 'aria-valuenow': '50', 'aria-valuemax': '100' },
    });
    const pctRes = detectFormStep({
      doc: makeDoc({ '[role="progressbar"], progress': [percentBar] }),
      url: 'https://jobs.example.com/apply',
    });
    assert.equal(pctRes.isMultiPage, false);
    assert.equal(pctRes.totalSteps, null);
  });

  it('never fabricates step totals when only Next button exists', () => {
    const nextBtn = makeEl({ tagName: 'button', textContent: 'Continue' });
    const res = detectFormStep({
      doc: makeDoc({
        'button, input[type="submit"], input[type="button"], [role="button"], a[role="button"]': [
          nextBtn,
        ],
      }),
      url: 'https://jobs.example.com/apply',
    });
    assert.equal(res.isMultiPage, true);
    assert.equal(res.currentStep, null);
    assert.equal(res.totalSteps, null);
    assert.equal(res.hasNextControl, true);
  });

  it('keeps single-page forms marked non-multi-page and detects visible CAPTCHAs passively', () => {
    const submitBtn = makeEl({ tagName: 'button', textContent: 'Submit Application' });
    const singleDoc = makeDoc({
      'button, input[type="submit"], input[type="button"], [role="button"], a[role="button"]': [
        submitBtn,
      ],
    });
    const info = detectFormStep({ doc: singleDoc, url: 'https://jobs.example.com/apply' });
    assert.equal(info.isMultiPage, false);
    assert.equal(info.hasSubmitControl, true);
    assert.equal(info.captchaDetected, false);

    const captchaFrame = makeEl({
      tagName: 'iframe',
      attrs: { src: 'https://www.google.com/recaptcha/api2/anchor' },
    });
    const captchaDoc = makeDoc({
      'button, input[type="submit"], input[type="button"], [role="button"], a[role="button"]': [
        submitBtn,
      ],
      'iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="challenges.cloudflare.com"], .g-recaptcha, .h-captcha, .cf-turnstile, [data-sitekey]':
        [captchaFrame],
    });
    const captchaInfo = detectFormStep({ doc: captchaDoc, url: 'https://jobs.example.com/apply' });
    assert.equal(captchaInfo.captchaDetected, true);
  });

  it('sanitizes step URLs and distinguishes SPA transitions with identical URLs', () => {
    assert.equal(
      sanitizeStepUrl('https://jobs.example.com/apply?step=2&auth_token=abc&utm_source=x'),
      'https://jobs.example.com/apply?step=2'
    );
    const fp1 = buildStepFingerprint({
      url: 'https://jobs.example.com/apply',
      currentStep: 1,
      stepLabel: 'Contact',
      fields: [{ id: 'id:email' }, { id: 'id:phone' }],
    });
    const fp2 = buildStepFingerprint({
      url: 'https://jobs.example.com/apply',
      currentStep: 2,
      stepLabel: 'Education',
      fields: [{ id: 'id:school' }, { id: 'id:degree' }],
    });
    assert.notEqual(fp1, fp2);
  });

  it('attaches stepInfo inside scanDocumentForms without breaking single-page detection', () => {
    const email = makeEl({
      tagName: 'input',
      attrs: { id: 'email', name: 'email', type: 'email' },
    });
    const submit = makeEl({ tagName: 'button', textContent: 'Submit Application' });
    const doc = {
      querySelectorAll(sel) {
        if (sel === 'input, textarea, select') return [email];
        if (
          sel ===
          'button, input[type="submit"], input[type="button"], [role="button"], a[role="button"]'
        ) {
          return [submit];
        }
        return [];
      },
      querySelector() {
        return null;
      },
      getElementById() {
        return null;
      },
    };
    const scan = scanDocumentForms({ doc, url: 'https://jobs.example.com/apply' });
    assert.equal(scan.ok, true);
    assert.equal(scan.summary.total, 1);
    assert.equal(scan.stepInfo.isMultiPage, false);
    assert.equal(scan.stepInfo.hasSubmitControl, true);
  });
});

describe('Phase 8 delayed step transition watcher', () => {
  it('waits until newly rendered step stabilizes before reporting transition', async () => {
    const snapshots = [
      { stepInfo: { stepFingerprint: 's1:aaa' }, fields: [{ id: 'id:fn' }] },
      { stepInfo: { stepFingerprint: 's1:aaa' }, fields: [{ id: 'id:fn' }] },
      { stepInfo: { stepFingerprint: 's2:bbb' }, fields: [{ id: 'id:school' }] },
      { stepInfo: { stepFingerprint: 's2:bbb' }, fields: [{ id: 'id:school' }] },
    ];
    let idx = 0;
    let fakeNow = 0;

    const result = await waitForStepTransition({
      getSnapshot: () => snapshots[Math.min(idx++, snapshots.length - 1)],
      previousFingerprint: 's1:aaa',
      timeoutMs: 2000,
      pollIntervalMs: 100,
      stableChecksRequired: 2,
      nowFn: () => fakeNow,
      waitFn: async (ms) => {
        fakeNow += ms;
      },
    });

    assert.equal(result.changed, true);
    assert.equal(result.timedOut, false);
    assert.equal(result.snapshot.stepInfo.stepFingerprint, 's2:bbb');
  });

  it('times out cleanly when still on the same step and honors cancellation', async () => {
    let fakeNow = 0;
    const timeoutRes = await waitForStepTransition({
      getSnapshot: () => ({ stepInfo: { stepFingerprint: 's1:aaa' }, fields: [{ id: 'id:fn' }] }),
      previousFingerprint: 's1:aaa',
      timeoutMs: 400,
      pollIntervalMs: 150,
      nowFn: () => fakeNow,
      waitFn: async (ms) => {
        fakeNow += ms;
      },
    });
    assert.equal(timeoutRes.changed, false);
    assert.equal(timeoutRes.timedOut, true);

    const cancelRes = await waitForStepTransition({
      getSnapshot: () => ({ stepInfo: { stepFingerprint: 's1:aaa' }, fields: [{ id: 'id:fn' }] }),
      previousFingerprint: 's1:aaa',
      isCancelled: () => true,
    });
    assert.equal(cancelRes.cancelled, true);
  });
});

describe('Phase 8 progress tracking, Stop/Resume, duplicate prevention & Take me there', () => {
  it('never falsely marks a step completed when unverified, failed, or manual fields remain', () => {
    let session = createMultiPageSession({
      tabId: 10,
      url: 'https://jobs.example.com/apply?step=1',
      domain: 'jobs.example.com',
    });

    const step1Scan = {
      ok: true,
      domain: 'jobs.example.com',
      fields: [
        { id: 'id:email', required: true },
        { id: 'id:resume', required: true },
      ],
      stepInfo: {
        isMultiPage: true,
        currentStep: 1,
        totalSteps: 2,
        stepLabel: 'Contact & Resume',
        stepFingerprint: 's1:11111111',
        sanitizedUrl: 'https://jobs.example.com/apply?step=1',
        hasNextControl: true,
        nextControlLabel: 'Next',
      },
    };
    session = recordStepScan(session, step1Scan);

    // Failed verification must keep step partial.
    session = recordStepFillOutcome(session, 's1:11111111', [
      { fieldId: 'id:email', label: 'Email', outcome: FILL_OUTCOME.FAILED_VERIFICATION, verified: false },
    ]);
    assert.equal(session.steps['s1:11111111'].status, STEP_STATUS.PARTIAL);

    // Manual resume upload must keep step needs_manual even after email is verified.
    session = recordStepFillOutcome(session, 's1:11111111', [
      { fieldId: 'id:email', label: 'Email', outcome: FILL_OUTCOME.FILLED, verified: true },
      {
        fieldId: 'id:resume',
        label: 'Resume',
        outcome: FILL_OUTCOME.MANUAL_ACTION_REQUIRED,
        verified: false,
      },
    ]);
    assert.equal(session.steps['s1:11111111'].status, STEP_STATUS.NEEDS_MANUAL);

    // Unverified FILLED outcome (verified: false) must NOT mark step completed.
    const unverifiedStatus = computeStepStatus({
      requiredFieldIds: ['id:email'],
      filledFields: {
        'id:email': { outcome: FILL_OUTCOME.FILLED, verified: false },
      },
    });
    assert.equal(unverifiedStatus, STEP_STATUS.PENDING);

    // Completing all required fields with verified=true marks step completed.
    session = recordStepFillOutcome(session, 's1:11111111', [
      { fieldId: 'id:email', label: 'Email', outcome: FILL_OUTCOME.FILLED, verified: true },
      {
        fieldId: 'id:resume',
        label: 'Resume',
        outcome: FILL_OUTCOME.ALREADY_POPULATED,
        verified: true,
      },
    ]);
    assert.equal(session.steps['s1:11111111'].status, STEP_STATUS.COMPLETED);

    // Privacy check: raw user values are not persisted inside filledFields records.
    assert.equal('value' in session.steps['s1:11111111'].filledFields['id:email'], false);
  });

  it('supports Stop/Resume across steps without duplicating previously verified fields', () => {
    let session = createMultiPageSession({
      tabId: 11,
      url: 'https://jobs.example.com/apply?step=1',
    });

    session = recordStepScan(session, {
      ok: true,
      fields: [
        { id: 'id:fn', required: true },
        { id: 'id:ln', required: true },
      ],
      stepInfo: {
        isMultiPage: true,
        currentStep: 1,
        totalSteps: 2,
        stepFingerprint: 's1:aaaa',
        sanitizedUrl: 'https://jobs.example.com/apply?step=1',
        hasNextControl: true,
        nextControlLabel: 'Next',
      },
    });

    // Stopped mid-step after First Name was verified and Last Name was skipped.
    session = recordStepFillOutcome(
      session,
      's1:aaaa',
      [
        { fieldId: 'id:fn', label: 'First Name', outcome: FILL_OUTCOME.FILLED, verified: true },
        { fieldId: 'id:ln', label: 'Last Name', outcome: FILL_OUTCOME.SKIPPED, verified: false },
      ],
      { stoppedEarly: true }
    );
    assert.equal(session.status, MULTIPAGE_SESSION_STATUS.PAUSED);

    // Re-running a stopped scan must NOT erase the verified First Name record.
    session = recordStepFillOutcome(
      session,
      's1:aaaa',
      [{ fieldId: 'id:fn', label: 'First Name', outcome: FILL_OUTCOME.SKIPPED, verified: false }],
      { stoppedEarly: true }
    );
    assert.equal(session.steps['s1:aaaa'].filledFields['id:fn'].verified, true);

    // Resume and build plan overlay: id:fn must not be duplicated, id:ln stays ready.
    session = setSessionStatus(session, MULTIPAGE_SESSION_STATUS.IN_PROGRESS);
    const plan = applySessionProgressToPlan(
      [
        { fieldId: 'id:fn', label: 'First Name', status: MATCH_STATUS.READY, approved: true },
        { fieldId: 'id:ln', label: 'Last Name', status: MATCH_STATUS.READY, approved: true },
      ],
      session.steps['s1:aaaa']
    );
    assert.equal(plan[0].status, MATCH_STATUS.ALREADY_POPULATED);
    assert.equal(plan[0].approved, false);
    assert.equal(plan[0].alreadyCompletedInSession, true);
    assert.equal(plan[1].status, MATCH_STATUS.READY);
    assert.equal(plan[1].approved, true);

    // Advance to Step 2 and verify Step 1 remains preserved.
    session = recordStepScan(session, {
      ok: true,
      fields: [{ id: 'id:school', required: true }],
      stepInfo: {
        isMultiPage: true,
        currentStep: 2,
        totalSteps: 2,
        stepFingerprint: 's2:bbbb',
        sanitizedUrl: 'https://jobs.example.com/apply?step=2',
        hasPreviousControl: true,
        hasSubmitControl: true,
        submitControlLabel: 'Submit Application',
      },
    });
    const summary = getSessionProgressSummary(session);
    assert.equal(summary.visitedSteps, 2);
    assert.equal(session.status, MULTIPAGE_SESSION_STATUS.READY_TO_SUBMIT);
    assert.equal(session.steps['s1:aaaa'].filledFields['id:fn'].verified, true);
  });

  it('resolves safe "Take me there" targets and blocks cross-origin navigation', async () => {
    let session = createMultiPageSession({
      tabId: 5,
      url: 'https://jobs.example.com/apply?step=1',
    });
    session = recordStepScan(session, {
      ok: true,
      fields: [{ id: 'id:resume', required: true }],
      stepInfo: {
        isMultiPage: true,
        currentStep: 1,
        totalSteps: 2,
        stepFingerprint: 's1:one',
        sanitizedUrl: 'https://jobs.example.com/apply?step=1',
        hasNextControl: true,
        nextControlLabel: 'Next Step',
      },
    });
    session = recordStepFillOutcome(session, 's1:one', [
      {
        fieldId: 'id:resume',
        label: 'Upload Resume',
        outcome: FILL_OUTCOME.MANUAL_ACTION_REQUIRED,
        verified: false,
      },
    ]);

    const manualTarget = findNextAttentionTarget(session);
    assert.equal(manualTarget.kind, 'field');
    assert.equal(manualTarget.fieldId, 'id:resume');

    session = recordStepFillOutcome(session, 's1:one', [
      {
        fieldId: 'id:resume',
        label: 'Upload Resume',
        outcome: FILL_OUTCOME.ALREADY_POPULATED,
        verified: true,
      },
    ]);
    const nextTarget = findNextAttentionTarget(session);
    assert.equal(nextTarget.kind, 'control');
    assert.equal(nextTarget.controlType, 'next');

    let updateCalled = false;
    const blocked = await navigateTabToSavedStep(
      5,
      'https://evil.example.org/phish',
      'https://jobs.example.com',
      {
        chromeApi: {
          tabs: {
            update: async () => {
              updateCalled = true;
            },
          },
        },
      }
    );
    assert.equal(blocked.ok, false);
    assert.equal(updateCalled, false);
  });

  it('persists and restores sessions in chrome.storage.local strictly per origin', async () => {
    const store = {};
    const fakeChrome = {
      storage: {
        local: {
          async get(key) {
            return { [key]: store[key] };
          },
          async set(obj) {
            Object.assign(store, obj);
          },
        },
      },
    };

    const session = createMultiPageSession({
      tabId: 99,
      url: 'https://careers.acme.com/apply?step=1',
    });
    await saveMultiPageSession(session, { chromeApi: fakeChrome });

    const sameOrigin = await loadMultiPageSession(99, 'https://careers.acme.com/apply?step=2', {
      chromeApi: fakeChrome,
    });
    assert.equal(sameOrigin.sessionId, session.sessionId);

    const otherOrigin = await loadMultiPageSession(99, 'https://other.site.com/apply', {
      chromeApi: fakeChrome,
    });
    assert.equal(otherOrigin, null);

    await clearMultiPageSession(99, { chromeApi: fakeChrome });
    const cleared = await loadMultiPageSession(99, 'https://careers.acme.com/apply?step=2', {
      chromeApi: fakeChrome,
    });
    assert.equal(cleared, null);
  });

  it('emits explicit verified flags in autofillController results', async () => {
    const goodEl = makeEl({ tagName: 'input', attrs: { id: 'fn', type: 'text' }, value: '' });
    const controller = createAutofillController({
      doc: makeDoc({ __byId: { fn: goodEl } }),
      settleMs: 0,
      waitFn: async () => {},
    });
    const res = await controller.execute([
      { fieldId: 'id:fn', label: 'First Name', matchSource: 'personal.firstName', approved: true, value: 'Jane' },
      { fieldId: 'id:missing', label: 'Missing', approved: true, value: 'X' },
    ]);
    assert.equal(res.ok, true);
    assert.equal(res.results[0].outcome, FILL_OUTCOME.FILLED);
    assert.equal(res.results[0].verified, true);
    assert.equal(res.results[0].matchSource, 'personal.firstName');
    assert.equal(res.results[1].outcome, FILL_OUTCOME.FAILED_VERIFICATION);
    assert.equal(res.results[1].verified, false);
  });
});

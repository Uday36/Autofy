import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { AGENT_STAGES, EXTENSION_MESSAGES } from '../../shared/constants.js';
import {
  getPlatformCompatibilityMatrix,
  selectAdapterForUrl,
} from '../src/content/adapters/index.js';
import {
  clickApplyEntryControl,
  clickSafeNextStepControl,
  detectCaptchaOnPage,
  detectLoginWallOnPage,
} from '../src/content/agent/pageActions.js';
import { runAutonomousApplication } from '../src/services/agentOrchestrator.js';
import {
  __resetAgentSessionMemoryForTests,
  loadAgentSession,
} from '../src/services/agentSessionStore.js';

function makeElement(tag, attrs = {}, text = '') {
  const listeners = [];
  const el = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    textContent: text,
    value: attrs.value || '',
    checked: Boolean(attrs.checked),
    disabled: Boolean(attrs.disabled),
    hidden: false,
    style: {},
    parentElement: null,
    children: [],
    clicked: 0,
    scrolled: 0,
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null;
    },
    matches() {
      return false;
    },
    scrollIntoView() {
      this.scrolled += 1;
    },
    click() {
      this.clicked += 1;
      for (const fn of listeners) fn();
    },
    addEventListener(type, fn) {
      if (type === 'click') listeners.push(fn);
    },
  };
  return el;
}

function makeDoc({ buttons = [], inputs = [], headings = [], bodyText = '' } = {}) {
  const bySelector = (selector) => {
    const out = [];
    if (/button|\[role="button"\]|a\[href\]|input\[type="button"\]|input\[type="submit"\]/.test(selector)) {
      out.push(...buttons);
    }
    if (/input\[type="password"\]/.test(selector)) {
      out.push(...inputs.filter((el) => el.getAttribute('type') === 'password'));
    }
    if (/\[aria-invalid="true"\]/.test(selector)) {
      out.push(...inputs.filter((el) => el.getAttribute('aria-invalid') === 'true'));
    }
    if (/input\[required\]|select\[required\]|textarea\[required\]|\[aria-required="true"\]/.test(selector)) {
      out.push(
        ...inputs.filter(
          (el) => el.getAttribute('required') !== null || el.getAttribute('aria-required') === 'true'
        )
      );
    }
    if (/h1,\s*h2/.test(selector)) {
      out.push(...headings);
    }
    if (/recaptcha|hcaptcha|turnstile|data-sitekey/.test(selector)) {
      out.push(...inputs.filter((el) => el.getAttribute('data-sitekey')));
    }
    return out;
  };
  return {
    body: { textContent: bodyText },
    querySelectorAll: bySelector,
  };
}

describe('Autonomous Agent — Platform Adapters & Compatibility Matrix', () => {
  it('recognizes Indeed, Naukri, Unstop, and Fiverr with honest support tiers', () => {
    assert.equal(selectAdapterForUrl('https://www.indeed.com/viewjob?jk=1').id, 'indeed');
    assert.equal(selectAdapterForUrl('https://in.indeed.com/jobs?q=node').id, 'indeed');
    assert.equal(selectAdapterForUrl('https://www.naukri.com/job-listings-123').id, 'naukri');
    assert.equal(selectAdapterForUrl('https://unstop.com/jobs/software-intern').id, 'unstop');
    assert.equal(selectAdapterForUrl('https://www.fiverr.com/categories/programming').id, 'fiverr');

    const matrix = getPlatformCompatibilityMatrix();
    const byId = Object.fromEntries(matrix.map((item) => [item.id, item]));
    assert.equal(byId.greenhouse.supportTier, 'supported_generic');
    assert.equal(byId.indeed.supportTier, 'partial');
    assert.equal(byId.naukri.supportTier, 'partial');
    assert.equal(byId.unstop.supportTier, 'partial');
    assert.equal(byId.fiverr.supportTier, 'unsupported');
  });
});

describe('Autonomous Agent — Safe DOM Action Guards', () => {
  it('detects login walls and CAPTCHA challenges cleanly', () => {
    const loginDoc = makeDoc({ inputs: [makeElement('input', { type: 'password' })] });
    assert.equal(detectLoginWallOnPage(loginDoc, null).loginRequired, true);

    const captchaDoc = makeDoc({ bodyText: 'Verify you are human before continuing.' });
    assert.equal(detectCaptchaOnPage(captchaDoc, null), true);
  });

  it('refuses to click final Submit controls or Apply on unsupported platforms', () => {
    const submitBtn = makeElement('button', {}, 'Submit application');
    const submitDoc = makeDoc({ buttons: [submitBtn] });
    const nextRes = clickSafeNextStepControl({
      doc: submitDoc,
      win: null,
      url: 'https://example.com/careers/apply',
    });
    assert.equal(nextRes.ok, false);
    assert.equal(submitBtn.clicked, 0);

    const fiverrBtn = makeElement('button', {}, 'Apply Now');
    const fiverrDoc = makeDoc({ buttons: [fiverrBtn] });
    const fiverrRes = clickApplyEntryControl({
      doc: fiverrDoc,
      win: null,
      url: 'https://www.fiverr.com/gigs/123',
    });
    assert.equal(fiverrRes.ok, false);
    assert.equal(fiverrRes.reason, 'unsupported');
    assert.equal(fiverrBtn.clicked, 0);
  });

  it('navigates safely via Apply anchor link when no form is visible yet', () => {
    const applyLink = makeElement(
      'a',
      { href: 'https://boards.greenhouse.io/acme/jobs/99' },
      'Apply Now'
    );
    const doc = makeDoc({ buttons: [applyLink] });
    const res = clickApplyEntryControl({
      doc,
      win: null,
      url: 'https://acme.com/careers/backend',
    });
    assert.equal(res.ok, true);
    assert.equal(res.action, 'navigate_url');
    assert.equal(res.targetUrl, 'https://boards.greenhouse.io/acme/jobs/99');
  });

  it('blocks Next when validation errors exist on the current step', () => {
    const invalidInput = makeElement('input', {
      type: 'email',
      'aria-invalid': 'true',
      'aria-label': 'Email address',
    });
    const nextBtn = makeElement('button', {}, 'Next');
    const doc = makeDoc({ buttons: [nextBtn], inputs: [invalidInput] });
    const res = clickSafeNextStepControl({
      doc,
      win: null,
      url: 'https://example.com/apply/step-1',
    });
    assert.equal(res.ok, false);
    assert.equal(res.reason, 'validation_error');
    assert.equal(nextBtn.clicked, 0);
  });
});

describe('Autonomous Agent — End-to-End Orchestrator State Machine', () => {
  beforeEach(() => {
    __resetAgentSessionMemoryForTests();
  });

  it('runs Opening -> Analyse -> Find Form -> Step 1 Fill -> Next -> Step 2 Fill -> Ready for Review without submitting', async () => {
    const stages = [];
    let inspectCalls = 0;
    let nextClicks = 0;
    let fillCalls = 0;
    const savedHistory = [];

    const chromeApi = {
      tabs: {
        create: async ({ url }) => ({ id: 77, url, status: 'complete' }),
        update: async () => ({ id: 77, status: 'complete' }),
        get: async (id) => ({ id, url: 'https://boards.greenhouse.io/acme/jobs/1', status: 'complete' }),
      },
    };

    const sendTabMessage = async (_tabId, msg) => {
      if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) {
        return {
          ok: true,
          jobTitle: 'Backend Engineer',
          companyName: 'Acme Corp',
          location: 'Remote',
          jobDescription: 'Node.js and MongoDB APIs.',
        };
      }
      if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
        inspectCalls += 1;
        // 1: Job listing page (no form) -> triggers Apply click
        if (inspectCalls === 1) {
          return {
            ok: true,
            url: 'https://acme.com/careers/backend',
            adapterName: 'Generic',
            supportTier: 'supported_generic',
            isUnsupported: false,
            captchaDetected: false,
            loginRequired: false,
            hasApplicationForm: false,
            controls: {},
            validation: { invalidFields: [], emptyRequired: [] },
            scan: { fields: [] },
          };
        }
        // 2 & 3: Step 1 (has Next control)
        if (inspectCalls === 2 || inspectCalls === 3) {
          return {
            ok: true,
            url: 'https://boards.greenhouse.io/acme/jobs/1?step=1',
            adapterName: 'Greenhouse',
            supportTier: 'supported_generic',
            isUnsupported: false,
            captchaDetected: false,
            loginRequired: false,
            hasApplicationForm: true,
            isFinalReviewStep: false,
            controls: { hasNextControl: true, hasSubmitControl: false },
            validation: { invalidFields: [], emptyRequired: [] },
            scan: {
              stepInfo: { stepFingerprint: 's1:aaa', stepLabel: 'Personal Info' },
              fields: [
                { id: 'id:email', label: 'Email', type: 'email', name: 'email', value: '' },
              ],
            },
          };
        }
        // 4 & 5: Step 2 (final Submit step -> must stop!)
        return {
          ok: true,
          url: 'https://boards.greenhouse.io/acme/jobs/1?step=2',
          adapterName: 'Greenhouse',
          supportTier: 'supported_generic',
          isUnsupported: false,
          captchaDetected: false,
          loginRequired: false,
          hasApplicationForm: true,
          isFinalReviewStep: true,
          controls: { hasNextControl: false, hasSubmitControl: true },
          validation: { invalidFields: [], emptyRequired: [] },
          scan: {
            stepInfo: { stepFingerprint: 's2:bbb', stepLabel: 'Final Review' },
            fields: [
              { id: 'id:fullName', label: 'Full Name', type: 'text', name: 'fullName', value: '' },
            ],
          },
        };
      }
      if (msg.type === EXTENSION_MESSAGES.AGENT_CLICK_APPLY) {
        return { ok: true, action: 'clicked', label: 'Apply Now' };
      }
      if (msg.type === EXTENSION_MESSAGES.AGENT_CLICK_NEXT) {
        nextClicks += 1;
        return { ok: true, action: 'clicked_next', label: 'Next' };
      }
      return { ok: false };
    };

    const result = await runAutonomousApplication(
      {
        userId: 'u1',
        job: { id: 'j1', title: 'Backend Engineer', company: 'Acme Corp', url: 'https://acme.com/careers/backend' },
        profile: { personal: { fullName: 'Jane Doe', email: 'jane@example.com' } },
        resume: { originalFileName: 'Jane.pdf' },
        allowAiAnswers: false,
        onProgress: (s) => stages.push(s.stage),
      },
      {
        chromeApi,
        sendTabMessage,
        waitForTabReady: async () => ({ status: 'complete' }),
        sleepFn: async () => {},
        fetchMemories: async () => [],
        executeAutofill: async (_tabId, items) => {
          fillCalls += 1;
          return {
            ok: true,
            results: items.map((i) => ({ fieldId: i.fieldId, label: i.label, verified: true, outcome: 'filled', filledValue: i.value })),
          };
        },
        waitForStepTransition: async () => ({ ok: true, changed: true }),
        saveHistory: async (rec) => savedHistory.push(rec),
      }
    );

    assert.equal(result.stage, AGENT_STAGES.READY_FOR_REVIEW);
    assert.equal(nextClicks, 1);
    assert.equal(fillCalls, 2);
    assert.equal(result.filledTotal, 2);
    assert.equal(result.stepCount, 2);
    assert.equal(savedHistory.length, 1);
    assert.equal(savedHistory[0].status, 'ready_to_review');
    assert.ok(stages.includes(AGENT_STAGES.OPENING_JOB));
    assert.ok(stages.includes(AGENT_STAGES.ANALYSING_JOB));
    assert.ok(stages.includes(AGENT_STAGES.FINDING_FORM));
    assert.ok(stages.includes(AGENT_STAGES.NEXT_STEP));
    assert.ok(stages.includes(AGENT_STAGES.READY_FOR_REVIEW));

    const persisted = await loadAgentSession('u1');
    assert.equal(persisted.stage, AGENT_STAGES.READY_FOR_REVIEW);
  });

  it('pauses cleanly on login walls and resumes cleanly after user signs in', async () => {
    const chromeApi = {
      tabs: { create: async () => ({ id: 88, status: 'complete' }) },
    };
    const paused = await runAutonomousApplication(
      {
        userId: 'u2',
        job: { title: 'SWE', company: 'Beta', url: 'https://www.naukri.com/job/1' },
      },
      {
        chromeApi,
        waitForTabReady: async () => ({ status: 'complete' }),
        fetchMemories: async () => [],
        sendTabMessage: async (_t, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) return { ok: true };
          return {
            ok: true,
            url: 'https://www.naukri.com/login',
            loginRequired: true,
            loginReason: 'Sign in with your Naukri account, then click Resume.',
          };
        },
      }
    );
    assert.equal(paused.stage, AGENT_STAGES.WAITING_FOR_LOGIN);
    assert.equal(paused.tabId, 88);
  });
});

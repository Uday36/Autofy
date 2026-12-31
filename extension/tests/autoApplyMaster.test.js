import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AGENT_STAGES,
  AUTO_APPLY_MODES,
  EXTENSION_MESSAGES,
} from '../../shared/constants.js';
import { runAutonomousApplication } from '../src/services/agentOrchestrator.js';
import {
  getAtsHints,
  recordAtsOutcome,
} from '../src/services/atsPatternLearner.js';
import { __resetTaskRegistryForTests } from '../src/services/taskRegistry.js';

function makeMockChrome() {
  const store = new Map();
  const updatedTabs = [];
  const chromeApi = {
    storage: {
      local: {
        get: async (k) => {
          const out = {};
          const keys = Array.isArray(k) ? k : [k];
          for (const key of keys) if (store.has(key)) out[key] = store.get(key);
          return out;
        },
        set: async (obj) => {
          for (const [k, v] of Object.entries(obj)) store.set(k, v);
        },
      },
    },
    alarms: {
      create: async () => {},
      clear: async () => true,
    },
    tabs: {
      query: async () => [],
      get: async (id) => ({ id, url: `https://jobs.greenhouse.io/acme/${id}`, status: 'complete' }),
      update: async (id, props) => {
        updatedTabs.push({ id, props });
        return { id, ...props };
      },
      sendMessage: async () => ({ ok: true }),
    },
  };
  return { chromeApi, updatedTabs, store };
}

describe('Auto Apply Master — ATS pattern learning, scroll discovery & blocker focus', () => {
  it('learns non-PII ATS patterns and strips emails, phones, URLs, and tokens', async () => {
    const { chromeApi } = makeMockChrome();

    await recordAtsOutcome(
      {
        url: 'https://boards.greenhouse.io/acme/jobs/123?token=secret',
        adapterName: 'greenhouse',
        ctaLabel: 'Apply for this job',
        submitLabel: 'Submit Application',
        confirmationPhrase: 'Thank you for applying',
        fieldsFilledCount: 8,
        success: true,
      },
      { chromeApi }
    );

    // Attempt to sneak PII into labels — must be strictly rejected!
    await recordAtsOutcome(
      {
        url: 'https://boards.greenhouse.io/acme/jobs/456',
        adapterName: 'greenhouse',
        ctaLabel: 'user@example.com',
        submitLabel: '+91 9876543210',
        confirmationPhrase: 'https://secret.example/abc',
        success: true,
      },
      { chromeApi }
    );

    const hints = await getAtsHints({ url: 'https://boards.greenhouse.io/other' }, { chromeApi });
    assert.ok(hints);
    assert.equal(hints.host, 'boards.greenhouse.io');
    assert.equal(hints.successCount, 2);
    assert.deepEqual(hints.successfulCtaLabels, ['Apply for this job']);
    assert.deepEqual(hints.successfulSubmitLabels, ['Submit Application']);
    assert.deepEqual(hints.confirmationPhrases, ['Thank you for applying']);
  });

  it('focuses ONLY the Auto Apply-owned tab on login blocker and never touches origin listing tab', async () => {
    __resetTaskRegistryForTests();
    const { chromeApi, updatedTabs } = makeMockChrome();

    const session = await runAutonomousApplication(
      {
        userId: 'u_master',
        taskId: 't_login_focus',
        existingTabId: 777,
        originListingTabId: 100,
        mode: AUTO_APPLY_MODES.AUTONOMOUS,
        job: { title: 'SWE', company: 'Acme', url: 'https://boards.greenhouse.io/acme/777' },
      },
      {
        chromeApi,
        requestDecision: null,
        sleepFn: async () => {},
        waitForTabReady: async () => true,
        sendTabMessage: async (_tid, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) return { ok: true };
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            return {
              ok: true,
              url: 'https://boards.greenhouse.io/acme/777',
              loginRequired: true,
              loginReason: 'Sign in required.',
            };
          }
          return { ok: true };
        },
      }
    );

    assert.equal(session.stage, AGENT_STAGES.WAITING_FOR_LOGIN);
    assert.ok(updatedTabs.some((u) => u.id === 777 && u.props.active === true));
    assert.ok(!updatedTabs.some((u) => u.id === 100));
  });

  it('scrolls to reveal hidden Submit button, confirms autonomous submission, and records learned ATS pattern', async () => {
    __resetTaskRegistryForTests();
    const { chromeApi } = makeMockChrome();
    let scrolled = false;
    let submitClicked = false;
    let detectCount = 0;

    const session = await runAutonomousApplication(
      {
        userId: 'u_master',
        taskId: 't_scroll_submit',
        existingTabId: 888,
        mode: AUTO_APPLY_MODES.AUTONOMOUS,
        job: { title: 'Backend Engineer', company: 'Acme', url: 'https://boards.greenhouse.io/acme/jobs/888' },
        profile: { personal: { fullName: 'Test User', email: 'test@example.com' } },
      },
      {
        chromeApi,
        requestDecision: null,
        sleepFn: async () => {},
        waitForTabReady: async () => true,
        saveAppliedJob: async () => ({ ok: true }),
        saveHistory: async () => ({ ok: true }),
        sendTabMessage: async (_tid, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) return { ok: true };
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            return {
              ok: true,
              url: 'https://boards.greenhouse.io/acme/jobs/888',
              adapterName: 'greenhouse',
              hasApplicationForm: true,
              scan: { fields: [] },
              // Initially hidden until AGENT_SCROLL_DISCOVER runs!
              controls: scrolled
                ? { hasNextControl: false, hasSubmitControl: true }
                : { hasNextControl: false, hasSubmitControl: false },
              isFinalReviewStep: scrolled,
              validation: { invalidFields: [], emptyRequired: [] },
            };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_SCROLL_DISCOVER) {
            scrolled = true;
            return { ok: true, scrolledWindow: true, discoveredMore: true, hasSubmitControl: true };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT) {
            submitClicked = true;
            return { ok: true, label: 'Submit Application' };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_DETECT_SUBMISSION) {
            detectCount += 1;
            // Delayed confirmation arriving on attempt 6 (verifies extended 8-attempt polling!)
            if (detectCount >= 6) {
              return {
                confirmed: true,
                confirmationText: 'Thank you for applying!',
                url: 'https://boards.greenhouse.io/acme/jobs/888/confirmation',
              };
            }
            return { confirmed: false };
          }
          return { ok: true };
        },
      }
    );

    assert.equal(scrolled, true, 'Must scroll to discover hidden Submit control');
    assert.equal(submitClicked, true, 'Must submit autonomously once controls revealed');
    assert.equal(detectCount, 6, 'Must poll past 5 attempts for delayed confirmation');
    assert.equal(session.stage, AGENT_STAGES.SUBMITTED);

    const learned = await getAtsHints({ url: 'https://boards.greenhouse.io/acme/jobs/999' }, { chromeApi });
    assert.ok(learned);
    assert.equal(learned.successCount, 1);
    assert.deepEqual(learned.successfulSubmitLabels, ['Submit Application']);
    assert.deepEqual(learned.confirmationPhrases, ['Thank you for applying!']);
  });
});

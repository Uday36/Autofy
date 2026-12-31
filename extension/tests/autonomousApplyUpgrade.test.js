import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AGENT_STAGES,
  APPLIED_JOBS_TTL_MS,
  AUTO_APPLY_MODES,
  EXTENSION_MESSAGES,
} from '../../shared/constants.js';
import { clickAutonomousFinalSubmit } from '../src/content/agent/pageActions.js';
import { runAutonomousApplication } from '../src/services/agentOrchestrator.js';
import {
  hasAppliedToJob,
  listConfirmedAppliedJobs,
  pruneExpiredAppliedJobs,
  saveConfirmedAppliedJob,
} from '../src/services/appliedJobsStore.js';
import {
  buildCanonicalJobKey,
  isNonJobUtilityUrlOrTitle,
  withTabRetry,
} from '../src/services/tabOperationHelper.js';
import { __resetTaskRegistryForTests } from '../src/services/taskRegistry.js';

function makeMemoryChrome() {
  const store = new Map();
  return {
    storage: {
      local: {
        get: async (k) => {
          const out = {};
          const keys = Array.isArray(k) ? k : [k];
          for (const key of keys) {
            if (store.has(key)) out[key] = store.get(key);
          }
          return out;
        },
        set: async (obj) => {
          for (const [k, v] of Object.entries(obj)) store.set(k, v);
        },
      },
    },
    tabs: {
      create: async () => ({ id: 77 }),
      update: async () => ({ id: 77 }),
      query: async () => [],
    },
  };
}

describe('Autonomous Apply Upgrade — Tab Retry, Non-Job Filtering, Applied Jobs TTL & Submit Safety', () => {
  it('retries transient "Tabs cannot be edited right now" errors and stops immediately on permanent errors', async () => {
    let attempts = 0;
    const waits = [];
    const res = await withTabRetry(
      async () => {
        attempts += 1;
        if (attempts < 3) {
          throw new Error('Tabs cannot be edited right now (user may be dragging a tab).');
        }
        return { id: 99 };
      },
      { maxAttempts: 5, baseDelayMs: 50, sleepFn: async (ms) => waits.push(ms) }
    );
    assert.deepEqual(res, { id: 99 });
    assert.equal(attempts, 3);
    assert.deepEqual(waits, [50, 100]);

    let permAttempts = 0;
    await assert.rejects(
      () =>
        withTabRetry(
          async () => {
            permAttempts += 1;
            throw new Error('No tab with id: 12345');
          },
          { maxAttempts: 5, sleepFn: async () => {} }
        ),
      /No tab with id/
    );
    assert.equal(permAttempts, 1);
  });

  it('rejects Career Guidance, Indeed Help, Salary Guide, blog, login, and bare search URLs while keeping real jobs', () => {
    assert.equal(isNonJobUtilityUrlOrTitle({ url: 'https://in.indeed.com/career-advice', title: 'Career Guidance' }), true);
    assert.equal(isNonJobUtilityUrlOrTitle({ url: 'https://support.indeed.com/hc/en-us', title: 'Indeed Help' }), true);
    assert.equal(isNonJobUtilityUrlOrTitle({ url: 'https://example.com/career-guide/resume', title: 'Career Guide' }), true);
    assert.equal(isNonJobUtilityUrlOrTitle({ url: 'https://example.com/salary-guide', title: 'Salary Guide' }), true);
    assert.equal(isNonJobUtilityUrlOrTitle({ url: 'https://example.com/jobs/search?q=react', title: 'React Jobs' }), true);
    assert.equal(isNonJobUtilityUrlOrTitle({ url: 'https://example.com/login', title: 'Sign in' }), true);
    assert.equal(isNonJobUtilityUrlOrTitle({ url: 'https://example.com/', title: 'Home' }), true);

    assert.equal(isNonJobUtilityUrlOrTitle({ url: 'https://in.indeed.com/viewjob?jk=abc12345', title: 'Backend Developer' }), false);
    assert.equal(isNonJobUtilityUrlOrTitle({ url: 'https://boards.greenhouse.io/acme/jobs/12345', title: 'Software Engineer' }), false);
    assert.equal(isNonJobUtilityUrlOrTitle({ url: 'https://example.com/jobs/search?q=react', title: 'React Jobs', allowSearchListing: true }), false);

    // Canonical deduplication key matches across tracking params and trailing slash
    assert.equal(
      buildCanonicalJobKey({ url: 'https://www.acme.com/jobs/42/?utm_source=linkedin&ref=abc' }),
      buildCanonicalJobKey({ url: 'https://acme.com/jobs/42' })
    );
  });

  it('stores only confirmed applied jobs, prevents duplicates, and expires entries after exactly 3 days', async () => {
    const chromeApi = makeMemoryChrome();
    const rej = await saveConfirmedAppliedJob(
      'u_ttl',
      { jobTitle: 'Draft', companyName: 'Acme', jobUrl: 'https://acme.com/j1', confirmed: false },
      { chromeApi }
    );
    assert.equal(rej.ok, false);

    const nowMs = Date.now();
    const ok = await saveConfirmedAppliedJob(
      'u_ttl',
      {
        jobTitle: 'Backend Engineer',
        companyName: 'Acme',
        portal: 'Greenhouse',
        jobUrl: 'https://acme.com/jobs/101?utm=x',
        confirmationText: 'Thank you for applying!',
        confirmed: true,
        appliedAt: new Date(nowMs).toISOString(),
      },
      { chromeApi }
    );
    assert.equal(ok.ok, true);
    assert.equal(Date.parse(ok.record.expiresAt) - Date.parse(ok.record.appliedAt), APPLIED_JOBS_TTL_MS);

    assert.equal(await hasAppliedToJob('u_ttl', { url: 'https://acme.com/jobs/101' }, { chromeApi, nowMs }), true);
    assert.equal(await listConfirmedAppliedJobs('u_ttl', { chromeApi, nowMs }).then((l) => l.length), 1);

    // 3 days + 1 second later: automatically pruned!
    const after3Days = nowMs + APPLIED_JOBS_TTL_MS + 1000;
    assert.equal(await listConfirmedAppliedJobs('u_ttl', { chromeApi, nowMs: after3Days }).then((l) => l.length), 0);
    assert.equal(
      pruneExpiredAppliedJobs([
        { status: 'submitted_confirmed', appliedAt: new Date(nowMs - APPLIED_JOBS_TTL_MS - 10).toISOString() },
        { status: 'ready_to_review', appliedAt: new Date(nowMs).toISOString() },
      ], nowMs).length,
      0
    );
  });

  it('refuses clickAutonomousFinalSubmit outside autonomous mode and reports SUBMISSION_UNCONFIRMED without double-clicking', async () => {
    const blockedFill = clickAutonomousFinalSubmit({ mode: 'fill', url: 'https://acme.com/jobs/1/apply' });
    assert.equal(blockedFill.ok, false);
    assert.equal(blockedFill.reason, 'mode_forbidden');

    const blockedAssisted = clickAutonomousFinalSubmit({ mode: 'assisted', url: 'https://acme.com/jobs/1/apply' });
    assert.equal(blockedAssisted.ok, false);
    assert.equal(blockedAssisted.reason, 'mode_forbidden');

    __resetTaskRegistryForTests();
    let submitClicks = 0;
    const chromeApi = makeMemoryChrome();
    const res = await runAutonomousApplication(
      {
        userId: 'u_unconf',
        taskId: 't_unconf',
        mode: AUTO_APPLY_MODES.AUTONOMOUS,
        job: { title: 'SRE', company: 'Acme', url: 'https://acme.com/jobs/999/apply' },
        profile: { personal: { fullName: 'Uday Sahu', email: 'u@example.com' } },
      },
      {
        chromeApi,
        waitForTabReady: async () => ({ status: 'complete' }),
        sleepFn: async () => {},
        fetchMemories: async () => [],
        executeAutofill: async () => ({ ok: true, results: [] }),
        sendTabMessage: async (_tid, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) return { ok: true, jobDescription: '' };
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            return {
              ok: true,
              url: 'https://acme.com/jobs/999/apply',
              hasApplicationForm: true,
              isFinalReviewStep: true,
              controls: { hasSubmitControl: true, hasNextControl: false },
              validation: { invalidFields: [], emptyRequired: [] },
              scan: { stepInfo: { stepFingerprint: 'final1' }, fields: [{ id: 'email', label: 'Email', type: 'email' }] },
            };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT) {
            submitClicks += 1;
            return { ok: true, action: 'clicked_submit', label: 'Submit Application' };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_DETECT_SUBMISSION) {
            return { ok: true, confirmed: false, confirmationText: '' };
          }
          return { ok: true };
        },
      }
    );

    assert.equal(submitClicks, 1); // NEVER blindly retried!
    assert.equal(res.stage, AGENT_STAGES.SUBMISSION_UNCONFIRMED);
    assert.equal(await listConfirmedAppliedJobs('u_unconf', { chromeApi }).then((l) => l.length), 0);
  });
});

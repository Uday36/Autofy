import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AGENT_STAGES,
  EXTENSION_MESSAGES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../../shared/constants.js';
import { runAutonomousApplication } from '../src/services/agentOrchestrator.js';
import {
  listConfirmedAppliedJobs,
  saveConfirmedAppliedJob,
} from '../src/services/appliedJobsStore.js';
import { runListingPageMultiJobApply } from '../src/services/autonomousApplyRunner.js';
import {
  __resetTaskRegistryForTests,
  deleteTask,
  listTasks,
  removeInactiveTasks,
  stopAllTasks,
  stopTask,
  upsertTask,
} from '../src/services/taskRegistry.js';

function makeChrome(sentMessages = []) {
  const store = new Map();
  return {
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
    tabs: {
      create: async (props) => ({ id: 500 + sentMessages.length, url: props.url }),
      update: async (id, props) => ({ id, ...props }),
      query: async () => [],
      sendMessage: async (tabId, msg) => {
        sentMessages.push({ tabId, msg });
        return { ok: true };
      },
    },
  };
}

describe('Multi-job listing runner, active-task cleanup & tab-scoped progress isolation', () => {
  it('launches independent tasks for ALL eligible cards on one listing page, skips non-jobs/duplicates, respects limit, and survives single-job failure', async () => {
    __resetTaskRegistryForTests();
    const chromeApi = makeChrome();
    const started = [];
    let activeNow = 0;
    let maxActive = 0;

    const res = await runListingPageMultiJobApply(
      {
        userId: 'u_multi',
        listingTabId: 10,
        listingUrl: 'https://jobs.example/search?q=dev',
        applicationLimit: 2,
        unlimited: false,
      },
      {
        chromeApi,
        sleepFn: async () => {},
        discoverListing: async () => ({
          ok: true,
          isListingPage: true,
          cards: [
            { title: 'Career Guidance', company: 'Help', url: 'https://jobs.example/career-advice/1' },
            { title: 'Indeed Help', company: 'Help', url: 'https://support.indeed.com/hc/1' },
            { title: 'Backend Engineer', company: 'Acme', url: 'https://jobs.example/job/1' },
            { title: 'Backend Engineer', company: 'Acme', url: 'https://jobs.example/job/1?utm=dup' },
            { title: 'Frontend Engineer', company: 'Beta', url: 'https://jobs.example/job/2' },
            { title: 'Full Stack Engineer', company: 'Gamma', url: 'https://jobs.example/job/3' },
          ],
        }),
        runApplication: async (opts) => {
          started.push(opts);
          activeNow += 1;
          maxActive = Math.max(maxActive, activeNow);
          await new Promise((r) => setTimeout(r, 10));
          activeNow -= 1;
          if (opts.job.title === 'Backend Engineer') {
            throw new Error('Temporary failure on job 1');
          }
          return { stage: AGENT_STAGES.SUBMITTED };
        },
      }
    );

    assert.equal(res.ok, true);
    assert.equal(res.started, 2); // Limit respected!
    assert.equal(started.length, 2);
    assert.deepEqual(
      started.map((s) => s.job.title).sort(),
      ['Backend Engineer', 'Frontend Engineer']
    );
    assert.ok(started.every((s) => s.originListingTabId === 10 && s.removeCompletedOnSubmit === true));
    assert.ok(maxActive <= 3);
  });

  it('cleans up completed/stopped/deleted tasks immediately while preserving Applied Jobs, Fill Application, and Auto Email', async () => {
    __resetTaskRegistryForTests();
    const chromeApi = makeChrome();

    await saveConfirmedAppliedJob(
      'u1',
      { jobTitle: 'Backend', companyName: 'Acme', jobUrl: 'https://acme.com/j/1', confirmed: true },
      { chromeApi }
    );

    await upsertTask({ taskId: 't_run', userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_APPLY, status: TASK_STATUSES.RUNNING }, { chromeApi });
    await upsertTask({ taskId: 't_done', userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_APPLY, status: TASK_STATUSES.COMPLETED }, { chromeApi });
    await upsertTask({ taskId: 't_stop', userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_APPLY, status: TASK_STATUSES.STOPPED }, { chromeApi });
    await upsertTask({ taskId: 't_fill', userId: 'u1', workflow: TASK_WORKFLOWS.FILL_APPLICATION, status: TASK_STATUSES.RUNNING }, { chromeApi });
    await upsertTask({ taskId: 't_email', userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_EMAIL, status: TASK_STATUSES.RUNNING }, { chromeApi });
    await upsertTask({ taskId: 't_other_user', userId: 'u2', workflow: TASK_WORKFLOWS.AUTO_APPLY, status: TASK_STATUSES.RUNNING }, { chromeApi });

    // Cross-user delete MUST fail
    assert.equal(await deleteTask('t_other_user', { userId: 'u1', chromeApi }), false);

    // activeOnly excludes completed & stopped
    const active = await listTasks({ userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_APPLY, activeOnly: true }, { chromeApi });
    assert.equal(active.length, 1);
    assert.equal(active[0].taskId, 't_run');

    // removeInactiveTasks removes completed/stopped without touching active or Applied Jobs
    const cleaned = await removeInactiveTasks({ userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_APPLY, chromeApi });
    assert.equal(cleaned.removedCount, 2);
    assert.equal((await listConfirmedAppliedJobs('u1', { chromeApi })).length, 1);

    // Stop All with removeOnStop removes ONLY u1's Auto Apply task
    await stopAllTasks({ userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_APPLY, chromeApi, removeOnStop: true });
    assert.equal((await listTasks({ userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_APPLY }, { chromeApi })).length, 0);
    assert.equal((await listTasks({ userId: 'u1', workflow: TASK_WORKFLOWS.FILL_APPLICATION }, { chromeApi })).length, 1);
    assert.equal((await listTasks({ userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_EMAIL }, { chromeApi })).length, 1);
    assert.equal((await listTasks({ userId: 'u2', workflow: TASK_WORKFLOWS.AUTO_APPLY }, { chromeApi })).length, 1);

    // Individual stop with removeOnStop removes immediately
    await upsertTask({ taskId: 't_single', userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_APPLY, status: TASK_STATUSES.RUNNING }, { chromeApi });
    await stopTask('t_single', { userId: 'u1', chromeApi, removeOnStop: true });
    assert.equal((await listTasks({ userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_APPLY }, { chromeApi })).length, 0);
    assert.equal((await listConfirmedAppliedJobs('u1', { chromeApi })).length, 1);
  });

  it('sends AGENT_TAB_PROGRESS_UPDATE only to the application tab, NEVER to the original listing tab', async () => {
    __resetTaskRegistryForTests();
    const sent = [];
    const chromeApi = makeChrome(sent);

    await runAutonomousApplication(
      {
        userId: 'u_ov',
        taskId: 't_ov_1',
        existingTabId: 202,
        originListingTabId: 101,
        removeCompletedOnSubmit: true,
        job: { title: 'Node Dev', company: 'Acme', url: 'https://acme.example/jobs/77' },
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
              url: 'https://acme.example/jobs/77/apply',
              hasApplicationForm: true,
              isFinalReviewStep: true,
              controls: { hasSubmitControl: true, hasNextControl: false },
              validation: { invalidFields: [], emptyRequired: [] },
              scan: { stepInfo: { stepFingerprint: 'fp_ov' }, fields: [{ id: 'email', label: 'Email', type: 'email' }] },
            };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT) {
            return { ok: true, action: 'clicked_submit', label: 'Submit Application' };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_DETECT_SUBMISSION) {
            return { ok: true, confirmed: true, confirmationText: 'Application submitted!', url: 'https://acme.example/jobs/77/done' };
          }
          return { ok: true };
        },
      }
    );

    const overlayMsgs = sent.filter((x) => x.msg.type === EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE);
    assert.ok(overlayMsgs.length > 0);
    assert.ok(overlayMsgs.every((x) => x.tabId === 202));
    assert.equal(overlayMsgs.some((x) => x.tabId === 101), false);
    // Removed from active tasks immediately after confirmed submission
    assert.equal((await listTasks({ userId: 'u_ov', activeOnly: true }, { chromeApi })).length, 0);
  });
});

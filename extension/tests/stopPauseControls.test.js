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
  __resetTaskRegistryForTests,
  clearTaskSignals,
  getTask,
  listTasks,
  pauseTask,
  requestTaskPauseSignal,
  requestTaskStopSignal,
  stopAllTasks,
  stopTask,
  upsertTask,
} from '../src/services/taskRegistry.js';

function makeMockChrome() {
  const store = new Map();
  const alarms = new Map();
  const clearedAlarms = [];
  const createdAlarms = [];
  const sentMessages = [];

  const chromeApi = {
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
    alarms: {
      create: async (name, info) => {
        createdAlarms.push({ name, info });
        alarms.set(name, info);
      },
      clear: async (name) => {
        clearedAlarms.push(name);
        return alarms.delete(name);
      },
      get: async (name) => (alarms.has(name) ? { name, ...alarms.get(name) } : undefined),
      getAll: async () => Array.from(alarms.entries()).map(([name, info]) => ({ name, ...info })),
    },
    tabs: {
      query: async () => [],
      get: async (id) => ({ id, url: `https://jobs.example/job/${id}`, status: 'complete' }),
      sendMessage: async (tabId, msg) => {
        sentMessages.push({ tabId, msg });
        return { ok: true };
      },
    },
  };

  return { chromeApi, alarms, clearedAlarms, createdAlarms, sentMessages };
}

describe('Auto Apply Stop & Pause controls during CTA monitoring and retry cycles', () => {
  it('Stop during active 9-attempt CTA loop cancels immediately, clears alarms, stops DOM watch, hides overlay, does NOT resurrect deleted task, and isolates sibling task', async () => {
    __resetTaskRegistryForTests();
    const { chromeApi, clearedAlarms, createdAlarms, sentMessages } = makeMockChrome();

    // Seed sibling Auto Apply task on another tab (tab 202)
    await upsertTask(
      {
        taskId: 't_sibling',
        userId: 'u_sp',
        tabId: 202,
        workflow: TASK_WORKFLOWS.AUTO_APPLY,
        status: TASK_STATUSES.RUNNING,
        stage: AGENT_STAGES.MONITORING_PAGE,
        message: 'Monitoring sibling job...',
        recovery: { ctaRetry: { phase: 'monitoring', attempt: 9, nextCheckAtMs: Date.now() + 30_000 } },
      },
      { chromeApi }
    );

    // Seed target task on tab 101 (with child tab 102)
    await upsertTask(
      {
        taskId: 't_target',
        userId: 'u_sp',
        tabId: 101,
        workflow: TASK_WORKFLOWS.AUTO_APPLY,
        status: TASK_STATUSES.RUNNING,
        stage: AGENT_STAGES.SEARCHING_CTA,
        recovery: {
          childTabIds: [102],
          ctaRetry: { phase: 'retrying', attempt: 2, nextCheckAtMs: Date.now() + 2_000 },
        },
      },
      { chromeApi }
    );

    let discoverCalls = 0;
    const emittedStages = [];
    const startedAt = Date.now();

    const runPromise = runAutonomousApplication(
      {
        userId: 'u_sp',
        taskId: 't_target',
        existingTabId: 101,
        job: { title: 'Backend Engineer', company: 'Acme', url: 'https://jobs.example/job/101' },
      },
      {
        chromeApi,
        requestDecision: null,
        // Use real default chunked cancellable sleep to verify Stop interrupts long retry delays quickly!
        sendTabMessage: async (_tabId, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) {
            return { ok: true, jobTitle: 'Backend Engineer', companyName: 'Acme' };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            return {
              ok: true,
              url: 'https://jobs.example/job/101',
              hasApplicationForm: false,
              isListingPage: false,
            };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_DISCOVER_CTA) {
            discoverCalls += 1;
            if (discoverCalls === 2) {
              // User clicks Stop in UI while retry cycle is active (delay after attempt 2 is 2000ms)
              setTimeout(() => {
                stopTask('t_target', {
                  userId: 'u_sp',
                  reason: 'Stopped by user.',
                  chromeApi,
                  removeOnStop: true,
                }).catch(() => {});
              }, 80);
            }
            return { ok: true, found: false };
          }
          return { ok: true };
        },
        waitForTabReady: async () => true,
        onProgress: (s) => emittedStages.push(s.stage),
      }
    );

    const finalSession = await runPromise;
    const elapsedMs = Date.now() - startedAt;

    assert.equal(finalSession.stage, AGENT_STAGES.STOPPED);
    assert.ok(discoverCalls <= 3, `Expected loop to terminate quickly, got ${discoverCalls} calls`);
    assert.ok(elapsedMs < 2500, `Expected cancellable sleep to stop promptly, took ${elapsedMs}ms`);
    assert.ok(!emittedStages.includes(AGENT_STAGES.MONITORING_PAGE), 'Must not transition into MONITORING_PAGE after Stop');

    // Task MUST stay deleted (never resurrected by checkCancelled() or stale emit())
    const afterStop = await getTask('t_target', { userId: 'u_sp', chromeApi });
    assert.equal(afterStop, null, 'Stopped task removed with removeOnStop must NOT be resurrected');

    // Retry alarms cleared for target task and never re-scheduled
    assert.ok(clearedAlarms.some((n) => n.includes('t_target')), 'Expected retry alarm cleared for t_target');
    assert.equal(
      createdAlarms.filter((a) => a.name.includes('t_target')).length,
      0,
      'Must NOT schedule new retry alarm after Stop'
    );

    // Target tab AND child tab received AGENT_STOP_CTA_WATCH + hide overlay
    assert.ok(
      sentMessages.some((m) => m.tabId === 101 && m.msg.type === EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH),
      'Tab 101 must receive AGENT_STOP_CTA_WATCH'
    );
    assert.ok(
      sentMessages.some((m) => m.tabId === 102 && m.msg.type === EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH),
      'Child tab 102 must receive AGENT_STOP_CTA_WATCH'
    );
    assert.ok(
      sentMessages.some(
        (m) => m.tabId === 101 && m.msg.type === EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE && m.msg.hide === true
      ),
      'Tab 101 overlay must be hidden on Stop'
    );

    // Sibling task MUST be completely unaffected
    const sibling = await getTask('t_sibling', { userId: 'u_sp', chromeApi });
    assert.equal(sibling.status, TASK_STATUSES.RUNNING);
    assert.equal(sibling.stage, AGENT_STAGES.MONITORING_PAGE);
    assert.ok(
      !sentMessages.some((m) => m.tabId === 202 && m.msg.type === EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH),
      'Sibling tab 202 must NOT receive AGENT_STOP_CTA_WATCH'
    );

    clearTaskSignals('t_target');
  });

  it('Stop/Pause arriving on Attempt 9 prevents enableDomWatch, alarm scheduling, and MONITORING_PAGE overwrite', async () => {
    __resetTaskRegistryForTests();
    const { chromeApi, createdAlarms } = makeMockChrome();
    const tabMessages = [];

    await upsertTask(
      {
        taskId: 't_race9',
        userId: 'u_sp',
        tabId: 301,
        workflow: TASK_WORKFLOWS.AUTO_APPLY,
        status: TASK_STATUSES.RUNNING,
        stage: AGENT_STAGES.SEARCHING_CTA,
      },
      { chromeApi }
    );

    let attempts = 0;
    const finalSession = await runAutonomousApplication(
      {
        userId: 'u_sp',
        taskId: 't_race9',
        existingTabId: 301,
        job: { title: 'SRE', company: 'Beta', url: 'https://jobs.example/job/301' },
      },
      {
        chromeApi,
        requestDecision: null,
        sleepFn: async () => {},
        waitForTabReady: async () => true,
        sendTabMessage: async (tabId, msg) => {
          tabMessages.push({ tabId, msg });
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) {
            return { ok: true, jobTitle: 'SRE', companyName: 'Beta' };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            return { ok: true, url: 'https://jobs.example/job/301', hasApplicationForm: false, isListingPage: false };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_DISCOVER_CTA) {
            attempts += 1;
            if (attempts === 9) {
              // Simulate Stop arriving right during the 9th CTA inspection!
              await stopTask('t_race9', { userId: 'u_sp', chromeApi, removeOnStop: true });
            }
            return { ok: true, found: false };
          }
          return { ok: true };
        },
      }
    );

    assert.equal(attempts, 9);
    assert.equal(finalSession.stage, AGENT_STAGES.STOPPED);
    assert.equal(
      tabMessages.filter((m) => m.msg.type === EXTENSION_MESSAGES.AGENT_START_CTA_WATCH).length,
      0,
      'Must NOT start CTA MutationObserver watch after Attempt 9 Stop race'
    );
    assert.equal(createdAlarms.length, 0, 'Must NOT schedule retry alarm after Attempt 9 Stop race');
    assert.equal(await getTask('t_race9', { userId: 'u_sp', chromeApi }), null);

    clearTaskSignals('t_race9');
  });

  it('Stop arriving during AGENT_INSPECT_PAGE captcha response prevents blocker watch and alarm scheduling', async () => {
    __resetTaskRegistryForTests();
    const { chromeApi, createdAlarms } = makeMockChrome();
    const tabMessages = [];

    await upsertTask(
      {
        taskId: 't_cap_race',
        userId: 'u_sp',
        tabId: 305,
        workflow: TASK_WORKFLOWS.AUTO_APPLY,
        status: TASK_STATUSES.RUNNING,
      },
      { chromeApi }
    );

    const finalSession = await runAutonomousApplication(
      {
        userId: 'u_sp',
        taskId: 't_cap_race',
        existingTabId: 305,
        job: { title: 'QA', company: 'Gamma', url: 'https://jobs.example/job/305' },
      },
      {
        chromeApi,
        requestDecision: null,
        sleepFn: async () => {},
        waitForTabReady: async () => true,
        sendTabMessage: async (tabId, msg) => {
          tabMessages.push({ tabId, msg });
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) return { ok: true };
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            await stopTask('t_cap_race', { userId: 'u_sp', chromeApi, removeOnStop: true });
            return { ok: true, url: 'https://jobs.example/job/305', captchaDetected: true };
          }
          return { ok: true };
        },
      }
    );

    assert.equal(finalSession.stage, AGENT_STAGES.STOPPED);
    assert.equal(
      tabMessages.filter((m) => m.msg.type === EXTENSION_MESSAGES.AGENT_START_CTA_WATCH).length,
      0
    );
    assert.equal(createdAlarms.length, 0);
    assert.equal(await getTask('t_cap_race', { userId: 'u_sp', chromeApi }), null);

    clearTaskSignals('t_cap_race');
  });

  it('Pause suspends monitoring, preserves state for Resume, updates overlay to paused, and clearTaskSignals lets Resume run again', async () => {
    __resetTaskRegistryForTests();
    const { chromeApi, clearedAlarms, sentMessages } = makeMockChrome();

    await upsertTask(
      {
        taskId: 't_pause',
        userId: 'u_sp',
        tabId: 401,
        workflow: TASK_WORKFLOWS.AUTO_APPLY,
        status: TASK_STATUSES.RUNNING,
        stage: AGENT_STAGES.MONITORING_PAGE,
        jobContext: { title: 'Frontend Dev', company: 'Delta', url: 'https://jobs.example/job/401' },
        progress: { filledCount: 5, stepsCompleted: 1, current: 2, total: 3 },
        recovery: {
          entryHops: 1,
          ctaRetry: { phase: 'monitoring', attempt: 9, monitorChecks: 3, nextCheckAtMs: Date.now() + 30_000 },
        },
      },
      { chromeApi }
    );

    const paused = await pauseTask('t_pause', {
      userId: 'u_sp',
      reason: 'Paused by user.',
      chromeApi,
    });

    assert.equal(paused.status, TASK_STATUSES.PAUSED);
    assert.equal(paused.stage, 'paused');
    assert.equal(paused.recovery.ctaRetry.phase, 'paused');
    assert.equal(paused.recovery.ctaRetry.nextCheckAtMs, null);
    assert.equal(paused.recovery.ctaRetry.monitorChecks, 3);
    assert.equal(paused.progress.filledCount, 5);
    assert.equal(paused.jobContext.title, 'Frontend Dev');
    assert.ok(clearedAlarms.some((n) => n.includes('t_pause')));
    assert.ok(
      sentMessages.some((m) => m.tabId === 401 && m.msg.type === EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH)
    );
    const pausedOverlayMsg = sentMessages.find(
      (m) => m.tabId === 401 && m.msg.type === EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE
    );
    assert.ok(pausedOverlayMsg);
    assert.notEqual(pausedOverlayMsg.msg.hide, true);
    assert.equal(pausedOverlayMsg.msg.payload.stage, 'paused');

    // Simulate Resume: clearing task signals MUST allow a subsequent runAutonomousApplication to proceed!
    clearTaskSignals('t_pause');
    const resumedSession = await runAutonomousApplication(
      {
        userId: 'u_sp',
        taskId: 't_pause',
        existingTabId: 401,
        existingSession: {
          id: 't_pause',
          taskId: 't_pause',
          userId: 'u_sp',
          tabId: 401,
          job: paused.jobContext,
          ctaRetry: paused.recovery.ctaRetry,
          stepCount: 1,
          entryHops: 1,
          filledTotal: 5,
          completedSteps: [{ stepNumber: 1 }],
        },
      },
      {
        chromeApi,
        requestDecision: null,
        sleepFn: async () => {},
        waitForTabReady: async () => true,
        sendTabMessage: async (_tabId, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) return { ok: true };
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            return { ok: true, url: 'https://jobs.example/job/401', hasApplicationForm: false, isUnsupported: true };
          }
          return { ok: true };
        },
      }
    );

    assert.equal(resumedSession.stage, AGENT_STAGES.UNSUPPORTED, 'Resumed task should execute instead of immediately re-pausing');
  });

  it('stale in-flight emits after Pause or Stop are dropped cleanly', async () => {
    __resetTaskRegistryForTests();
    const { chromeApi } = makeMockChrome();

    await upsertTask(
      {
        taskId: 't_stale_pause',
        userId: 'u_sp',
        tabId: 501,
        workflow: TASK_WORKFLOWS.AUTO_APPLY,
        status: TASK_STATUSES.RUNNING,
      },
      { chromeApi }
    );

    requestTaskPauseSignal('t_stale_pause');
    await upsertTask(
      {
        taskId: 't_stale_pause',
        status: TASK_STATUSES.PAUSED,
        stage: AGENT_STAGES.PAUSED,
      },
      { chromeApi }
    );

    const res = await runAutonomousApplication(
      {
        userId: 'u_sp',
        taskId: 't_stale_pause',
        existingTabId: 501,
        job: { title: 'Dev', company: 'X', url: 'https://jobs.example/501' },
      },
      {
        chromeApi,
        requestDecision: null,
        sleepFn: async () => {},
        waitForTabReady: async () => true,
        sendTabMessage: async () => ({ ok: true, hasApplicationForm: false }),
      }
    );
    assert.equal(res.stage, AGENT_STAGES.PAUSED);

    const stored = await getTask('t_stale_pause', { userId: 'u_sp', chromeApi });
    assert.equal(stored.status, TASK_STATUSES.PAUSED);
    assert.equal(stored.stage, AGENT_STAGES.PAUSED);

    requestTaskStopSignal('t_stale_pause');
    clearTaskSignals('t_stale_pause');
  });

  it('stopAllTasks sends stop/hide to Auto Apply tasks only and preserves Fill Application, Auto Email, and other users', async () => {
    __resetTaskRegistryForTests();
    const { chromeApi, sentMessages } = makeMockChrome();

    await upsertTask({ taskId: 'aa_1', userId: 'u1', tabId: 601, workflow: TASK_WORKFLOWS.AUTO_APPLY, status: TASK_STATUSES.RUNNING }, { chromeApi });
    await upsertTask({ taskId: 'aa_other', userId: 'u2', tabId: 602, workflow: TASK_WORKFLOWS.AUTO_APPLY, status: TASK_STATUSES.RUNNING }, { chromeApi });
    await upsertTask({ taskId: 'fill_1', userId: 'u1', tabId: 603, workflow: TASK_WORKFLOWS.FILL_APPLICATION, status: TASK_STATUSES.RUNNING }, { chromeApi });
    await upsertTask({ taskId: 'email_1', userId: 'u1', tabId: 604, workflow: TASK_WORKFLOWS.AUTO_EMAIL, status: TASK_STATUSES.RUNNING }, { chromeApi });

    const res = await stopAllTasks({
      userId: 'u1',
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      chromeApi,
      removeOnStop: true,
    });

    assert.equal(res.stoppedCount, 1);
    assert.ok(sentMessages.some((m) => m.tabId === 601 && m.msg.type === EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH));
    assert.ok(
      sentMessages.some(
        (m) => m.tabId === 601 && m.msg.type === EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE && m.msg.hide === true
      )
    );
    assert.ok(!sentMessages.some((m) => [602, 603, 604].includes(m.tabId)));

    const remaining = await listTasks({ chromeApi });
    assert.deepEqual(remaining.map((t) => t.taskId).sort(), ['aa_other', 'email_1', 'fill_1']);

    clearTaskSignals('aa_1');
  });
});

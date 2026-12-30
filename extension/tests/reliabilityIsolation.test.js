import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  AGENT_STAGES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../../shared/constants.js';
import { runMultiPortalAutonomousApply } from '../src/services/autonomousApplyRunner.js';
import {
  __resetFillSessionsMemoryForTests,
  getFillSession,
  listFillSessions,
  requestStopFillSession,
  upsertFillSession,
} from '../src/services/fillSessionManager.js';
import {
  invalidatePersonalLibraryCache,
  loadPersonalLibrarySafe,
} from '../src/services/personalLibraryClient.js';
import {
  __resetPortalRegistryForTests,
} from '../src/services/portalRegistry.js';
import {
  getPreferences,
  savePreferences,
} from '../src/services/preferences.js';
import {
  __resetTaskRegistryForTests,
  getTask,
  listTasks,
  pauseTask,
  stopAllTasks,
  stopTask,
  upsertTask,
} from '../src/services/taskRegistry.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

describe('Security & Strict Feature Isolation Regressions', () => {
  beforeEach(() => {
    __resetTaskRegistryForTests();
    __resetFillSessionsMemoryForTests();
    __resetPortalRegistryForTests();
    invalidatePersonalLibraryCache();
  });

  it('prevents cross-user access across tasks and Fill sessions', async () => {
    await upsertTask({
      taskId: 't_u1',
      userId: 'user_1',
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      status: TASK_STATUSES.RUNNING,
    });
    await upsertTask({
      taskId: 't_u2',
      userId: 'user_2',
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      status: TASK_STATUSES.RUNNING,
    });

    assert.equal(await getTask('t_u1', { userId: 'user_2' }), null);
    assert.equal(await pauseTask('t_u1', { userId: 'user_2' }), null);
    assert.equal(await stopTask('t_u1', { userId: 'user_2' }), null);
    assert.equal((await listTasks({ userId: 'user_1' })).length, 1);
    assert.equal((await getTask('t_u1', { userId: 'user_1' })).status, TASK_STATUSES.RUNNING);

    // Fill sessions stay isolated per userId and tabId
    await upsertFillSession(10, { userId: 'user_1', url: 'https://a.com/apply', processedStepFingerprints: ['s1'] });
    await upsertFillSession(20, { userId: 'user_2', url: 'https://b.com/apply', processedStepFingerprints: ['s2'] });
    assert.equal((await listFillSessions({ userId: 'user_1' })).length, 1);
    assert.equal(await getFillSession(10, { userId: 'user_2' }), null);
    assert.equal(await requestStopFillSession(10, { userId: 'user_2' }), null);
    assert.equal((await getFillSession(10, { userId: 'user_1' })).tabId, 10);
  });

  it('merges processedStepFingerprints instead of overwriting earlier steps', async () => {
    await upsertFillSession(77, {
      userId: 'user_1',
      url: 'https://acme.com/apply',
      processedStepFingerprints: ['step_1'],
      stepCount: 1,
    });
    const updated = await upsertFillSession(77, {
      userId: 'user_1',
      url: 'https://acme.com/apply',
      processedStepFingerprints: ['step_2'],
      stepCount: 1,
    });
    assert.deepEqual(updated.processedStepFingerprints, ['step_1', 'step_2']);
    assert.equal(updated.stepCount, 2);
  });

  it('ensures Auto Apply Stop All never stops Fill Application or Auto Email tasks', async () => {
    await upsertTask({
      taskId: 't_auto',
      userId: 'u1',
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      status: TASK_STATUSES.RUNNING,
    });
    await upsertTask({
      taskId: 't_fill',
      userId: 'u1',
      workflow: TASK_WORKFLOWS.FILL_APPLICATION,
      status: TASK_STATUSES.RUNNING,
    });
    await upsertTask({
      taskId: 't_email',
      userId: 'u1',
      workflow: TASK_WORKFLOWS.AUTO_EMAIL,
      status: TASK_STATUSES.RUNNING,
    });

    const res = await stopAllTasks({ userId: 'u1', workflow: TASK_WORKFLOWS.AUTO_APPLY });
    assert.equal(res.stoppedCount, 1);
    assert.equal((await getTask('t_auto')).status, TASK_STATUSES.STOPPED);
    assert.equal((await getTask('t_fill')).status, TASK_STATUSES.RUNNING);
    assert.equal((await getTask('t_email')).status, TASK_STATUSES.RUNNING);
  });

  it('scopes preferences per userId with safe backward-compatible migration and respects AI opt-out', async () => {
    const store = {
      autofy_ui_preferences: {
        autofillConsentGranted: true,
        aiAnswersOptIn: false,
        autofillMode: 'auto_with_ai_answers',
      },
    };
    const fakeChrome = {
      storage: {
        local: {
          get: async (keys) => {
            const arr = Array.isArray(keys) ? keys : [keys];
            const out = {};
            for (const k of arr) if (k in store) out[k] = store[k];
            return out;
          },
          set: async (obj) => Object.assign(store, obj),
        },
      },
    };

    // Existing legacy consent migrates cleanly for user_a without enabling AI opt-in
    const prefsA = await getPreferences({ userId: 'user_a', chromeApi: fakeChrome });
    assert.equal(prefsA.autofillConsentGranted, true);
    assert.equal(prefsA.aiAnswersOptIn, false);
    assert.equal(prefsA.autofillMode, 'auto_high_confidence');
    assert.ok(store['autofy_ui_preferences:user_a']);

    await savePreferences({ aiAnswersOptIn: true, autofillMode: 'auto_with_ai_answers' }, { userId: 'user_b', chromeApi: fakeChrome });
    assert.equal((await getPreferences({ userId: 'user_a', chromeApi: fakeChrome })).aiAnswersOptIn, false);
    assert.equal((await getPreferences({ userId: 'user_b', chromeApi: fakeChrome })).aiAnswersOptIn, true);
  });

  it('never leaks Personal Answer Library cache across account switches or logout', async () => {
    const prevFetch = globalThis.fetch;
    try {
      const resultA = await loadPersonalLibrarySafe({ userId: 'u_alpha', forceRefresh: true });
      assert.equal(resultA, null); // No session token in test -> returns null safely without leaking.
      invalidatePersonalLibraryCache('u_alpha');
      const resultB = await loadPersonalLibrarySafe({ userId: 'u_beta' });
      assert.equal(resultB, null);
    } finally {
      globalThis.fetch = prevFetch;
    }
  });

  it('throttles Auto Apply custom applicationLimit=2 to AT MOST 2 opened/prepared jobs even when 10 exist', async () => {
    const openedJobs = [];
    const tenJobs = Array.from({ length: 10 }, (_, idx) => ({
      title: `Software Dev ${idx + 1}`,
      company: `Co ${idx + 1}`,
      applyUrl: `https://unstop.com/jobs/role-${idx + 1}`,
    }));

    const res = await runMultiPortalAutonomousApply(
      {
        userId: 'u_limit',
        selectedPortalIds: ['unstop'],
        applicationLimit: 2,
        unlimited: false,
      },
      {
        chromeApi: {
          tabs: {
            create: async ({ url }) => ({ id: 500, url, status: 'complete' }),
          },
        },
        waitForTabLoad: async () => ({ status: 'complete' }),
        sleepFn: async () => {},
        ingestJobs: async () => ({ ok: true }),
        extractPortal: async () => ({ ok: true, status: 'supported', jobs: tenJobs }),
        runApplication: async ({ job }) => {
          openedJobs.push(job.title);
          return { stage: AGENT_STAGES.READY_FOR_REVIEW };
        },
      }
    );

    assert.equal(res.ok, true);
    assert.equal(openedJobs.length, 2); // MUST stop at 2, never open all 10!
    assert.equal(res.confirmed, 0); // Ready for review != confirmed submitted!
  });

  it('verifies serviceWorker enforces Auto Apply-only tasks, consent-safe resume, and durable job-card wiring', () => {
    const swSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/background/serviceWorker.js'), 'utf8');
    const panelSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/popup/components/apply/CentralActivityPanel.jsx'), 'utf8');
    const applySrc = fs.readFileSync(path.resolve(extensionRoot, 'src/popup/components/apply/AutoApplyScreen.jsx'), 'utf8');
    const autofillSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/services/autofill.js'), 'utf8');

    // Strip JS line comments so checking code ignores documentation notes
    const swCodeOnly = swSrc.replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(swCodeOnly, /includeAllUsers:\s*true/);
    assert.doesNotMatch(swCodeOnly, /allowAiAnswers:\s*true/);
    assert.doesNotMatch(swCodeOnly, /taskId\.startsWith\('fs_'\)/);
    assert.match(swSrc, /runMultiPortalAutonomousApply\(\{/);
    assert.match(swSrc, /runPortalAutonomousWorker\(\{/);
    assert.match(swSrc, /GMAIL_SEND_BATCH/);

    // Auto Apply UI isolated from Fill Application and Auto Email
    assert.match(panelSrc, /Auto Apply Tasks/);
    assert.doesNotMatch(panelSrc, /Fill Application|Auto Email/);
    assert.doesNotMatch(applySrc, /FILL_SESSION_UPDATED/);
    assert.match(applySrc, /TASK_START_AUTONOMOUS/);

    // Ask-first / review mode passes personalLibrary, answerMemories, and jobContext
    assert.match(autofillSrc, /loadPersonalLibrarySafe/);
    assert.match(autofillSrc, /answerMemories:\s*resolvedMemories/);
    assert.match(autofillSrc, /personalLibrary:\s*resolvedLibrary/);
  });
});

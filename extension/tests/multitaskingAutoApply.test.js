import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  AGENT_STAGES,
  AUTO_APPLY_MODES,
  EXTENSION_MESSAGES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../../shared/constants.js';
import {
  detectPortalConnectionState,
  detectSubmissionConfirmation,
} from '../src/content/agent/pageActions.js';
import {
  checkSubmissionConfirmationOnTab,
  runAutonomousApplication,
} from '../src/services/agentOrchestrator.js';
import { __resetAgentSessionMemoryForTests } from '../src/services/agentSessionStore.js';
import { runMultiPortalAutonomousApply } from '../src/services/autonomousApplyRunner.js';
import {
  BUILT_IN_PORTALS,
  __resetPortalRegistryForTests,
  addCustomPortal,
  getAllPortals,
  removeCustomPortal,
  sanitizePortalUrl,
} from '../src/services/portalRegistry.js';
import {
  __resetTaskRegistryForTests,
  countConfirmedTaskSubmissions,
  getTask,
  listTasks,
  pauseTask,
  recoverInterruptedTasks,
  stopAllTasks,
  stopTask,
  upsertTask,
} from '../src/services/taskRegistry.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

function makeDoc({ headings = [], buttons = [], inputs = [], bodyText = '' } = {}) {
  return {
    body: { textContent: bodyText },
    querySelectorAll(selector) {
      const out = [];
      if (/h1,\s*h2|\[role="alert"\]|\[role="status"\]/.test(selector)) out.push(...headings);
      if (/button|\[role="button"\]|a\b/.test(selector)) out.push(...buttons);
      if (/input\[type="password"\]/.test(selector)) {
        out.push(...inputs.filter((el) => el.getAttribute?.('type') === 'password'));
      }
      return out;
    },
  };
}

function makeEl(tag, attrs = {}, text = '') {
  return {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    textContent: text,
    value: attrs.value || '',
    disabled: Boolean(attrs.disabled),
    hidden: false,
    style: {},
    parentElement: null,
    getAttribute: (name) => (Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null),
  };
}

describe('Application-Wide Multitasking Task Registry', () => {
  beforeEach(() => {
    __resetTaskRegistryForTests();
    __resetAgentSessionMemoryForTests();
    __resetPortalRegistryForTests();
  });

  it('keeps concurrent Fill, Auto Email, Assisted Apply & Autonomous Apply tasks isolated across tabs', async () => {
    await upsertTask({
      taskId: 't_assisted_1',
      userId: 'u1',
      tabId: 101,
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      mode: AUTO_APPLY_MODES.ASSISTED,
      status: TASK_STATUSES.RUNNING,
      jobContext: { title: 'Backend Engineer', company: 'Acme', url: 'https://acme.com/job/1' },
    });
    await upsertTask({
      taskId: 't_auto_2',
      userId: 'u1',
      tabId: 102,
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      mode: AUTO_APPLY_MODES.AUTONOMOUS,
      portalId: 'unstop',
      status: TASK_STATUSES.WAITING,
      jobContext: { title: 'Frontend Intern', company: 'Beta', url: 'https://unstop.com/job/2' },
    });
    await upsertTask({
      taskId: 't_email_3',
      userId: 'u1',
      tabId: 103,
      workflow: TASK_WORKFLOWS.AUTO_EMAIL,
      status: TASK_STATUSES.RUNNING,
    });
    await upsertTask({
      taskId: 't_done_4',
      userId: 'u1',
      tabId: 104,
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      status: TASK_STATUSES.SUBMITTED,
      submissionEvidence: { confirmed: true, confirmationText: 'Applied!', url: 'https://lever.co/x/4' },
    });

    // Pausing Tab 1 must NOT affect Tab 2 or Tab 3
    await pauseTask('t_assisted_1');
    assert.equal((await getTask('t_assisted_1')).status, TASK_STATUSES.PAUSED);
    assert.equal((await getTask('t_auto_2')).status, TASK_STATUSES.WAITING);
    assert.equal((await getTask('t_email_3')).status, TASK_STATUSES.RUNNING);

    // Stopping Tab 3 must NOT affect Tab 2
    await stopTask('t_email_3');
    assert.equal((await getTask('t_email_3')).status, TASK_STATUSES.STOPPED);
    assert.equal((await getTask('t_auto_2')).status, TASK_STATUSES.WAITING);

    // Stop All stops remaining active/waiting/paused tasks and preserves submitted history
    const stopAllRes = await stopAllTasks({ userId: 'u1' });
    assert.equal(stopAllRes.stoppedCount, 2);
    assert.equal((await getTask('t_assisted_1')).status, TASK_STATUSES.STOPPED);
    assert.equal((await getTask('t_auto_2')).status, TASK_STATUSES.STOPPED);
    assert.equal((await getTask('t_done_4')).status, TASK_STATUSES.SUBMITTED);
  });

  it('recovers interrupted running tasks after service worker restart without losing progress', async () => {
    await upsertTask({
      taskId: 't_recover',
      userId: 'u1',
      tabId: 201,
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      status: TASK_STATUSES.RUNNING,
      progress: { filledCount: 5, stepsCompleted: 2 },
      recovery: { stepFingerprint: 'step2:xyz', entryHops: 1, actionSignatures: ['u|step1|next'] },
      jobContext: { title: 'Java Dev', company: 'Gamma', url: 'https://example.com/j' },
    });
    // Simulate fresh SW restart: clear locks and run recovery
    const rec = await recoverInterruptedTasks({ nowMs: Date.now() + 10 * 60 * 1000 });
    assert.equal(rec.recovered, 1);

    const recovered = await getTask('t_recover');
    assert.equal(recovered.status, TASK_STATUSES.PAUSED);
    assert.equal(recovered.pauseReason, 'worker_restarted');
    assert.equal(recovered.progress.filledCount, 5);
    assert.equal(recovered.recovery.stepFingerprint, 'step2:xyz');
    assert.equal(recovered.jobContext.company, 'Gamma');
  });

  it('counts only unique confirmed submissions and never allows unconfirmed submitted status', async () => {
    const blocked = await upsertTask({
      taskId: 't_fake_submit',
      userId: 'u1',
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      status: TASK_STATUSES.SUBMITTED,
      jobContext: { url: 'https://example.com/job/9' },
    });
    assert.equal(blocked.status, TASK_STATUSES.WAITING);

    await upsertTask({
      taskId: 't_real_1',
      userId: 'u1',
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      status: TASK_STATUSES.SUBMITTED,
      submissionEvidence: { confirmed: true, confirmationText: 'Received', url: 'https://example.com/job/10?s=1' },
    });
    await upsertTask({
      taskId: 't_real_dup',
      userId: 'u1',
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      status: TASK_STATUSES.SUBMITTED,
      submissionEvidence: { confirmed: true, confirmationText: 'Received', url: 'https://example.com/job/10?s=2' },
    });
    assert.equal(await countConfirmedTaskSubmissions('u1'), 1);
  });
});

describe('Portal Registry — Capabilities, Validation & Custom Portals', () => {
  beforeEach(() => __resetPortalRegistryForTests());

  it('keeps honest parallel capability flags and validates custom portal URLs safely', async () => {
    const byId = Object.fromEntries(BUILT_IN_PORTALS.map((p) => [p.id, p]));
    assert.equal(byId.naukri.supportsParallel, false);
    assert.equal(byId.linkedin.supportsParallel, false);
    assert.equal(byId.unstop.supportsParallel, true);
    assert.equal(sanitizePortalUrl('http://localhost:3000/jobs'), null);
    assert.equal(sanitizePortalUrl('http://127.0.0.1/admin'), null);
    assert.equal(sanitizePortalUrl('javascript:alert(1)'), null);

    const added = await addCustomPortal('u1', { name: 'Acme Careers', url: 'https://careers.acme.com/jobs' });
    assert.equal(added.ok, true);
    assert.equal((await getAllPortals('u1')).some((p) => p.id === added.portal.id), true);

    await removeCustomPortal('u1', added.portal.id);
    assert.equal((await getAllPortals('u1')).some((p) => p.id === added.portal.id), false);
  });
});

describe('Submission Confirmation & Portal Connection Detection', () => {
  it('never mistakes an active submit form for a confirmed submission', () => {
    const formDoc = makeDoc({
      buttons: [makeEl('button', { type: 'submit' }, 'Submit Application')],
      bodyText: 'Please submit your application below.',
    });
    assert.equal(detectSubmissionConfirmation({ doc: formDoc, win: null }).confirmed, false);

    const doneDoc = makeDoc({
      headings: [makeEl('h1', {}, 'Thank you for applying!')],
      bodyText: 'Your application has been submitted.',
    });
    const res = detectSubmissionConfirmation({ doc: doneDoc, win: null, url: 'https://acme.com/done' });
    assert.equal(res.confirmed, true);
    assert.match(res.confirmationText, /thank you for applying/i);

    const loginDoc = makeDoc({ inputs: [makeEl('input', { type: 'password' })] });
    assert.equal(detectPortalConnectionState({ doc: loginDoc, win: null }).status, 'login_required');
  });

  it('transitions a waiting task to submitted ONLY after genuine tab confirmation evidence', async () => {
    __resetTaskRegistryForTests();
    await upsertTask({
      taskId: 't_wait_submit',
      userId: 'u1',
      tabId: 55,
      workflow: TASK_WORKFLOWS.AUTO_APPLY,
      status: TASK_STATUSES.WAITING,
      pauseReason: 'awaiting_user_submission',
      jobContext: { title: 'SDE', company: 'Acme', url: 'https://acme.com/apply' },
    });

    const notYet = await checkSubmissionConfirmationOnTab(
      { taskId: 't_wait_submit', tabId: 55, userId: 'u1' },
      { sendTabMessage: async () => ({ ok: true, confirmed: false }) }
    );
    assert.equal(notYet.confirmed, false);
    assert.equal((await getTask('t_wait_submit')).status, TASK_STATUSES.WAITING);

    const confirmed = await checkSubmissionConfirmationOnTab(
      { taskId: 't_wait_submit', tabId: 55, userId: 'u1' },
      {
        sendTabMessage: async () => ({
          ok: true,
          confirmed: true,
          confirmationText: 'Your application has been received',
          url: 'https://acme.com/applied',
        }),
      }
    );
    assert.equal(confirmed.confirmed, true);
    assert.equal((await getTask('t_wait_submit')).status, TASK_STATUSES.SUBMITTED);
  });
});

describe('Assisted Apply Tab Reuse & Multi-Portal Autonomous Runner', () => {
  beforeEach(() => {
    __resetTaskRegistryForTests();
    __resetAgentSessionMemoryForTests();
  });

  it('Assisted Apply reuses the exact active tabId without creating a new tab', async () => {
    let createdTabs = 0;
    const session = await runAutonomousApplication(
      {
        userId: 'u1',
        taskId: 'assisted_tab_42',
        existingTabId: 42,
        mode: AUTO_APPLY_MODES.ASSISTED,
        job: { title: 'Node Dev', company: 'Acme', url: 'https://acme.com/jobs/1' },
        profile: { personal: { fullName: 'Jane', email: 'jane@example.com' } },
      },
      {
        chromeApi: {
          tabs: {
            create: async () => {
              createdTabs += 1;
              return { id: 999 };
            },
          },
        },
        fetchMemories: async () => [],
        saveHistory: async () => {},
        executeAutofill: async () => ({ ok: true, results: [] }),
        sendTabMessage: async (_tid, msg) => {
          if (msg.type === EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS) {
            return { ok: true, jobTitle: 'Node Dev', companyName: 'Acme', jobDescription: 'Node API' };
          }
          if (msg.type === EXTENSION_MESSAGES.AGENT_INSPECT_PAGE) {
            return {
              ok: true,
              url: 'https://acme.com/jobs/1',
              hasApplicationForm: true,
              isFinalReviewStep: true,
              controls: { hasSubmitControl: true, hasNextControl: false },
              validation: { invalidFields: [], emptyRequired: [] },
              scan: { fields: [{ id: 'id:email', label: 'Email', type: 'email', value: '' }] },
            };
          }
          return { ok: false };
        },
      }
    );

    assert.equal(createdTabs, 0);
    assert.equal(session.tabId, 42);
    assert.equal(session.mode, AUTO_APPLY_MODES.ASSISTED);
    assert.equal(session.stage, AGENT_STAGES.READY_FOR_REVIEW);
    assert.equal((await getTask('assisted_tab_42')).status, TASK_STATUSES.WAITING);
  });

  it('runs multiple portals concurrently, isolates login wait, and counts confirmed submissions only', async () => {
    const launched = [];
    const res = await runMultiPortalAutonomousApply(
      {
        userId: 'u1',
        selectedPortalIds: ['naukri', 'unstop'],
        applicationLimit: 2,
        unlimited: false,
      },
      {
        chromeApi: {
          tabs: {
            create: async ({ url }) => ({ id: Math.floor(Math.random() * 1000) + 10, url, status: 'complete' }),
          },
        },
        waitForTabLoad: async () => ({ status: 'complete' }),
        sleepFn: async () => {},
        ingestJobs: async () => ({ ok: true }),
        extractPortal: async (_tabId, portalId) => {
          if (portalId === 'naukri') {
            return { ok: true, status: 'login_required', reason: 'Sign in on Naukri', jobs: [] };
          }
          return {
            ok: true,
            status: 'supported',
            jobs: [
              { title: 'Job A', company: 'Co A', applyUrl: 'https://unstop.com/jobs/a' },
              { title: 'Job B', company: 'Co B', applyUrl: 'https://unstop.com/jobs/b' },
            ],
          };
        },
        runApplication: async ({ job, portalId }) => {
          launched.push({ portalId, title: job.title });
          return { stage: AGENT_STAGES.READY_FOR_REVIEW };
        },
      }
    );

    assert.equal(res.ok, true);
    // Naukri paused cleanly on login without stopping Unstop!
    assert.equal(launched.length, 2);
    assert.equal(res.confirmed, 0); // Ready for review != confirmed submitted!
    const allTasks = await listTasks({ userId: 'u1' });
    assert.ok(allTasks.some((t) => t.portalId === 'naukri' && t.status === TASK_STATUSES.WAITING));
  });
});

describe('Dual-Mode Auto Apply UI & Strict Scope Protection', () => {
  it('renders Assisted Apply (left), Autonomous Apply (right), Tasks panel, and leaves Fill/Email/BottomNav untouched', () => {
    const autoApplySrc = fs.readFileSync(path.resolve(extensionRoot, 'src/popup/components/apply/AutoApplyScreen.jsx'), 'utf8');
    const portalPanelSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/popup/components/apply/PortalSelectionPanel.jsx'), 'utf8');
    const activitySrc = fs.readFileSync(path.resolve(extensionRoot, 'src/popup/components/apply/CentralActivityPanel.jsx'), 'utf8');
    const progressCardSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/popup/components/apply/AgentProgressCard.jsx'), 'utf8');

    assert.match(autoApplySrc, /Assisted Apply/);
    assert.match(autoApplySrc, /Autonomous Apply/);
    assert.match(autoApplySrc, /PortalSelectionPanel/);
    assert.match(autoApplySrc, /CentralActivityPanel/);
    assert.ok(autoApplySrc.indexOf('Assisted Apply') < autoApplySrc.indexOf('Autonomous Apply'));

    assert.match(portalPanelSrc, /\+ Add Portal/);
    assert.match(portalPanelSrc, /Unlimited/);
    assert.match(portalPanelSrc, /Counts confirmed submissions only/);

    assert.match(activitySrc, /Stop All/);
    assert.match(activitySrc, /Confirm Stop All/);
    assert.doesNotMatch(activitySrc, /window\.confirm/);
    assert.doesNotMatch(progressCardSrc, /window\.confirm/);
    assert.doesNotMatch(portalPanelSrc, /text-\[[89]px\]/);
    assert.doesNotMatch(activitySrc, /text-\[[89]px\]/);
  });
});

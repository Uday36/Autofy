import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  AGENT_STAGES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../../shared/constants.js';
import {
  findActiveAutoApplyTaskForTab,
  mapTaskToSession,
} from '../src/popup/components/apply/mapTaskToSession.js';

const extRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('Auto Apply tab-panel binding & shared view-model helper', () => {
  it('matches active Auto Apply tasks by direct tabId or childTabIds and ignores other workflows/tabs/terminal tasks', () => {
    const tasks = [
      {
        taskId: 't_fill',
        workflow: TASK_WORKFLOWS.FILL_APPLICATION,
        status: TASK_STATUSES.RUNNING,
        tabId: 10,
      },
      {
        taskId: 't_email',
        workflow: TASK_WORKFLOWS.AUTO_EMAIL,
        status: TASK_STATUSES.RUNNING,
        tabId: 11,
      },
      {
        taskId: 't_stopped',
        workflow: TASK_WORKFLOWS.AUTO_APPLY,
        status: TASK_STATUSES.STOPPED,
        tabId: 12,
      },
      {
        taskId: 't_aa_live',
        workflow: TASK_WORKFLOWS.AUTO_APPLY,
        status: TASK_STATUSES.RUNNING,
        stage: AGENT_STAGES.FILLING_DETAILS,
        tabId: 20,
        recovery: { childTabIds: [21] },
        jobContext: { title: 'Backend Engineer', company: 'Acme Corp' },
        progress: { stepsCompleted: 2, filledCount: 7 },
        manualItems: ['Attach cover letter manually'],
      },
    ];

    assert.equal(findActiveAutoApplyTaskForTab(tasks, 10), null);
    assert.equal(findActiveAutoApplyTaskForTab(tasks, 11), null);
    assert.equal(findActiveAutoApplyTaskForTab(tasks, 12), null);
    assert.equal(findActiveAutoApplyTaskForTab(tasks, 999), null);
    assert.equal(findActiveAutoApplyTaskForTab(tasks, 20)?.taskId, 't_aa_live');
    assert.equal(findActiveAutoApplyTaskForTab(tasks, 21)?.taskId, 't_aa_live');

    const session = mapTaskToSession(tasks[3]);
    assert.equal(session.taskId, 't_aa_live');
    assert.equal(session.stage, AGENT_STAGES.FILLING_DETAILS);
    assert.equal(session.job.title, 'Backend Engineer');
    assert.equal(session.stepCount, 2);
    assert.equal(session.filledTotal, 7);
    assert.deepEqual(session.manualItems, ['Attach cover letter manually']);
    assert.equal(session._fromTaskRegistry, true);
  });

  it('wires AgentProgressCard cleanly with concise status copy and Remove control', () => {
    const src = fs.readFileSync(
      path.join(extRoot, 'src/popup/components/apply/AgentProgressCard.jsx'),
      'utf8'
    );
    assert.doesNotMatch(src, /Monitoring page changes/);
    assert.doesNotMatch(src, /Attempt \$\{ctaRetry/);
    assert.match(src, /Looking for form/);
    assert.match(src, /onRemove/);
    assert.match(src, /Pause/);
    assert.match(src, /Resume/);
    assert.match(src, /Stop/);
  });
});

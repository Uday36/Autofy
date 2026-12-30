import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.ACCESS_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');
process.env.REFRESH_TOKEN_SECRET = crypto.randomBytes(48).toString('base64url');

const { TASK_STATUSES, TASK_WORKFLOWS } = await import('../../shared/constants.js');
const { createApp } = await import('../src/app.js');
const {
  countConfirmedSubmissions,
  getAutomationTask,
  listAutomationTasks,
  stopAllAutomationTasks,
  upsertAutomationTask,
} = await import('../src/services/agentTaskService.js');
const { taskStatusPatchSchema, upsertTaskSchema } = await import('../src/validators/agentTaskValidators.js');

function createInMemoryTaskModel() {
  const rows = [];
  const makeQuery = (result) => ({
    select() { return this; },
    sort() { return this; },
    limit(n) {
      return makeQuery(Array.isArray(result) ? result.slice(0, n) : result);
    },
    lean: async () => result,
    then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); },
  });

  const matches = (row, filter = {}) => {
    for (const [k, v] of Object.entries(filter)) {
      if (k === 'status' && v && typeof v === 'object' && Array.isArray(v.$in)) {
        if (!v.$in.includes(row.status)) return false;
      } else if (k === 'submissionEvidence.confirmed') {
        if (Boolean(row.submissionEvidence?.confirmed) !== Boolean(v)) return false;
      } else if (String(row[k] ?? '') !== String(v ?? '')) {
        return false;
      }
    }
    return true;
  };

  const applyDottedSet = (target, setObj = {}) => {
    for (const [pathKey, val] of Object.entries(setObj)) {
      const parts = pathKey.split('.');
      let cur = target;
      for (let i = 0; i < parts.length - 1; i += 1) {
        if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
        cur = cur[parts[i]];
      }
      cur[parts[parts.length - 1]] = val;
    }
  };

  return {
    rows,
    findOne: (filter) => makeQuery(rows.find((r) => matches(r, filter)) || null),
    find: (filter) => makeQuery(rows.filter((r) => matches(r, filter))),
    findOneAndUpdate: (filter, update, opts = {}) => {
      let existing = rows.find((r) => matches(r, filter));
      if (!existing && opts.upsert) {
        existing = {
          _id: new mongoose.Types.ObjectId(),
          ...(update.$setOnInsert || {}),
          progress: {},
          jobContext: {},
          recovery: {},
          submissionEvidence: { confirmed: false },
          createdAt: new Date(),
        };
        rows.push(existing);
      }
      if (!existing) return makeQuery(null);
      applyDottedSet(existing, update.$set);
      existing.updatedAt = new Date();
      return makeQuery(existing);
    },
    updateMany: async (filter, update) => {
      let modifiedCount = 0;
      for (const row of rows) {
        if (matches(row, filter)) {
          applyDottedSet(row, update.$set);
          row.updatedAt = new Date();
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    },
    deleteMany: async (filter) => {
      const before = rows.length;
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        if (matches(rows[i], filter)) rows.splice(i, 1);
      }
      return { deletedCount: before - rows.length };
    },
  };
}

describe('AutomationTask Service — Submission Integrity, Isolation & Stop All', () => {
  it('validates payloads strictly and refuses submitted status without confirmation evidence', async () => {
    const bad = upsertTaskSchema.safeParse({ taskId: 'bad id!', extraField: 123 });
    assert.equal(bad.success, false);

    const patchBad = taskStatusPatchSchema.safeParse({ status: 'not_a_status' });
    assert.equal(patchBad.success, false);

    const TaskModel = createInMemoryTaskModel();
    const actionWrites = [];
    const ActionModel = {
      findOneAndUpdate: async (filter, update) => {
        actionWrites.push({ filter, update });
        return {};
      },
    };

    const unconfirmed = await upsertAutomationTask(
      {
        userId: 'userA',
        payload: {
          taskId: 'task_1',
          workflow: TASK_WORKFLOWS.AUTO_APPLY,
          status: TASK_STATUSES.SUBMITTED,
          jobContext: { url: 'https://boards.greenhouse.io/acme/jobs/1', title: 'SDE' },
        },
      },
      { TaskModel, ActionModel }
    );
    assert.equal(unconfirmed.status, TASK_STATUSES.WAITING);
    assert.equal(unconfirmed.submissionEvidence.confirmed, false);
    assert.equal(actionWrites.length, 0);

    const confirmed = await upsertAutomationTask(
      {
        userId: 'userA',
        payload: {
          taskId: 'task_1',
          workflow: TASK_WORKFLOWS.AUTO_APPLY,
          status: TASK_STATUSES.SUBMITTED,
          jobContext: { url: 'https://boards.greenhouse.io/acme/jobs/1', title: 'SDE', company: 'Acme' },
          submissionEvidence: {
            confirmed: true,
            confirmationText: 'Thank you for applying!',
            url: 'https://boards.greenhouse.io/acme/jobs/1/confirmation',
          },
        },
      },
      { TaskModel, ActionModel }
    );
    assert.equal(confirmed.status, TASK_STATUSES.SUBMITTED);
    assert.equal(confirmed.submissionEvidence.confirmed, true);
    assert.equal(actionWrites.length, 1);
    assert.equal(actionWrites[0].filter.action, 'applied');
  });

  it('deduplicates confirmed submissions, isolates users, and preserves history on Stop All', async () => {
    const TaskModel = createInMemoryTaskModel();
    const ActionModel = { findOneAndUpdate: async () => ({}) };

    await upsertAutomationTask(
      {
        userId: 'userA',
        payload: {
          taskId: 't_run',
          status: TASK_STATUSES.RUNNING,
          jobContext: { url: 'https://jobs.lever.co/acme/1', title: 'Backend' },
        },
      },
      { TaskModel, ActionModel }
    );
    await upsertAutomationTask(
      {
        userId: 'userA',
        payload: {
          taskId: 't_done_1',
          status: TASK_STATUSES.SUBMITTED,
          submissionEvidence: { confirmed: true, url: 'https://jobs.lever.co/acme/2?ref=a' },
          jobContext: { url: 'https://jobs.lever.co/acme/2?ref=a' },
        },
      },
      { TaskModel, ActionModel }
    );
    await upsertAutomationTask(
      {
        userId: 'userA',
        payload: {
          taskId: 't_done_dup',
          status: TASK_STATUSES.SUBMITTED,
          submissionEvidence: { confirmed: true, url: 'https://jobs.lever.co/acme/2?ref=b' },
          jobContext: { url: 'https://jobs.lever.co/acme/2?ref=b' },
        },
      },
      { TaskModel, ActionModel }
    );
    await upsertAutomationTask(
      {
        userId: 'userB',
        payload: {
          taskId: 't_b_run',
          status: TASK_STATUSES.RUNNING,
          jobContext: { url: 'https://jobs.lever.co/acme/3' },
        },
      },
      { TaskModel, ActionModel }
    );

    const confirmedCount = await countConfirmedSubmissions({ userId: 'userA' }, { TaskModel });
    assert.equal(confirmedCount, 1);

    await assert.rejects(
      () => getAutomationTask({ userId: 'userB', taskId: 't_run' }, { TaskModel }),
      /Task not found/
    );

    const stopRes = await stopAllAutomationTasks({ userId: 'userA' }, { TaskModel });
    assert.equal(stopRes.stoppedCount, 1);

    const listA = await listAutomationTasks({ userId: 'userA' }, { TaskModel });
    assert.equal(listA.items.length, 3);
    const byIdA = Object.fromEntries(listA.items.map((t) => [t.taskId, t]));
    assert.equal(byIdA.t_run.status, TASK_STATUSES.STOPPED);
    assert.equal(byIdA.t_done_1.status, TASK_STATUSES.SUBMITTED);

    // User B untouched
    const taskB = await getAutomationTask({ userId: 'userB', taskId: 't_b_run' }, { TaskModel });
    assert.equal(taskB.status, TASK_STATUSES.RUNNING);
  });
});

describe('AutomationTask HTTP Routes — Authentication Guards', () => {
  it('returns 401 on every /api/agent/tasks endpoint without authentication', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;
    try {
      const checks = [
        ['GET', '/api/agent/tasks'],
        ['POST', '/api/agent/tasks'],
        ['POST', '/api/agent/tasks/stop-all'],
        ['GET', '/api/agent/tasks/task_123'],
        ['PATCH', '/api/agent/tasks/task_123'],
      ];
      for (const [method, route] of checks) {
        const res = await fetch(`${base}${route}`, {
          method,
          headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' },
          body: method === 'GET' ? undefined : JSON.stringify({}),
        });
        assert.equal(res.status, 401, `${method} ${route} should require auth`);
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});

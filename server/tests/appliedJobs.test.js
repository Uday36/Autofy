import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { APPLIED_JOBS_TTL_DAYS, APPLIED_JOBS_TTL_MS } from '../../shared/constants.js';
import { AppliedJob } from '../src/models/AppliedJob.js';
import {
  listAppliedJobs,
  recordConfirmedAppliedJob,
} from '../src/services/agentTaskService.js';

describe('AppliedJob model & 3-day MongoDB TTL retention', () => {
  it('defines a 3-day TTL index on expiresAt and unique per-user jobKey index', () => {
    const indexes = AppliedJob.schema.indexes();
    const ttlIdx = indexes.find(([fields, opts]) => fields.expiresAt === 1 && opts?.expireAfterSeconds === 0);
    const uniqIdx = indexes.find(([fields, opts]) => fields.userId === 1 && fields.jobKey === 1 && opts?.unique === true);
    assert.ok(ttlIdx, 'Expected MongoDB TTL index { expiresAt: 1 }, { expireAfterSeconds: 0 }');
    assert.ok(uniqIdx, 'Expected unique index { userId: 1, jobKey: 1 }');
    assert.equal(APPLIED_JOBS_TTL_DAYS, 3);
  });

  it('rejects unconfirmed submissions, sets expiresAt = appliedAt + 3 days, and hides expired records on read', async () => {
    const docs = [];
    const mockModel = {
      findOneAndUpdate: (query, update) => {
        const idx = docs.findIndex((d) => String(d.userId) === String(query.userId) && d.jobKey === query.jobKey);
        const merged = {
          _id: idx >= 0 ? docs[idx]._id : `id_${docs.length + 1}`,
          ...update.$setOnInsert,
          ...update.$set,
        };
        if (idx >= 0) docs[idx] = merged;
        else docs.push(merged);
        return { lean: async () => merged };
      },
      find: (filter) => ({
        sort: () => ({
          limit: () => ({
            lean: async () =>
              docs.filter(
                (d) =>
                  String(d.userId) === String(filter.userId) &&
                  d.status === filter.status &&
                  d.expiresAt > filter.expiresAt.$gt
              ),
          }),
        }),
      }),
      countDocuments: async (filter) =>
        docs.filter(
          (d) =>
            String(d.userId) === String(filter.userId) &&
            d.status === filter.status &&
            d.expiresAt > filter.expiresAt.$gt
        ).length,
    };

    await assert.rejects(
      () =>
        recordConfirmedAppliedJob(
          { userId: 'u1', payload: { jobUrl: 'https://acme.com/j1', confirmed: false } },
          { AppliedJobModel: mockModel }
        ),
      /Only confirmed submissions/
    );

    const now = new Date('2026-12-31T12:00:00Z');
    const saved = await recordConfirmedAppliedJob(
      {
        userId: 'u1',
        payload: {
          jobKey: 'url:acme.com/jobs/1',
          jobTitle: 'Backend Engineer',
          companyName: 'Acme',
          portal: 'Greenhouse',
          jobUrl: 'https://acme.com/jobs/1',
          confirmationText: 'Thank you for applying!',
          confirmed: true,
          appliedAt: now.toISOString(),
        },
      },
      { AppliedJobModel: mockModel }
    );
    assert.equal(Date.parse(saved.expiresAt) - Date.parse(saved.appliedAt), APPLIED_JOBS_TTL_MS);

    // Expired record for same user + active record for another user
    const freshList = await listAppliedJobs({ userId: 'u1' }, { AppliedJobModel: mockModel, now });
    assert.equal(freshList.total, 1);
    assert.equal(freshList.ttlDays, 3);

    const otherUser = await listAppliedJobs({ userId: 'u2' }, { AppliedJobModel: mockModel, now });
    assert.equal(otherUser.total, 0);

    const afterExpiry = await listAppliedJobs(
      { userId: 'u1' },
      { AppliedJobModel: mockModel, now: new Date(now.getTime() + APPLIED_JOBS_TTL_MS + 1000) }
    );
    assert.equal(afterExpiry.total, 0);
  });
});

import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { discoverJobsForUser } from '../src/services/jobDiscoveryService.js';

function withConnectedDb(fn) {
  return async () => {
    const prev = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      await fn();
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', { value: prev, configurable: true });
    }
  };
}

describe('Auto Apply live job discovery service', () => {
  it(
    'ranks real job board listings against user profile/resume, deduplicates, isolates source errors, and never fabricates jobs',
    withConnectedDb(async () => {
      const result = await discoverJobsForUser(
        { userId: '507f1f77bcf86cd799439011', limit: 10 },
        {
          ProfileModel: {
            findOne: () => ({
              lean: async () => ({
                skills: { programming: ['JavaScript'], frameworks: ['React', 'Node.js'], databases: ['MongoDB'] },
                experience: [{ jobTitle: 'Full Stack Developer' }],
              }),
            }),
          },
          ResumeModel: { findOne: () => ({ lean: async () => null }) },
          fetchImpl: async (url) => {
            if (url.includes('remotive.com')) {
              return {
                ok: true,
                json: async () => ({
                  'job-count': 1842,
                  jobs: [
                    {
                      id: 1,
                      title: 'React & Node.js Engineer',
                      company_name: 'Acme',
                      candidate_required_location: 'Remote',
                      url: 'https://remotive.com/remote-jobs/1',
                      tags: ['React', 'Node.js', 'MongoDB'],
                      description: '<p>Build full stack JavaScript apps.</p>',
                      publication_date: '2026-12-20T00:00:00Z',
                    },
                    {
                      id: 2,
                      title: 'Bad URL Job',
                      company_name: 'Unsafe',
                      url: 'javascript:alert(1)',
                      description: 'Should be rejected.',
                    },
                  ],
                }),
              };
            }
            if (url.includes('arbeitnow.com')) {
              return {
                ok: true,
                json: async () => ({
                  data: [
                    {
                      slug: 'dup-acme',
                      title: 'React & Node.js Engineer',
                      company_name: 'Acme',
                      location: 'Remote',
                      remote: true,
                      url: 'https://arbeitnow.com/jobs/dup',
                      tags: ['React'],
                      description: '<p>Duplicate company+title.</p>',
                    },
                    {
                      slug: 'accounting-role',
                      title: 'Tax Accountant',
                      company_name: 'LedgerCo',
                      location: 'Berlin',
                      remote: false,
                      url: 'https://arbeitnow.com/jobs/tax',
                      tags: ['Excel'],
                      description: '<p>Quarterly filings.</p>',
                    },
                  ],
                }),
              };
            }
            // Simulate The Muse being offline -> graceful isolation, zero fake fallback
            throw new Error('Network timeout');
          },
        }
      );

      assert.equal(result.sources.length, 3);
      assert.equal(result.sources.find((s) => s.id === 'remotive').ok, true);
      assert.equal(result.sources.find((s) => s.id === 'arbeitnow').ok, true);
      assert.equal(result.sources.find((s) => s.id === 'themuse').ok, false);
      assert.equal(result.jobs.length, 2, 'Should deduplicate Acme and drop javascript: URL');
      assert.equal(result.totalAvailable, 1844, 'Should sum real upstream counts without hardcoding');
      assert.equal(result.jobs[0].closesAt, null, 'Should never fabricate closing dates');
      assert.equal(result.jobs[0].company, 'Acme');
      assert.ok(result.jobs[0].matchScore > result.jobs[1].matchScore);
      assert.ok(result.jobs[0].matchedSkills.includes('React'));
      assert.equal(result.jobs[0].descriptionExcerpt.includes('<p>'), false);
    })
  );

  it(
    'returns an empty array (never fake jobs) when all upstream APIs fail',
    withConnectedDb(async () => {
      const result = await discoverJobsForUser(
        { userId: '507f1f77bcf86cd799439011' },
        {
          ProfileModel: { findOne: () => ({ lean: async () => null }) },
          ResumeModel: { findOne: () => ({ lean: async () => null }) },
          fetchImpl: async () => {
            throw new Error('Offline');
          },
        }
      );
      assert.deepEqual(result.jobs, []);
      assert.equal(result.totalFound, 0);
      assert.equal(result.sources.every((s) => s.ok === false), true);
    })
  );

  it(
    'returns clean Non-JSON error when an upstream job API serves HTML (e.g. WAF block)',
    withConnectedDb(async () => {
      const result = await discoverJobsForUser(
        { userId: '507f1f77bcf86cd799439011' },
        {
          ProfileModel: { findOne: () => ({ lean: async () => null }) },
          ResumeModel: { findOne: () => ({ lean: async () => null }) },
          fetchImpl: async () => ({
            ok: true,
            status: 200,
            headers: { get: (k) => (k.toLowerCase() === 'content-type' ? 'text/html; charset=UTF-8' : null) },
            json: async () => {
              throw new Error('Should not parse HTML');
            },
          }),
        }
      );
      assert.deepEqual(result.jobs, []);
      assert.equal(result.sources.every((s) => s.error === 'Non-JSON response'), true);
    })
  );

  it('protects /api/jobs/discover with 401 authentication', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const res = await fetch(`${base}/api/jobs/discover`);
      assert.equal(res.status, 401);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});

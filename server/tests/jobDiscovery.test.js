import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import {
  checkSingleJobAvailability,
  ingestBrowserDiscoveredJobs,
} from '../src/services/jobCatalogService.js';
import { discoverJobsForUser } from '../src/services/jobDiscoveryService.js';
import { SOURCE_REGISTRY } from '../src/services/jobSources/index.js';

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

describe('Upgraded Job Discovery Engine — multi-source, dedupe, expiry, matching & honesty', () => {
  it(
    'deduplicates across portals preferring official ATS links, excludes expired deadlines, penalizes senior roles for freshers, and returns real category counts',
    withConnectedDb(async () => {
      const futureDeadline = new Date(Date.now() + 2 * 86400000).toISOString();
      const pastDeadline = new Date(Date.now() - 2 * 86400000).toISOString();
      const recentPosted = new Date(Date.now() - 12 * 3600000).toISOString();

      const fakeAdapters = [
        {
          id: 'remotive',
          name: 'Remotive',
          isOfficialAts: false,
          fetch: async () => ({
            totalAvailable: 1200,
            jobs: [
              {
                externalId: 'r1',
                id: 'remotive:r1',
                dedupeKey: 'acme::react developer',
                title: 'React Developer',
                company: 'Acme',
                location: 'Remote',
                workMode: 'remote',
                jobType: 'full-time',
                experienceLevel: 'entry',
                postedAt: recentPosted,
                closesAt: futureDeadline,
                applyUrl: 'https://remotive.com/jobs/r1',
                sourceId: 'remotive',
                sourceName: 'Remotive',
                isOfficialAts: false,
                skills: ['React', 'Node.js'],
                descriptionExcerpt: 'Build React apps.',
              },
              {
                externalId: 'r2',
                id: 'remotive:r2',
                dedupeKey: 'oldco::expired role',
                title: 'Expired Role',
                company: 'OldCo',
                location: 'Remote',
                workMode: 'remote',
                jobType: 'full-time',
                experienceLevel: 'entry',
                postedAt: recentPosted,
                closesAt: pastDeadline,
                applyUrl: 'https://remotive.com/jobs/r2',
                sourceId: 'remotive',
                sourceName: 'Remotive',
                isOfficialAts: false,
                skills: ['React'],
              },
            ],
          }),
        },
        {
          id: 'greenhouse',
          name: 'Greenhouse ATS',
          isOfficialAts: true,
          fetch: async () => ({
            totalAvailable: 25,
            jobs: [
              {
                externalId: 'gh1',
                id: 'greenhouse:gh1',
                dedupeKey: 'acme::react developer',
                title: 'React Developer',
                company: 'Acme',
                location: 'Remote',
                workMode: 'remote',
                jobType: 'full-time',
                experienceLevel: 'entry',
                postedAt: recentPosted,
                closesAt: futureDeadline,
                applyUrl: 'https://boards.greenhouse.io/acme/jobs/1',
                sourceId: 'greenhouse',
                sourceName: 'Greenhouse ATS',
                isOfficialAts: true,
                skills: ['React', 'Node.js'],
              },
              {
                externalId: 'gh2',
                id: 'greenhouse:gh2',
                dedupeKey: 'acme::staff react architect',
                title: 'Staff React Architect',
                company: 'Acme',
                location: 'Hybrid',
                workMode: 'hybrid',
                jobType: 'full-time',
                experienceLevel: 'senior',
                postedAt: recentPosted,
                closesAt: null,
                applyUrl: 'https://boards.greenhouse.io/acme/jobs/2',
                sourceId: 'greenhouse',
                sourceName: 'Greenhouse ATS',
                isOfficialAts: true,
                skills: ['React', 'Node.js'],
              },
            ],
          }),
        },
      ];

      const result = await discoverJobsForUser(
        { userId: '507f1f77bcf86cd799439011', tab: 'for_you', limit: 20 },
        {
          ProfileModel: {
            findOne: () => ({
              lean: async () => ({
                skills: { frameworks: ['React', 'Node.js'] },
                experience: [],
                internships: [{ jobTitle: 'Frontend Intern' }],
              }),
            }),
          },
          ResumeModel: { findOne: () => ({ lean: async () => null }) },
          JobModel: { countDocuments: async () => 0 },
          adapters: fakeAdapters,
          preferLiveOnly: true,
        }
      );

      assert.equal(result.jobs.length, 2, 'Should dedupe Acme React Dev and drop expired OldCo role');
      assert.equal(
        result.jobs[0].url,
        'https://boards.greenhouse.io/acme/jobs/1',
        'Should prefer direct official ATS link over aggregator'
      );
      assert.ok(
        result.jobs[0].matchScore > result.jobs[1].matchScore,
        'Senior role must not outrank entry-level fit for an early-career candidate'
      );
      assert.ok(result.jobs[1].matchScore <= 28, 'Senior role must be capped for early-career profiles');
      assert.equal(result.categoryCounts.closingSoon, 1);
      assert.equal(result.totalAvailable, 2, 'Should report actual unique active count, not inflated upstream sums');

      const closingTab = await discoverJobsForUser(
        { userId: '507f1f77bcf86cd799439011', tab: 'closing_soon' },
        {
          ProfileModel: { findOne: () => ({ lean: async () => null }) },
          ResumeModel: { findOne: () => ({ lean: async () => null }) },
          adapters: fakeAdapters,
          preferLiveOnly: true,
        }
      );
      assert.equal(closingTab.jobs.length, 1);
      assert.equal(closingTab.jobs[0].company, 'Acme');

      // Filter by workMode=hybrid returns only the hybrid role.
      const hybridOnly = await discoverJobsForUser(
        { userId: '507f1f77bcf86cd799439011', workMode: 'hybrid' },
        {
          ProfileModel: { findOne: () => ({ lean: async () => null }) },
          ResumeModel: { findOne: () => ({ lean: async () => null }) },
          adapters: fakeAdapters,
          preferLiveOnly: true,
        }
      );
      assert.equal(hybridOnly.jobs.length, 1);
      assert.equal(hybridOnly.jobs[0].workMode, 'hybrid');
    })
  );

  it('conservatively checks job URL availability without falsely closing 403/CAPTCHA/timeouts', async () => {
    const gone = await checkSingleJobAvailability('https://example.com/job/404', {
      fetchImpl: async () => ({ ok: false, status: 404, headers: { get: () => 'text/html' } }),
    });
    assert.equal(gone.status, 'closed');

    const closedHtml = await checkSingleJobAvailability('https://example.com/job/closed', {
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        headers: { get: () => 'text/html' },
        text: async () => '<html><body>This job is no longer accepting applications.</body></html>',
      }),
    });
    assert.equal(closedHtml.status, 'closed');

    const gated = await checkSingleJobAvailability('https://example.com/job/gated', {
      fetchImpl: async () => ({ ok: false, status: 403, headers: { get: () => 'text/html' } }),
    });
    assert.equal(gated.status, 'needs_recheck');

    const captcha = await checkSingleJobAvailability('https://example.com/job/captcha', {
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        headers: { get: () => 'text/html' },
        text: async () => '<html>Verify you are human</html>',
      }),
    });
    assert.equal(captcha.status, 'needs_recheck');
  });

  it('keeps SOURCE_REGISTRY honest about integrated vs unsupported portals', () => {
    const byId = Object.fromEntries(SOURCE_REGISTRY.map((s) => [s.id, s]));
    assert.equal(byId.amazon.status, 'integrated');
    assert.equal(byId.ibm.status, 'integrated');
    assert.equal(byId.oracle.status, 'integrated');
    assert.equal(byId.workday.status, 'integrated');
    assert.equal(byId.greenhouse.status, 'integrated');
    assert.equal(byId.ashby.status, 'integrated');
    assert.equal(byId.lever.status, 'integrated');
    assert.equal(byId.smartrecruiters.status, 'integrated');
    assert.equal(byId.himalayas.status, 'integrated');
    assert.equal(byId.remoteok.status, 'integrated');
    assert.equal(byId.workingnomads.status, 'integrated');
    assert.equal(byId.weworkremotely.status, 'integrated');
    assert.equal(byId.remotive.status, 'integrated');
    assert.equal(byId.arbeitnow.status, 'integrated');
    assert.equal(byId.jobicy.status, 'integrated');
    assert.equal(byId.adzuna_india.status, 'requires_credentials');
    assert.equal(byId.microsoft.status, 'temporarily_unavailable');
    assert.equal(byId.workday_rate_limited.status, 'temporarily_unavailable');
    assert.equal(byId.themuse.status, 'temporarily_unavailable');
    assert.equal(byId.naukri.status, 'partner_required');
    assert.equal(byId.linkedin.status, 'partner_required');
    assert.equal(byId.unstop.status, 'blocked');
    assert.equal(byId.fiverr.status, 'unsupported');
  });

  it('ingests valid browser-discovered jobs via allowlist, rejects expired deadlines/unknown portals, and protects endpoint with 401', withConnectedDb(async () => {
    const bulkOps = [];
    const res = await ingestBrowserDiscoveredJobs(
      [
        {
          sourceId: 'internshala',
          title: 'React Intern',
          company: 'Acme India',
          location: 'Indore',
          applyUrl: 'https://internshala.com/internship/1',
        },
        {
          sourceId: 'evil_portal',
          title: 'Rejected',
          company: 'Bad',
          applyUrl: 'https://evil.example/1',
        },
        {
          sourceId: 'unstop',
          title: 'Expired Role',
          company: 'OldCo',
          applyUrl: 'https://unstop.com/jobs/1',
          closesAt: new Date(Date.now() - 86400000).toISOString(),
        },
      ],
      {
        JobModel: {
          bulkWrite: async (ops) => {
            bulkOps.push(...ops);
            return { upsertedCount: ops.length, modifiedCount: 0 };
          },
        },
      }
    );

    assert.equal(res.ok, true);
    assert.equal(res.saved, 1);
    assert.equal(bulkOps.length, 1);
    assert.equal(bulkOps[0].updateOne.update.$set.sourceName, 'Internshala');
  }));

  it('protects all /api/jobs endpoints with 401 authentication', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      for (const [method, endpoint] of [
        ['GET', '/api/jobs/discover'],
        ['GET', '/api/jobs/sources'],
        ['POST', '/api/jobs/refresh'],
        ['POST', '/api/jobs/check-availability'],
        ['POST', '/api/jobs/browser-ingest'],
      ]) {
        const res = await fetch(`${base}${endpoint}`, { method });
        assert.equal(res.status, 401, `${method} ${endpoint} must require auth`);
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});

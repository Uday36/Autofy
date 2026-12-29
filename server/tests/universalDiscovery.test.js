import assert from 'node:assert/strict';
import http from 'node:http';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import {
  DEFAULT_SOURCE_SEEDS,
  getRegistryObservability,
  updateSourceHealth,
} from '../src/services/discovery/sourceRegistryService.js';
import {
  detectAtsFromText,
  discoverAndRegisterCompany,
  isSafePublicUrl,
} from '../src/services/discovery/careerDiscoveryService.js';
import {
  computeCanonicalUrl,
  computeDescriptionHash,
  extractStructuredSkills,
  normalizeCompanyId,
  normalizeDiscoveredJob,
  parseExperienceRange,
  parseLocationInfo,
} from '../src/services/discovery/jobNormalizer.js';
import {
  areJobsDuplicates,
  deduplicateJobBatch,
  mergeDuplicateJobRecords,
} from '../src/services/discovery/jobDeduplicator.js';
import {
  classifyFreshnessOutcome,
  isJobFreshnessOverdue,
} from '../src/services/discovery/freshnessService.js';
import {
  computeJobVersion,
  computeProfileVersion,
  evaluateSemanticSkillOverlap,
  matchJobsHybrid,
} from '../src/services/discovery/hybridMatcherService.js';
import {
  claimNextTask,
  computeRetryBackoffMs,
  enqueueDueSourceTasks,
  recoverStaleTasks,
  runDiscoveryWorkerTick,
} from '../src/services/discovery/discoveryScheduler.js';
import { workableSource } from '../src/services/jobSources/workableSource.js';
import { icimsSource } from '../src/services/jobSources/icimsSource.js';
import { getSourceAdapterById, SOURCE_ADAPTERS } from '../src/services/jobSources/index.js';

function withConnectedMongoose(fn) {
  const prevState = mongoose.connection.readyState;
  Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: prevState,
        configurable: true,
      });
    });
}

describe('Universal Job Discovery Engine — Source Registry & Connectors', () => {
  it('seeds all required sources with honest statuses and no fake active platforms', () => {
    const byId = new Map(DEFAULT_SOURCE_SEEDS.map((s) => [s.sourceId, s]));
    assert.ok(byId.size >= 30);

    // Active public APIs / ATS connectors
    for (const id of ['greenhouse', 'lever', 'ashby', 'smartrecruiters', 'workday', 'remotive', 'arbeitnow', 'jobicy', 'himalayas', 'remoteok', 'workingnomads', 'weworkremotely', 'amazon', 'ibm', 'oracle']) {
      assert.equal(byId.get(id)?.status, 'ACTIVE', `Expected ${id} to be ACTIVE`);
    }

    // Credential-gated or awaiting company registry
    assert.equal(byId.get('adzuna_india')?.status, 'NEEDS_CONFIGURATION');
    assert.equal(byId.get('workable')?.status, 'NEEDS_CONFIGURATION');
    assert.equal(byId.get('icims')?.status, 'NEEDS_CONFIGURATION');

    // Restricted / browser-discovery-only portals must never claim ACTIVE server scraping
    for (const id of ['linkedin', 'naukri', 'indeed', 'unstop', 'apna', 'internshala', 'foundit', 'wellfound', 'glassdoor', 'fiverr']) {
      assert.equal(byId.get(id)?.status, 'RESTRICTED', `Expected ${id} to be RESTRICTED`);
    }

    assert.equal(getSourceAdapterById('workable'), workableSource);
    assert.equal(getSourceAdapterById('icims'), icimsSource);
    assert.ok(SOURCE_ADAPTERS.length >= 19);
  });

  it('classifies updateSourceHealth failures honestly (429, 403, credentials, generic)', async () => {
    const updates = [];
    const fakeModel = {
      updateOne: async (filter, update) => {
        updates.push({ filter, update });
      },
    };
    await withConnectedMongoose(async () => {
      const r1 = await updateSourceHealth('workday', { ok: false, error: 'HTTP 429 rate limit' }, { JobSourceModel: fakeModel });
      assert.equal(r1.status, 'PAUSED');
      const r2 = await updateSourceHealth('unstop', { ok: false, error: 'HTTP 403 WAF blocked' }, { JobSourceModel: fakeModel });
      assert.equal(r2.status, 'RESTRICTED');
      const r3 = await updateSourceHealth('adzuna_india', { ok: false, error: 'Missing API key credentials' }, { JobSourceModel: fakeModel });
      assert.equal(r3.status, 'NEEDS_CONFIGURATION');
      const r4 = await updateSourceHealth('remotive', { ok: true, discoveredCount: 25 }, { JobSourceModel: fakeModel });
      assert.equal(r4.status, 'ACTIVE');
    });
    assert.equal(updates.length, 4);
  });

  it('workableSource fetches normalized jobs and icimsSource stays honestly unconfigured', async () => {
    const emptyRes = await workableSource.fetch({ companies: [] });
    assert.deepEqual(emptyRes.jobs, []);

    const fakeFetch = async (url) => {
      assert.ok(url.includes('apply.workable.com/api/v1/widget/accounts/acme'));
      return {
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({
          jobs: [
            {
              shortcode: 'AB123',
              title: 'Junior Backend Developer',
              city: 'Bengaluru',
              country: 'India',
              telecommuting: false,
              employment_type: 'Full-time',
              department: 'Engineering',
              url: 'https://apply.workable.com/acme/j/AB123/',
              application_url: 'https://apply.workable.com/acme/j/AB123/apply/',
              published_on: '2026-12-20T00:00:00Z',
            },
          ],
        }),
      };
    };

    const res = await workableSource.fetch({
      fetchImpl: fakeFetch,
      companies: [{ slug: 'acme', name: 'Acme Corp' }],
    });
    assert.equal(res.jobs.length, 1);
    assert.equal(res.jobs[0].sourceId, 'workable');
    assert.equal(res.jobs[0].company, 'Acme Corp');
    assert.equal(res.jobs[0].isOfficialAts, true);

    const icimsRes = await icimsSource.fetch();
    assert.equal(icimsRes.jobs.length, 0);
    assert.equal(icimsSource.integrationStatus, 'requires_configuration');
  });

  it('getRegistryObservability returns structured counts cleanly when disconnected', async () => {
    const obs = await getRegistryObservability();
    assert.equal(obs.ok, true);
    assert.ok(obs.sourcesCount >= 30);
    assert.ok(obs.sourcesByStatus.ACTIVE >= 10);
    assert.ok(obs.sourcesByStatus.RESTRICTED >= 8);
  });
});

describe('Career Page Discovery & SSRF Safety', () => {
  it('blocks localhost, private RFC1918 IPs, link-local metadata, and unsafe schemes', () => {
    assert.equal(isSafePublicUrl('http://localhost:3000/jobs'), false);
    assert.equal(isSafePublicUrl('http://127.0.0.1/admin'), false);
    assert.equal(isSafePublicUrl('http://10.0.0.5/internal'), false);
    assert.equal(isSafePublicUrl('http://172.16.0.1/internal'), false);
    assert.equal(isSafePublicUrl('http://192.168.1.1/router'), false);
    assert.equal(isSafePublicUrl('http://169.254.169.254/latest/meta-data/'), false);
    assert.equal(isSafePublicUrl('http://metadata.internal/compute'), false);
    assert.equal(isSafePublicUrl('javascript:alert(1)'), false);
    assert.equal(isSafePublicUrl('https://stripe.com/jobs'), true);
    assert.equal(isSafePublicUrl('https://boards.greenhouse.io/stripe'), true);
  });

  it('detects all 7 ATS providers accurately from URLs and HTML snippets', () => {
    assert.equal(detectAtsFromText('https://boards.greenhouse.io/stripe').atsProvider, 'greenhouse');
    assert.equal(detectAtsFromText('https://jobs.lever.co/palantir').atsProvider, 'lever');
    assert.equal(detectAtsFromText('https://jobs.ashbyhq.com/openai').atsProvider, 'ashby');
    assert.equal(detectAtsFromText('https://apply.workable.com/acme').atsProvider, 'workable');
    assert.equal(detectAtsFromText('https://jobs.smartrecruiters.com/BoschGroup').atsProvider, 'smartrecruiters');
    const wd = detectAtsFromText('https://salesforce.wd12.myworkdayjobs.com/en-US/External_Career_Site');
    assert.equal(wd.atsProvider, 'workday');
    assert.equal(wd.atsBoardId, 'salesforce:External_Career_Site');
    assert.equal(detectAtsFromText('https://careers-acme.icims.com/jobs/intro').atsProvider, 'icims');
    assert.equal(detectAtsFromText('https://example.com/about').atsProvider, 'unknown');
  });

  it('rejects SSRF career URLs without making outbound requests', async () => {
    let called = false;
    const res = await discoverAndRegisterCompany(
      { name: 'Evil', careerPageUrl: 'http://169.254.169.254/latest/meta-data/' },
      { fetchImpl: async () => { called = true; } }
    );
    assert.equal(res.ok, false);
    assert.equal(called, false);
  });
});

describe('Canonical Normalization, Deduplication & Freshness', () => {
  it('strips tracking params, parses location/experience, and extracts structured skills', () => {
    assert.equal(
      computeCanonicalUrl('https://Example.com/jobs/123/?utm_source=linkedin&gh_src=abc&role=dev#top'),
      'https://example.com/jobs/123?role=dev'
    );
    assert.equal(normalizeCompanyId('Acme Corp, Inc.'), 'co_acme-corp-inc');
    assert.deepEqual(parseLocationInfo('Bengaluru, Karnataka, India'), {
      city: 'Bengaluru',
      region: 'Karnataka',
      country: 'India',
      remote: false,
    });
    assert.equal(parseLocationInfo('Remote - Worldwide').remote, true);
    assert.deepEqual(parseExperienceRange('Software Engineer (2-4 years)'), { min: 2, max: 4 });
    assert.deepEqual(parseExperienceRange('Senior Dev 5+ years'), { min: 5, max: null });
    assert.ok(extractStructuredSkills('We use React, Node.js, PostgreSQL and Docker daily.').includes('Docker'));
    assert.equal(computeDescriptionHash('Hello   World'), computeDescriptionHash('hello world'));
  });

  it('merges duplicate cross-source jobs preferring official ATS URLs without merging distinct cities', () => {
    const now = new Date('2026-12-29T12:00:00Z');
    const aggJob = normalizeDiscoveredJob(
      {
        externalId: 'agg-1',
        sourceId: 'remotive',
        sourceName: 'Remotive',
        isOfficialAts: false,
        title: 'Software Engineer',
        company: 'Stripe',
        location: 'Bengaluru, India',
        applyUrl: 'https://remotive.com/jobs/stripe-swe?utm_source=x',
        description: 'Build distributed payment APIs using Java, Go, PostgreSQL and microservices in Bengaluru.',
      },
      { now }
    );
    const atsJob = normalizeDiscoveredJob(
      {
        externalId: 'gh-99',
        sourceId: 'greenhouse',
        sourceName: 'Greenhouse ATS',
        isOfficialAts: true,
        title: 'Software Engineer',
        company: 'Stripe',
        location: 'Bengaluru, India',
        applyUrl: 'https://boards.greenhouse.io/stripe/jobs/99',
        description: 'Build distributed payment APIs using Java, Go, PostgreSQL and microservices in Bengaluru.',
      },
      { now }
    );
    const londonJob = normalizeDiscoveredJob(
      {
        externalId: 'gh-100',
        sourceId: 'greenhouse',
        sourceName: 'Greenhouse ATS',
        isOfficialAts: true,
        title: 'Software Engineer',
        company: 'Stripe',
        location: 'London, United Kingdom',
        applyUrl: 'https://boards.greenhouse.io/stripe/jobs/100',
        description: 'Build distributed payment APIs using Java, Go, PostgreSQL and microservices in London.',
      },
      { now }
    );

    assert.equal(areJobsDuplicates(aggJob, atsJob).duplicate, true);
    assert.equal(areJobsDuplicates(atsJob, londonJob).duplicate, false);

    const merged = mergeDuplicateJobRecords(aggJob, atsJob, now);
    assert.equal(merged.isOfficialAts, true);
    assert.equal(merged.sourceId, 'greenhouse');
    assert.equal(merged.sources.length, 2);

    const batch = deduplicateJobBatch([aggJob, atsJob, londonJob], now);
    assert.equal(batch.jobs.length, 2);
    assert.equal(batch.mergedDuplicates, 1);
  });

  it('classifies freshness honestly and never marks transient errors as CLOSED', () => {
    assert.equal(classifyFreshnessOutcome({ httpStatus: 200 }).freshnessStatus, 'ACTIVE');
    assert.equal(classifyFreshnessOutcome({ httpStatus: 404 }).freshnessStatus, 'CLOSED');
    assert.equal(classifyFreshnessOutcome({ httpStatus: 410 }).freshnessStatus, 'CLOSED');
    assert.equal(classifyFreshnessOutcome({ httpStatus: 429 }).freshnessStatus, 'UNVERIFIED');
    assert.equal(classifyFreshnessOutcome({ httpStatus: 403 }).freshnessStatus, 'UNVERIFIED');
    assert.equal(classifyFreshnessOutcome({ httpStatus: 503 }).freshnessStatus, 'UNVERIFIED');
    assert.equal(classifyFreshnessOutcome({ networkError: true }).freshnessStatus, 'UNVERIFIED');
    assert.equal(
      classifyFreshnessOutcome({
        httpStatus: 200,
        bodyText: '<html><body>This job is no longer available</body></html>',
      }).freshnessStatus,
      'CLOSED'
    );
    assert.equal(
      classifyFreshnessOutcome({
        httpStatus: 200,
        bodyText: '<html><body>Please verify you are human (CAPTCHA)</body></html>',
      }).freshnessStatus,
      'UNVERIFIED'
    );
    assert.equal(
      classifyFreshnessOutcome({
        httpStatus: 200,
        closesAt: '2020-01-01T00:00:00Z',
        nowMs: Date.parse('2026-12-29T00:00:00Z'),
      }).freshnessStatus,
      'CLOSED'
    );
    assert.equal(isJobFreshnessOverdue({ freshnessStatus: 'ACTIVE', lastVerifiedAt: '2020-01-01T00:00:00Z' }), true);
    assert.equal(isJobFreshnessOverdue({ freshnessStatus: 'CLOSED', lastVerifiedAt: '2020-01-01T00:00:00Z' }), false);
  });
});

describe('3-Stage Hybrid Resume-Based Matching & Caching', () => {
  it('recognizes semantic skill equivalences without inventing unverified skills', () => {
    const overlap = evaluateSemanticSkillOverlap(
      ['Node.js', 'PostgreSQL', 'React'],
      ['nodejs', 'Postgres', 'Docker', 'JavaScript']
    );
    assert.ok(overlap.matchingSkills.includes('nodejs'));
    assert.ok(overlap.matchingSkills.includes('Postgres'));
    assert.ok(overlap.missingSkills.includes('Docker'));
    assert.ok(overlap.missingSkills.includes('JavaScript'));
  });

  it('invokes Gemini selectively on borderline rich JDs, filters hallucinated skills, and reuses cache', async () => {
    const candidate = {
      skills: ['JavaScript', 'React', 'Node.js'],
      roles: ['Full Stack Developer'],
      careerLevel: 'entry_level',
      estimatedYears: 1,
    };
    const borderlineJob = {
      id: 'greenhouse:acme:1',
      title: 'Software Engineer',
      company: 'Acme',
      location: 'Remote',
      workMode: 'remote',
      matchScore: 52,
      matchedSkills: ['React'],
      tags: ['React', 'Kubernetes'],
      description: 'A'.repeat(200),
      descriptionHash: 'hash1',
      descriptionVersion: 1,
      eligibility: { experienceFit: 'acceptable' },
    };

    const cacheStore = new Map();
    const fakeMatchModel = {
      find: async ({ jobId }) => {
        const out = [];
        for (const id of jobId.$in) {
          if (cacheStore.has(id)) out.push(cacheStore.get(id));
        }
        return { lean: async () => out };
      },
      bulkWrite: async (ops) => {
        for (const op of ops) {
          cacheStore.set(op.updateOne.filter.jobId, {
            ...op.updateOne.filter,
            ...op.updateOne.update.$set,
          });
        }
      },
    };
    // Match mongoose query shape `find().lean()`
    fakeMatchModel.find = ({ jobId }) => ({
      lean: async () => jobId.$in.map((id) => cacheStore.get(id)).filter(Boolean),
    });

    let geminiCalls = 0;
    const fakeGemini = async () => {
      geminiCalls += 1;
      return {
        evaluation: {
          matchScore: 68,
          matchingSkills: ['Node.js', 'Rust'], // Rust must be stripped (not in candidate profile!)
          missingSkills: ['Kubernetes'],
          experienceCompatibility: 'strong',
          explanation: 'Good React and Node.js overlap; missing Kubernetes.',
        },
      };
    };

    await withConnectedMongoose(async () => {
      const first = await matchJobsHybrid(
        { userId: 'u1', candidate, scoredJobs: [borderlineJob], enableGemini: true, maxGeminiCalls: 2 },
        { MatchModel: fakeMatchModel, geminiEvalFn: fakeGemini }
      );
      assert.equal(geminiCalls, 1);
      assert.equal(first.jobs[0].usedGeminiMatch, true);
      assert.ok(first.jobs[0].matchedSkills.includes('Node.js'));
      assert.ok(!first.jobs[0].matchedSkills.includes('Rust'));
      assert.deepEqual(first.jobs[0].missingSkills, ['Kubernetes']);

      // Second call with identical profileVersion & jobVersion hits cache with 0 Gemini calls.
      const second = await matchJobsHybrid(
        { userId: 'u1', candidate, scoredJobs: [borderlineJob], enableGemini: true, maxGeminiCalls: 2 },
        { MatchModel: fakeMatchModel, geminiEvalFn: fakeGemini }
      );
      assert.equal(geminiCalls, 1);
      assert.equal(second.jobs[0].matchCacheHit, true);

      // Profile/job version hashes change when skills or description change
      assert.notEqual(
        computeProfileVersion(candidate),
        computeProfileVersion({ ...candidate, skills: [...candidate.skills, 'Python'] })
      );
      assert.notEqual(
        computeJobVersion(borderlineJob),
        computeJobVersion({ ...borderlineJob, descriptionHash: 'hash2' })
      );
    });
  });
});

describe('Persistent MongoDB Discovery Scheduler', () => {
  it('computes exponential backoff and recovers stale expired locks', async () => {
    assert.ok(computeRetryBackoffMs(2) > computeRetryBackoffMs(1));
    assert.ok(computeRetryBackoffMs(3) > computeRetryBackoffMs(2));

    let receivedUpdate = null;
    const fakeTaskModel = {
      updateMany: async (_filter, update) => {
        receivedUpdate = update;
        return { modifiedCount: 2 };
      },
    };
    await withConnectedMongoose(async () => {
      const res = await recoverStaleTasks({}, { TaskModel: fakeTaskModel });
      assert.equal(res.recovered, 2);
      assert.equal(receivedUpdate.$set.status, 'RETRY_SCHEDULED');
    });
  });

  it('prevents duplicate active tasks and isolates a single failing source in a worker tick', async () => {
    const createdTasks = [];
    const createdRuns = [];
    const fakeJobSourceModel = {
      find: () => ({
        lean: async () => [
          { sourceId: 'remotive', sourceType: 'JOB_API', refreshIntervalMs: 3600000, lastSuccessfulSync: null },
          { sourceId: 'arbeitnow', sourceType: 'JOB_API', refreshIntervalMs: 3600000, lastSuccessfulSync: null },
        ],
      }),
      updateOne: async () => {},
    };
    const fakeTaskModel = {
      updateMany: async () => ({ modifiedCount: 0 }),
      findOne: ({ sourceId }) => ({
        lean: async () =>
          createdTasks.find((t) => t.sourceId === sourceId && ['PENDING', 'RUNNING', 'RETRY_SCHEDULED'].includes(t.status)) || null,
      }),
      create: async (doc) => {
        createdTasks.push({ ...doc });
        return doc;
      },
      findOneAndUpdate: async (filter, update) => {
        const dueBefore = filter?.scheduledAt?.$lte ? new Date(filter.scheduledAt.$lte).getTime() : Infinity;
        const next = createdTasks.find(
          (t) =>
            ['PENDING', 'RETRY_SCHEDULED'].includes(t.status) &&
            new Date(t.scheduledAt).getTime() <= dueBefore
        );
        if (!next) return null;
        Object.assign(next, update.$set);
        return next;
      },
      updateOne: async ({ taskId }, update) => {
        const found = createdTasks.find((t) => t.taskId === taskId);
        if (found) Object.assign(found, update.$set);
      },
    };
    const fakeRunModel = {
      create: async (doc) => createdRuns.push(doc),
    };

    await withConnectedMongoose(async () => {
      const enq1 = await enqueueDueSourceTasks({}, { JobSourceModel: fakeJobSourceModel, TaskModel: fakeTaskModel });
      assert.equal(enq1.enqueued, 2);
      const enq2 = await enqueueDueSourceTasks({}, { JobSourceModel: fakeJobSourceModel, TaskModel: fakeTaskModel });
      assert.equal(enq2.enqueued, 0);

      const claimed = await claimNextTask({ workerId: 'w1' }, { TaskModel: fakeTaskModel });
      assert.equal(claimed.lockedBy, 'w1');
      assert.equal(claimed.status, 'RUNNING');
      // Reset back to PENDING so worker tick processes both with isolated failure.
      claimed.status = 'PENDING';

      const tick = await runDiscoveryWorkerTick(
        { maxTasks: 4, concurrency: 2 },
        {
          JobSourceModel: fakeJobSourceModel,
          TaskModel: fakeTaskModel,
          RunModel: fakeRunModel,
          syncSourceFn: async (adapter) => {
            if (adapter.id === 'remotive') {
              throw new Error('HTTP 503 temporary outage');
            }
            return { ok: true, fetchedCount: 10, normalizedCount: 10, upserted: 8, mergedDuplicates: 2, closed: 0 };
          },
        }
      );

      assert.equal(tick.ok, true);
      assert.equal(tick.processed, 2);
      const failed = tick.results.find((r) => r.sourceId === 'remotive');
      const ok = tick.results.find((r) => r.sourceId === 'arbeitnow');
      assert.equal(failed.ok, false);
      assert.equal(failed.status, 'RETRY_SCHEDULED');
      assert.equal(ok.ok, true);
      assert.equal(createdRuns.length, 2);
    });
  });
});

describe('Universal Discovery Routes — Authentication Guards', () => {
  it('rejects unauthenticated requests to all new discovery, action, company, diagnostics, and scheduler endpoints', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;
    try {
      const endpoints = [
        ['GET', '/api/jobs/actions'],
        ['POST', '/api/jobs/actions'],
        ['DELETE', '/api/jobs/actions/remotive%3A1/saved'],
        ['GET', '/api/jobs/discovery/diagnostics'],
        ['POST', '/api/jobs/companies/register'],
        ['POST', '/api/jobs/scheduler/tick'],
        ['GET', '/api/jobs/remotive%3A1'],
      ];

      for (const [method, url] of endpoints) {
        const res = await fetch(`${baseUrl}${url}`, { method });
        assert.equal(res.status, 401, `Expected 401 for ${method} ${url}, got ${res.status}`);
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});

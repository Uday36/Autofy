import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';
import { describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import {
  checkSingleJobAvailability,
  ingestBrowserDiscoveredJobs,
} from '../src/services/jobCatalogService.js';
import {
  CAREER_LEVELS,
  classifyJobLocation,
  discoverJobsForUser,
  evaluateJobEligibility,
  extractCandidateProfile,
  matchWholeSkill,
  parseMinimumYearsRequired,
  scoreJobMatch,
} from '../src/services/jobDiscoveryService.js';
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
        { userId: '507f1f77bcf86cd799439011', location: 'Remote', tab: 'for_you', limit: 20 },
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

      assert.equal(result.jobs.length, 1, 'Should dedupe Acme React Dev, drop expired OldCo role, and filter out over-leveled Staff role');
      assert.equal(
        result.jobs[0].url,
        'https://boards.greenhouse.io/acme/jobs/1',
        'Should prefer direct official ATS link over aggregator'
      );
      assert.equal(result.jobs[0].eligibility.status, 'eligible');
      assert.equal(result.categoryCounts.closingSoon, 1);
      assert.equal(result.totalAvailable, 1, 'Should report actual unique relevant active count');

      const staffCheck = evaluateJobEligibility(
        { title: 'Staff React Architect', experienceLevel: 'senior', skills: ['React', 'Node.js'] },
        extractCandidateProfile(
          { skills: { frameworks: ['React', 'Node.js'] }, experience: [], internships: [{ jobTitle: 'Frontend Intern' }] },
          null
        )
      );
      assert.equal(staffCheck.status, 'not_eligible');

      const closingTab = await discoverJobsForUser(
        { userId: '507f1f77bcf86cd799439011', location: 'Remote', tab: 'closing_soon' },
        {
          ProfileModel: { findOne: () => ({ lean: async () => null }) },
          ResumeModel: { findOne: () => ({ lean: async () => null }) },
          adapters: fakeAdapters,
          preferLiveOnly: true,
        }
      );
      assert.equal(closingTab.jobs.length, 1);
      assert.equal(closingTab.jobs[0].company, 'Acme');

      // Filter by workMode=hybrid returns only the hybrid role when explicitly requested.
      const hybridOnly = await discoverJobsForUser(
        { userId: '507f1f77bcf86cd799439011', location: 'Hybrid', workMode: 'hybrid' },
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

  it('strictly matches jobs to resume skills, roles, projects & experience and filters unrelated roles', withConnectedDb(async () => {
    // Whole-word skill matching avoids Java->JavaScript, C->CSS, Go->Google, R->React false positives.
    assert.equal(matchWholeSkill('Senior JavaScript Engineer', 'Java'), false);
    assert.equal(matchWholeSkill('Java Backend Developer', 'Java'), true);
    assert.equal(matchWholeSkill('CSS Styling Specialist', 'C'), false);
    assert.equal(matchWholeSkill('C++ Systems Engineer', 'C++'), true);
    assert.equal(matchWholeSkill('Google Workspace Admin', 'Go'), false);
    assert.equal(matchWholeSkill('React Frontend Intern', 'R'), false);
    assert.equal(matchWholeSkill('Node.js API Engineer', 'Node.js'), true);

    const candidate = extractCandidateProfile(
      {
        skills: { programming: ['Java'], frameworks: ['React', 'Node.js'], databases: ['MongoDB'] },
        experience: [],
        internships: [{ jobTitle: 'Software Developer Intern' }],
        education: [{ degree: 'B.Tech', fieldOfStudy: 'Computer Science' }],
      },
      {
        skills: ['Java', 'React', 'Node.js', 'MongoDB'],
        projects: [{ name: 'Task API', description: 'Built REST APIs with Java, Node.js, React and MongoDB' }],
        summary: 'Software Developer building full stack web applications.',
      }
    );

    const strongFit = scoreJobMatch(
      {
        title: 'Software Developer (Java, React, Node.js)',
        company: 'Acme',
        location: 'Bengaluru, India',
        experienceLevel: 'entry',
        skills: ['Java', 'React', 'Node.js', 'MongoDB'],
        descriptionExcerpt: 'Build full stack REST APIs using Java, React, Node.js and MongoDB for software applications.',
      },
      candidate
    );
    const unrelatedNurse = scoreJobMatch(
      {
        title: 'Registered Nurse — ICU',
        company: 'Hospital Inc',
        location: 'Bengaluru, India',
        experienceLevel: 'entry',
        skills: ['Patient Care', 'ICU'],
        descriptionExcerpt: 'Provide bedside clinical care.',
      },
      candidate
    );
    const overLeveled = scoreJobMatch(
      {
        title: 'Staff Java Developer',
        company: 'BigCorp',
        location: 'Bengaluru, India',
        experienceLevel: 'senior',
        skills: ['Java'],
        descriptionExcerpt: 'Requires 7+ years of experience designing distributed systems.',
      },
      candidate
    );

    assert.ok(strongFit.matchScore >= 85, `Expected strong match >= 85, got ${strongFit.matchScore}`);
    assert.ok(unrelatedNurse.matchScore < 15, `Unrelated nurse role must score low, got ${unrelatedNurse.matchScore}`);
    assert.equal(overLeveled.eligibility.status, 'not_eligible');
    assert.ok(overLeveled.matchScore <= 25, `Senior 7+ yr role must be capped <= 25, got ${overLeveled.matchScore}`);

    // Location normalization: dynamic per candidate, never labels Remote Worldwide as Remote India!
    assert.equal(classifyJobLocation('Remote Worldwide', 'remote', { city: 'Indore', countryCode: 'IN' }).isIndia, false);
    assert.equal(classifyJobLocation('Remote Worldwide', 'remote', { city: 'Indore', countryCode: 'IN' }).region, 'remote_worldwide');
    assert.equal(classifyJobLocation('Remote - India', 'remote', { city: 'Indore', countryCode: 'IN' }).region, 'same_country_remote');
    assert.equal(classifyJobLocation('Indore, India', 'onsite', { city: 'Indore', countryCode: 'IN' }).locationScore, 10);
    assert.equal(classifyJobLocation('Toronto, Canada', 'onsite', { city: 'Toronto', countryCode: 'CA' }).locationScore, 10);
    assert.equal(classifyJobLocation('Berlin, Germany', 'onsite', { city: 'Indore', countryCode: 'IN' }).isIndia, false);

    // Experience parsing distinguishes ranges (0-2 yrs -> min=0) from mandatory 4+ yrs
    assert.equal(parseMinimumYearsRequired('0-2 years of experience').min, 0);
    assert.equal(parseMinimumYearsRequired('4+ years of software experience required').min, 4);
    assert.equal(parseMinimumYearsRequired('Preferred: 3+ years of experience').isFlexible, true);

    // Hard eligibility rejects 3+ / 4+ / 5+ yr mandatory & SDE II roles, keeps preferred-only roles eligible
    assert.equal(
      evaluateJobEligibility(
        { title: 'Software Engineer', experienceLevel: 'mid', descriptionExcerpt: '4+ years of experience required.' },
        candidate
      ).status,
      'not_eligible'
    );
    assert.equal(
      evaluateJobEligibility(
        { title: 'Software Dev Engineer II, Amazon Freight', experienceLevel: 'unknown', descriptionExcerpt: '' },
        candidate
      ).status,
      'not_eligible'
    );
    assert.equal(
      evaluateJobEligibility(
        { title: 'Software Developer', experienceLevel: 'entry', descriptionExcerpt: '0-1 years. Preferred: Kubernetes and Go.' },
        candidate
      ).status,
      'eligible'
    );

    // Unrelated roles are excluded from the feed when no explicit search keyword is supplied.
    const feed = await discoverJobsForUser(
      { userId: '507f1f77bcf86cd799439011', tab: 'for_you', limit: 20 },
      {
        ProfileModel: { findOne: () => ({ lean: async () => null }) },
        ResumeModel: {
          findOne: () => ({
            lean: async () => ({
              parsedData: {
                skills: ['Java', 'React', 'Node.js', 'MongoDB'],
                experience: [],
                projects: [{ name: 'Web App', description: 'Built with React and Node.js' }],
                education: [{ degree: 'B.Tech Computer Science' }],
              },
            }),
          }),
        },
        adapters: [
          {
            id: 'mixed',
            name: 'Mixed',
            isOfficialAts: true,
            fetch: async () => ({
              totalAvailable: 2,
              jobs: [
                {
                  externalId: 'dev1',
                  title: 'Full Stack Developer',
                  company: 'TechCo',
                  location: 'Remote, India',
                  experienceLevel: 'entry',
                  applyUrl: 'https://example.com/dev1',
                  sourceId: 'mixed',
                  sourceName: 'Mixed',
                  skills: ['React', 'Node.js', 'MongoDB'],
                  descriptionExcerpt: 'Full stack role using Java, React, Node.js, MongoDB.',
                },
                {
                  externalId: 'sales1',
                  title: 'Sales Executive',
                  company: 'SalesCo',
                  location: 'Bengaluru, India',
                  experienceLevel: 'entry',
                  applyUrl: 'https://example.com/sales1',
                  sourceId: 'mixed',
                  sourceName: 'Mixed',
                  skills: ['Cold Calling', 'CRM'],
                  descriptionExcerpt: 'Meet monthly outbound sales targets.',
                },
              ],
            }),
          },
        ],
        preferLiveOnly: true,
      }
    );

    assert.equal(feed.jobs.length, 1);
    assert.equal(feed.jobs[0].title, 'Full Stack Developer');

    // Worldwide discovery: non-India eligible tech jobs (US, UK, Europe, Russia, Canada, Remote worldwide)
    // ARE included with accurate locations, while unrelated roles and explicit non-India citizenship blockers are excluded!
    const wwFeed = await discoverJobsForUser(
      { userId: '507f1f77bcf86cd799439011', tab: 'for_you', limit: 20 },
      {
        ProfileModel: {
          findOne: () => ({
            lean: async () => ({
              personal: { country: 'India', city: 'Indore' },
              skills: { programming: ['Java'], frameworks: ['React'] },
              experience: [],
              internships: [{ jobTitle: 'Software Developer Intern' }],
            }),
          }),
        },
        ResumeModel: { findOne: () => ({ lean: async () => null }) },
        adapters: [
          {
            id: 'global',
            name: 'Global',
            isOfficialAts: true,
            fetch: async () => ({
              totalAvailable: 4,
              jobs: [
                {
                  externalId: 'us1',
                  title: 'Junior Software Engineer',
                  company: 'USCorp',
                  location: 'Austin, TX, USA',
                  experienceLevel: 'entry',
                  applyUrl: 'https://example.com/us1',
                  sourceId: 'global',
                  sourceName: 'Global',
                  skills: ['Python', 'PostgreSQL'],
                  descriptionExcerpt: 'Build backend services for early career engineers.',
                },
                {
                  externalId: 'eu1',
                  title: 'Frontend Developer',
                  company: 'EuroCo',
                  location: 'Berlin, Germany',
                  experienceLevel: 'entry',
                  applyUrl: 'https://example.com/eu1',
                  sourceId: 'global',
                  sourceName: 'Global',
                  skills: ['React'],
                  descriptionExcerpt: 'Build modern web UI with React.',
                },
                {
                  externalId: 'ru1',
                  title: 'Backend Developer',
                  company: 'DevRU',
                  location: 'Moscow, Russia',
                  experienceLevel: 'entry',
                  applyUrl: 'https://example.com/ru1',
                  sourceId: 'global',
                  sourceName: 'Global',
                  skills: ['Java'],
                  descriptionExcerpt: 'Java backend APIs.',
                },
                {
                  externalId: 'us_cit',
                  title: 'Junior Software Engineer',
                  company: 'DefCo',
                  location: 'Virginia, USA',
                  experienceLevel: 'entry',
                  applyUrl: 'https://example.com/uscit',
                  sourceId: 'global',
                  sourceName: 'Global',
                  skills: ['Java'],
                  descriptionExcerpt: 'US citizenship required for security clearance.',
                },
              ],
            }),
          },
        ],
        preferLiveOnly: true,
      }
    );

    const titles = wwFeed.jobs.map((j) => `${j.company}:${j.location}`);
    assert.ok(titles.includes('EuroCo:Berlin, Germany'));
    assert.ok(titles.includes('DevRU:Moscow, Russia'));
    assert.ok(titles.includes('USCorp:Austin, TX, USA'), 'Compatible tech role with 0 direct skill match stays at low score');
    assert.ok(!titles.some((t) => t.startsWith('DefCo:')), 'Explicit US citizenship blocker must be excluded');
    const usNoSkill = wwFeed.jobs.find((j) => j.company === 'USCorp');
    const euReact = wwFeed.jobs.find((j) => j.company === 'EuroCo');
    assert.ok(euReact.matchScore > usNoSkill.matchScore, 'Direct skill match must outrank zero-skill compatible role');
    assert.ok(usNoSkill.matchScore <= 34, 'Zero-skill compatible role score must remain honestly low');
    assert.equal(wwFeed.filterStats.indiaOnlyDefault, false);
  }));

  it('dynamically adapts career level & eligibility independently across 0-yr fresher, 10+ yr Principal/Manager, and non-tech users', withConnectedDb(async () => {
    const sharedAdapters = [
      {
        id: 'mixed',
        name: 'Mixed',
        isOfficialAts: true,
        fetch: async () => ({
          totalAvailable: 4,
          jobs: [
            {
              externalId: 'intern1',
              title: 'Software Engineering Intern',
              company: 'StartCo',
              location: 'Remote Worldwide',
              experienceLevel: 'intern',
              applyUrl: 'https://example.com/intern1',
              sourceId: 'mixed',
              sourceName: 'Mixed',
              skills: ['JavaScript', 'React'],
              descriptionExcerpt: 'Internship for students and freshers.',
            },
            {
              externalId: 'prin1',
              title: 'Principal Software Architect',
              company: 'ScaleCo',
              location: 'London, UK',
              experienceLevel: 'senior',
              applyUrl: 'https://example.com/prin1',
              sourceId: 'mixed',
              sourceName: 'Mixed',
              skills: ['Distributed Systems', 'Java', 'AWS'],
              descriptionExcerpt: '10+ years of experience leading architecture required.',
            },
            {
              externalId: 'em1',
              title: 'Engineering Manager',
              company: 'FinTechCo',
              location: 'Toronto, Canada',
              experienceLevel: 'senior',
              applyUrl: 'https://example.com/em1',
              sourceId: 'mixed',
              sourceName: 'Mixed',
              skills: ['Engineering Leadership', 'Java', 'AWS'],
              descriptionExcerpt: '8+ years of experience managing engineering teams.',
            },
            {
              externalId: 'acct1',
              title: 'Chartered Accountant',
              company: 'AuditCo',
              location: 'Mumbai, India',
              experienceLevel: 'mid',
              applyUrl: 'https://example.com/acct1',
              sourceId: 'mixed',
              sourceName: 'Mixed',
              skills: ['Accounting', 'Tax', 'Audit'],
              descriptionExcerpt: 'Corporate financial reporting and tax filings.',
            },
          ],
        }),
      },
    ];

    // User A: 0-year Fresher software developer
    const fresherFeed = await discoverJobsForUser(
      { userId: 'user_fresher', tab: 'for_you' },
      {
        ProfileModel: {
          findOne: () => ({
            lean: async () => ({
              personal: { city: 'Delhi', country: 'India' },
              skills: { programming: ['JavaScript'], frameworks: ['React'] },
              experience: [],
              internships: [],
              education: [{ degree: 'B.Tech Computer Science' }],
            }),
          }),
        },
        ResumeModel: { findOne: () => ({ lean: async () => null }) },
        adapters: sharedAdapters,
        preferLiveOnly: true,
      }
    );
    assert.equal(fresherFeed.candidateCareerLevel, CAREER_LEVELS.FRESHER);
    assert.deepEqual(
      fresherFeed.jobs.map((j) => j.id),
      ['mixed:intern1'],
      '0-yr fresher must see Internship and NOT Principal, Engineering Manager, or Accountant'
    );

    // User B: 11+ year Principal / Manager
    const veteranFeed = await discoverJobsForUser(
      { userId: 'user_veteran', tab: 'for_you' },
      {
        ProfileModel: {
          findOne: () => ({
            lean: async () => ({
              personal: { city: 'London', country: 'UK' },
              headline: 'Principal Software Engineer',
              skills: { programming: ['Java'], tools: ['AWS', 'Distributed Systems'] },
              experience: [
                { jobTitle: 'Principal Software Engineer', startDate: '2014-01-01', endDate: 'Present' },
              ],
            }),
          }),
        },
        ResumeModel: { findOne: () => ({ lean: async () => null }) },
        adapters: sharedAdapters,
        preferLiveOnly: true,
      }
    );
    assert.equal(veteranFeed.candidateCareerLevel, CAREER_LEVELS.PRINCIPAL);
    const vetIds = veteranFeed.jobs.map((j) => j.id);
    assert.ok(vetIds.includes('mixed:prin1'), '11+ yr Principal must see Principal Software Architect');
    assert.ok(vetIds.includes('mixed:em1'), '11+ yr Principal must see Engineering Manager');
    assert.ok(!vetIds.includes('mixed:intern1'), '11+ yr Principal must NOT see undergraduate internship');
    assert.ok(!vetIds.includes('mixed:acct1'), 'Software Principal must NOT see Accountant');

    // User C: Non-tech Finance professional
    const financeFeed = await discoverJobsForUser(
      { userId: 'user_finance', tab: 'for_you' },
      {
        ProfileModel: {
          findOne: () => ({
            lean: async () => ({
              personal: { city: 'Mumbai', country: 'India' },
              skills: { tools: ['Accounting', 'Tax', 'Audit'] },
              experience: [{ jobTitle: 'Accountant', startDate: '2022-01-01', endDate: 'Present' }],
            }),
          }),
        },
        ResumeModel: { findOne: () => ({ lean: async () => null }) },
        adapters: sharedAdapters,
        preferLiveOnly: true,
      }
    );
    assert.deepEqual(
      financeFeed.jobs.map((j) => j.id),
      ['mixed:acct1'],
      'Finance user must see Accountant and NOT software roles'
    );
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

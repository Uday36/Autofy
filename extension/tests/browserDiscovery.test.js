import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  buildPortalSearchUrl,
  extractJobsFromPortalPage,
} from '../src/content/discovery/portalExtractor.js';
import {
  __resetBrowserDiscoveryMemoryForTests,
  deriveSearchFromProfile,
  runBrowserDiscovery,
} from '../src/services/browserDiscoveryAgent.js';

describe('Browser Discovery Agent — URLs, extraction & safety', () => {
  it('builds valid search URLs for all 6 priority portals and derives query from profile', () => {
    const search = deriveSearchFromProfile({
      personal: { city: 'Indore, MP' },
      skills: { frameworks: ['React', 'Node.js'] },
      internships: [{ jobTitle: 'Full Stack Intern' }],
    });
    assert.equal(search.query, 'Full Stack Intern');
    assert.equal(search.location, 'Worldwide');

    const localSearch = deriveSearchFromProfile(
      {
        personal: { city: 'Indore, MP' },
        skills: { frameworks: ['React', 'Node.js'] },
        internships: [{ jobTitle: 'Full Stack Intern' }],
      },
      null,
      { globalSearch: false }
    );
    assert.equal(localSearch.location, 'Indore');

    for (const id of ['unstop', 'internshala', 'naukri', 'indeed', 'apna', 'linkedin']) {
      const url = buildPortalSearchUrl(id, search);
      assert.ok(url && /^https:\/\//.test(url), `Missing URL for ${id}`);
    }
  });

  it('extracts visible job cards from portal DOM and pauses cleanly on CAPTCHA / login walls', () => {
    const captchaDoc = {
      body: { textContent: 'Verify you are human to continue' },
      querySelectorAll: () => [],
    };
    const captchaRes = extractJobsFromPortalPage({
      doc: captchaDoc,
      win: null,
      url: 'https://in.indeed.com/jobs?q=node',
      portalId: 'indeed',
    });
    assert.equal(captchaRes.status, 'manual_access_required');
    assert.deepEqual(captchaRes.jobs, []);

    const loginDoc = {
      body: { textContent: 'Sign in' },
      querySelectorAll: (sel) =>
        sel.includes('password')
          ? [{ nodeType: 1, tagName: 'INPUT', hidden: false, style: {}, parentElement: null, getAttribute: (k) => (k === 'type' ? 'password' : null) }]
          : [],
    };
    const loginRes = extractJobsFromPortalPage({
      doc: loginDoc,
      win: null,
      url: 'https://www.linkedin.com/jobs/search/',
      portalId: 'linkedin',
    });
    assert.equal(loginRes.status, 'login_required');

    // Accessible Internshala card extraction
    const mockCard = {
      tagName: 'DIV',
      querySelector: (sel) => {
        if (sel.includes('job-internship-name')) return { textContent: 'React Developer Intern' };
        if (sel.includes('company-name')) return { textContent: 'TechCorp' };
        if (sel.includes('locations')) return { textContent: 'Work from home' };
        if (sel.includes('stipend')) return { textContent: '₹10,000 /month' };
        if (sel.includes('job-title-href')) return { getAttribute: () => '/internship/detail/react-123' };
        return null;
      },
    };
    const okDoc = {
      body: { textContent: '' },
      querySelectorAll: (sel) => (sel.includes('individual_internship') ? [mockCard] : []),
    };
    const okRes = extractJobsFromPortalPage({
      doc: okDoc,
      win: null,
      url: 'https://internshala.com/internships/keywords-react/',
      portalId: 'internshala',
    });
    assert.equal(okRes.status, 'supported');
    assert.equal(okRes.jobs.length, 1);
    assert.equal(okRes.jobs[0].title, 'React Developer Intern');
    assert.equal(okRes.jobs[0].applyUrl, 'https://internshala.com/internship/detail/react-123');
    assert.equal(okRes.jobs[0].workMode, 'remote');
  });
});

describe('Browser Discovery Agent — Sequential orchestration, pause & dedupe', () => {
  beforeEach(() => {
    __resetBrowserDiscoveryMemoryForTests();
  });

  it('visits portals sequentially, deduplicates across portals, saves to catalog, and pauses cleanly on login', async () => {
    const ingested = [];
    const chromeApi = {
      tabs: {
        create: async () => ({ id: 51, status: 'complete' }),
        update: async () => ({ id: 51, status: 'complete' }),
      },
    };

    const result = await runBrowserDiscovery(
      {
        userId: 'u1',
        selectedPortals: ['internshala', 'unstop', 'linkedin'],
        profile: { personal: { city: 'Pune' }, skills: { frameworks: ['React'] } },
      },
      {
        chromeApi,
        waitForTabLoad: async () => ({ status: 'complete' }),
        sleepFn: async () => {},
        ingestJobs: async (jobs) => {
          ingested.push(...jobs);
          return { ok: true, saved: jobs.length };
        },
        extractFromTab: async (_tid, portalId) => {
          if (portalId === 'internshala') {
            return {
              ok: true,
              status: 'supported',
              jobs: [
                { sourceId: 'internshala', title: 'React Intern', company: 'Alpha', applyUrl: 'https://internshala.com/1' },
              ],
            };
          }
          if (portalId === 'unstop') {
            return {
              ok: true,
              status: 'supported',
              jobs: [
                // Duplicate company+title must be skipped
                { sourceId: 'unstop', title: 'React Intern', company: 'Alpha', applyUrl: 'https://unstop.com/1' },
                { sourceId: 'unstop', title: 'Frontend Developer', company: 'Beta', applyUrl: 'https://unstop.com/2' },
              ],
            };
          }
          return {
            ok: true,
            status: 'login_required',
            reason: 'Sign in to LinkedIn manually, then click Resume.',
            jobs: [],
          };
        },
      }
    );

    assert.equal(result.status, 'paused');
    assert.equal(result.currentPortalId, 'linkedin');
    assert.equal(result.totalFound, 2);
    assert.equal(result.totalSaved, 2);
    assert.equal(ingested.length, 2);
    assert.equal(result.portalStatuses.linkedin.status, 'login_required');
  });
});

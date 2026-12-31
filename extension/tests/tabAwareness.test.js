import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { extractJobDetailsFromDocument } from '../src/content/job/jobExtractor.js';
import {
  __resetJobContextStoreForTests,
  getRetainedJobContext,
  linkOpenerTabContext,
  saveJobContextForTab,
} from '../src/services/jobContextStore.js';
import { getActivePageContext } from '../src/services/pageContext.js';
import { classifyWebsite } from '../src/services/siteClassifier.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

function readExt(relPath) {
  return fs.readFileSync(path.resolve(extensionRoot, relPath), 'utf8');
}

describe('Tab Awareness, Per-Tab Isolation & Real-Time UI Sync', () => {
  it('classifies major job portals, ATS platforms, Gmail, browser pages, and unknown sites deterministically', () => {
    const linkedin = classifyWebsite('https://www.linkedin.com/jobs/view/12345/');
    assert.equal(linkedin.id, 'linkedin');
    assert.equal(linkedin.name, 'LinkedIn');
    assert.equal(linkedin.isJobSite, true);
    assert.equal(linkedin.skipFormScan, false);

    const naukri = classifyWebsite('https://www.naukri.com/job-listings-backend-dev');
    assert.equal(naukri.id, 'naukri');
    assert.equal(naukri.name, 'Naukri');
    assert.equal(naukri.isJobSite, true);

    const gmail = classifyWebsite('https://mail.google.com/mail/u/0/#inbox');
    assert.equal(gmail.id, 'gmail');
    assert.equal(gmail.name, 'Gmail');
    assert.equal(gmail.isEmailSite, true);
    assert.equal(gmail.skipFormScan, true);
    assert.equal(gmail.isJobSite, false);

    const greenhouse = classifyWebsite('https://boards.greenhouse.io/acme/jobs/1');
    assert.equal(greenhouse.id, 'greenhouse');
    assert.equal(greenhouse.category, 'ats');

    const lever = classifyWebsite('https://jobs.lever.co/acme/2');
    assert.equal(lever.id, 'lever');

    const workday = classifyWebsite('https://acme.wd5.myworkdayjobs.com/en-US/jobs/3');
    assert.equal(workday.id, 'workday');

    const gform = classifyWebsite('https://docs.google.com/forms/d/e/1FAIpQLSc/viewform');
    assert.equal(gform.id, 'google_forms');
    assert.equal(gform.name, 'Google Forms');

    const chromePage = classifyWebsite('chrome://extensions');
    assert.equal(chromePage.category, 'browser_page');
    assert.equal(chromePage.skipFormScan, true);

    const blog = classifyWebsite('https://example-blog.org/articles/react');
    assert.equal(blog.id, 'web');
    assert.equal(blog.hostname, 'example-blog.org');
    assert.equal(blog.isJobSite, false);
    assert.equal(blog.skipFormScan, false);

    const empty = classifyWebsite('');
    assert.equal(empty.id, 'unknown');
  });

  it('falls back to active normal-window tab when running inside own extension page, without masking chrome:// pages', async () => {
    const extId = 'abcdef123456';
    const fakeChrome = {
      runtime: { id: extId },
      permissions: { contains: async () => true },
      tabs: {
        query: async (q) => {
          if (q.currentWindow) {
            return [{ id: 1, url: `chrome-extension://${extId}/index.html?view=sidepanel`, status: 'complete' }];
          }
          if (q.windowType === 'normal') {
            return [{ id: 42, url: 'https://www.linkedin.com/jobs/view/999', title: 'React Dev | LinkedIn', status: 'complete' }];
          }
          return [];
        },
      },
    };

    const ctx = await getActivePageContext({ chromeApi: fakeChrome });
    assert.equal(ctx.tabId, 42);
    assert.equal(ctx.pageType, 'web');
    assert.equal(ctx.site.id, 'linkedin');
    assert.equal(ctx.status, 'complete');

    // Real restricted chrome:// tab must remain classified as browser_page.
    const restrictedChrome = {
      runtime: { id: extId },
      permissions: { contains: async () => true },
      tabs: {
        query: async () => [{ id: 7, url: 'chrome://settings', status: 'complete' }],
      },
    };
    const restrictedCtx = await getActivePageContext({ chromeApi: restrictedChrome });
    assert.equal(restrictedCtx.pageType, 'browser_page');
    assert.equal(restrictedCtx.site.skipFormScan, true);
  });

  it('wires live TAB_CONTEXT_CHANGED/DETECTION_UPDATED sync, race guards, Gmail fast paths, and background-tab isolation', () => {
    const homeSrc = readExt('src/popup/components/home/HomeScreen.jsx');
    const appSrc = readExt('src/popup/App.jsx');
    const fillSrc = readExt('src/popup/components/fill/FillScreen.jsx');
    const applySrc = readExt('src/popup/components/apply/AutoApplyScreen.jsx');
    const emailSrc = readExt('src/popup/components/email/AutoEmailScreen.jsx');
    const swSrc = readExt('src/background/serviceWorker.js');

    // HomeScreen listens to TAB_CONTEXT_CHANGED & DETECTION_UPDATED, uses sequence guard & Gmail fast path
    assert.match(homeSrc, /EXTENSION_MESSAGES\.TAB_CONTEXT_CHANGED/);
    assert.match(homeSrc, /EXTENSION_MESSAGES\.DETECTION_UPDATED/);
    assert.match(homeSrc, /reqIdRef/);
    assert.match(homeSrc, /skipFormScan/);
    assert.match(homeSrc, /Use Auto Email below for email outreach/);

    // App.jsx uses sequence guard, ignores background tab reloads, handles tab removal, skips Gmail
    assert.match(appSrc, /inspectReqIdRef/);
    assert.match(appSrc, /kind === 'removed'/);
    assert.match(appSrc, /skipFormScan/);

    // FillScreen strictly isolates FILL_SESSION_UPDATED, AUTOFILL_PROGRESS, DETECTION_UPDATED and skips Gmail
    assert.match(fillSrc, /if \(!activeTabIdRef\.current \|\| s\.tabId !== activeTabIdRef\.current\)\s*\{\s*return;\s*\}/);
    assert.match(fillSrc, /if \(!activeTabIdRef\.current \|\| !progressTabId \|\| progressTabId !== activeTabIdRef\.current\)/);
    assert.match(fillSrc, /if \(!activeTabIdRef\.current \|\| !detTabId \|\| detTabId !== activeTabIdRef\.current\)/);
    assert.match(fillSrc, /const skipScan = Boolean\(ctx\?\.site\?\.skipFormScan\);/);

    // AutoApplyScreen debounces TASK_UPDATED and tracks active tab context independently
    assert.match(applySrc, /taskRefreshTimerRef/);
    assert.match(applySrc, /syncActiveTabInfo/);
    assert.match(applySrc, /effectiveAgentSession/);

    // AutoEmailScreen avoids clobbering newer background queue writes on mount or AUTO_EMAIL_UPDATED
    assert.match(emailSrc, /skipNextSaveRef/);

    // Service worker skips Gmail in autoInspectNewTab, triggers lightweight inspection on tab activation,
    // and serializes GMAIL_SEND_BATCH persistence after re-reading latest draft state.
    assert.match(swSrc, /classifyWebsite\(url\)\.skipFormScan/);
    assert.match(swSrc, /chrome\.tabs\s*\.get\(activeInfo\.tabId\)/);
    assert.match(swSrc, /queuePersistState/);
  });

  it('prevents screen-recording regressions: rejects Naukri search listings / LinkedIn feed and blocks cross-site context bleed', async () => {
    const makeDoc = ({ title = '', h1 = '', siteName = '', mainText = '', links = 0 }) => ({
      title,
      querySelector: (sel) => {
        if (sel === 'h1') return h1 ? { textContent: h1, hidden: false, style: {}, getAttribute: () => null } : null;
        if (sel === 'meta[property="og:site_name"]') return siteName ? { getAttribute: () => siteName } : null;
        return null;
      },
      querySelectorAll: (sel) => {
        if (sel === 'main') return mainText ? [{ innerText: mainText, textContent: mainText, hidden: false, style: {}, getAttribute: () => null }] : [];
        if (sel.includes('/job-listings-')) return Array.from({ length: links }, () => ({}));
        return [];
      },
    });

    const naukriSearch = extractJobDetailsFromDocument({
      doc: makeDoc({
        title: 'Full Stack Developer Jobs In Bhopal - 21 Openings | Naukri.com',
        h1: 'Full Stack Developer Jobs In Bhopal',
        siteName: 'Naukri.com',
        mainText: '1 - 20 of 21 Full Stack Developer Jobs in Bhopal. All Filters. Sort by: Recommended. Send me jobs like these. '.repeat(4),
        links: 8,
      }),
      url: 'https://www.naukri.com/full-stack-developer-jobs-in-bhopal',
    });
    assert.equal(naukriSearch.pageKind, 'job_listing_page');
    assert.equal(naukriSearch.jobDescription, '');
    assert.equal(naukriSearch.companyName, '');

    const linkedinFeed = extractJobDetailsFromDocument({
      doc: makeDoc({
        title: '(20) Feed | LinkedIn',
        h1: '',
        siteName: 'LinkedIn',
        mainText: 'Start a post. Walk-in hiring drive. '.repeat(12),
      }),
      url: 'https://www.linkedin.com/feed/foryou/',
    });
    assert.equal(linkedinFeed.pageKind, 'job_listing_page');
    assert.equal(linkedinFeed.jobDescription, '');

    // Cross-tab context isolation: never inherit from a search listing or expired opener tab
    __resetJobContextStoreForTests();
    const now = Date.now();
    await saveJobContextForTab(10, {
      url: 'https://www.naukri.com/full-stack-developer-jobs-in-bhopal',
      pageKind: 'job_listing_page',
      jobTitle: 'Full Stack Developer Jobs In Bhopal',
      companyName: 'Naukri.com',
      waitingForForm: false,
    }, { nowMs: now });
    assert.equal(await linkOpenerTabContext(20, 10, { nowMs: now + 1000 }), null);
    assert.equal(
      await getRetainedJobContext(20, 'https://pathways.azimpremjifoundation.org/enablers-registration-form/new', { nowMs: now + 2000 }),
      null
    );

    // Real single-job detail tab opened recently (<= 90s) DOES carry over, but expires after 90s
    await saveJobContextForTab(30, {
      url: 'https://www.naukri.com/job-listings-java-dev-123456',
      pageKind: 'job_detail',
      jobTitle: 'Java Developer',
      companyName: 'Acme Corp',
      jobDescription: 'Build backend services in Java and Spring Boot.',
      waitingForForm: false,
    }, { nowMs: now });
    await linkOpenerTabContext(40, 30, { nowMs: now + 2000 });
    assert.equal(
      (await getRetainedJobContext(40, 'https://ats.acme.com/apply', { nowMs: now + 5000 }))?.companyName,
      'Acme Corp'
    );
    assert.equal(
      await getRetainedJobContext(40, 'https://pathways.azimpremjifoundation.org/enablers-registration-form/new', { nowMs: now + 120_000 }),
      null
    );

    // App.jsx must never fall back to another tab's activeJobContextRef and must guard openApplicationFound with openFoundReqIdRef
    const appSrc = readExt('src/popup/App.jsx');
    assert.match(appSrc, /openFoundReqIdRef/);
    assert.match(appSrc, /activeJobContextRef\.current\.tabId === tabId/);
    assert.doesNotMatch(appSrc, /getRetainedJobContext\(tabId, url\) : null\) \|\|\s*activeJobContextRef\.current/);

    // Resume upload/replace/delete propagates refresh to App.jsx, and AutoEmailScreen restores active mid-batch sending state
    assert.match(appSrc, /onResumeChanged=\{\(\) => \{\s*loadWorkspaceSummary\(\);/);
    const emailSrc = readExt('src/popup/components/email/AutoEmailScreen.jsx');
    const swSrc = readExt('src/background/serviceWorker.js');
    assert.match(emailSrc, /EXTENSION_MESSAGES\.AUTO_EMAIL_STATUS/);
    assert.match(emailSrc, /preserveSending:\s*isSendingNow/);
    assert.match(swSrc, /activeEmailBatches/);
  });
});

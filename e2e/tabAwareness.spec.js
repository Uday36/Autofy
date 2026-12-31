import { expect, test, chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EXTENSION_MESSAGES, FILL_LIFECYCLE_STATES, TASK_STATUSES, TASK_WORKFLOWS } from '../shared/constants.js';
import { startAtsFixtureServer } from './fixtures/atsServer.js';

const EXTENSION_DIST_PATH = path.resolve('extension/dist');
const API_ORIGIN = 'https://autofy-api-c94a.onrender.com';

const SIMULATED_PAGES = {
  'https://www.linkedin.com/jobs/view/1001': `<!doctype html><html><head><title>Senior React Developer | LinkedIn</title></head><body><h1>Senior React Developer</h1><div class="job-details-jobs-unified-top-card__company-name">LinkedInDemoCo</div><div class="jobs-description__content">We are looking for a Senior React Developer with Node.js, JavaScript, REST APIs, and MongoDB experience to build scalable web applications across distributed product teams and improve frontend performance.</div><button type="button">Easy Apply</button></body></html>`,
  'https://www.naukri.com/job-listings-backend-1': `<!doctype html><html><head><title>Backend Engineer Application — Naukri</title></head><body><h1>Backend Engineer Application</h1><form><label for="n_name">Full Name *</label><input id="n_name" name="name" type="text" required /><label for="n_email">Email *</label><input id="n_email" name="email" type="email" required /><label for="n_phone">Phone *</label><input id="n_phone" name="phone" type="tel" required /><button type="submit">Submit application</button></form></body></html>`,
  'https://mail.google.com/mail/u/0/': `<!doctype html><html><head><title>Inbox (3) - demo@gmail.com - Gmail</title></head><body><div>Gmail Inbox</div><input type="text" aria-label="Search mail" /><textarea aria-label="Message Body"></textarea></body></html>`,
  'https://example-blog.org/articles/js': `<!doctype html><html><head><title>Tech Blog — Normal Browsing</title></head><body><h1>Welcome to my blog</h1><p>Just a regular engineering article with no job posting or application form.</p></body></html>`,
  'https://www.naukri.com/full-stack-developer-jobs-in-bhopal': `<!doctype html><html><head><title>Full Stack Developer Jobs In Bhopal - 21 Openings | Naukri.com</title><meta property="og:site_name" content="Naukri.com" /></head><body><main><h1>Full Stack Developer Jobs In Bhopal</h1><p>1 - 20 of 21 Full Stack Developer Jobs in Bhopal. All Filters. Sort by: Recommended. Send me jobs like these.</p><a href="/job-listings-1">Trainee Software Developer</a><a href="/job-listings-2">Dot Net Developer</a><a href="/job-listings-3">OutSystems Developer</a><a href="/job-listings-4">Software Engineer</a><a href="/job-listings-5">Backend Developer</a></main></body></html>`,
  'https://innoease.com/career/': `<!doctype html><html><head><title>Innoease | Career</title></head><body><main><h1>Explore Your Future with Us</h1><p>Innovative projects that push technological boundaries daily. Featured Positions: Microsoft Dynamics Developer, Business Development Manager.</p></main></body></html>`,
  'https://pathways.azimpremjifoundation.org/enablers-registration-form/new': `<!doctype html><html><head><title>Enablers registration form</title></head><body><h1>Azim Premji Foundation</h1><form><label for="ap_resume">Resume *</label><input id="ap_resume" type="file" /><label for="ap_name">Full name as per Aadhaar card *</label><input id="ap_name" type="text" required /><label for="ap_phone">Phone number *</label><input id="ap_phone" type="tel" required /><label for="ap_email">Email address *</label><input id="ap_email" type="email" required /><label for="ap_dob">Date of birth *</label><input id="ap_dob" type="date" required /><button type="submit">Submit</button></form></body></html>`,
  'https://innoapp.azurewebsites.net/Career/Apply': `<!doctype html><html><head><title>Apply</title></head><body><h1>Job Application</h1><form><label for="in_name">Full Name</label><input id="in_name" type="text" required /><label for="in_email">Email</label><input id="in_email" type="email" required /><label for="in_mobile">Mobile</label><input id="in_mobile" type="tel" required /><label for="in_loc">Current Location (City)</label><input id="in_loc" type="text" /><button type="submit">Submit</button></form></body></html>`,
  'https://www.linkedin.com/feed/foryou/': `<!doctype html><html><head><title>(20) Feed | LinkedIn</title><meta property="og:site_name" content="LinkedIn" /></head><body><main><p>Start a post. Walk-in Hiring Drive for B.Tech graduates. Connect the dots in order. Solve Zip. `.repeat(6) + `</p></main></body></html>`,
};

test.describe('Autofy Tab Awareness, Per-Tab Isolation & Background Continuation (E2E)', () => {
  let server;
  let context;
  let sw;
  let extId;
  let tempExt;
  let tempProfile;
  let panelWinPage;
  let panelWindowId;
  let emailSendMode = 'ok';
  let emailSendCalls = 0;

  async function openPanelPopupWindow() {
    // Open the side-panel UI in its own dedicated popup window so Chrome tabs in the
    // normal browser window remain the real active tabs returned by queryActiveBrowserTab().
    const url = `chrome-extension://${extId}/index.html?view=sidepanel`;
    const popupPromise = context.waitForEvent('page', {
      predicate: (p) => p.url().startsWith(`chrome-extension://${extId}/index.html`),
      timeout: 10_000,
    });
    const created = await sw.evaluate(
      async (u) => chrome.windows.create({ url: u, type: 'popup', width: 420, height: 760, focused: false }),
      url
    );
    const page = await popupPromise;
    await page.waitForLoadState('domcontentloaded');
    return { page, windowId: created.id };
  }

  async function getTabIdByUrl(urlPrefix) {
    return sw.evaluate(async (prefix) => {
      const tabs = await chrome.tabs.query({});
      return tabs.find((t) => String(t.url || '').startsWith(prefix))?.id ?? null;
    }, urlPrefix);
  }

  async function activateTab(tabId) {
    await sw.evaluate(async (id) => {
      await chrome.tabs.update(id, { active: true });
    }, tabId);
  }

  test.beforeAll(async () => {
    server = await startAtsFixtureServer();
    tempExt = fs.mkdtempSync(path.join(os.tmpdir(), 'autofy-tab-e2e-ext-'));
    tempProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'autofy-tab-e2e-prof-'));
    fs.cpSync(EXTENSION_DIST_PATH, tempExt, { recursive: true });

    // Only inside this disposable temp copy: allow local fixture server + routed synthetic test origins.
    // Production extension/dist remains strictly untouched!
    const mfPath = path.join(tempExt, 'manifest.json');
    const mf = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
    mf.host_permissions = Array.from(
      new Set([
        ...(mf.host_permissions || []),
        'http://127.0.0.1/*',
        'https://www.linkedin.com/*',
        'https://www.naukri.com/*',
        'https://mail.google.com/*',
        'https://example-blog.org/*',
        'https://innoease.com/*',
        'https://pathways.azimpremjifoundation.org/*',
        'https://innoapp.azurewebsites.net/*',
      ])
    );
    fs.writeFileSync(mfPath, JSON.stringify(mf, null, 2));

    context = await chromium.launchPersistentContext(tempProfile, {
      headless: false,
      args: [
        `--disable-extensions-except=${tempExt}`,
        `--load-extension=${tempExt}`,
        '--no-first-run',
        '--no-default-browser-check',
      ],
    });

    // Mock all external test origins so zero real network traffic leaves the machine.
    await context.route('https://www.linkedin.com/**', (route) => {
      const url = route.request().url();
      const body = url.includes('/feed/')
        ? SIMULATED_PAGES['https://www.linkedin.com/feed/foryou/']
        : SIMULATED_PAGES['https://www.linkedin.com/jobs/view/1001'];
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body });
    });
    await context.route('https://www.naukri.com/**', (route) => {
      const url = route.request().url();
      const body = url.includes('full-stack-developer-jobs-in-bhopal')
        ? SIMULATED_PAGES['https://www.naukri.com/full-stack-developer-jobs-in-bhopal']
        : SIMULATED_PAGES['https://www.naukri.com/job-listings-backend-1'];
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body });
    });
    await context.route('https://innoease.com/**', (route) =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: SIMULATED_PAGES['https://innoease.com/career/'] })
    );
    await context.route('https://pathways.azimpremjifoundation.org/**', (route) =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: SIMULATED_PAGES['https://pathways.azimpremjifoundation.org/enablers-registration-form/new'] })
    );
    await context.route('https://innoapp.azurewebsites.net/**', (route) =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: SIMULATED_PAGES['https://innoapp.azurewebsites.net/Career/Apply'] })
    );
    await context.route('https://mail.google.com/**', (route) =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: SIMULATED_PAGES['https://mail.google.com/mail/u/0/'] })
    );
    await context.route('https://example-blog.org/**', (route) =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: SIMULATED_PAGES['https://example-blog.org/articles/js'] })
    );

    // Mock Autofy backend API (clearly labeled mocked backend in final report).
    await context.route(`${API_ORIGIN}/**`, async (route) => {
      const url = route.request().url();
      if (url.includes('/api/auth/me')) {
        return route.fulfill({ json: { user: { id: 'u_e2e_1', email: 'e2e@example.com', status: 'active' } } });
      }
      if (url.includes('/api/auth/logout')) {
        return route.fulfill({ json: { ok: true } });
      }
      if (url.includes('/api/profile')) {
        return route.fulfill({ json: { profile: { personal: { fullName: 'E2E Tester', email: 'e2e@example.com', phone: '+919876543210' } } } });
      }
      if (url.includes('/api/resumes/current')) {
        return route.fulfill({ json: { resume: { id: 'r_e2e', originalFileName: 'E2E_Resume.pdf', updatedAt: '2026-12-30T00:00:00Z' } } });
      }
      if (url.includes('/api/personal-library/snapshot')) {
        return route.fulfill({ json: { questions: [], answers: [], links: [] } });
      }
      if (url.includes('/api/answer-memory')) {
        return route.fulfill({ json: { items: [] } });
      }
      if (url.includes('/api/jobs/discover')) {
        return route.fulfill({ json: { jobs: [], page: 1, hasMore: false, totalFound: 0, totalAvailable: 0 } });
      }
      if (url.includes('/api/jobs/actions')) {
        return route.fulfill({ json: { actions: [] } });
      }
      if (url.includes('/api/application-emails/gmail-status')) {
        return route.fulfill({ json: { connected: true, scope: 'gmail.send' } });
      }
      if (url.includes('/api/application-emails/gmail-send')) {
        emailSendCalls += 1;
        if (emailSendMode === 'delay_fail') {
          await new Promise((r) => setTimeout(r, 300));
          return route.fulfill({ status: 503, json: { error: 'Mocked Gmail outage' } });
        }
        await new Promise((r) => setTimeout(r, 150));
        return route.fulfill({
          json: {
            ok: true,
            sent: true,
            messageId: `mock_msg_${emailSendCalls}`,
            sentAt: new Date().toISOString(),
          },
        });
      }
      if (url.includes('/api/tasks')) {
        return route.fulfill({ json: { ok: true, tasks: [] } });
      }
      return route.fulfill({ json: { ok: true } });
    });

    sw = context.serviceWorkers()[0];
    if (!sw) sw = await context.waitForEvent('serviceworker', { timeout: 15_000 });
    extId = new URL(sw.url()).host;

    await sw.evaluate(async () => {
      await chrome.storage.local.set({
        fillo_auth_session: {
          accessToken: 'mock_access_token_e2e',
          refreshToken: 'mock_refresh_token_e2e',
          accessTokenExpiresAt: Date.now() + 3600_000,
          user: { id: 'u_e2e_1', email: 'e2e@example.com', status: 'active' },
        },
        'autofy_ui_preferences:u_e2e_1': {
          autofillConsentGranted: true,
          aiAnswersOptIn: false,
          autofillMode: 'auto_high_confidence',
        },
      });
    });

    const opened = await openPanelPopupWindow();
    panelWinPage = opened.page;
    panelWindowId = opened.windowId;
    await panelWinPage.waitForSelector('text=Tailor to Fill', { timeout: 10_000 });
  });

  test.afterAll(async () => {
    await context?.close().catch(() => {});
    await server?.close().catch(() => {});
    if (tempExt) fs.rmSync(tempExt, { recursive: true, force: true });
    if (tempProfile) fs.rmSync(tempProfile, { recursive: true, force: true });
  });

  test('TESTS A-C & G: real tab switching (LinkedIn -> Naukri -> Gmail -> Blog -> LinkedIn) and reload sync with zero stale state', async () => {
    const tabBlog = await context.newPage();
    await tabBlog.goto('https://example-blog.org/articles/js', { waitUntil: 'domcontentloaded' });
    const tabLi = await context.newPage();
    await tabLi.goto('https://www.linkedin.com/jobs/view/1001', { waitUntil: 'domcontentloaded' });
    const tabNk = await context.newPage();
    await tabNk.goto('https://www.naukri.com/job-listings-backend-1', { waitUntil: 'domcontentloaded' });
    const tabGm = await context.newPage();
    await tabGm.goto('https://mail.google.com/mail/u/0/', { waitUntil: 'domcontentloaded' });

    const blogId = await getTabIdByUrl('https://example-blog.org');
    const liId = await getTabIdByUrl('https://www.linkedin.com');
    const nkId = await getTabIdByUrl('https://www.naukri.com');
    const gmId = await getTabIdByUrl('https://mail.google.com');
    expect([blogId, liId, nkId, gmId].every(Boolean)).toBe(true);

    // 1. Switch to LinkedIn job — must detect job posting (not "No job on LinkedIn")
    await activateTab(liId);
    await expect
      .poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/JOB POSTING DETECTED\s*·\s*LINKEDIN|Job Description Detected|Senior React Developer/i);

    // 2. Switch to Naukri application form — auto-detection may open ApplicationFoundScreen or update Home status
    await activateTab(nkId);
    await expect
      .poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/Backend Engineer|Application form found|Naukri/i);

    // 3. Switch to Gmail — must clear Naukri state and show Gmail fast path without scanning
    await activateTab(gmId);
    await expect
      .poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/Gmail open/i);
    const gmailText = await panelWinPage.innerText('main');
    expect(gmailText).toContain('Use Auto Email below for email outreach.');
    expect(gmailText).not.toMatch(/Backend Engineer|Application form found/i);

    // Confirm service worker skipped content-script injection on Gmail
    const gmailHasObserver = await sw.evaluate(async (id) => {
      try {
        const res = await chrome.tabs.sendMessage(id, { type: 'AUTOFY_DETECTION_PING' });
        return Boolean(res?.ok);
      } catch {
        return false;
      }
    }, gmId);
    expect(gmailHasObserver).toBe(false);

    // 4. Switch to normal blog page — must NOT carry Gmail or Naukri status
    await activateTab(blogId);
    await expect
      .poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/No job on example-blog\.org/i);

    // 5. Switch back to LinkedIn — restores LinkedIn accurately
    await activateTab(liId);
    await expect
      .poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/JOB POSTING DETECTED\s*·\s*LINKEDIN|Job Description Detected|Senior React Developer/i);

    // TEST G: Reload Naukri tab and verify restoration
    await activateTab(nkId);
    await tabNk.reload({ waitUntil: 'domcontentloaded' });
    await expect
      .poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 6000 })
      .toMatch(/Backend Engineer|Application form found|Naukri/i);

    // Return to blog so subsequent tests start cleanly
    await activateTab(blogId);
    await tabLi.close();
    await tabNk.close();
    await tabGm.close();
    await tabBlog.close();
  });

  test('TESTS E & H: independent per-tab Fill sessions survive switching, and closing one tab keeps other tab + Auto Apply intact', async () => {
    const tabA = await context.newPage();
    await tabA.goto(`${server.baseUrl}/greenhouse`, { waitUntil: 'domcontentloaded' });
    const tabB = await context.newPage();
    await tabB.goto(`${server.baseUrl}/lever`, { waitUntil: 'domcontentloaded' });

    const idA = await getTabIdByUrl(`${server.baseUrl}/greenhouse`);
    const idB = await getTabIdByUrl(`${server.baseUrl}/lever`);

    await panelWinPage.evaluate(async ({ a, b, base, ls, ts, tw }) => {
      await chrome.runtime.sendMessage({
        type: 'AUTOFY_FILL_SESSION_UPDATE',
        tabId: a,
        patch: { url: `${base}/greenhouse`, lifecycleState: ls.WAITING_USER_INPUT, stepCount: 1, lastSummary: { filled: 4, skipped: 0 } },
      });
      await chrome.runtime.sendMessage({
        type: 'AUTOFY_FILL_SESSION_UPDATE',
        tabId: b,
        patch: { url: `${base}/lever`, lifecycleState: ls.FILLING, stepCount: 2, lastSummary: { filled: 6, skipped: 1 } },
      });
      await chrome.runtime.sendMessage({
        type: 'AUTOFY_TASK_REGISTER',
        task: { taskId: 'task_keep_alive', workflow: tw.AUTO_APPLY, mode: 'assisted', status: ts.RUNNING, tabId: 999999, message: 'Active task' },
      });
    }, { a: idA, b: idB, base: server.baseUrl, ls: FILL_LIFECYCLE_STATES, ts: TASK_STATUSES, tw: TASK_WORKFLOWS });

    const sessCheck = await panelWinPage.evaluate(async ({ a, b }) => {
      const sA = await chrome.runtime.sendMessage({ type: 'AUTOFY_FILL_SESSION_GET', tabId: a });
      const sB = await chrome.runtime.sendMessage({ type: 'AUTOFY_FILL_SESSION_GET', tabId: b });
      return { sA: sA?.session, sB: sB?.session };
    }, { a: idA, b: idB });

    expect(sessCheck.sA?.lastSummary?.filled).toBe(4);
    expect(sessCheck.sB?.lastSummary?.filled).toBe(6);

    // TEST H: Close Tab A — only Tab A session is removed; Tab B and Auto Apply task persist!
    await tabA.close();
    await expect
      .poll(async () => {
        const res = await panelWinPage.evaluate(async ({ a, b }) => ({
          a: (await chrome.runtime.sendMessage({ type: 'AUTOFY_FILL_SESSION_GET', tabId: a }))?.session,
          b: (await chrome.runtime.sendMessage({ type: 'AUTOFY_FILL_SESSION_GET', tabId: b }))?.session,
          tasks: (await chrome.runtime.sendMessage({ type: 'AUTOFY_TASK_LIST' }))?.tasks || [],
        }), { a: idA, b: idB });
        return { aGone: res.a === null, bFilled: res.b?.lastSummary?.filled, keepTask: res.tasks.find((t) => t.taskId === 'task_keep_alive')?.status };
      }, { timeout: 5000 })
      .toEqual({ aGone: true, bFilled: 6, keepTask: TASK_STATUSES.RUNNING });

    await tabB.close();
  });

  test('TESTS D & J: background GMAIL_SEND_BATCH finishes after panel closes (mocked backend) and keeps failed item on 503 outage', async () => {
    emailSendMode = 'ok';
    emailSendCalls = 0;

    // 1. Trigger background batch, then CLOSE the popup panel immediately
    const ack = await panelWinPage.evaluate(async () => {
      return chrome.runtime.sendMessage({
        type: 'AUTOFY_GMAIL_SEND_BATCH',
        queue: [
          {
            id: 'qm_1',
            recipientEmail: 'recruiter@example.com',
            subject: 'Application — Software Engineer',
            body: 'Hello team, sharing my profile.',
            attachResume: false,
            status: 'pending',
            idempotencyKey: 'idem_e2e_batch_1',
          },
        ],
        targetIds: ['qm_1'],
        sentKeyHistory: [],
        batchSentCount: 0,
      });
    });
    expect(ack?.ok).toBe(true);
    expect(ack?.accepted).toBe(true);

    // Close panel mid-flight
    await panelWinPage.close();

    // Wait for SW background runner to complete and persist success
    await expect
      .poll(async () => {
        const stored = await sw.evaluate(() => chrome.storage.local.get('autofy_auto_email_state_v2:u_e2e_1'));
        const st = stored['autofy_auto_email_state_v2:u_e2e_1'];
        return { queueLen: st?.queue?.length ?? -1, sentCount: st?.lastBatchSuccess?.count ?? 0 };
      }, { timeout: 5000 })
      .toEqual({ queueLen: 0, sentCount: 1 });

    // Reopen panel and verify TEST F durable Auto Apply task survived panel close too
    const reopened = await openPanelPopupWindow();
    panelWinPage = reopened.page;
    panelWindowId = reopened.windowId;
    await panelWinPage.waitForSelector('text=Tailor to Fill', { timeout: 10_000 });

    const persistedTasks = await panelWinPage.evaluate(async () =>
      (await chrome.runtime.sendMessage({ type: 'AUTOFY_TASK_LIST' }))?.tasks || []
    );
    expect(persistedTasks.some((t) => t.taskId === 'task_keep_alive')).toBe(true);

    // TEST J: Delayed 503 outage must NOT report success or delete the queued item!
    emailSendMode = 'delay_fail';
    const failAck = await panelWinPage.evaluate(async () =>
      chrome.runtime.sendMessage({
        type: 'AUTOFY_GMAIL_SEND_BATCH',
        queue: [
          {
            id: 'qm_fail_1',
            recipientEmail: 'fail@example.com',
            subject: 'Retry test',
            body: 'Should stay failed on 503.',
            attachResume: false,
            status: 'pending',
            idempotencyKey: 'idem_e2e_fail_1',
          },
        ],
        targetIds: ['qm_fail_1'],
        sentKeyHistory: [],
        batchSentCount: 0,
      })
    );
    expect(failAck?.accepted).toBe(true);

    await expect
      .poll(async () => {
        const stored = await sw.evaluate(() => chrome.storage.local.get('autofy_auto_email_state_v2:u_e2e_1'));
        const st = stored['autofy_auto_email_state_v2:u_e2e_1'];
        return {
          queueLen: st?.queue?.length ?? 0,
          status: st?.queue?.[0]?.status || '',
          successPayload: st?.lastBatchSuccess ?? null,
        };
      }, { timeout: 5000 })
      .toEqual({ queueLen: 1, status: 'failed', successPayload: null });
    emailSendMode = 'ok';
  });

  test('SCREEN RECORDING REPRO: Naukri search -> Innoease career -> Azim Premji form -> Innoapp form -> LinkedIn Feed (zero cross-tab bleed)', async () => {
    // Re-authenticate as u_e2e_1 for this isolated flow
    await sw.evaluate(async () => {
      await chrome.storage.local.set({
        fillo_auth_session: {
          accessToken: 'mock_access_token_e2e',
          refreshToken: 'mock_refresh_token_e2e',
          accessTokenExpiresAt: Date.now() + 3600_000,
          user: { id: 'u_e2e_1', email: 'e2e@example.com', status: 'active' },
        },
      });
    });

    const tabNkSearch = await context.newPage();
    await tabNkSearch.goto('https://www.naukri.com/full-stack-developer-jobs-in-bhopal', { waitUntil: 'domcontentloaded' });
    const tabCareer = await context.newPage();
    await tabCareer.goto('https://innoease.com/career/', { waitUntil: 'domcontentloaded' });
    const tabApf = await context.newPage();
    await tabApf.goto('https://pathways.azimpremjifoundation.org/enablers-registration-form/new', { waitUntil: 'domcontentloaded' });
    const tabInno = await context.newPage();
    await tabInno.goto('https://innoapp.azurewebsites.net/Career/Apply', { waitUntil: 'domcontentloaded' });
    const tabFeed = await context.newPage();
    await tabFeed.goto('https://www.linkedin.com/feed/foryou/', { waitUntil: 'domcontentloaded' });

    const nkSearchId = await getTabIdByUrl('https://www.naukri.com/full-stack-developer-jobs-in-bhopal');
    const careerId = await getTabIdByUrl('https://innoease.com/career/');
    const apfId = await getTabIdByUrl('https://pathways.azimpremjifoundation.org');
    const innoId = await getTabIdByUrl('https://innoapp.azurewebsites.net');
    const feedId = await getTabIdByUrl('https://www.linkedin.com/feed/');

    // 1. Naukri search listing MUST NOT show "JOB POSTING DETECTED"
    await activateTab(nkSearchId);
    await expect
      .poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/NO JOB ON NAUKRI|Open a specific job posting/i);
    expect(await panelWinPage.innerText('main')).not.toMatch(/JOB POSTING DETECTED/i);

    // 2. Innoease career page clears Naukri and shows No job on innoease.com
    await activateTab(careerId);
    await expect
      .poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/NO JOB ON INNOEASE\.COM/i);

    // 3. Azim Premji application form MUST open ApplicationFoundScreen WITHOUT "Naukri.com" or false attached JD
    await activateTab(apfId);
    await expect
      .poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/Application form found/i);
    const apfText = await panelWinPage.innerText('main');
    expect(apfText).not.toMatch(/Naukri\.com/i);
    expect(apfText).not.toMatch(/Job description attached/i);

    // 4. Innoapp application form MUST replace Azim Premji cleanly
    await activateTab(innoId);
    await expect
      .poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/Application form found/i);
    expect(await panelWinPage.innerText('main')).not.toMatch(/Azim Premji|Enablers registration|Naukri\.com/i);

    // 5. LinkedIn Feed MUST clear ApplicationFoundScreen and NOT show job posting or old form
    await activateTab(feedId);
    await expect
      .poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/NO JOB ON LINKEDIN/i);
    expect(await panelWinPage.innerText('main')).not.toMatch(/Application form found|JOB POSTING DETECTED|Naukri/i);

    await tabNkSearch.close();
    await tabCareer.close();
    await tabApf.close();
    await tabInno.close();
    await tabFeed.close();
  });

  test('TEST I: switching accounts prevents leaking tasks, Fill sessions, or preferences across users', async () => {
    await sw.evaluate(async () => {
      await chrome.storage.local.set({
        fillo_auth_session: {
          accessToken: 'mock_access_token_u2',
          refreshToken: 'mock_refresh_token_u2',
          accessTokenExpiresAt: Date.now() + 3600_000,
          user: { id: 'u_e2e_2', email: 'other@example.com', status: 'active' },
        },
      });
    });

    const u2Check = await panelWinPage.evaluate(async () => {
      const tasks = (await chrome.runtime.sendMessage({ type: 'AUTOFY_TASK_LIST' }))?.tasks || [];
      const fills = (await chrome.runtime.sendMessage({ type: 'AUTOFY_FILL_SESSION_LIST' }))?.sessions || [];
      return { tasks, fills };
    });

    expect(u2Check.tasks).toEqual([]);
    expect(u2Check.fills).toEqual([]);
    void panelWindowId;
    void EXTENSION_MESSAGES;
  });

  test('FIVE-TAB UI ISOLATION: Tab 1 Auto Email, Tab 2 Auto Apply, Tabs 3-4 Fill, Tab 5 new tab Home, reload, panel reopen & Tab 6 Home', async () => {
    // Re-authenticate cleanly as u_e2e_1 and clear prior UI states
    await sw.evaluate(async () => {
      await chrome.storage.local.set({
        fillo_auth_session: {
          accessToken: 'mock_access_token_e2e',
          refreshToken: 'mock_refresh_token_e2e',
          accessTokenExpiresAt: Date.now() + 3600_000,
          user: { id: 'u_e2e_1', email: 'e2e@example.com', status: 'active' },
        },
      });
      await chrome.storage.session?.remove?.('autofy_tab_ui_states');
    });

    // Open 4 distinct initial tabs (including LinkedIn + ChatGPT-like blog + 2 distinct ATS forms)
    const tab1 = await context.newPage();
    await tab1.goto('https://www.linkedin.com/feed/foryou/', { waitUntil: 'domcontentloaded' });
    const tab2 = await context.newPage();
    await tab2.goto('https://www.linkedin.com/jobs/view/1001', { waitUntil: 'domcontentloaded' });
    const tab3 = await context.newPage();
    await tab3.goto(`${server.baseUrl}/greenhouse`, { waitUntil: 'domcontentloaded' });
    const tab4 = await context.newPage();
    await tab4.goto(`${server.baseUrl}/lever`, { waitUntil: 'domcontentloaded' });

    const id1 = await getTabIdByUrl('https://www.linkedin.com/feed/');
    const id2 = await getTabIdByUrl('https://www.linkedin.com/jobs/view/1001');
    const id3 = await getTabIdByUrl(`${server.baseUrl}/greenhouse`);
    const id4 = await getTabIdByUrl(`${server.baseUrl}/lever`);
    expect([id1, id2, id3, id4].every(Boolean)).toBe(true);

    // Tab 1: Open Auto Email
    await activateTab(id1);
    await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 5000 }).toMatch(/Tailor to Fill|NO JOB ON LINKEDIN/i);
    await panelWinPage.getByRole('button', { name: 'Auto Email' }).click();
    await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 5000 }).toMatch(/Generate Email/i);

    // Tab 2: Open Auto Apply & register a safe Auto Apply task
    await activateTab(id2);
    await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 5000 }).not.toMatch(/Generate Email/i);
    await panelWinPage.getByRole('button', { name: 'Auto Apply' }).click();
    await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 5000 }).toMatch(/For you|Auto Apply|Autonomous/i);
    await panelWinPage.evaluate(async ({ tId, ts, tw }) => {
      await chrome.runtime.sendMessage({
        type: 'AUTOFY_TASK_REGISTER',
        task: {
          taskId: 'five_tab_apply_task',
          workflow: tw.AUTO_APPLY,
          mode: 'assisted',
          status: ts.RUNNING,
          tabId: tId,
          message: 'Five-tab test running',
        },
      });
    }, { tId: id2, ts: TASK_STATUSES, tw: TASK_WORKFLOWS });

    // Tab 3: Open Fill Application with its own session
    await activateTab(id3);
    await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 5000 }).toMatch(/Application form found|Fill Application/i);
    await panelWinPage.evaluate(async ({ tId, base, ls }) => {
      await chrome.runtime.sendMessage({
        type: 'AUTOFY_FILL_SESSION_UPDATE',
        tabId: tId,
        patch: { url: `${base}/greenhouse`, lifecycleState: ls.WAITING_USER_INPUT, stepCount: 1, lastSummary: { filled: 3, skipped: 0 } },
      });
    }, { tId: id3, base: server.baseUrl, ls: FILL_LIFECYCLE_STATES });
    await panelWinPage.getByRole('button', { name: 'Fill Application' }).first().click();
    await expect.poll(async () => panelWinPage.locator('nav [aria-current="page"]').count(), { timeout: 5000 }).toBe(0);
    await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 5000 }).not.toMatch(/Generate Email/i);

    // Tab 4: Open Fill Application with a different session
    await activateTab(id4);
    await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 5000 }).toMatch(/Application form found|Fill Application/i);
    await panelWinPage.evaluate(async ({ tId, base, ls }) => {
      await chrome.runtime.sendMessage({
        type: 'AUTOFY_FILL_SESSION_UPDATE',
        tabId: tId,
        patch: { url: `${base}/lever`, lifecycleState: ls.FILLING, stepCount: 2, lastSummary: { filled: 7, skipped: 1 } },
      });
    }, { tId: id4, base: server.baseUrl, ls: FILL_LIFECYCLE_STATES });
    await panelWinPage.getByRole('button', { name: 'Fill Application' }).first().click();
    await expect.poll(async () => panelWinPage.locator('nav [aria-current="page"]').count(), { timeout: 5000 }).toBe(0);

    // Open Tab 5 (genuinely new website tab — analogous to opening ChatGPT)
    const tab5 = await context.newPage();
    await tab5.goto('https://example-blog.org/articles/js', { waitUntil: 'domcontentloaded' });
    const id5 = await getTabIdByUrl('https://example-blog.org');
    await activateTab(id5);

    // MUST show Fill Application Home with Tab 5's own website context — NEVER Auto Email or Auto Apply!
    await expect.poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/NO JOB ON example-blog\.org/i);
    const tab5Text = await panelWinPage.innerText('main');
    expect(tab5Text).toMatch(/Tailor to Fill/i);
    expect(tab5Text).not.toMatch(/Generate Email/i);
    expect(await panelWinPage.locator('nav [aria-current="page"]').count()).toBe(0);

    // Repeatedly switch between ALL 5 tabs and verify exact screen restoration
    for (let round = 0; round < 2; round += 1) {
      await activateTab(id1);
      await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 5000 }).toMatch(/Generate Email/i);

      await activateTab(id2);
      await expect.poll(async () => panelWinPage.locator('nav button:has-text("Auto Apply")').getAttribute('aria-current'), { timeout: 5000 }).toBe('page');

      await activateTab(id3);
      await expect.poll(async () => panelWinPage.locator('nav [aria-current="page"]').count(), { timeout: 5000 }).toBe(0);
      await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 5000 }).not.toMatch(/Generate Email|Tailor to Fill/i);

      await activateTab(id4);
      await expect.poll(async () => panelWinPage.locator('nav [aria-current="page"]').count(), { timeout: 5000 }).toBe(0);
      await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 5000 }).not.toMatch(/Generate Email|Tailor to Fill/i);

      await activateTab(id5);
      await expect.poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
        .toMatch(/NO JOB ON example-blog\.org/i);
    }

    // Confirm background Auto Apply task AND both Fill sessions were NOT interrupted
    const integrity = await panelWinPage.evaluate(async ({ a, b }) => {
      const sA = (await chrome.runtime.sendMessage({ type: 'AUTOFY_FILL_SESSION_GET', tabId: a }))?.session;
      const sB = (await chrome.runtime.sendMessage({ type: 'AUTOFY_FILL_SESSION_GET', tabId: b }))?.session;
      const tasks = (await chrome.runtime.sendMessage({ type: 'AUTOFY_TASK_LIST' }))?.tasks || [];
      return {
        sAFilled: sA?.lastSummary?.filled,
        sBFilled: sB?.lastSummary?.filled,
        taskStatus: tasks.find((t) => t.taskId === 'five_tab_apply_task')?.status,
      };
    }, { a: id3, b: id4 });
    expect(integrity).toEqual({ sAFilled: 3, sBFilled: 7, taskStatus: TASK_STATUSES.RUNNING });

    // Close and reopen the side panel on Tab 1 -> MUST restore Auto Email
    await activateTab(id1);
    await panelWinPage.close();
    const reopenedOnTab1 = await openPanelPopupWindow();
    panelWinPage = reopenedOnTab1.page;
    panelWindowId = reopenedOnTab1.windowId;
    await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 10_000 }).toMatch(/Generate Email/i);

    // Reload Tab 1 -> MUST stay on Auto Email
    await tab1.reload({ waitUntil: 'domcontentloaded' });
    await expect.poll(async () => panelWinPage.innerText('main'), { timeout: 6000 }).toMatch(/Generate Email/i);

    // Switch to Tab 5 and reload Tab 5 -> MUST stay on Home
    await activateTab(id5);
    await tab5.reload({ waitUntil: 'domcontentloaded' });
    await expect.poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 6000 })
      .toMatch(/NO JOB ON example-blog\.org/i);

    // Open Tab 6 (another new tab) -> MUST start on Fill Application Home
    const tab6 = await context.newPage();
    await tab6.goto('https://innoease.com/career/', { waitUntil: 'domcontentloaded' });
    const id6 = await getTabIdByUrl('https://innoease.com/career/');
    await activateTab(id6);
    await expect.poll(async () => (await panelWinPage.innerText('main')).replace(/\s+/g, ' '), { timeout: 5000 })
      .toMatch(/NO JOB ON innoease\.com/i);
    expect(await panelWinPage.innerText('main')).toMatch(/Tailor to Fill/i);

    await tab1.close();
    await tab2.close();
    await tab3.close();
    await tab4.close();
    await tab5.close();
    await tab6.close();
  });
});

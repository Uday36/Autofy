import { expect, test, chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AGENT_STAGES, EXTENSION_MESSAGES, TASK_STATUSES, TASK_WORKFLOWS } from '../shared/constants.js';

const EXTENSION_DIST_PATH = path.resolve('extension/dist');
const API_ORIGIN = 'https://autofy-api-c94a.onrender.com';

const FIXTURE_ORIGIN = 'https://autofy-fixture-jobs.example';

const LISTING_HTML = `<!doctype html><html><head><title>Software Engineer Jobs in Bengaluru</title></head><body>
  <h1>Software Engineer Jobs in Bengaluru</h1>
  <div class="sponsored" data-ad="true">
    <div class="job-card"><h3>Promoted Backend Engineer</h3><a href="/promo/999">Apply Now</a></div>
  </div>
  <div class="job-card" data-job-id="101">
    <h3>Frontend Developer</h3>
    <span class="company-name">Beta Labs</span>
    <span class="job-location">Pune</span>
    <a href="/jobs/view/101">View Details</a>
  </div>
  <div class="job-card" data-job-id="202">
    <h3>Backend Engineer</h3>
    <span class="company-name">Acme Corp</span>
    <span class="job-location">Bengaluru</span>
    <a href="/jobs/view/202">Backend Engineer</a>
  </div>
</body></html>`;

const DETAIL_DELAYED_MODAL_HTML = `<!doctype html><html><head><title>Backend Engineer — Acme Corp</title></head><body>
  <main class="jobs-details">
    <h1>Backend Engineer</h1>
    <p>Acme Corp · Bengaluru · Node.js, MongoDB, REST APIs.</p>
    <div id="cta-slot"></div>
    <div id="modal-slot"></div>
  </main>
  <script>
    window.__submitClicked = false;
    setTimeout(() => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'quick-apply-btn';
      btn.textContent = 'Quick Apply';
      btn.addEventListener('click', () => {
        document.getElementById('modal-slot').innerHTML =
          '<div role="dialog" aria-modal="true"><h2>Application — Backend Engineer</h2>' +
          '<form><label for="f_name">Full Name</label><input id="f_name" name="name" type="text" required />' +
          '<label for="f_email">Email</label><input id="f_email" name="email" type="email" required />' +
          '<button type="submit" id="final-submit">Submit Application</button></form></div>';
        document.getElementById('final-submit').addEventListener('click', (e) => {
          e.preventDefault();
          window.__submitClicked = true;
        });
      });
      document.getElementById('cta-slot').appendChild(btn);
    }, 650);
  </script>
</body></html>`;

const NEW_TAB_APPLY_HTML = `<!doctype html><html><head><title>External Role — Gamma</title></head><body>
  <main class="jobs-details">
    <h1>Full Stack Engineer</h1>
    <a id="ext-apply" href="${FIXTURE_ORIGIN}/external-ats/apply" target="_blank">Apply on company site</a>
  </main>
</body></html>`;

const EXTERNAL_ATS_FORM_HTML = `<!doctype html><html><head><title>Gamma Careers — Apply</title></head><body>
  <h1>Gamma Careers Application</h1>
  <form>
    <label for="g_name">Full Name</label><input id="g_name" name="name" type="text" required />
    <label for="g_email">Email</label><input id="g_email" name="email" type="email" required />
    <button type="submit" id="g_submit">Submit Application</button>
  </form>
</body></html>`;

const EXPIRED_JOB_HTML = `<!doctype html><html><head><title>Expired Role</title></head><body>
  <main><h1>No longer accepting applications</h1><p>This job has expired.</p></main>
</body></html>`;

test.describe('Auto Apply Intelligence — Real Chromium MV3 Runtime (Mocked Origins)', () => {
  let context;
  let sw;
  let extId;
  let tempExt;
  let tempProfile;

  test.beforeAll(async () => {
    tempExt = fs.mkdtempSync(path.join(os.tmpdir(), 'autofy-aa-e2e-ext-'));
    tempProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'autofy-aa-e2e-prof-'));
    fs.cpSync(EXTENSION_DIST_PATH, tempExt, { recursive: true });

    const mfPath = path.join(tempExt, 'manifest.json');
    const mf = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
    mf.host_permissions = Array.from(
      new Set([...(mf.host_permissions || []), `${FIXTURE_ORIGIN}/*`])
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

    await context.route(`${FIXTURE_ORIGIN}/**`, (route) => {
      const url = route.request().url();
      let body = LISTING_HTML;
      if (url.includes('/jobs/view/202')) body = DETAIL_DELAYED_MODAL_HTML;
      else if (url.includes('/jobs/view/303')) body = NEW_TAB_APPLY_HTML;
      else if (url.includes('/external-ats/apply')) body = EXTERNAL_ATS_FORM_HTML;
      else if (url.includes('/jobs/expired')) body = EXPIRED_JOB_HTML;
      return route.fulfill({ contentType: 'text/html; charset=utf-8', body });
    });

    await context.route(`${API_ORIGIN}/**`, (route) => {
      const url = route.request().url();
      if (url.includes('/api/auth/me')) {
        return route.fulfill({ json: { user: { id: 'u_aa_e2e', email: 'aa@example.com', status: 'active' } } });
      }
      if (url.includes('/api/profile')) {
        return route.fulfill({ json: { profile: { personal: { fullName: 'Jane Tester', email: 'jane@example.com' } } } });
      }
      if (url.includes('/api/resumes/current')) {
        return route.fulfill({ json: { resume: { id: 'r1', originalFileName: 'Jane.pdf' } } });
      }
      if (url.includes('/api/personal-library/snapshot')) {
        return route.fulfill({ json: { questions: [], answers: [], links: [] } });
      }
      if (url.includes('/api/answer-memory')) {
        return route.fulfill({ json: { items: [] } });
      }
      return route.fulfill({ json: { ok: true, tasks: [] } });
    });

    sw = context.serviceWorkers()[0];
    if (!sw) sw = await context.waitForEvent('serviceworker', { timeout: 15_000 });
    extId = new URL(sw.url()).host;

    await sw.evaluate(async () => {
      await chrome.storage.local.set({
        fillo_auth_session: {
          accessToken: 'mock_aa_access',
          refreshToken: 'mock_aa_refresh',
          accessTokenExpiresAt: Date.now() + 3600_000,
          user: { id: 'u_aa_e2e', email: 'aa@example.com', status: 'active' },
        },
        'autofy_ui_preferences:u_aa_e2e': {
          autofillConsentGranted: true,
          aiAnswersOptIn: false,
          autofillMode: 'auto_high_confidence',
        },
      });
    });
  });

  test.afterAll(async () => {
    await context?.close().catch(() => {});
    if (tempExt) fs.rmSync(tempExt, { recursive: true, force: true });
    if (tempProfile) fs.rmSync(tempProfile, { recursive: true, force: true });
  });

  async function injectAndSend(tabId, msg) {
    await sw.evaluate(async (tid) => {
      await chrome.scripting.executeScript({ target: { tabId: tid }, files: ['content/contentScript.js'] });
    }, tabId);
    return sw.evaluate(async ({ tid, m }) => chrome.tabs.sendMessage(tid, m), { tid: tabId, m: msg });
  }

  test('listing page skips ad card -> opens exact Backend Engineer card -> detects delayed Quick Apply -> opens modal -> never clicks Submit', async () => {
    const page = await context.newPage();
    await page.goto(`${FIXTURE_ORIGIN}/jobs/search?q=engineer`, { waitUntil: 'domcontentloaded' });

    const tabId = await sw.evaluate(async (origin) => {
      const tabs = await chrome.tabs.query({});
      return tabs.find((t) => String(t.url || '').startsWith(`${origin}/jobs/search`))?.id ?? null;
    }, FIXTURE_ORIGIN);
    expect(tabId).toBeTruthy();

    // 1. Discover listing cards & verify ad card is excluded
    const listing = await injectAndSend(tabId, { type: EXTENSION_MESSAGES.AGENT_DISCOVER_LISTING });
    expect(listing.isListingPage).toBe(true);
    expect(listing.cards.length).toBe(2);
    expect(listing.cards.some((c) => /Promoted/i.test(c.title))).toBe(false);

    // 2. Open the exact intended job card (Backend Engineer · Acme Corp)
    const openRes = await injectAndSend(tabId, {
      type: EXTENSION_MESSAGES.AGENT_OPEN_JOB_CARD,
      targetJob: { title: 'Backend Engineer', company: 'Acme Corp' },
    });
    expect(openRes.ok).toBe(true);
    expect(openRes.targetUrl).toContain('/jobs/view/202');

    await page.goto(openRes.targetUrl, { waitUntil: 'domcontentloaded' });

    // 3. Before delayed JS injects Quick Apply -> NOT found initially
    const firstProbe = await injectAndSend(tabId, {
      type: EXTENSION_MESSAGES.AGENT_DISCOVER_CTA,
      strategyIndex: 0,
      targetJob: { title: 'Backend Engineer', company: 'Acme Corp' },
    });
    expect(firstProbe.found).toBe(false);

    // 4. After dynamic delay -> Quick Apply discovered cleanly
    await expect
      .poll(async () => {
        const p = await injectAndSend(tabId, {
          type: EXTENSION_MESSAGES.AGENT_DISCOVER_CTA,
          strategyIndex: 8,
          targetJob: { title: 'Backend Engineer', company: 'Acme Corp' },
        });
        return p?.best?.label || '';
      }, { timeout: 5000 })
      .toBe('Quick Apply');

    // 5. Click Quick Apply -> modal form opens, Submit MUST remain untouched!
    const clickRes = await injectAndSend(tabId, {
      type: EXTENSION_MESSAGES.AGENT_CLICK_CTA,
      strategyIndex: 8,
      preferredLabel: 'Quick Apply',
    });
    expect(clickRes.ok).toBe(true);
    expect(clickRes.label).toBe('Quick Apply');

    const modalState = await injectAndSend(tabId, {
      type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE,
    });
    expect(modalState.hasOpenModal).toBe(true);
    expect(modalState.hasApplicationForm).toBe(true);
    expect(modalState.isFinalReviewStep).toBe(true);
    expect(await page.evaluate(() => window.__submitClicked)).toBe(false);

    await page.close();
  });

  test('tracks child tab opened by target=_blank external Apply link and detects expired job cleanly', async () => {
    const extPage = await context.newPage();
    await extPage.goto(`${FIXTURE_ORIGIN}/jobs/view/303`, { waitUntil: 'domcontentloaded' });
    const srcTabId = await sw.evaluate(async (origin) => {
      const tabs = await chrome.tabs.query({});
      return tabs.find((t) => String(t.url || '').startsWith(`${origin}/jobs/view/303`))?.id ?? null;
    }, FIXTURE_ORIGIN);

    // Register an active Auto Apply task on the source tab
    await sw.evaluate(async ({ tid, st, tw, ag }) => {
      await chrome.storage.local.set({
        autofy_tasks_v1: {
          e2e_child_task: {
            taskId: 'e2e_child_task',
            userId: 'u_aa_e2e',
            tabId: tid,
            workflow: tw.AUTO_APPLY,
            mode: 'autonomous',
            status: st.RUNNING,
            stage: ag.SEARCHING_CTA,
            jobContext: { title: 'Full Stack Engineer', company: 'Gamma', url: `${location.origin}` },
            recovery: { childTabIds: [], ctaRetry: { phase: 'retrying', attempt: 1, maxAttempts: 9 } },
            updatedAtMs: Date.now(),
            updatedAt: new Date().toISOString(),
          },
        },
      });
    }, { tid: srcTabId, st: TASK_STATUSES, tw: TASK_WORKFLOWS, ag: AGENT_STAGES });

    const newPagePromise = context.waitForEvent('page', { timeout: 5000 });
    await injectAndSend(srcTabId, {
      type: EXTENSION_MESSAGES.AGENT_CLICK_CTA,
      strategyIndex: 8,
    });
    const childPage = await newPagePromise;
    await childPage.waitForLoadState('domcontentloaded');

    const childTabId = await sw.evaluate(async (origin) => {
      const tabs = await chrome.tabs.query({});
      return tabs.find((t) => String(t.url || '').startsWith(`${origin}/external-ats/apply`))?.id ?? null;
    }, FIXTURE_ORIGIN);
    expect(childTabId).toBeTruthy();

    // Child tab must be associated with `e2e_child_task` automatically via tabs.onCreated!
    await expect
      .poll(async () => {
        const stored = await sw.evaluate(() => chrome.storage.local.get('autofy_tasks_v1'));
        return stored.autofy_tasks_v1?.e2e_child_task?.recovery?.childTabIds || [];
      }, { timeout: 5000 })
      .toContain(childTabId);

    const childState = await injectAndSend(childTabId, {
      type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE,
    });
    expect(childState.hasApplicationForm).toBe(true);

    // Expired job detection in real Chromium
    const expPage = await context.newPage();
    await expPage.goto(`${FIXTURE_ORIGIN}/jobs/expired`, { waitUntil: 'domcontentloaded' });
    const expTabId = await sw.evaluate(async (origin) => {
      const tabs = await chrome.tabs.query({});
      return tabs.find((t) => String(t.url || '').startsWith(`${origin}/jobs/expired`))?.id ?? null;
    }, FIXTURE_ORIGIN);
    const expState = await injectAndSend(expTabId, { type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE });
    expect(expState.jobUnavailable).toBe(true);

    // Verify `alarms` permission is active in the loaded MV3 extension
    const hasAlarms = await sw.evaluate(() => Boolean(chrome.alarms?.create && chrome.alarms?.clear));
    expect(hasAlarms).toBe(true);
    expect(extId).toBeTruthy();

    await extPage.close();
    await childPage.close();
    await expPage.close();
  });
});

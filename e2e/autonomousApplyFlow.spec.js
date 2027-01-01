import { expect, test } from '@playwright/test';
import http from 'node:http';
import {
  AUTO_APPLY_MODES,
  EXTENSION_MESSAGES,
} from '../shared/constants.js';
import { buildAutofillPlan } from '../extension/src/content/autofill/fieldMatcher.js';
import { buildDirectAutofillPayload } from '../extension/src/popup/utils/fillWorkflow.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

function createPortalHtml(baseUrl) {
  const searchHtml = `<!DOCTYPE html>
  <html><head><meta charset="utf-8"><title>Job Search</title></head>
  <body>
    <h1>Software Engineer Jobs</h1>
    <div class="job-list">
      <a href="${baseUrl}/career-advice/how-to-apply">Career Guidance</a>
      <a href="${baseUrl}/help/candidate-faq">Indeed Help</a>
      <a href="${baseUrl}/jobs/backend-101">Backend Engineer</a>
    </div>
  </body></html>`;

  const jobHtml = `<!DOCTYPE html>
  <html><head><meta charset="utf-8"><title>Backend Engineer — Acme</title></head>
  <body>
    <main class="job-details">
      <h1>Backend Engineer</h1>
      <p>Acme Corp · Bengaluru</p>
      <div class="jobs-description__content">Build Node.js APIs and MongoDB services.</div>
      <a id="apply-now" href="${baseUrl}/apply/backend-101">Apply Now</a>
    </main>
  </body></html>`;

  const step1Html = `<!DOCTYPE html>
  <html><head><meta charset="utf-8"><title>Apply — Step 1</title></head>
  <body>
    <h1>Application — Step 1 of 2</h1>
    <form id="step1">
      <label for="full_name">Full Name</label>
      <input id="full_name" name="full_name" type="text" required />
      <label for="email">Email</label>
      <input id="email" name="email" type="email" required />
      <label for="phone">Phone</label>
      <input id="phone" name="phone" type="tel" maxlength="10" required />
      <button id="next-btn" type="button" onclick="sessionStorage.setItem('step1', JSON.stringify({name:document.getElementById('full_name').value,email:document.getElementById('email').value,phone:document.getElementById('phone').value})); location.href='${baseUrl}/apply/backend-101/review';">Save and Continue</button>
    </form>
  </body></html>`;

  const reviewHtml = `<!DOCTYPE html>
  <html><head><meta charset="utf-8"><title>Final Review — Submit</title></head>
  <body>
    <h1>Final Review</h1>
    <form id="step2">
      <label for="note">Optional note</label>
      <input id="note" name="note" type="text" />
      <button id="submit-btn" type="button" onclick="location.href='${baseUrl}/apply/backend-101/done';">Submit Application</button>
    </form>
  </body></html>`;

  const doneHtml = `<!DOCTYPE html>
  <html><head><meta charset="utf-8"><title>Application Submitted</title></head>
  <body>
    <h1>Thank you for applying!</h1>
    <p>Your application has been submitted successfully. Confirmation ID: ACME-2026-99</p>
  </body></html>`;

  return { searchHtml, jobHtml, step1Html, reviewHtml, doneHtml };
}

test.describe('Autonomous Apply Full Workflow — Real Chromium MV3 Runtime (Local Fixture)', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    server = http.createServer((req, res) => {
      const htmls = createPortalHtml(baseUrl);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      if (req.url?.startsWith('/search')) return res.end(htmls.searchHtml);
      if (req.url === '/jobs/backend-101') return res.end(htmls.jobHtml);
      if (req.url === '/apply/backend-101') return res.end(htmls.step1Html);
      if (req.url === '/apply/backend-101/review') return res.end(htmls.reviewHtml);
      if (req.url === '/apply/backend-101/done') return res.end(htmls.doneHtml);
      return res.end(htmls.jobHtml);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    ext = await launchAutofyExtensionContext();
  });

  test.afterAll(async () => {
    await ext?.close?.().catch(() => {});
    if (server) {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    }
  });

  test('filters Career Guidance/Indeed Help, opens job, clicks Apply Now, fills Step 1, advances, submits ONLY in autonomous mode & verifies confirmation', async () => {
    // 1. Real contentScript filters Career Guidance and Indeed Help
    const searchPage = await ext.context.newPage();
    const searchUrl = `${baseUrl}/search`;
    await searchPage.goto(searchUrl, { waitUntil: 'domcontentloaded' });
    const searchTabId = await ext.findTabIdByUrlPrefix(searchUrl);
    await ext.injectContentScript(searchTabId);
    const extracted = await ext.sendToTab(searchTabId, {
      type: EXTENSION_MESSAGES.DISCOVERY_EXTRACT_PORTAL,
      portalId: 'custom',
    });
    expect(extracted.ok).toBe(true);
    expect(extracted.jobs.length).toBe(1);
    expect(extracted.jobs[0].title).toBe('Backend Engineer');
    await searchPage.close();

    // 2. Open job detail -> discover & click Apply Now
    const appPage = await ext.context.newPage();
    const jobUrl = `${baseUrl}/jobs/backend-101`;
    await appPage.goto(jobUrl, { waitUntil: 'domcontentloaded' });
    const tabId = await ext.findTabIdByUrlPrefix(jobUrl);
    await ext.injectContentScript(tabId);

    const cta = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AGENT_DISCOVER_CTA,
      strategyIndex: 0,
      targetJob: { title: 'Backend Engineer', company: 'Acme Corp' },
    });
    expect(cta.ok).toBe(true);
    expect(cta.found).toBe(true);
    expect(cta.best.label).toBe('Apply Now');

    const clickCta = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AGENT_CLICK_CTA,
      strategyIndex: 0,
      preferredLabel: 'Apply Now',
      targetJob: { title: 'Backend Engineer', company: 'Acme Corp' },
    });
    expect(clickCta.ok).toBe(true);
    await appPage.goto(clickCta.targetUrl, { waitUntil: 'domcontentloaded' });

    // 3. Step 1: scan -> buildAutofillPlan -> AUTOFILL_EXECUTE -> click Save and Continue
    await ext.injectContentScript(tabId);
    const scan = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN });
    expect(scan.ok).toBe(true);

    const plan = buildAutofillPlan({
      fields: scan.fields,
      profile: {
        personal: {
          fullName: 'Uday Sahu',
          email: 'usahu4996@gmail.com',
          phone: '+91 8982174979',
        },
      },
      personalLibrary: null,
    });
    const payload = buildDirectAutofillPayload(plan, { allowAiAnswers: false });
    const exec = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE, items: payload });
    expect(exec.ok).toBe(true);

    expect(await appPage.inputValue('#full_name')).toBe('Uday Sahu');
    expect(await appPage.inputValue('#email')).toBe('usahu4996@gmail.com');
    expect(await appPage.inputValue('#phone')).toBe('8982174979');

    const nextRes = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.AGENT_CLICK_NEXT });
    expect(nextRes.ok).toBe(true);
    await appPage.waitForURL('**/review', { timeout: 10_000 });
    await ext.injectContentScript(tabId);

    // 4. Step 2 Final Review: Fill Application & Assisted Apply MUST be refused!
    const deniedFill = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT,
      mode: 'fill',
    });
    expect(deniedFill.ok).toBe(false);
    expect(deniedFill.reason).toBe('mode_forbidden');

    const deniedAssisted = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT,
      mode: AUTO_APPLY_MODES.ASSISTED,
    });
    expect(deniedAssisted.ok).toBe(false);
    expect(deniedAssisted.reason).toBe('mode_forbidden');
    expect(appPage.url()).toContain('/review');

    // 5. Autonomous Apply clicks REAL Submit Application button & verifies confirmation
    const submitRes = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT,
      mode: AUTO_APPLY_MODES.AUTONOMOUS,
    });
    expect(submitRes.ok).toBe(true);
    expect(submitRes.action).toBe('clicked_submit');

    await appPage.waitForURL('**/done', { timeout: 10_000 });
    await ext.injectContentScript(tabId);
    const confirm = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.AGENT_DETECT_SUBMISSION });
    expect(confirm.ok).toBe(true);
    expect(confirm.confirmed).toBe(true);
    expect(confirm.confirmationText).toMatch(/thank you for applying/i);

    // Confirm Step 1 DOM values actually persisted across submit
    const step1Saved = await appPage.evaluate(() => JSON.parse(sessionStorage.getItem('step1') || '{}'));
    expect(step1Saved).toEqual({
      name: 'Uday Sahu',
      email: 'usahu4996@gmail.com',
      phone: '8982174979',
    });

    await appPage.close();
  });

  test('Applied Jobs text option opens dedicated Applied Jobs page showing confirmed count & 3-day retention note', async () => {
    const extId = new URL(ext.serviceWorker.url()).host;
    await ext.context.route(/^https?:\/\/(?:autofy-api-c94a\.onrender\.com|localhost:5000)\//, async (route) => {
      const url = route.request().url();
      if (url.includes('/api/auth/me')) {
        return route.fulfill({ json: { user: { id: 'u_applied_ui', email: 'u@example.com', status: 'active' } } });
      }
      if (url.includes('/api/agent/applied-jobs')) {
        return route.fulfill({
          json: {
            items: [
              {
                id: 'aj_1',
                jobKey: 'url:acme.com/jobs/101',
                jobTitle: 'Backend Engineer',
                companyName: 'Acme Corp',
                portal: 'Acme Careers',
                jobUrl: 'https://acme.com/jobs/101',
                status: 'submitted_confirmed',
                appliedAt: new Date().toISOString(),
              },
            ],
            total: 1,
            ttlDays: 3,
          },
        });
      }
      if (url.includes('/api/jobs')) {
        return route.fulfill({ json: { jobs: [], total: 0, page: 1, hasMore: false } });
      }
      return route.fulfill({ json: { ok: true } });
    });

    await ext.serviceWorker.evaluate(async () => {
      await chrome.storage.local.set({
        fillo_auth_session: {
          accessToken: 'mock_tok',
          refreshToken: 'mock_ref',
          accessTokenExpiresAt: Date.now() + 3600_000,
          user: { id: 'u_applied_ui', email: 'u@example.com', status: 'active' },
        },
      });
    });

    const page = await ext.context.newPage();
    await page.goto(`chrome-extension://${extId}/index.html?view=sidepanel`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Auto Apply' }).first().click();
    await expect(page.getByRole('button', { name: 'Applied Jobs' })).toBeVisible({ timeout: 8000 });
    await page.getByRole('button', { name: 'Applied Jobs' }).click();
    await expect(page.getByTestId('applied-jobs-count')).toHaveText('1 confirmed', { timeout: 8000 });
    await expect(page.getByText('Backend Engineer')).toBeVisible();
    await expect(page.getByText('Kept for 3 days')).toBeVisible();
    await page.getByRole('button', { name: 'Back to Auto Apply' }).click();
    await expect(page.getByRole('button', { name: 'Applied Jobs' })).toBeVisible();
    await page.close();
  });
});

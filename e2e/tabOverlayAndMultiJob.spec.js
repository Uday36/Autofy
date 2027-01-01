import { expect, test } from '@playwright/test';
import http from 'node:http';
import { EXTENSION_MESSAGES } from '../shared/constants.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

function createPages(baseUrl) {
  return {
    '/search': `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Search</title></head><body>
      <h1>Job Search</h1>
      <article class="job-card" data-job-id="1">
        <h3><a href="${baseUrl}/jobs/backend-1">Backend Engineer</a></h3>
        <span class="company">Acme Corp</span>
        <span class="location">Bengaluru</span>
      </article>
      <article class="job-card" data-job-id="2">
        <h3><a href="${baseUrl}/jobs/frontend-2">Frontend Engineer</a></h3>
        <span class="company">Beta Labs</span>
        <span class="location">Remote</span>
      </article>
      <div class="ad-banner" data-sponsored="true">
        <a href="${baseUrl}/career-advice/1">Career Guidance</a>
      </div>
    </body></html>`,
    '/jobs/backend-1': `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Backend Engineer</title></head><body>
      <main class="job-details"><h1>Backend Engineer</h1><p>Acme Corp</p></main>
    </body></html>`,
    '/blog': `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Tech Blog</title></head><body>
      <h1>Normal Browser Tab</h1><p>Completely unrelated page.</p>
    </body></html>`,
  };
}

test.describe('Tab-scoped Auto Apply progress overlay & multi-job listing discovery (Chromium)', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    server = http.createServer((req, res) => {
      const pages = createPages(baseUrl);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(pages[req.url] || pages['/blog']);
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

  test('shows progress overlay ONLY on its own application tab — never on listing tab or normal tab — and detects multiple listing jobs', async () => {
    const listingPage = await ext.context.newPage();
    const appPage = await ext.context.newPage();
    const blogPage = await ext.context.newPage();

    await listingPage.goto(`${baseUrl}/search`, { waitUntil: 'domcontentloaded' });
    await appPage.goto(`${baseUrl}/jobs/backend-1`, { waitUntil: 'domcontentloaded' });
    await blogPage.goto(`${baseUrl}/blog`, { waitUntil: 'domcontentloaded' });

    const listingTabId = await ext.findTabIdByUrlPrefix(`${baseUrl}/search`);
    const appTabId = await ext.findTabIdByUrlPrefix(`${baseUrl}/jobs/backend-1`);
    const blogTabId = await ext.findTabIdByUrlPrefix(`${baseUrl}/blog`);

    await ext.injectContentScript(listingTabId);
    await ext.injectContentScript(appTabId);
    await ext.injectContentScript(blogTabId);

    // Multi-job listing discovery skips sponsored Career Guidance card and returns BOTH real jobs
    const discovered = await ext.sendToTab(listingTabId, { type: EXTENSION_MESSAGES.AGENT_DISCOVER_LISTING });
    expect(discovered.ok).toBe(true);
    expect(discovered.cards.length).toBe(2);
    expect(discovered.cards.map((c) => c.title).sort()).toEqual(['Backend Engineer', 'Frontend Engineer']);

    // Ordinary execution MUST NOT render a floating corner progress card!
    const normalOvRes = await ext.sendToTab(appTabId, {
      type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE,
      payload: {
        taskId: 't_ov_chromium_1',
        stage: 'filling_details',
        message: 'Filling form fields...',
        jobTitle: 'Backend Engineer',
        company: 'Acme Corp',
        jobUrl: `${baseUrl}/jobs/backend-1`,
        filledCount: 6,
        completedSteps: [{ stepNumber: 1 }],
      },
    });
    expect(normalOvRes.ok).toBe(true);
    expect(await appPage.locator('#autofy-agent-tab-progress-host').count()).toBe(0);

    // Centered user-action modal MUST render ONLY when user input is genuinely required (e.g. login)
    const loginOvRes = await ext.sendToTab(appTabId, {
      type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE,
      payload: {
        taskId: 't_ov_chromium_1',
        stage: 'waiting_for_login',
        message: 'Sign in on this page to continue.',
        jobTitle: 'Backend Engineer',
        company: 'Acme Corp',
        jobUrl: `${baseUrl}/jobs/backend-1`,
      },
    });
    expect(loginOvRes.ok).toBe(true);

    // Application tab renders centered dialog with job details + Stop button
    const appOverlayText = await appPage.evaluate(() => {
      const host = document.getElementById('autofy-agent-tab-progress-host');
      return host?.shadowRoot?.textContent || '';
    });
    expect(appOverlayText).toContain('Sign In Required');
    expect(appOverlayText).toContain('Backend Engineer');
    expect(appOverlayText).toContain('Acme Corp');
    expect(appOverlayText).toContain('Stop');

    // Listing tab and normal blog tab MUST have NO modal!
    expect(await listingPage.locator('#autofy-agent-tab-progress-host').count()).toBe(0);
    expect(await blogPage.locator('#autofy-agent-tab-progress-host').count()).toBe(0);

    // Dismissing modal removes it cleanly and prevents reopening on duplicate updates for same stage
    await appPage.evaluate(() => {
      const host = document.getElementById('autofy-agent-tab-progress-host');
      host?.shadowRoot?.getElementById('autofy-ov-close')?.click();
    });
    expect(await appPage.locator('#autofy-agent-tab-progress-host').count()).toBe(0);

    await ext.sendToTab(appTabId, {
      type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE,
      payload: { taskId: 't_ov_chromium_1', stage: 'waiting_for_login', message: 'Sign in...' },
    });
    expect(await appPage.locator('#autofy-agent-tab-progress-host').count()).toBe(0);

    await listingPage.close();
    await appPage.close();
    await blogPage.close();
  });
});

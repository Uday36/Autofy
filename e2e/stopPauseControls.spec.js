import { expect, test } from '@playwright/test';
import http from 'node:http';
import { EXTENSION_MESSAGES } from '../shared/constants.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

function createFixtureHtml(title) {
  return `<!DOCTYPE html>
  <html>
    <head><meta charset="utf-8"><title>${title}</title></head>
    <body>
      <main class="job-details">
        <h1>${title}</h1>
        <p>Delayed Apply CTA fixture for Stop & Pause runtime verification.</p>
        <div id="dynamic-slot"></div>
      </main>
    </body>
  </html>`;
}

test.describe('Auto Apply Stop & Pause controls during active CTA monitoring (Real Chromium)', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      const title = req.url?.includes('job-2') ? 'Frontend Engineer' : 'Backend Engineer';
      res.end(createFixtureHtml(title));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    ext = await launchAutofyExtensionContext();
  });

  test.afterAll(async () => {
    await ext?.cleanup?.();
    if (server) {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    }
  });

  test('Stop and Pause immediately halt DOM mutation monitoring and update/hide the tab overlay without affecting sibling tabs', async () => {
    const page1 = await ext.context.newPage();
    const page2 = await ext.context.newPage();

    await page1.goto(`${baseUrl}/jobs/job-1`, { waitUntil: 'domcontentloaded' });
    await page2.goto(`${baseUrl}/jobs/job-2`, { waitUntil: 'domcontentloaded' });

    const tab1 = await ext.findTabIdByUrlPrefix(`${baseUrl}/jobs/job-1`);
    const tab2 = await ext.findTabIdByUrlPrefix(`${baseUrl}/jobs/job-2`);
    expect(tab1).toBeTruthy();
    expect(tab2).toBeTruthy();

    await ext.injectContentScript(tab1);
    await ext.injectContentScript(tab2);

    // Spy on AGENT_DOM_SIGNAL inside the live MV3 service worker.
    await ext.serviceWorker.evaluate((msgType) => {
      globalThis.__autofyDomSignals = [];
      globalThis.__autofyDomSignalListener = (msg) => {
        if (msg?.type === msgType) {
          globalThis.__autofyDomSignals.push({ taskId: msg.taskId, reason: msg.reason, at: Date.now() });
        }
      };
      chrome.runtime.onMessage.addListener(globalThis.__autofyDomSignalListener);
    }, EXTENSION_MESSAGES.AGENT_DOM_SIGNAL);

    const getSignalsFor = async (taskId) =>
      ext.serviceWorker.evaluate(
        (id) => (globalThis.__autofyDomSignals || []).filter((s) => s.taskId === id),
        taskId
      );

    // Start active CTA monitoring on BOTH independent tabs.
    const w1 = await ext.sendToTab(tab1, { type: EXTENSION_MESSAGES.AGENT_START_CTA_WATCH, taskId: 'task_sp_1' });
    const w2 = await ext.sendToTab(tab2, { type: EXTENSION_MESSAGES.AGENT_START_CTA_WATCH, taskId: 'task_sp_2' });
    expect(w1).toEqual({ ok: true, watching: true });
    expect(w2).toEqual({ ok: true, watching: true });

    // Normal monitoring_page MUST NOT render any floating corner popup!
    await ext.sendToTab(tab1, {
      type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE,
      payload: {
        taskId: 'task_sp_1',
        stage: 'monitoring_page',
        message: 'Looking for application form',
        jobTitle: 'Backend Engineer',
        company: 'Acme Corp',
        jobUrl: `${baseUrl}/jobs/job-1`,
      },
    });
    expect(await page1.locator('#autofy-agent-tab-progress-host').count()).toBe(0);

    // Render centered user-action modal (waiting_for_login) on both tabs to exercise real Stop button.
    await ext.sendToTab(tab1, {
      type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE,
      payload: {
        taskId: 'task_sp_1',
        stage: 'waiting_for_login',
        message: 'Sign in on this page to continue.',
        jobTitle: 'Backend Engineer',
        company: 'Acme Corp',
        jobUrl: `${baseUrl}/jobs/job-1`,
      },
    });
    await ext.sendToTab(tab2, {
      type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE,
      payload: {
        taskId: 'task_sp_2',
        stage: 'waiting_for_login',
        message: 'Sign in on this page to continue.',
        jobTitle: 'Frontend Engineer',
        company: 'Beta Labs',
        jobUrl: `${baseUrl}/jobs/job-2`,
      },
    });

    // Baseline: mutating Tab 1 with a new button MUST emit AGENT_DOM_SIGNAL (observer is genuinely live).
    await page1.evaluate(() => {
      const btn = document.createElement('button');
      btn.textContent = 'Apply Now';
      document.getElementById('dynamic-slot').appendChild(btn);
    });
    await expect.poll(async () => (await getSignalsFor('task_sp_1')).length, { timeout: 3000 }).toBeGreaterThanOrEqual(1);

    // Click the REAL Stop button in Tab 1's centered action modal.
    await page1.evaluate(() => {
      const host = document.getElementById('autofy-agent-tab-progress-host');
      host?.shadowRoot?.getElementById('autofy-ov-stop')?.click();
    });

    // Modal on Tab 1 must disappear immediately.
    expect(await page1.locator('#autofy-agent-tab-progress-host').count()).toBe(0);

    // Record counts after Stop, wait past the 650ms throttle window, mutate Tab 1 DOM heavily -> ZERO new signals!
    const t1CountAfterStop = (await getSignalsFor('task_sp_1')).length;
    await page1.waitForTimeout(800);
    await page1.evaluate(() => {
      const slot = document.getElementById('dynamic-slot');
      const form = document.createElement('form');
      const btn = document.createElement('button');
      btn.textContent = 'Easy Apply';
      form.appendChild(btn);
      slot.appendChild(form);
    });
    await page1.waitForTimeout(500);
    expect((await getSignalsFor('task_sp_1')).length).toBe(t1CountAfterStop);

    // Sibling Tab 2 MUST still be showing its modal AND still emitting DOM signals!
    const t2OverlayMonitoring = await page2.evaluate(() => {
      const host = document.getElementById('autofy-agent-tab-progress-host');
      return host?.shadowRoot?.textContent || '';
    });
    expect(t2OverlayMonitoring).toContain('Sign In Required');
    await page2.evaluate(() => {
      const btn = document.createElement('button');
      btn.textContent = 'Apply Now';
      document.getElementById('dynamic-slot').appendChild(btn);
    });
    await expect.poll(async () => (await getSignalsFor('task_sp_2')).length, { timeout: 3000 }).toBeGreaterThanOrEqual(1);

    // Pause Tab 2 via the exact messages taskRegistry.pauseTask dispatches.
    await ext.sendToTab(tab2, { type: EXTENSION_MESSAGES.AGENT_STOP_CTA_WATCH });
    await ext.sendToTab(tab2, {
      type: EXTENSION_MESSAGES.AGENT_TAB_PROGRESS_UPDATE,
      payload: {
        taskId: 'task_sp_2',
        stage: 'paused',
        message: 'Paused by user.',
        jobTitle: 'Frontend Engineer',
        company: 'Beta Labs',
        jobUrl: `${baseUrl}/jobs/job-2`,
      },
    });

    // On Pause, modal must hide cleanly (no floating card lingering!) and ZERO new signals while paused.
    expect(await page2.locator('#autofy-agent-tab-progress-host').count()).toBe(0);

    // Mutate Tab 2 DOM past throttle window -> ZERO new signals while paused!
    const t2CountAfterPause = (await getSignalsFor('task_sp_2')).length;
    await page2.waitForTimeout(800);
    await page2.evaluate(() => {
      const slot = document.getElementById('dynamic-slot');
      const btn = document.createElement('button');
      btn.textContent = 'Start Application';
      slot.appendChild(btn);
    });
    await page2.waitForTimeout(500);
    expect((await getSignalsFor('task_sp_2')).length).toBe(t2CountAfterPause);

    // Cleanup listener
    await ext.serviceWorker.evaluate(() => {
      if (globalThis.__autofyDomSignalListener) {
        chrome.runtime.onMessage.removeListener(globalThis.__autofyDomSignalListener);
        delete globalThis.__autofyDomSignalListener;
      }
      delete globalThis.__autofyDomSignals;
    });

    await page1.close();
    await page2.close();
  });
});

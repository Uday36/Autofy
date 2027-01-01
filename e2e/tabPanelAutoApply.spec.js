import { expect, test } from '@playwright/test';
import http from 'node:http';
import {
  AGENT_STAGES,
  EXTENSION_MESSAGES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../shared/constants.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

const USER_ID = 'u_panel_tab_e2e';
const TASKS_STORAGE_KEY = 'autofy_tasks_v1';

test.describe('Auto Apply live progress inside normal Autofy panel (Real Chromium MV3)', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      if (req.url === '/jobs/backend-1') {
        res.end('<!DOCTYPE html><html><head><title>Backend Engineer</title></head><body><h1>Backend Engineer</h1><form><input name="email" type="email" /></form></body></html>');
      } else {
        res.end('<!DOCTYPE html><html><head><title>Normal Website</title></head><body><h1>Ordinary Tab</h1></body></html>');
      }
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

  async function openPanelPopupWindow() {
    // Open the side-panel UI in its own dedicated popup window so tabs in the
    // normal browser window remain the real active tabs returned by queryActiveBrowserTab().
    const url = `chrome-extension://${ext.extId}/index.html?view=sidepanel`;
    const popupPromise = ext.context.waitForEvent('page', {
      predicate: (p) => p.url().startsWith(`chrome-extension://${ext.extId}/index.html`),
      timeout: 10_000,
    });
    await ext.serviceWorker.evaluate(
      async (u) => chrome.windows.create({ url: u, type: 'popup', width: 420, height: 760, focused: false }),
      url
    );
    const page = await popupPromise;
    await page.waitForLoadState('domcontentloaded');
    return page;
  }

  test('shows live Auto Apply progress inside panel on owned tab only, updates live, isolates normal tabs, and keeps sibling tasks running on Stop', async () => {
    await ext.context.route(/^https?:\/\/(?:autofy-api-c94a\.onrender\.com|localhost:5000)\//, async (route) => {
      const url = route.request().url();
      if (url.includes('/api/auth/me')) {
        return route.fulfill({ json: { user: { id: USER_ID, email: 'e2e@example.com', status: 'active' } } });
      }
      if (url.includes('/api/resumes/current')) {
        return route.fulfill({ json: { resume: null } });
      }
      if (url.includes('/api/profile')) {
        return route.fulfill({ json: { profile: null } });
      }
      if (url.includes('/api/agent/tasks')) {
        return route.fulfill({ json: { ok: true } });
      }
      return route.fulfill({ json: { ok: true } });
    });

    const appPage = await ext.context.newPage();
    const normalPage = await ext.context.newPage();
    await appPage.goto(`${baseUrl}/jobs/backend-1`, { waitUntil: 'domcontentloaded' });
    await normalPage.goto(`${baseUrl}/normal`, { waitUntil: 'domcontentloaded' });

    const appTabId = await ext.findTabIdByUrlPrefix(`${baseUrl}/jobs/backend-1`);
    const normalTabId = await ext.findTabIdByUrlPrefix(`${baseUrl}/normal`);
    expect(appTabId).toBeTruthy();
    expect(normalTabId).toBeTruthy();

    // Seed authenticated session + two active Auto Apply tasks (appTabId + sibling 99999)
    await ext.serviceWorker.evaluate(
      async ({ userId, appTid, key, base, wf, st, stage }) => {
        await chrome.storage.local.set({
          fillo_auth_session: {
            accessToken: 'mock_tok',
            refreshToken: 'mock_ref',
            accessTokenExpiresAt: Date.now() + 3600_000,
            user: { id: userId, email: 'e2e@example.com', status: 'active' },
          },
          [key]: {
            t_app_owned: {
              taskId: 't_app_owned',
              userId,
              tabId: appTid,
              workflow: wf,
              mode: 'autonomous',
              status: st.RUNNING,
              stage: stage.FILLING_DETAILS,
              message: 'Filling form details...',
              portalName: 'Acme Careers',
              jobContext: { title: 'Backend Engineer', company: 'Acme Corp', url: `${base}/jobs/backend-1` },
              progress: { stepsCompleted: 1, filledCount: 4 },
              manualItems: [],
              aiDecisions: [],
              recovery: { childTabIds: [] },
              updatedAt: new Date().toISOString(),
              updatedAtMs: Date.now(),
            },
            t_sibling_keep: {
              taskId: 't_sibling_keep',
              userId,
              tabId: 99999,
              workflow: wf,
              mode: 'autonomous',
              status: st.RUNNING,
              stage: stage.FILLING_DETAILS,
              message: 'Sibling running',
              jobContext: { title: 'Frontend Engineer', company: 'Beta Labs', url: `${base}/jobs/fe-2` },
              progress: { stepsCompleted: 1, filledCount: 2 },
              recovery: { childTabIds: [] },
              updatedAt: new Date().toISOString(),
              updatedAtMs: Date.now(),
            },
          },
        });
      },
      {
        userId: USER_ID,
        appTid: appTabId,
        key: TASKS_STORAGE_KEY,
        base: baseUrl,
        wf: TASK_WORKFLOWS.AUTO_APPLY,
        st: TASK_STATUSES,
        stage: AGENT_STAGES,
      }
    );

    // Activate Auto Apply-owned tab FIRST, then open side panel
    await ext.serviceWorker.evaluate(async (id) => {
      await chrome.tabs.update(id, { active: true });
    }, appTabId);

    const panel = await openPanelPopupWindow();
    await expect(panel.getByText('Backend Engineer · Acme Corp')).toBeVisible({ timeout: 10000 });
    await expect(panel.getByText('Filling application')).toBeVisible();
    await expect(panel.getByText('Steps completed: 1')).toBeVisible();
    await expect(panel.getByText('Fields verified: 4')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Stop' })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Remove' })).toBeVisible();

    // No floating corner progress card on the application page!
    expect(await appPage.locator('#autofy-agent-tab-progress-host').count()).toBe(0);

    // Live background state update -> panel updates immediately to Waiting for login + Resume
    await ext.serviceWorker.evaluate(
      async ({ key, st, stage, msgType }) => {
        const res = await chrome.storage.local.get(key);
        const all = res[key] || {};
        all.t_app_owned = {
          ...all.t_app_owned,
          status: st.WAITING,
          stage: stage.WAITING_FOR_LOGIN,
          message: 'Sign in required to continue.',
          progress: { stepsCompleted: 2, filledCount: 5 },
          updatedAtMs: Date.now(),
        };
        await chrome.storage.local.set({ [key]: all });
        chrome.runtime.sendMessage({ type: msgType, task: all.t_app_owned }).catch(() => {});
      },
      {
        key: TASKS_STORAGE_KEY,
        st: TASK_STATUSES,
        stage: AGENT_STAGES,
        msgType: EXTENSION_MESSAGES.TASK_UPDATED,
      }
    );
    await expect(panel.getByText('Waiting for login')).toBeVisible({ timeout: 6000 });
    await expect(panel.getByText('Fields verified: 5')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Resume' })).toBeVisible();

    // Switch to ordinary browser tab -> panel MUST clear Auto Apply state and show normal Fill Home!
    await ext.serviceWorker.evaluate(async (id) => {
      await chrome.tabs.update(id, { active: true });
    }, normalTabId);
    await expect(panel.getByText('Backend Engineer · Acme Corp')).toHaveCount(0, { timeout: 6000 });
    await expect(panel.getByText('Waiting for login')).toHaveCount(0);
    await expect(panel.getByRole('button', { name: /Fill Application/i })).toBeVisible({ timeout: 6000 });

    // Closing side panel does NOT stop background tasks!
    await panel.close();
    const afterClose = await ext.serviceWorker.evaluate(async (key) => {
      const res = await chrome.storage.local.get(key);
      return Object.keys(res[key] || {}).sort();
    }, TASKS_STORAGE_KEY);
    expect(afterClose).toEqual(['t_app_owned', 't_sibling_keep']);

    // Reopen panel on Auto Apply tab and Stop ONLY t_app_owned -> sibling task MUST remain!
    await ext.serviceWorker.evaluate(async (id) => {
      await chrome.tabs.update(id, { active: true });
    }, appTabId);
    const panel2 = await openPanelPopupWindow();
    await expect(panel2.getByText('Backend Engineer · Acme Corp')).toBeVisible({ timeout: 10000 });
    await panel2.getByRole('button', { name: 'Remove' }).click();

    await expect
      .poll(
        async () =>
          ext.serviceWorker.evaluate(async (key) => {
            const res = await chrome.storage.local.get(key);
            return Object.keys(res[key] || {}).sort();
          }, TASKS_STORAGE_KEY),
        { timeout: 6000 }
      )
      .toEqual(['t_sibling_keep']);

    await panel2.close();
    await appPage.close();
    await normalPage.close();
  });
});

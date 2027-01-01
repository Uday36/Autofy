import { chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const EXTENSION_DIST_PATH = path.resolve(process.env.E2E_DIST_DIR || 'extension/dist');

/**
 * Launches Playwright's Chromium (Chrome for Testing) with Autofy's MV3
 * `extension/dist` unpacked build loaded. Branded Google Chrome 137+ removed
 * `--load-extension`, so Playwright Chromium is required for automated MV3 tests.
 *
 * Set `E2E_USER_DATA_DIR` to reuse a manually signed-in Chrome profile across runs.
 */
export async function launchAutofyExtensionContext() {
  if (!fs.existsSync(path.join(EXTENSION_DIST_PATH, 'manifest.json'))) {
    throw new Error(
      `Missing extension build at ${EXTENSION_DIST_PATH}. Run "npm run build:extension" or "npm run build:extension:release" first.`
    );
  }

  const customDir = process.env.E2E_USER_DATA_DIR;
  const userDataDir = customDir
    ? path.resolve(customDir)
    : fs.mkdtempSync(path.join(os.tmpdir(), 'autofy-e2e-'));
  const ownsDir = !customDir;

  // Create a disposable copy of extension/dist with ONLY http://127.0.0.1/* added
  // so real chrome.scripting.executeScript E2E tests can run against the local test server
  // without ever modifying extension/dist or weakening production manifest permissions.
  let loadPath = EXTENSION_DIST_PATH;
  let tempExtCopy = null;
  if (process.env.E2E_USE_RAW_DIST !== '1') {
    tempExtCopy = fs.mkdtempSync(path.join(os.tmpdir(), 'autofy-ext-copy-'));
    fs.cpSync(EXTENSION_DIST_PATH, tempExtCopy, { recursive: true });
    const manifestPath = path.join(tempExtCopy, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const hosts = new Set(Array.isArray(manifest.host_permissions) ? manifest.host_permissions : []);
    hosts.add('http://127.0.0.1/*');
    manifest.host_permissions = Array.from(hosts);
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    loadPath = tempExtCopy;
  }

  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    args: [
      `--disable-extensions-except=${loadPath}`,
      `--load-extension=${loadPath}`,
      '--no-first-run',
      '--no-default-browser-check',
    ],
  });

  let serviceWorker = context.serviceWorkers()[0];
  if (!serviceWorker) {
    serviceWorker = await context.waitForEvent('serviceworker', { timeout: 15_000 });
  }
  const extId = new URL(serviceWorker.url()).host;

  async function openSidePanel() {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extId}/index.html?view=sidepanel`, {
      waitUntil: 'domcontentloaded',
    });
    return page;
  }

  async function findTabIdByUrlPrefix(urlPrefix) {
    return serviceWorker.evaluate(async (prefix) => {
      const tabs = await chrome.tabs.query({});
      const match = tabs.find((t) => String(t.url || '').startsWith(prefix));
      return match?.id ?? null;
    }, urlPrefix);
  }

  async function injectContentScript(tabId) {
    return serviceWorker.evaluate(async (id) => {
      await chrome.scripting.executeScript({
        target: { tabId: id },
        files: ['content/contentScript.js'],
      });
      return { ok: true };
    }, tabId);
  }

  async function sendToTab(tabId, message) {
    return serviceWorker.evaluate(
      async ({ id, msg }) => chrome.tabs.sendMessage(id, msg),
      { id: tabId, msg: message }
    );
  }

  async function cleanup() {
    await context.close().catch(() => {});
    if (tempExtCopy) {
      fs.rmSync(tempExtCopy, { recursive: true, force: true });
    }
    if (ownsDir) {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    }
  }

  return {
    context,
    serviceWorker,
    extId,
    openSidePanel,
    findTabIdByUrlPrefix,
    injectContentScript,
    sendToTab,
    cleanup,
  };
}

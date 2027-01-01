import { expect, test } from '@playwright/test';
import http from 'node:http';
import { EXTENSION_MESSAGES } from '../shared/constants.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

function createFixtures() {
  return {
    '/apna-login': `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Senior Engineer - Apna</title></head><body>
      <main><h1>Senior Software Engineer (6+ years)</h1><button>Apply Now</button></main>
      <div role="dialog" aria-modal="true" style="display:block;">
        <h2>Enter your mobile number to continue</h2>
        <input type="tel" name="mobile" placeholder="Enter mobile number" />
        <button type="button">Send OTP</button>
      </div>
    </body></html>`,
    '/internshala-form': `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Internshala Apply</title></head><body>
      <form id="is-form" style="min-height: 1500px;">
        <h1>Backend Developer Internship</h1>
        <fieldset>
          <legend>Confirm your availability</legend>
          <label><input type="radio" name="availability" value="yes" required /> Yes, I am available to join immediately</label>
          <label><input type="radio" name="availability" value="no" required /> No, I am not available immediately</label>
        </fieldset>
        <label>Why should you be hired? <textarea id="why" name="why" required></textarea></label>
        <label>Relevant project link <input id="proj" name="proj" type="text" required /></label>
        <button type="submit">Submit application</button>
      </form>
    </body></html>`,
    '/normal-tab': `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Normal Blog</title></head><body><h1>Normal Tab</h1></body></html>`,
  };
}

test.describe('Apna mobile login wall & Internshala required-field validation (Real Chromium)', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    const pages = createFixtures();
    server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(pages[req.url] || pages['/normal-tab']);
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

  test('detects Apna mobile-number OTP modal as loginRequired and handles Internshala radio-group + required validation accurately', async () => {
    const apnaPage = await ext.context.newPage();
    const isPage = await ext.context.newPage();
    const normalPage = await ext.context.newPage();

    await apnaPage.goto(`${baseUrl}/apna-login`, { waitUntil: 'domcontentloaded' });
    await isPage.goto(`${baseUrl}/internshala-form`, { waitUntil: 'domcontentloaded' });
    await normalPage.goto(`${baseUrl}/normal-tab`, { waitUntil: 'domcontentloaded' });

    const apnaTab = await ext.findTabIdByUrlPrefix(`${baseUrl}/apna-login`);
    const isTab = await ext.findTabIdByUrlPrefix(`${baseUrl}/internshala-form`);
    await ext.injectContentScript(apnaTab);
    await ext.injectContentScript(isTab);

    // 1. Apna mobile/OTP modal MUST be flagged loginRequired (never Ready for final review!)
    const apnaState = await ext.sendToTab(apnaTab, { type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE });
    expect(apnaState.ok).toBe(true);
    expect(apnaState.loginRequired).toBe(true);

    // 2. Internshala: initially all 3 required items (availability radio group + why textarea + proj text) are empty
    const isBefore = await ext.sendToTab(isTab, { type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE });
    expect(isBefore.validation.emptyRequired.length).toBeGreaterThanOrEqual(3);

    // Submitting with unanswered required fields MUST be blocked!
    const blockedSubmit = await ext.sendToTab(isTab, {
      type: EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT,
      mode: 'autonomous',
    });
    expect(blockedSubmit.ok).toBe(false);
    expect(blockedSubmit.reason).toBe('missing_required');

    // Selecting ONE radio option in the group must mark the entire group answered!
    await isPage.locator('input[name="availability"][value="yes"]').check();
    const isAfterRadio = await ext.sendToTab(isTab, { type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE });
    expect(isAfterRadio.validation.emptyRequired.some((n) => /availability/i.test(n))).toBe(false);
    expect(isAfterRadio.validation.emptyRequired.length).toBe(2);

    // Normal tab stays completely clean
    expect(await normalPage.locator('#autofy-agent-tab-progress-host').count()).toBe(0);

    await apnaPage.close();
    await isPage.close();
    await normalPage.close();
  });
});

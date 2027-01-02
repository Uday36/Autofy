import { expect, test } from '@playwright/test';
import http from 'node:http';
import { EXTENSION_MESSAGES } from '../shared/constants.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

const DYNAMIC_FORM_HTML = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Dynamic Workday Form</title></head>
<body>
  <main>
    <h2>My Information</h2>
    <form id="appForm">
      <label for="fullName">Full Name</label>
      <input id="fullName" name="fullName" type="text" />

      <label for="email">Email Address</label>
      <input id="email" name="email" type="email" />

      <label for="relocate">Willing to relocate</label>
      <select id="relocate" name="relocate">
        <option value="">Select</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </select>

      <div id="dynamicContainer"></div>

      <button type="button" id="addCityBtn">Show City</button>
      <button type="submit" id="submitBtn">Submit</button>
    </form>
  </main>
  <script>
    document.getElementById('addCityBtn').addEventListener('click', () => {
      if (document.getElementById('city')) return;
      const wrap = document.createElement('div');
      wrap.innerHTML = '<label for="city">City</label><input id="city" name="city" type="text" />';
      document.getElementById('dynamicContainer').appendChild(wrap);
    });
  </script>
</body>
</html>`;

test.describe('Dynamic Fill Application & Continuous Field Monitoring (Real Chromium MV3)', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    server = http.createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(DYNAMIC_FORM_HTML);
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

  test('refills cleared fields, fills dynamic fields, preserves user edits/choices, and stops on Stop Here & Take Me There', async () => {
    const page = await ext.context.newPage();
    await page.goto(`${baseUrl}/apply`, { waitUntil: 'domcontentloaded' });
    const tabId = await ext.findTabIdByUrlPrefix(`${baseUrl}/apply`);
    expect(tabId).toBeTruthy();

    await ext.injectContentScript(tabId);
    const scanRes = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN, rescan: true });
    expect(scanRes.ok).toBe(true);

    // 1. Initial Fill Application starts continuous monitoring automatically
    const fillRes = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE,
      items: [
        { fieldId: 'id:fullName', label: 'Full Name', expectedType: 'text', expectedName: 'fullName', value: 'Uday Sahu', approved: true },
        { fieldId: 'id:email', label: 'Email Address', expectedType: 'email', expectedName: 'email', value: 'uday@example.com', approved: true },
        { fieldId: 'id:relocate', label: 'Willing to relocate', expectedType: 'select', expectedName: 'relocate', value: 'yes', approved: true },
      ],
      monitorContext: {
        profile: { personal: { fullName: 'Uday Sahu', email: 'uday@example.com', location: 'Bhopal, Madhya Pradesh, India' } },
        answerMemories: [],
        personalLibrary: null,
        jobContext: {},
        hasUploadedResume: false,
      },
    });
    expect(fillRes.ok).toBe(true);
    expect(fillRes.monitoring).toBe(true);
    expect(await page.locator('#fullName').inputValue()).toBe('Uday Sahu');
    expect(await page.locator('#email').inputValue()).toBe('uday@example.com');
    expect(await page.locator('#relocate').inputValue()).toBe('yes');

    // 2. Manually clearing Full Name triggers automatic refill!
    await page.locator('#fullName').fill('');
    await expect(page.locator('#fullName')).toHaveValue('Uday Sahu', { timeout: 4000 });

    // 3. Manually clearing Email triggers automatic refill!
    await page.locator('#email').fill('');
    await expect(page.locator('#email')).toHaveValue('uday@example.com', { timeout: 4000 });

    // 4. Dynamically added field (City) is automatically detected & filled!
    await page.locator('#addCityBtn').click();
    await expect(page.locator('#city')).toHaveValue('Bhopal', { timeout: 4000 });

    // 5. User-entered non-empty value is strictly preserved!
    await page.locator('#fullName').fill('Uday Custom Name');
    await page.locator('#fullName').blur();
    await page.waitForTimeout(700);
    expect(await page.locator('#fullName').inputValue()).toBe('Uday Custom Name');

    // 6. User-selected dropdown option is NOT overridden!
    await page.locator('#relocate').selectOption('no');
    await page.waitForTimeout(700);
    expect(await page.locator('#relocate').inputValue()).toBe('no');

    // 7. Take Me There stops automatic filling & monitoring immediately!
    const focusRes = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_FOCUS_FIELD,
      fieldId: 'id:email',
      attention: true,
      stopMonitoring: true,
    });
    expect(focusRes.ok).toBe(true);
    expect(focusRes.monitoring).toBe(false);

    // Clearing email after Take Me There MUST NOT refill!
    await page.locator('#email').fill('');
    await page.waitForTimeout(800);
    expect(await page.locator('#email').inputValue()).toBe('');

    // Verify status endpoint reflects stoppedByUser accurately (no accidental restart!)
    const statusRes = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_GET_RESULTS });
    expect(statusRes.monitoring).toBe(false);
    expect(statusRes.monitorStoppedByUser).toBe(true);
    expect(statusRes.monitorRefillCount).toBe(2);

    // 8. Re-verify Stop Here explicitly works cleanly too
    const stopRes = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.AUTOFILL_STOP });
    expect(stopRes.ok).toBe(true);
    expect(stopRes.monitoring).toBe(false);
    expect(stopRes.monitorStoppedByUser).toBe(true);

    await page.close();
  });
});

import { expect, test } from '@playwright/test';
import { EXTENSION_MESSAGES } from '../shared/constants.js';
import { buildAutofillPlan } from '../extension/src/content/autofill/fieldMatcher.js';
import { buildDirectAutofillPayload } from '../extension/src/popup/utils/fillWorkflow.js';
import { startAtsFixtureServer } from './fixtures/atsServer.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

const TEST_PROFILE = {
  personal: {
    fullName: 'Aarav Sharma',
    email: 'aarav@example.com',
    phone: '+919876543210',
    location: 'Bengaluru, Karnataka, India',
  },
  links: {
    linkedin: 'https://linkedin.com/in/aarav-sharma',
    github: 'https://github.com/aarav-sharma',
    portfolio: 'https://aarav.dev',
  },
  education: [
    {
      institution: 'IIT Delhi',
      degree: 'B.Tech',
      field: 'Computer Science',
      endYear: '2026',
    },
  ],
  skills: {
    programming: ['JavaScript', 'Python'],
    frameworks: ['React', 'Node.js'],
  },
};

test.describe('Autofy MV3 Extension E2E (Chromium — Representative Local Test Pages)', () => {
  let server;
  let ext;

  test.beforeAll(async () => {
    server = await startAtsFixtureServer();
    ext = await launchAutofyExtensionContext();
  });

  test.afterAll(async () => {
    await ext?.cleanup();
    await server?.close();
  });

  test('loads MV3 service worker and renders Side Panel UI without runtime errors', async () => {
    expect(ext.extId).toMatch(/^[a-p]{32}$/);
    const sidePanel = await ext.openSidePanel();
    const pageErrors = [];
    sidePanel.on('pageerror', (err) => pageErrors.push(err.message));

    await sidePanel.waitForTimeout(800);
    const bodyText = await sidePanel.innerText('body');
    expect(bodyText.length).toBeGreaterThan(20);
    expect(bodyText).toMatch(/Autofy|Sign in|Fill Application/i);
    expect(pageErrors).toEqual([]);
    await sidePanel.close();
  });

  test('real extension injection + detection + autofill + verification across all 7 representative ATS pages', async () => {
    // Check if host permission allows chrome.scripting.executeScript on 127.0.0.1.
    // Note: Autofy keeps least-privilege optional_host_permissions (no mandatory <all_urls>).
    // In Chromium E2E without interactive permission click, verify permission cleanly.
    const hasLocalPermission = await ext.serviceWorker.evaluate(async () =>
      chrome.permissions.contains({ origins: ['http://127.0.0.1/*'] })
    );

    const targets = [
      { path: '/greenhouse', name: 'Greenhouse', expectedFilled: 5, check: async (p) => {
        expect(await p.inputValue('#first_name')).toBe('Aarav');
        expect(await p.inputValue('#last_name')).toBe('Sharma');
        expect(await p.inputValue('#email')).toBe('aarav@example.com');
        expect(await p.inputValue('#linkedin')).toBe('https://linkedin.com/in/aarav-sharma');
        expect(await p.isChecked('#consent_tos')).toBe(false);
        expect(await p.locator('#resume_file').evaluate((el) => el.files.length)).toBe(0);
      }},
      { path: '/lever', name: 'Lever', expectedFilled: 6, check: async (p) => {
        expect(await p.inputValue('[data-qa="name-input"]')).toBe('Aarav Sharma');
        expect(await p.inputValue('#lv_email')).toBe('aarav@example.com');
        expect(await p.inputValue('#lv_phone')).toBe('+919876543210');
        expect(await p.inputValue('#lv_uni')).toBe('IIT Delhi');
        expect(await p.locator('#lv_resume').evaluate((el) => el.files.length)).toBe(0);
      }},
      { path: '/workday', name: 'Workday', expectedFilled: 3, multiStepBtn: '#wd-next', check: async (p) => {
        expect(await p.inputValue('[data-automation-id="legalNameSection_fullName"]')).toBe('Aarav Sharma');
        expect(await p.inputValue('[data-automation-id="emailAddress"]')).toBe('aarav@example.com');
        expect(await p.inputValue('[data-automation-id="phone-number"]')).toMatch(/9876543210$/);
      }},
      { path: '/ashby', name: 'Ashby', expectedFilled: 4, check: async (p) => {
        expect(await p.inputValue('#ash_name')).toBe('Aarav Sharma');
        expect(await p.inputValue('#ash_email')).toBe('aarav@example.com');
        expect(await p.inputValue('#ash_github')).toBe('https://github.com/aarav-sharma');
        expect(await p.getAttribute('#ash_degree [data-value="B.Tech"]', 'aria-checked')).toBe('true');
        expect(await p.locator('#ash_autofill').evaluate((el) => el.files.length)).toBe(0);
        expect(await p.locator('#ash_resume').evaluate((el) => el.files.length)).toBe(0);
      }},
      { path: '/smartrecruiters', name: 'SmartRecruiters', expectedFilled: 4, multiStepBtn: '#sr-next', check: async (p) => {
        expect(await p.inputValue('#sr_fn')).toBe('Aarav');
        expect(await p.inputValue('#sr_ln')).toBe('Sharma');
        expect(await p.inputValue('#sr_em')).toBe('aarav@example.com');
        expect(await p.inputValue('#sr_em2')).toBe('aarav@example.com');
        expect(await p.locator('#sr_easy').evaluate((el) => el.files.length)).toBe(0);
        expect(await p.locator('#sr_cv').evaluate((el) => el.files.length)).toBe(0);
      }},
      { path: '/linkedin', name: 'LinkedIn Easy Apply', expectedFilled: 2, multiStepBtn: '#li-next', check: async (p) => {
        expect(await p.inputValue('#li_email')).toBe('aarav@example.com');
        expect(await p.inputValue('#li_phone')).toMatch(/9876543210$/);
      }},
      { path: '/custom', name: 'Custom Career Page', expectedFilled: 5, check: async (p) => {
        expect(await p.inputValue('#c_name')).toBe('Aarav Sharma');
        expect(await p.inputValue('#c_email')).toBe('aarav@example.com');
        expect(await p.inputValue('#c_phone')).toBe('+919876543210');
        expect(await p.inputValue('#c_college')).toBe('IIT Delhi');
        expect(await p.inputValue('#c_year')).toBe('2026');
        expect(await p.locator('#c_cv').evaluate((el) => el.files.length)).toBe(0);
      }},
    ];

    test.skip(
      !hasLocalPermission,
      'Autofy uses optional_host_permissions; run with E2E_GRANT_ORIGIN=1 or grant site access manually in Side Panel to inject into 127.0.0.1.'
    );

    for (const target of targets) {
      const page = await ext.context.newPage();
      const url = `${server.baseUrl}${target.path}`;
      await page.goto(url, { waitUntil: 'domcontentloaded' });

      const tabId = await ext.findTabIdByUrlPrefix(url);
      expect(tabId, `Tab ID missing for ${target.name}`).toBeTruthy();

      await ext.injectContentScript(tabId);
      const ping = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_PING });
      expect(ping.ok).toBe(true);

      const scan = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN });
      expect(scan.ok, `Scan failed on ${target.name}`).toBe(true);

      const plan = buildAutofillPlan({
        fields: scan.fields,
        profile: TEST_PROFILE,
        hasUploadedResume: true,
      });
      const payload = buildDirectAutofillPayload(plan, { allowAiAnswers: false });
      const exec = await ext.sendToTab(tabId, {
        type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE,
        items: payload,
      });

      expect(exec.ok, `Autofill execute failed on ${target.name}`).toBe(true);
      expect(exec.summary.filled).toBeGreaterThanOrEqual(target.expectedFilled - 1);
      await target.check(page);

      if (target.multiStepBtn) {
        const fp1 = scan.stepInfo?.stepFingerprint;
        await page.click(target.multiStepBtn);
        const step2Scan = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_RESCAN });
        expect(step2Scan.ok).toBe(true);
        expect(step2Scan.stepInfo?.stepFingerprint).not.toBe(fp1);
      }

      await page.close();
    }
  });
});

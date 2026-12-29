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

  test('dynamic repeatable sections: Workable editor_commit, multi-row append, and broken Add safe failure in Chromium', async () => {
    const hasLocalPermission = await ext.serviceWorker.evaluate(async () =>
      chrome.permissions.contains({ origins: ['http://127.0.0.1/*'] })
    );
    test.skip(
      !hasLocalPermission,
      'Autofy uses optional_host_permissions; grant site access on 127.0.0.1 to execute content script.'
    );

    const RICH_PROFILE = {
      ...TEST_PROFILE,
      education: [
        { institution: 'Oriental College of Technology', degree: 'B.Tech', field: 'Information Technology', startYear: '2022', endYear: '2026' },
        { institution: 'ABC Higher Secondary School', degree: 'Class XII', field: 'Science', startYear: '2020', endYear: '2022' },
      ],
      experience: [
        { company: 'Company Alpha', jobTitle: 'Frontend Developer', startDate: '2025-01', current: true, responsibilities: ['Built React UI'] },
        { company: 'Company Beta', jobTitle: 'Software Engineer', startDate: '2023-06', endDate: '2024-12', current: false, responsibilities: ['Express APIs'] },
        { company: 'Company Gamma', jobTitle: 'Intern', startDate: '2022-05', endDate: '2022-08', current: false, responsibilities: ['QA Testing'] },
      ],
    };

    // 1. Workable-style inline editor + Update + disabled + Add + async new editor
    const wkPage = await ext.context.newPage();
    await wkPage.goto(`${server.baseUrl}/workable-repeatable`, { waitUntil: 'domcontentloaded' });
    const wkTabId = await ext.findTabIdByUrlPrefix(`${server.baseUrl}/workable-repeatable`);
    await ext.injectContentScript(wkTabId);

    // Run Pass 1 (standard scan + autofill with deferRepeatableSections: true) THEN Pass 2 repeatable!
    const wkScan = await ext.sendToTab(wkTabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN });
    const wkPlan = buildAutofillPlan({
      fields: wkScan.fields,
      profile: RICH_PROFILE,
      hasUploadedResume: true,
      deferRepeatableSections: true,
    });
    const wkPayload = buildDirectAutofillPayload(wkPlan, { allowAiAnswers: false });
    await ext.sendToTab(wkTabId, { type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE, items: wkPayload });

    const wkRes = await ext.sendToTab(wkTabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_FILL_REPEATABLE,
      profile: RICH_PROFILE,
    });
    expect(wkRes.ok).toBe(true);
    expect(wkRes.summary.entriesAdded).toBe(3); // 1 extra Edu + 2 extra Exp
    expect(wkRes.summary.entriesFilled).toBe(5); // 2 Edu + 3 Exp

    const eduCards = wkPage.locator('#wk-edu-saved .saved-entry');
    expect(await eduCards.count()).toBe(2);
    const eduText0 = await eduCards.nth(0).innerText();
    const eduText1 = await eduCards.nth(1).innerText();
    expect(eduText0).toContain('Oriental College of Technology');
    expect(eduText0).toContain('B.Tech');
    expect(eduText1).toContain('ABC Higher Secondary School');
    expect(eduText1).toContain('Class XII');
    expect(eduText1).not.toContain('Oriental College');

    const expCards = wkPage.locator('#wk-exp-saved .saved-entry');
    expect(await expCards.count()).toBe(3);
    expect(await expCards.nth(0).innerText()).toContain('Company Alpha');
    expect(await expCards.nth(0).innerText()).toContain('Frontend Developer');
    expect(await expCards.nth(1).innerText()).toContain('Company Beta');
    expect(await expCards.nth(1).innerText()).toContain('Software Engineer');
    expect(await expCards.nth(1).innerText()).not.toContain('Company Alpha');
    expect(await expCards.nth(2).innerText()).toContain('Company Gamma');
    expect(await expCards.nth(2).innerText()).toContain('Intern');
    expect(await expCards.nth(2).innerText()).not.toContain('Company Alpha');
    await wkPage.close();

    // 2. Multi-row append style (+ Add another appends second <fieldset>)
    const mrPage = await ext.context.newPage();
    await mrPage.goto(`${server.baseUrl}/multi-row-repeatable`, { waitUntil: 'domcontentloaded' });
    const mrTabId = await ext.findTabIdByUrlPrefix(`${server.baseUrl}/multi-row-repeatable`);
    await ext.injectContentScript(mrTabId);
    const mrRes = await ext.sendToTab(mrTabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_FILL_REPEATABLE,
      profile: RICH_PROFILE,
    });
    expect(mrRes.ok).toBe(true);
    expect(mrRes.summary.entriesAdded).toBe(1);
    expect(mrRes.summary.entriesFilled).toBe(2);
    expect(await mrPage.inputValue('#mr_s1')).toBe('Oriental College of Technology');
    expect(await mrPage.inputValue('#mr_d1')).toBe('B.Tech');
    expect(await mrPage.inputValue('#mr_s2')).toBe('ABC Higher Secondary School');
    expect(await mrPage.inputValue('#mr_d2')).toBe('Class XII');
    await mrPage.close();

    // 3. Broken Add button: clicks once only and reports honest partial status
    const bkPage = await ext.context.newPage();
    await bkPage.goto(`${server.baseUrl}/broken-add-repeatable`, { waitUntil: 'domcontentloaded' });
    const bkTabId = await ext.findTabIdByUrlPrefix(`${server.baseUrl}/broken-add-repeatable`);
    await ext.injectContentScript(bkTabId);
    const bkRes = await ext.sendToTab(bkTabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_FILL_REPEATABLE,
      profile: RICH_PROFILE,
    });
    expect(bkRes.ok).toBe(true);
    expect(bkRes.summary.entriesFilled).toBe(1);
    expect(bkRes.summary.entriesFailed).toBe(1);
    expect(bkRes.sections[0].status).toBe('partial');
    expect(await bkPage.evaluate(() => window.__addClicks)).toBe(1);
    await bkPage.close();
  });

  test('job listing delayed JD capture -> Quick Apply highlight -> delayed redirect form detection in Chromium', async () => {
    const hasLocalPermission = await ext.serviceWorker.evaluate(async () =>
      chrome.permissions.contains({ origins: ['http://127.0.0.1/*'] })
    );
    test.skip(
      !hasLocalPermission,
      'Autofy uses optional_host_permissions; grant site access on 127.0.0.1 to execute content script.'
    );

    const page = await ext.context.newPage();
    const listingUrl = `${server.baseUrl}/job-listing`;
    await page.goto(listingUrl, { waitUntil: 'domcontentloaded' });
    const tabId = await ext.findTabIdByUrlPrefix(listingUrl);
    await ext.injectContentScript(tabId);

    // Wait for delayed JD to render (120ms in fixture)
    await page.waitForSelector('#job-description', { timeout: 3000 });
    const extracted = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.JOB_EXTRACT_DETAILS });
    expect(extracted.ok).toBe(true);
    expect(extracted.jobTitle).toBe('Software Developer Internship');
    expect(extracted.companyName).toBe('Boatigo');
    expect(extracted.workMode).toBe('Remote');
    expect(extracted.country).toBe('India');
    expect(extracted.experienceRequirement).toBe('Fresher');
    expect(extracted.applyButtonLabel).toBe('Quick Apply');

    // Highlight Apply button without clicking it
    const focusRes = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.JOB_FOCUS_APPLY_CONTROL });
    expect(focusRes.ok).toBe(true);
    expect(focusRes.label).toBe('Quick Apply');
    expect(page.url()).toContain('/job-listing'); // Never auto-clicked!

    // User clicks Quick Apply -> "Please Wait" spinner -> delayed form mounts
    await page.click('#quick-apply-btn');
    await page.waitForSelector('#delayed-form', { timeout: 4000 });
    await ext.injectContentScript(tabId);
    const formScan = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN });
    expect(formScan.ok).toBe(true);
    expect(formScan.fields.length).toBeGreaterThanOrEqual(3);
    await page.close();
  });
});

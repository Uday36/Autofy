import { expect, test } from '@playwright/test';
import http from 'node:http';
import { ANSWER_STATUS, EXTENSION_MESSAGES } from '../shared/constants.js';
import { buildAutofillPlan } from '../extension/src/content/autofill/fieldMatcher.js';
import {
  buildDirectAutofillPayload,
  mergeAiAnswersIntoPlan,
  selectEligibleAiQuestions,
} from '../extension/src/popup/utils/fillWorkflow.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

const LIBRARY_SNAPSHOT = {
  questions: [
    { id: 'q_name', questionText: 'What is your full name?', category: 'personal', active: true },
    { id: 'q_email', questionText: 'What is your email?', category: 'personal', active: true },
    { id: 'q_phone', questionText: 'What is your phone number?', category: 'personal', active: true },
    { id: 'q_dob', questionText: 'Date of birth?', category: 'personal', active: true },
    { id: 'q_gender', questionText: 'Gender?', category: 'personal', active: true },
    { id: 'q_sal', questionText: 'Expected salary?', category: 'employment', active: true },
    { id: 'q_np', questionText: 'Notice period?', category: 'employment', active: true },
    { id: 'q_rel', questionText: 'Are you willing to relocate?', category: 'employment', active: true },
    { id: 'q_wa', questionText: 'Work authorization?', category: 'employment', active: true },
    { id: 'q_terms', questionText: 'I agree to the Terms and Conditions', category: 'legal', active: true },
    { id: 'q_privacy', questionText: 'Privacy Policy consent', category: 'legal', active: true },
    { id: 'q_cert', questionText: 'I certify that all information is truthful', category: 'legal', active: true },
  ],
  answers: [
    { id: 'a_name', key: 'full_name', answerText: 'Uday Sahu', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_email', key: 'email', answerText: 'usahu4996@gmail.com', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_ph_intl', key: 'phone_canonical', answerText: '+91 8982174979', category: 'personal', answerType: 'phone', priority: 10, approved: true, active: true },
    { id: 'a_ph_nat', key: 'phone_national', answerText: '8982174979', category: 'personal', answerType: 'phone', priority: 9, approved: true, active: true },
    { id: 'a_dob', key: 'dob_full', answerText: '20 July 2004', category: 'personal', answerType: 'date', priority: 10, approved: true, active: true },
    { id: 'a_gender', key: 'gender_male', answerText: 'Male', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_sal', key: 'expected_salary', answerText: '8 LPA', category: 'employment', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_np', key: 'notice_period', answerText: 'Immediate', category: 'employment', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_rel', key: 'relocate_yes', answerText: 'Yes', category: 'employment', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_wa', key: 'work_auth', answerText: 'Authorized to work in India', category: 'employment', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_terms', key: 'terms_yes', answerText: 'Yes', category: 'legal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_privacy', key: 'privacy_yes', answerText: 'Yes', category: 'legal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_cert', key: 'cert_yes', answerText: 'Yes', category: 'legal', answerType: 'text', priority: 10, approved: true, active: true },
  ],
  links: [
    { questionId: 'q_name', answerId: 'a_name', priority: 10 },
    { questionId: 'q_email', answerId: 'a_email', priority: 10 },
    { questionId: 'q_phone', answerId: 'a_ph_intl', priority: 10 },
    { questionId: 'q_phone', answerId: 'a_ph_nat', priority: 9 },
    { questionId: 'q_dob', answerId: 'a_dob', priority: 10 },
    { questionId: 'q_gender', answerId: 'a_gender', priority: 10 },
    { questionId: 'q_sal', answerId: 'a_sal', priority: 10 },
    { questionId: 'q_np', answerId: 'a_np', priority: 10 },
    { questionId: 'q_rel', answerId: 'a_rel', priority: 10 },
    { questionId: 'q_wa', answerId: 'a_wa', priority: 10 },
    { questionId: 'q_terms', answerId: 'a_terms', priority: 10 },
    { questionId: 'q_privacy', answerId: 'a_privacy', priority: 10 },
    { questionId: 'q_cert', answerId: 'a_cert', priority: 10 },
  ],
};

const APP_FORM_HTML = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Full Stack Engineer Application</title></head>
<body>
  <h1>Full Stack Engineer Application</h1>
  <form id="full-app">
    <label for="full_name">Full Name</label>
    <input id="full_name" name="full_name" type="text" />

    <label for="email">Email</label>
    <input id="email" name="email" type="email" />

    <label for="phone_10">Phone number</label>
    <input id="phone_10" name="phone_10" type="tel" maxlength="10" />

    <label for="dob">Date of birth</label>
    <input id="dob" name="dob" type="date" />

    <fieldset>
      <legend>Gender</legend>
      <input id="g_man" type="radio" name="gender" value="Man" />
      <label for="g_man">Man</label>
      <input id="g_woman" type="radio" name="gender" value="Woman" />
      <label for="g_woman">Woman</label>
    </fieldset>

    <label for="salary">Expected salary</label>
    <input id="salary" name="salary" type="text" />

    <label for="notice">Notice period</label>
    <input id="notice" name="notice_period" type="text" />

    <fieldset>
      <legend>Are you willing to relocate?</legend>
      <input id="rel_yes" type="radio" name="relocate" value="Yes" />
      <label for="rel_yes">Yes</label>
      <input id="rel_no" type="radio" name="relocate" value="No" />
      <label for="rel_no">No</label>
    </fieldset>

    <label for="work_auth">Work authorization</label>
    <select id="work_auth" name="work_auth">
      <option value="">Select</option>
      <option value="Authorized to work in India">Authorized to work in India</option>
      <option value="Requires sponsorship">Requires sponsorship</option>
    </select>

    <label for="why_hire">Why should we hire you?</label>
    <textarea id="why_hire" name="why_hire"></textarea>

    <label for="unknown_bonus">What is your expected signing bonus?</label>
    <input id="unknown_bonus" name="signing_bonus" type="text" />

    <input id="terms_cb" type="checkbox" name="terms" value="yes" />
    <label for="terms_cb">I agree to the Terms and Conditions</label>

    <input id="privacy_cb" type="checkbox" name="privacy" value="yes" />
    <label for="privacy_cb">Privacy Policy consent</label>

    <input id="cert_cb" type="checkbox" name="certify" value="yes" />
    <label for="cert_cb">I certify that all information is truthful</label>

    <button id="submit_btn" type="submit" onclick="window.__submitted = true; return false;">Submit Application</button>
  </form>
  <script>window.__submitted = false;</script>
</body>
</html>`;

const CAPTCHA_HTML = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Verify Human</title></head>
<body>
  <h1>Security check required</h1>
  <div class="g-recaptcha" data-sitekey="mock-key">Verify you are human</div>
</body></html>`;

const OTP_HTML = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>OTP Check</title></head>
<body>
  <h1>Enter verification code</h1>
  <label for="otp">One-time password (OTP)</label>
  <input id="otp" type="text" autocomplete="one-time-code" />
</body></html>`;

const LOGIN_HTML = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Sign In</title></head>
<body>
  <h1>Sign in to apply</h1>
  <input id="user" type="email" />
  <input id="pw" type="password" />
</body></html>`;

test.describe('Final Intelligent Autofill, AI Unknown Questions, Blockers & Submit Protection (Chromium)', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      if (req.url === '/captcha') return res.end(CAPTCHA_HTML);
      if (req.url === '/otp') return res.end(OTP_HTML);
      if (req.url === '/login') return res.end(LOGIN_HTML);
      return res.end(APP_FORM_HTML);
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

  test('executes full pipeline: personal, DOB, Gender, employment prefs, grounded AI unknown question, legal guard & Submit protection', async () => {
    const page = await ext.context.newPage();
    const url = `${baseUrl}/apply`;
    await page.goto(url, { waitUntil: 'domcontentloaded' });

    const tabId = await ext.findTabIdByUrlPrefix(url);
    expect(tabId).toBeTruthy();

    await ext.injectContentScript(tabId);
    const scan = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN });
    expect(scan.ok).toBe(true);

    // Build deterministic plan from approved Personal Answer Library
    const basePlan = buildAutofillPlan({
      fields: scan.fields,
      profile: { personal: { fullName: 'Uday Sahu', email: 'usahu4996@gmail.com' } },
      personalLibrary: LIBRARY_SNAPSHOT,
      hasUploadedResume: true,
    });

    // Verify unknown open-ended question IS eligible for grounded AI answering, while legal/terms are NOT
    const eligibleAi = selectEligibleAiQuestions(basePlan);
    const whyItem = eligibleAi.find((q) => /why should we hire/i.test(q.label));
    expect(whyItem).toBeTruthy();
    expect(eligibleAi.some((q) => /terms|privacy|certify/i.test(q.label))).toBe(false);

    // Simulate grounded AI answer for "Why should we hire you?" (mocked response, NOT live Gemini)
    const mergedPlan = mergeAiAnswersIntoPlan(basePlan, [
      {
        fieldId: whyItem.fieldId,
        status: ANSWER_STATUS.READY,
        answer: 'I build full-stack web applications with React, Node.js, and MongoDB, including SettleUp, and focus on clean reliable delivery.',
        confidence: 0.9,
        evidenceSources: ['profile.skills', 'profile.projects'],
        warnings: [],
      },
    ]);

    const payload = buildDirectAutofillPayload(mergedPlan, { allowAiAnswers: true });
    const exec = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE,
      items: payload,
    });
    expect(exec.ok).toBe(true);

    // Actual DOM assertions
    expect(await page.inputValue('#full_name')).toBe('Uday Sahu');
    expect(await page.inputValue('#email')).toBe('usahu4996@gmail.com');
    expect(await page.inputValue('#phone_10')).toBe('8982174979');
    expect(await page.inputValue('#dob')).toBe('2004-07-20');
    expect(await page.isChecked('#g_man')).toBe(true);
    expect(await page.isChecked('#g_woman')).toBe(false);
    expect(await page.inputValue('#salary')).toBe('8 LPA');
    expect(await page.inputValue('#notice')).toBe('Immediate');
    expect(await page.isChecked('#rel_yes')).toBe(true);
    expect(await page.isChecked('#rel_no')).toBe(false);
    expect(await page.inputValue('#work_auth')).toBe('Authorized to work in India');
    expect(await page.inputValue('#why_hire')).toContain('SettleUp');

    // Unsupported personal question stays empty (no fabricated bonus)
    expect(await page.inputValue('#unknown_bonus')).toBe('');

    // Legal/Terms/Privacy/Certification checkboxes stay unchecked
    expect(await page.isChecked('#terms_cb')).toBe(false);
    expect(await page.isChecked('#privacy_cb')).toBe(false);
    expect(await page.isChecked('#cert_cb')).toBe(false);

    // Final Submit NEVER clicked
    expect(await page.evaluate(() => window.__submitted)).toBe(false);

    await page.close();
  });

  test('detects CAPTCHA, OTP, and login blockers cleanly in Chromium', async () => {
    const cases = [
      { path: '/captcha', check: (obs) => obs.captchaDetected === true },
      { path: '/otp', check: (obs) => obs.otpRequired === true },
      { path: '/login', check: (obs) => obs.loginRequired === true },
    ];
    for (const c of cases) {
      const page = await ext.context.newPage();
      const url = `${baseUrl}${c.path}`;
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      const tabId = await ext.findTabIdByUrlPrefix(url);
      await ext.injectContentScript(tabId);
      const res = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE });
      expect(res.ok).toBe(true);
      expect(c.check(res.observation), `Expected blocker on ${c.path}: ${JSON.stringify(res.observation)}`).toBe(true);
      await page.close();
    }
  });
});

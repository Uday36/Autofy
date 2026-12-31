import { expect, test } from '@playwright/test';
import http from 'node:http';
import { EXTENSION_MESSAGES } from '../shared/constants.js';
import { buildAutofillPlan } from '../extension/src/content/autofill/fieldMatcher.js';
import { buildDirectAutofillPayload } from '../extension/src/popup/utils/fillWorkflow.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

const LIBRARY_SNAPSHOT = {
  questions: [
    { id: 'q_name', questionText: 'What is your full name?', category: 'personal', active: true },
    { id: 'q_email', questionText: 'What is your email?', category: 'personal', active: true },
    { id: 'q_phone', questionText: 'What is your phone number?', category: 'personal', active: true },
    { id: 'q_based', questionText: 'Where are you based?', category: 'personal', active: true },
    { id: 'q_full_addr', questionText: 'Full address?', category: 'personal', active: true },
    { id: 'q_grad_date', questionText: 'What is your graduation date?', category: 'education', active: true },
    { id: 'q_grad_month', questionText: 'Graduation month?', category: 'education', active: true },
    { id: 'q_grad_year', questionText: 'Graduation year?', category: 'education', active: true },
    { id: 'q_deg', questionText: 'What is your degree?', category: 'education', active: true },
    { id: 'q_emp', questionText: 'Current employment status?', category: 'employment', active: true },
  ],
  answers: [
    { id: 'a_name', key: 'full_name', answerText: 'Uday Sahu', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_email', key: 'email', answerText: 'usahu4996@gmail.com', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_ph_note', key: 'phone_note', answerText: 'Call after 10am', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_ph_intl', key: 'phone_canonical', answerText: '+91 8982174979', category: 'personal', answerType: 'phone', priority: 9, approved: true, active: true },
    { id: 'a_ph_nat', key: 'phone_national', answerText: '8982174979', category: 'personal', answerType: 'phone', priority: 8, approved: true, active: true },
    { id: 'a_loc_full', key: 'location_full', answerText: '123 Sample Street, MP Nagar, Bhopal, Madhya Pradesh 462011', category: 'personal', answerType: 'text', context: 'full_address', priority: 10, approved: true, active: true },
    { id: 'a_loc_cs', key: 'location_city_state', answerText: 'Bhopal, Madhya Pradesh', category: 'personal', answerType: 'text', context: 'city_state', priority: 9, approved: true, active: true },
    { id: 'a_grad_full', key: 'grad_date_full', answerText: '30 June 2026', category: 'education', answerType: 'date', priority: 10, approved: true, active: true },
    { id: 'a_grad_month', key: 'grad_month', answerText: 'June', category: 'education', answerType: 'date', priority: 10, approved: true, active: true },
    { id: 'a_grad_year', key: 'grad_year', answerText: '2026', category: 'education', answerType: 'date', priority: 10, approved: true, active: true },
    { id: 'a_deg_full', key: 'degree_full', answerText: 'Bachelor of Technology', category: 'education', answerType: 'education', context: 'degree_full', priority: 10, approved: true, active: true },
    { id: 'a_port', key: 'portfolio_url', answerText: 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/', category: 'links', answerType: 'url', context: 'personal_portfolio', priority: 10, approved: true, active: true },
    { id: 'a_settle', key: 'project_settleup_url', answerText: 'https://settle-up-opal-psi.vercel.app/', category: 'links', answerType: 'url', context: 'settleup_url', priority: 10, approved: true, active: true },
    { id: 'a_emp_pending', key: 'codentrixx_pending_review', answerText: 'Working at Codentrixx', category: 'employment', answerType: 'text', priority: 10, approved: false, active: false },
  ],
  links: [
    { questionId: 'q_name', answerId: 'a_name', priority: 10 },
    { questionId: 'q_email', answerId: 'a_email', priority: 10 },
    { questionId: 'q_phone', answerId: 'a_ph_note', priority: 10 },
    { questionId: 'q_phone', answerId: 'a_ph_intl', priority: 9 },
    { questionId: 'q_phone', answerId: 'a_ph_nat', priority: 8 },
    { questionId: 'q_based', answerId: 'a_loc_full', priority: 10 },
    { questionId: 'q_based', answerId: 'a_loc_cs', priority: 9 },
    { questionId: 'q_full_addr', answerId: 'a_loc_full', priority: 10 },
    { questionId: 'q_full_addr', answerId: 'a_loc_cs', priority: 9 },
    { questionId: 'q_grad_date', answerId: 'a_grad_full', priority: 10 },
    { questionId: 'q_grad_month', answerId: 'a_grad_month', priority: 10 },
    { questionId: 'q_grad_year', answerId: 'a_grad_year', priority: 10 },
    { questionId: 'q_deg', answerId: 'a_deg_full', priority: 10 },
    { questionId: 'q_emp', answerId: 'a_emp_pending', priority: 10 },
  ],
};

const FORM_HTML = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Software Engineer Application</title></head>
<body>
  <h1>Software Engineer Application</h1>
  <form id="app-form">
    <label for="full_name">Full Name</label>
    <input id="full_name" name="full_name" type="text" />

    <label for="email">Email</label>
    <input id="email" name="email" type="email" />

    <label for="phone_10">Phone number</label>
    <input id="phone_10" name="phone_10" type="tel" maxlength="10" />

    <label for="phone_intl">Phone number</label>
    <input id="phone_intl" name="phone_intl" type="tel" />

    <label for="based_in">Where are you based?</label>
    <input id="based_in" name="based_in" type="text" />

    <label for="full_addr">Full address?</label>
    <input id="full_addr" name="full_addr" type="text" />

    <label for="grad_month">Graduation month?</label>
    <select id="grad_month" name="grad_month">
      <option value="">Select month</option>
      <option value="Jan">Jan</option>
      <option value="May">May</option>
      <option value="Jun">Jun</option>
      <option value="Jul">Jul</option>
    </select>

    <label for="grad_year">Graduation year?</label>
    <select id="grad_year" name="grad_year">
      <option value="">Select year</option>
      <option value="2025">2025</option>
      <option value="2026">2026</option>
      <option value="2027">2027</option>
    </select>

    <label for="grad_date">Graduation date</label>
    <input id="grad_date" name="grad_date" type="date" />

    <label for="degree">What is your degree?</label>
    <select id="degree" name="degree">
      <option value="">Select degree</option>
      <option value="BCA">BCA</option>
      <option value="B.Tech">B.Tech</option>
      <option value="M.Tech">M.Tech</option>
    </select>

    <label for="portfolio_url">Portfolio URL</label>
    <input id="portfolio_url" name="portfolio_url" type="url" />

    <label for="settleup_url">SettleUp project link</label>
    <input id="settleup_url" name="settleup_url" type="url" />

    <label for="gender">Gender</label>
    <input id="gender" name="gender" type="text" />

    <label for="dob">Date of birth</label>
    <input id="dob" name="dob" type="date" />

    <label for="company_phone">Company phone number</label>
    <input id="company_phone" name="company_phone" type="tel" />

    <label for="manager_name">Manager name</label>
    <input id="manager_name" name="manager_name" type="text" />

    <label for="favorite_book">Favorite book</label>
    <input id="favorite_book" name="favorite_book" type="text" />

    <label for="emp_status">Current employment status?</label>
    <input id="emp_status" name="emp_status" type="text" />
  </form>
</body>
</html>`;

test.describe('Personal Answer Library — Real Chromium DOM Autofill Verification', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(FORM_HTML);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
    ext = await launchAutofyExtensionContext();
  });

  test.afterAll(async () => {
    await ext?.close?.().catch(() => {});
    if (server) {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    }
  });

  test('fills actual DOM values accurately via scanner -> buildAutofillPlan -> AUTOFILL_EXECUTE', async () => {
    const page = await ext.context.newPage();
    const url = `${baseUrl}/apply`;
    await page.goto(url, { waitUntil: 'domcontentloaded' });

    const tabId = await ext.findTabIdByUrlPrefix(url);
    expect(tabId).toBeTruthy();

    await ext.injectContentScript(tabId);
    const scan = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN });
    expect(scan.ok).toBe(true);

    // Ensure scanner actually captured maxLength: 10 from the DOM
    const phone10Meta = scan.fields.find((f) => f.name === 'phone_10');
    expect(phone10Meta?.maxLength).toBe(10);

    const plan = buildAutofillPlan({
      fields: scan.fields,
      profile: {},
      personalLibrary: LIBRARY_SNAPSHOT,
      hasUploadedResume: false,
    });
    const payload = buildDirectAutofillPayload(plan, { allowAiAnswers: false });
    const exec = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE,
      items: payload,
    });
    expect(exec.ok).toBe(true);

    // Verify ACTUAL DOM values (not just resolver outputs)
    expect(await page.inputValue('#full_name')).toBe('Uday Sahu');
    expect(await page.inputValue('#email')).toBe('usahu4996@gmail.com');
    expect(await page.inputValue('#phone_10')).toBe('8982174979');
    expect(await page.inputValue('#phone_intl')).toBe('+91 8982174979');
    expect(await page.inputValue('#based_in')).toBe('Bhopal, Madhya Pradesh');
    expect(await page.inputValue('#full_addr')).toBe('123 Sample Street, MP Nagar, Bhopal, Madhya Pradesh 462011');
    expect(await page.inputValue('#grad_month')).toBe('Jun');
    expect(await page.inputValue('#grad_year')).toBe('2026');
    expect(await page.inputValue('#grad_date')).toBe('2026-06-30');
    expect(await page.inputValue('#degree')).toBe('B.Tech');
    expect(await page.inputValue('#portfolio_url')).toBe('https://portfolio-two-mu-thdvrbhxbc.vercel.app/');
    expect(await page.inputValue('#settleup_url')).toBe('https://settle-up-opal-psi.vercel.app/');

    // Safety / negative / unapproved assertions — MUST remain blank
    expect(await page.inputValue('#gender')).toBe('');
    expect(await page.inputValue('#dob')).toBe('');
    expect(await page.inputValue('#company_phone')).toBe('');
    expect(await page.inputValue('#manager_name')).toBe('');
    expect(await page.inputValue('#favorite_book')).toBe('');
    expect(await page.inputValue('#emp_status')).toBe('');

    await page.close();
  });

  test('profile fallback respects maxlength=10 on real DOM phone input when library is unavailable', async () => {
    const page = await ext.context.newPage();
    const url = `${baseUrl}/apply-fallback`;
    await page.goto(url, { waitUntil: 'domcontentloaded' });

    const tabId = await ext.findTabIdByUrlPrefix(url);
    expect(tabId).toBeTruthy();

    await ext.injectContentScript(tabId);
    const scan = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN });
    expect(scan.ok).toBe(true);

    const plan = buildAutofillPlan({
      fields: scan.fields,
      profile: { personal: { phone: '+91 8982174979', email: 'fallback@example.com' } },
      personalLibrary: null,
      hasUploadedResume: false,
    });
    const payload = buildDirectAutofillPayload(plan, { allowAiAnswers: false });
    const exec = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE,
      items: payload,
    });
    expect(exec.ok).toBe(true);

    expect(await page.inputValue('#phone_10')).toBe('8982174979');
    expect(await page.inputValue('#phone_intl')).toBe('+91 8982174979');
    expect(await page.inputValue('#email')).toBe('fallback@example.com');

    await page.close();
  });
});

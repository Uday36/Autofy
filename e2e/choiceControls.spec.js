import { expect, test } from '@playwright/test';
import http from 'node:http';
import { EXTENSION_MESSAGES } from '../shared/constants.js';
import { buildAutofillPlan } from '../extension/src/content/autofill/fieldMatcher.js';
import { buildDirectAutofillPayload } from '../extension/src/popup/utils/fillWorkflow.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

const LIBRARY_SNAPSHOT = {
  questions: [
    { id: 'q_join', questionText: 'Available to join immediately?', category: 'availability', active: true },
    { id: 'q_gender', questionText: 'Gender?', category: 'personal', active: true },
    { id: 'q_travel', questionText: 'Confirm weekend travel?', category: 'availability', active: true },
    { id: 'q_shift', questionText: 'Preferred shift?', category: 'availability', active: true },
    { id: 'q_skills', questionText: 'Select your skills?', category: 'skills', active: true },
    { id: 'q_deg', questionText: 'Highest qualification?', category: 'education', active: true },
    { id: 'q_interview', questionText: 'Available for interview?', category: 'availability', active: true },
    { id: 'q_stack', questionText: 'Technical stack?', category: 'skills', active: true },
    { id: 'q_city', questionText: 'Preferred city?', category: 'personal', active: true },
    { id: 'q_dob', questionText: 'Date of birth?', category: 'personal', active: true },
    { id: 'q_terms', questionText: 'I agree to the Terms and Conditions', category: 'legal', active: true },
    { id: 'q_privacy', questionText: 'Privacy Policy consent', category: 'legal', active: true },
    { id: 'q_color', questionText: 'Favorite color?', category: 'personal', active: true },
    { id: 'q_oss', questionText: 'Open source contributor', category: 'skills', active: true },
  ],
  answers: [
    { id: 'a_join', key: 'join_yes', answerText: 'Yes', category: 'availability', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_gender', key: 'gender_male', answerText: 'Male', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_travel', key: 'travel_no', answerText: 'No', category: 'availability', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_shift', key: 'shift_night', answerText: 'Night', category: 'availability', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_skills', key: 'skills_fullstack', answerText: 'Java, React.js, Node.js, MongoDB', category: 'skills', answerType: 'skills', priority: 10, approved: true, active: true },
    { id: 'a_deg', key: 'degree_full', answerText: 'Bachelor of Technology', category: 'education', answerType: 'education', context: 'degree_full', priority: 10, approved: true, active: true },
    { id: 'a_interview', key: 'interview_yes', answerText: 'Yes', category: 'availability', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_city', key: 'pref_city', answerText: 'Bhopal', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_dob', key: 'dob_full', answerText: '20 July 2004', category: 'personal', answerType: 'date', priority: 10, approved: true, active: true },
    { id: 'a_terms', key: 'terms_yes', answerText: 'Yes', category: 'legal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_privacy', key: 'privacy_yes', answerText: 'Yes', category: 'legal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_color', key: 'fav_color', answerText: 'Purple', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
    { id: 'a_oss', key: 'oss_cb', answerText: 'Open source contributor', category: 'skills', answerType: 'text', priority: 10, approved: true, active: true },
  ],
  links: [
    { questionId: 'q_join', answerId: 'a_join', priority: 10 },
    { questionId: 'q_gender', answerId: 'a_gender', priority: 10 },
    { questionId: 'q_travel', answerId: 'a_travel', priority: 10 },
    { questionId: 'q_shift', answerId: 'a_shift', priority: 10 },
    { questionId: 'q_skills', answerId: 'a_skills', priority: 10 },
    { questionId: 'q_deg', answerId: 'a_deg', priority: 10 },
    { questionId: 'q_interview', answerId: 'a_interview', priority: 10 },
    { questionId: 'q_stack', answerId: 'a_skills', priority: 10 },
    { questionId: 'q_city', answerId: 'a_city', priority: 10 },
    { questionId: 'q_dob', answerId: 'a_dob', priority: 10 },
    { questionId: 'q_terms', answerId: 'a_terms', priority: 10 },
    { questionId: 'q_privacy', answerId: 'a_privacy', priority: 10 },
    { questionId: 'q_color', answerId: 'a_color', priority: 10 },
    { questionId: 'q_oss', answerId: 'a_oss', priority: 10 },
  ],
};

const CHOICE_FORM_HTML = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Choice Controls Application</title></head>
<body>
  <h1>Application Form — Choice Controls</h1>
  <form id="choice-form">
    <!-- 1. Native Yes/No radio group with slight wording ("Yes, I agree") & lookalike ("Yesterday") -->
    <fieldset>
      <legend>Available to join immediately?</legend>
      <input id="join_yday" type="radio" name="join_now" value="Yesterday" />
      <label for="join_yday">Yesterday</label>
      <input id="join_yes" type="radio" name="join_now" value="Yes, I agree" />
      <label for="join_yes">Yes, I agree</label>
      <input id="join_no" type="radio" name="join_now" value="No, I need notice" />
      <label for="join_no">No, I need notice</label>
    </fieldset>

    <!-- 2. Native Gender radio group ("Male" -> "Man") -->
    <fieldset>
      <legend>Gender</legend>
      <input id="gender_woman" type="radio" name="gender" value="Woman" />
      <label for="gender_woman">Woman</label>
      <input id="gender_man" type="radio" name="gender" value="Man" />
      <label for="gender_man">Man</label>
      <input id="gender_disabled" type="radio" name="gender" value="Male" disabled />
      <label for="gender_disabled">Male (Disabled)</label>
    </fieldset>

    <!-- 3. Native No lookalikes ("None" / "Not sure" vs "No, thanks") -->
    <fieldset>
      <legend>Confirm weekend travel?</legend>
      <input id="travel_none" type="radio" name="travel" value="None" />
      <label for="travel_none">None</label>
      <input id="travel_notsure" type="radio" name="travel" value="Not sure" />
      <label for="travel_notsure">Not sure</label>
      <input id="travel_no" type="radio" name="travel" value="No, thanks" />
      <label for="travel_no">No, thanks</label>
    </fieldset>

    <!-- 4. Native radio group with NO matching saved option -->
    <fieldset>
      <legend>Preferred shift?</legend>
      <input id="shift_morn" type="radio" name="shift" value="Morning" />
      <label for="shift_morn">Morning</label>
      <input id="shift_aft" type="radio" name="shift" value="Afternoon" />
      <label for="shift_aft">Afternoon</label>
    </fieldset>

    <!-- 5. Native multi-select checkbox group -->
    <fieldset>
      <legend>Select your skills</legend>
      <input id="sk_java" type="checkbox" name="skills" value="Java" />
      <label for="sk_java">Java</label>
      <input id="sk_react" type="checkbox" name="skills" value="React.js" />
      <label for="sk_react">React.js</label>
      <input id="sk_py" type="checkbox" name="skills" value="Python" />
      <label for="sk_py">Python</label>
      <input id="sk_node" type="checkbox" name="skills" value="Node.js" />
      <label for="sk_node">Node.js</label>
      <input id="sk_rust" type="checkbox" name="skills" value="Rust" />
      <label for="sk_rust">Rust</label>
    </fieldset>

    <!-- 6. Individual checkboxes (1 legal pair MUST stay blocked) -->
    <input id="terms_cb" type="checkbox" name="terms" value="yes" />
    <label for="terms_cb">I agree to the Terms and Conditions</label>

    <input id="privacy_cb" type="checkbox" name="privacy" value="yes" />
    <label for="privacy_cb">Privacy Policy consent</label>

    <input id="auth_cb" type="checkbox" name="authorization" value="yes" />
    <label for="auth_cb">I certify and authorize a background check</label>

    <!-- 7. Native select dropdowns -->
    <label for="degree_sel">Highest qualification?</label>
    <select id="degree_sel" name="degree">
      <option value="">Select degree</option>
      <option value="BCA">BCA</option>
      <option value="B.Tech">B.Tech</option>
      <option value="M.Tech">M.Tech</option>
      <option value="PhD" disabled>PhD</option>
    </select>

    <label for="gender_sel">Gender</label>
    <select id="gender_sel" name="gender_select">
      <option value="">Select gender</option>
      <option value="Woman">Woman</option>
      <option value="Man">Man</option>
    </select>

    <label for="color_sel">Favorite color?</label>
    <select id="color_sel" name="color">
      <option value="">Select color</option>
      <option value="Red">Red</option>
      <option value="Blue">Blue</option>
    </select>

    <label for="city_sel">Preferred city?</label>
    <select id="city_sel" name="city">
      <option value="">Select city</option>
      <option value="Bhopal" disabled>Bhopal</option>
      <option value="Delhi">Delhi</option>
    </select>

    <!-- 8. Custom ARIA listbox dropdown -->
    <label id="aria_deg_lbl">Highest qualification?</label>
    <div id="aria_deg_list" role="listbox" aria-labelledby="aria_deg_lbl" tabindex="0">
      <div role="option" data-value="Diploma" aria-selected="false">Diploma</div>
      <div role="option" data-value="Bachelor of Technology" aria-selected="false">Bachelor of Technology</div>
      <div role="option" data-value="PhD" aria-selected="false" aria-disabled="true">PhD</div>
    </div>

    <!-- 9. Custom ARIA radiogroup -->
    <label id="aria_int_lbl">Available for interview?</label>
    <div id="aria_int_rg" role="radiogroup" aria-labelledby="aria_int_lbl">
      <div role="radio" data-value="Yes, I agree" aria-checked="false" tabindex="0">Yes, I agree</div>
      <div role="radio" data-value="No" aria-checked="false" tabindex="0">No</div>
      <div role="radio" data-value="Yes" aria-checked="false" aria-disabled="true">Yes (disabled)</div>
    </div>

    <!-- 10. Custom ARIA checkbox group -->
    <label id="aria_stack_lbl">Technical stack?</label>
    <div id="aria_stack_grp" role="group" aria-labelledby="aria_stack_lbl">
      <div role="checkbox" data-value="Java" aria-checked="false" tabindex="0">Java</div>
      <div role="checkbox" data-value="React" aria-checked="false" tabindex="0">React</div>
      <div role="checkbox" data-value="Rust" aria-checked="false" tabindex="0">Rust</div>
      <div role="checkbox" data-value="Go" aria-checked="false" aria-disabled="true">Go</div>
    </div>

    <!-- 11. DOB MUST remain strictly manual -->
    <label for="dob">Date of birth</label>
    <input id="dob" name="dob" type="date" />
  </form>

  <script>
    window.__events = [];
    for (const el of document.querySelectorAll('input, select')) {
      el.addEventListener('change', () => window.__events.push({ type: 'change', id: el.id }));
      el.addEventListener('input', () => window.__events.push({ type: 'input', id: el.id }));
    }
    for (const opt of document.querySelectorAll('[role="option"]')) {
      opt.addEventListener('click', () => {
        const group = opt.closest('[role="listbox"]');
        for (const sibling of group.querySelectorAll('[role="option"]')) {
          sibling.setAttribute('aria-selected', 'false');
        }
        opt.setAttribute('aria-selected', 'true');
        window.__events.push({ type: 'aria-select', value: opt.getAttribute('data-value') });
      });
    }
    for (const r of document.querySelectorAll('[role="radio"]')) {
      r.addEventListener('click', () => {
        const group = r.closest('[role="radiogroup"]');
        for (const sibling of group.querySelectorAll('[role="radio"]')) {
          sibling.setAttribute('aria-checked', 'false');
        }
        r.setAttribute('aria-checked', 'true');
        window.__events.push({ type: 'aria-radio', value: r.getAttribute('data-value') });
      });
    }
    for (const cb of document.querySelectorAll('[role="checkbox"]')) {
      cb.addEventListener('click', () => {
        const next = cb.getAttribute('aria-checked') === 'true' ? 'false' : 'true';
        cb.setAttribute('aria-checked', next);
        window.__events.push({ type: 'aria-checkbox', value: cb.getAttribute('data-value'), checked: next });
      });
    }
  </script>
</body>
</html>`;

test.describe('Choice Controls — Real Chromium DOM Verification', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(CHOICE_FORM_HTML);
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

  test('verifies actual DOM checked/selected states and events for radio, checkbox, select, custom dropdown, and ARIA controls', async () => {
    const page = await ext.context.newPage();
    const url = `${baseUrl}/choices`;
    await page.goto(url, { waitUntil: 'domcontentloaded' });

    const tabId = await ext.findTabIdByUrlPrefix(url);
    expect(tabId).toBeTruthy();

    await ext.injectContentScript(tabId);
    const scan = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN });
    expect(scan.ok).toBe(true);

    const plan = buildAutofillPlan({
      fields: scan.fields,
      profile: { personal: { fullName: 'Uday Sahu', email: 'usahu4996@gmail.com' } },
      personalLibrary: LIBRARY_SNAPSHOT,
      hasUploadedResume: false,
    });
    const payload = buildDirectAutofillPayload(plan, { allowAiAnswers: false });
    const exec = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE,
      items: payload,
    });
    expect(exec.ok).toBe(true);

    // 1. Native Yes/No radio ("Yes" -> "Yes, I agree", NOT "Yesterday")
    expect(await page.isChecked('#join_yes')).toBe(true);
    expect(await page.isChecked('#join_yday')).toBe(false);
    expect(await page.isChecked('#join_no')).toBe(false);

    // 2. Native Gender radio ("Male" -> "Man", NOT "Woman", NOT disabled)
    expect(await page.isChecked('#gender_man')).toBe(true);
    expect(await page.isChecked('#gender_woman')).toBe(false);
    expect(await page.isChecked('#gender_disabled')).toBe(false);

    // 3. Native No radio ("No" -> "No, thanks", NOT "None" / "Not sure")
    expect(await page.isChecked('#travel_no')).toBe(true);
    expect(await page.isChecked('#travel_none')).toBe(false);
    expect(await page.isChecked('#travel_notsure')).toBe(false);

    // 4. Unmatched radio group stays untouched
    expect(await page.isChecked('#shift_morn')).toBe(false);
    expect(await page.isChecked('#shift_aft')).toBe(false);

    // 5. Native multi-select checkbox group
    expect(await page.isChecked('#sk_java')).toBe(true);
    expect(await page.isChecked('#sk_react')).toBe(true);
    expect(await page.isChecked('#sk_node')).toBe(true);
    expect(await page.isChecked('#sk_py')).toBe(false);
    expect(await page.isChecked('#sk_rust')).toBe(false);

    // 6. Legal/Terms/Privacy/Authorization checkboxes MUST stay unchecked
    expect(await page.isChecked('#terms_cb')).toBe(false);
    expect(await page.isChecked('#privacy_cb')).toBe(false);
    expect(await page.isChecked('#auth_cb')).toBe(false);

    // 7. Native HTML <select> dropdowns
    expect(await page.inputValue('#degree_sel')).toBe('B.Tech');
    expect(await page.inputValue('#gender_sel')).toBe('Man');
    expect(await page.inputValue('#color_sel')).toBe('');
    expect(await page.inputValue('#city_sel')).toBe(''); // disabled Bhopal must NOT be chosen

    // 8. Custom ARIA listbox dropdown
    expect(await page.getAttribute('#aria_deg_list [data-value="Bachelor of Technology"]', 'aria-selected')).toBe('true');
    expect(await page.getAttribute('#aria_deg_list [data-value="Diploma"]', 'aria-selected')).toBe('false');
    expect(await page.getAttribute('#aria_deg_list [data-value="PhD"]', 'aria-selected')).toBe('false');

    // 9. Custom ARIA radiogroup
    expect(await page.getAttribute('#aria_int_rg [data-value="Yes, I agree"]', 'aria-checked')).toBe('true');
    expect(await page.getAttribute('#aria_int_rg [data-value="No"]', 'aria-checked')).toBe('false');
    expect(await page.getAttribute('#aria_int_rg [data-value="Yes"]', 'aria-checked')).toBe('false');

    // 10. Custom ARIA checkbox group
    expect(await page.getAttribute('#aria_stack_grp [data-value="Java"]', 'aria-checked')).toBe('true');
    expect(await page.getAttribute('#aria_stack_grp [data-value="React"]', 'aria-checked')).toBe('true');
    expect(await page.getAttribute('#aria_stack_grp [data-value="Rust"]', 'aria-checked')).toBe('false');
    expect(await page.getAttribute('#aria_stack_grp [data-value="Go"]', 'aria-checked')).toBe('false');

    // 11. DOB fills cleanly ONLY from an approved Personal Answer Library answer (ISO YYYY-MM-DD)
    expect(await page.inputValue('#dob')).toBe('2004-07-20');

    // Verify change/ARIA events fired
    const events = await page.evaluate(() => window.__events);
    const changedIds = new Set(events.filter((e) => e.type === 'change').map((e) => e.id));
    expect(changedIds.has('join_yes')).toBe(true);
    expect(changedIds.has('gender_man')).toBe(true);
    expect(changedIds.has('travel_no')).toBe(true);
    expect(changedIds.has('sk_java')).toBe(true);
    expect(changedIds.has('degree_sel')).toBe(true);
    expect(changedIds.has('gender_sel')).toBe(true);
    expect(events.some((e) => e.type === 'aria-select' && e.value === 'Bachelor of Technology')).toBe(true);
    expect(events.some((e) => e.type === 'aria-radio' && e.value === 'Yes, I agree')).toBe(true);
    expect(events.some((e) => e.type === 'aria-checkbox' && e.value === 'Java' && e.checked === 'true')).toBe(true);

    await page.close();
  });

  test('keeps Gender strictly manual when no approved Personal Answer Library answer exists', async () => {
    const page = await ext.context.newPage();
    const url = `${baseUrl}/choices-no-lib`;
    await page.goto(url, { waitUntil: 'domcontentloaded' });

    const tabId = await ext.findTabIdByUrlPrefix(url);
    expect(tabId).toBeTruthy();

    await ext.injectContentScript(tabId);
    const scan = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN });
    expect(scan.ok).toBe(true);

    const plan = buildAutofillPlan({
      fields: scan.fields,
      profile: { personal: { fullName: 'Uday Sahu', gender: 'Male' } },
      personalLibrary: null,
      hasUploadedResume: false,
    });
    const payload = buildDirectAutofillPayload(plan, { allowAiAnswers: false });
    const exec = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE,
      items: payload,
    });
    expect(exec.ok).toBe(true);

    expect(await page.isChecked('#gender_man')).toBe(false);
    expect(await page.isChecked('#gender_woman')).toBe(false);
    expect(await page.inputValue('#gender_sel')).toBe('');
    expect(await page.inputValue('#dob')).toBe('');

    await page.close();
  });
});

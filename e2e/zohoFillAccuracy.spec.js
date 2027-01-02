import { expect, test } from '@playwright/test';
import http from 'node:http';
import { EXTENSION_MESSAGES } from '../shared/constants.js';
import { buildAutofillPlan } from '../extension/src/content/autofill/fieldMatcher.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

// Controlled local fixture mirroring Zoho Recruit's classic layout:
// - table rows without label[for]
// - stacked sibling rows without label[for]
// - textarea Key Skills
// - hidden display:none resume file input inside visible dropzone
// - Current Location select with single-city options
// - Preferred Location, Experience in Years, Current Designation, UG
// - Sensitive/regulated/consent controls that must NOT be fabricated or auto-checked
const ZOHO_FIXTURE_HTML = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Zoho Recruit Style Application Fixture</title></head>
<body>
  <main>
    <h1>Software Developer Application</h1>
    <form id="zohoAppForm">
      <table>
        <tr>
          <td>First Name *</td>
          <td><input id="rec-form_firstName" name="firstName" type="text" /></td>
        </tr>
        <tr>
          <td>Last Name *</td>
          <td><input id="rec-form_lastName" name="lastName" type="text" /></td>
        </tr>
        <tr>
          <td>Email *</td>
          <td><input id="rec-form_email" name="email" type="text" /></td>
        </tr>
        <tr>
          <td>Mobile *</td>
          <td><input id="rec-form_mobile" name="mobile" type="tel" maxlength="10" /></td>
        </tr>
        <tr>
          <td>Current Location</td>
          <td>
            <select id="rec-form_currentLocation" name="currentLocation">
              <option value="">-None-</option>
              <option value="Bhopal">Bhopal</option>
              <option value="Indore">Indore</option>
              <option value="Pune">Pune</option>
            </select>
          </td>
        </tr>
        <tr>
          <td>Preferred Location</td>
          <td><input id="rec-form_preferredLocation" name="preferredLocation" type="text" /></td>
        </tr>
        <tr>
          <td>Key Skills</td>
          <td><textarea id="rec-form_keySkills" name="keySkills"></textarea></td>
        </tr>
        <tr>
          <td>Experience in Years</td>
          <td><input id="rec-form_expYears" name="expYears" type="text" /></td>
        </tr>
        <tr>
          <td>Current Designation</td>
          <td><input id="rec-form_currentDesignation" name="currentDesignation" type="text" /></td>
        </tr>
        <tr>
          <td>UG</td>
          <td><input id="rec-form_ug" name="ug" type="text" /></td>
        </tr>
        <tr>
          <td>Nationality</td>
          <td><input id="rec-form_nationality" name="nationality" type="text" /></td>
        </tr>
        <tr>
          <td>Passport Status</td>
          <td>
            <select id="rec-form_passportStatus" name="passportStatus">
              <option value="">-None-</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </td>
        </tr>
        <tr>
          <td>Passport Expiry Date</td>
          <td><input id="rec-form_passportExpiry" name="passportExpiry" type="text" /></td>
        </tr>
        <tr>
          <td>Current Salary</td>
          <td><input id="rec-form_currentSalary" name="currentSalary" type="text" /></td>
        </tr>
        <tr>
          <td>Expected Salary</td>
          <td><input id="rec-form_expectedSalary" name="expectedSalary" type="text" /></td>
        </tr>
        <tr>
          <td>Notice Period</td>
          <td><input id="rec-form_noticePeriod" name="noticePeriod" type="text" /></td>
        </tr>
      </table>

      <div class="upload-zone" style="display:block; padding:12px; border:1px dashed #666;">
        <span>Upload Resume *</span>
        <input id="rec-form_resume" name="resume" type="file" style="display:none;" />
      </div>

      <div class="consent-row">
        <input id="rec-form_terms" name="terms" type="checkbox" value="yes" />
        <label for="rec-form_terms">I agree to the Terms &amp; Conditions and Privacy Policy</label>
      </div>

      <button type="submit" id="submitAppBtn">Submit Application</button>
    </form>
    <p id="submitMarker">NOT_SUBMITTED</p>
  </main>
  <script>
    document.getElementById('zohoAppForm').addEventListener('submit', (e) => {
      e.preventDefault();
      document.getElementById('submitMarker').textContent = 'SUBMITTED';
    });
  </script>
</body>
</html>`;

const TEST_PROFILE = {
  personal: {
    fullName: 'UDAY SAHU',
    email: 'uday.sahu@example.com',
    phone: '+91 9876543210',
    location: 'Bhopal, Madhya Pradesh, India',
  },
  summary:
    'I am a motivated software developer passionate about building scalable web applications and seeking an opportunity to leverage my skills.',
  skills: {
    programming: ['JavaScript', 'Python', 'SQL'],
    frameworks: ['React', 'Node.js'],
    tools: ['Git', 'MongoDB'],
  },
  education: [
    {
      institution: 'RGPV Bhopal',
      degree: 'B.Tech',
      field: 'Computer Science',
      startYear: '2022',
      endYear: '2026',
    },
  ],
  experience: [],
  internships: [
    {
      company: 'Ypsilon IT Solution',
      jobTitle: 'Web Design Intern',
      startDate: 'Jul 2023',
      endDate: 'Aug 2023',
      current: false,
    },
  ],
};

test.describe('Zoho Recruit-Style Fill Application Accuracy (Real Chromium MV3 Fixture)', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    server = http.createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(ZOHO_FIXTURE_HTML);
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

  test('detects labels accurately without off-by-one shift, fills valid DOM values, blocks sensitive/consent fields, and never submits', async () => {
    const page = await ext.context.newPage();
    await page.goto(`${baseUrl}/apply`, { waitUntil: 'domcontentloaded' });
    const tabId = await ext.findTabIdByUrlPrefix(`${baseUrl}/apply`);
    expect(tabId).toBeTruthy();

    await ext.injectContentScript(tabId);
    const scanRes = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN, rescan: true });
    expect(scanRes.ok).toBe(true);

    const byFieldId = Object.fromEntries(scanRes.fields.map((f) => [f.id, f]));
    expect(byFieldId['id:rec-form_firstName']?.label).toBe('First Name');
    expect(byFieldId['id:rec-form_lastName']?.label).toBe('Last Name');
    expect(byFieldId['id:rec-form_email']?.label).toBe('Email');
    expect(byFieldId['id:rec-form_mobile']?.label).toBe('Mobile');
    expect(byFieldId['id:rec-form_currentLocation']?.label).toBe('Current Location');
    expect(byFieldId['id:rec-form_preferredLocation']?.label).toBe('Preferred Location');
    expect(byFieldId['id:rec-form_keySkills']?.label).toBe('Key Skills');
    expect(byFieldId['id:rec-form_expYears']?.label).toBe('Experience in Years');
    expect(byFieldId['id:rec-form_currentDesignation']?.label).toBe('Current Designation');
    expect(byFieldId['id:rec-form_ug']?.label).toBe('UG');
    expect(byFieldId['id:rec-form_resume']?.type).toBe('file');

    const personalLibrary = {
      questions: [
        { id: 'q_skills', questionText: 'Key Skills', active: true },
        { id: 'q_pref_loc', questionText: 'Preferred Location', active: true },
        { id: 'q_cd', questionText: 'Current Designation', active: true },
        { id: 'q_nat', questionText: 'Nationality', active: true },
        { id: 'q_ps', questionText: 'Passport Status', active: true },
        { id: 'q_np', questionText: 'Notice Period', active: true },
        { id: 'q_ug', questionText: 'UG', active: true },
      ],
      answers: [
        {
          id: 'a_bio',
          answerText: TEST_PROFILE.summary,
          answerType: 'detailed',
          active: true,
          approved: true,
          priority: 10,
        },
        {
          id: 'a_skills',
          answerText: 'Java, JavaScript, React.js, Node.js, MongoDB, Git',
          answerType: 'skills',
          active: true,
          approved: true,
          priority: 5,
        },
        { id: 'a_pref_loc', answerText: 'Bhopal, Madhya Pradesh, India', answerType: 'text', active: true, approved: true, priority: 10 },
        { id: 'a_cd', answerText: 'Currently seeking new opportunities.', answerType: 'text', active: true, approved: true, priority: 10 },
        { id: 'a_nat', answerText: 'Indian', answerType: 'select', active: true, approved: true, priority: 10 },
        { id: 'a_ps', answerText: 'No', answerType: 'select', active: true, approved: true, priority: 10 },
        { id: 'a_np', answerText: '0 days', answerType: 'text', active: true, approved: true, priority: 10 },
        { id: 'a_ug', answerText: 'Bachelor of Technology', answerType: 'education', active: true, approved: true, priority: 10 },
      ],
      links: [
        { questionId: 'q_skills', answerId: 'a_bio', priority: 10 },
        { questionId: 'q_skills', answerId: 'a_skills', priority: 5 },
        { questionId: 'q_pref_loc', answerId: 'a_pref_loc', priority: 10 },
        { questionId: 'q_cd', answerId: 'a_cd', priority: 10 },
        { questionId: 'q_nat', answerId: 'a_nat', priority: 10 },
        { questionId: 'q_ps', answerId: 'a_ps', priority: 10 },
        { questionId: 'q_np', answerId: 'a_np', priority: 10 },
        { questionId: 'q_ug', answerId: 'a_ug', priority: 10 },
      ],
    };

    const plan = buildAutofillPlan({
      fields: scanRes.fields,
      profile: TEST_PROFILE,
      personalLibrary,
      jobContext: {
        jobTitle: 'Full Stack Developer',
        jobDescription: 'Looking for React, Node.js, MongoDB and Git skills.',
      },
      hasUploadedResume: true,
    });

    const payload = plan
      .filter((p) => p.approved && p.proposedValue)
      .map((p) => ({
        fieldId: p.fieldId,
        label: p.label,
        expectedType: p.expectedType,
        expectedName: p.expectedName,
        value: p.proposedValue,
        matchSource: p.matchSource,
        approved: true,
      }));

    const fillRes = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE,
      items: payload,
      monitorContext: {
        profile: TEST_PROFILE,
        answerMemories: [],
        personalLibrary,
        jobContext: {
          jobTitle: 'Full Stack Developer',
          jobDescription: 'Looking for React, Node.js, MongoDB and Git skills.',
        },
        hasUploadedResume: true,
      },
    });
    expect(fillRes.ok).toBe(true);

    // Exact verified DOM values — ZERO off-by-one shift + Priority 1 Library + JD-First Key Skills
    expect(await page.locator('#rec-form_firstName').inputValue()).toBe('UDAY');
    expect(await page.locator('#rec-form_lastName').inputValue()).toBe('SAHU');
    expect(await page.locator('#rec-form_email').inputValue()).toBe('uday.sahu@example.com');
    expect(await page.locator('#rec-form_mobile').inputValue()).toBe('9876543210');
    expect(await page.locator('#rec-form_currentLocation').inputValue()).toBe('Bhopal');
    expect(await page.locator('#rec-form_preferredLocation').inputValue()).toBe('Bhopal, Madhya Pradesh, India');
    const filledSkills = await page.locator('#rec-form_keySkills').inputValue();
    expect(filledSkills.startsWith('React.js, Node.js, MongoDB, Git')).toBe(true);
    expect(filledSkills.includes('motivated')).toBe(false);
    expect(await page.locator('#rec-form_currentDesignation').inputValue()).toBe('Currently seeking new opportunities.');
    expect(await page.locator('#rec-form_ug').inputValue()).toBe('Bachelor of Technology');
    expect(await page.locator('#rec-form_nationality').inputValue()).toBe('Indian');
    expect(await page.locator('#rec-form_passportStatus').inputValue()).toBe('No');
    expect(await page.locator('#rec-form_noticePeriod').inputValue()).toBe('0 days');

    // Fields without verified values or requiring manual action stay untouched
    expect(await page.locator('#rec-form_expYears').inputValue()).toBe('');
    expect(await page.locator('#rec-form_passportExpiry').inputValue()).toBe('');
    expect(await page.locator('#rec-form_currentSalary').inputValue()).toBe('');
    expect(await page.locator('#rec-form_expectedSalary').inputValue()).toBe('');
    expect(await page.locator('#rec-form_terms').isChecked()).toBe(false);

    // Never auto-submits
    expect(await page.locator('#submitMarker').textContent()).toBe('NOT_SUBMITTED');

    // Continuous monitoring still refills cleared fields cleanly
    await page.locator('#rec-form_firstName').fill('');
    await expect(page.locator('#rec-form_firstName')).toHaveValue('UDAY', { timeout: 4000 });
  });
});

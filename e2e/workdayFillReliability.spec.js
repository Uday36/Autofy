import { expect, test } from '@playwright/test';
import http from 'node:http';
import { EXTENSION_MESSAGES } from '../shared/constants.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

const WORKDAY_FIXTURE_HTML = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Careers</title></head>
<body>
  <header role="banner">
    <button id="langBtn" data-automation-id="languageSelectorButton" role="listbox" aria-haspopup="listbox" aria-label="languageSelectorButton">English</button>
  </header>
  <main>
    <ol data-automation-id="progressBar">
      <li data-automation-id="progressBarStep">My Information</li>
      <li data-automation-id="progressBarStep" aria-current="step">My Experience</li>
      <li data-automation-id="progressBarStep">Application Questions</li>
      <li data-automation-id="progressBarStep">Review</li>
    </ol>
    <h1>Careers</h1>
    <h2>My Experience</h2>

    <fieldset data-automation-id="formField-phone-group" aria-label="Phone">
      <div data-automation-id="country-phone-code">
        <div role="listbox" aria-label="Country Phone Code items selected">
          <div data-automation-id="selectedItem">India (+91)</div>
        </div>
      </div>
      <label for="phoneInput">Phone Number</label>
      <input id="phoneInput" name="phoneNumber" type="tel" />
    </fieldset>

    <section id="workExpSection">
      <h3>Work Experience</h3>
      <div id="workExpRows"></div>
      <button type="button" id="addWorkBtn" data-automation-id="add-button" aria-label="Add Work Experience">Add</button>
    </section>

    <section id="eduSection">
      <h3>Education</h3>
      <div id="eduRows"></div>
      <button type="button" id="addEduBtn" data-automation-id="add-button" aria-label="Add Education">Add</button>
    </section>

    <section id="certSection">
      <h3>Certifications</h3>
      <div id="certRows"></div>
      <button type="button" id="addCertBtn" data-automation-id="add-button" aria-label="Add Certifications">Add</button>
    </section>

    <section id="langSection">
      <h3>Languages</h3>
      <div id="langRows"></div>
      <button type="button" id="addLangBtn" data-automation-id="add-button" aria-label="Add Languages">Add</button>
    </section>

    <section id="skillsSection" data-automation-id="skillsSection">
      <h3>Skills</h3>
      <div id="skillChips"></div>
      <input id="skillsInput" type="text" placeholder="Type to Add Skills" aria-label="Type to Add Skills" />
      <ul id="skillDropdown" role="listbox" style="display:none"></ul>
    </section>

    <button type="button">Save and Continue</button>
  </main>

  <script>
    let wCount = 0;
    document.getElementById('addWorkBtn').addEventListener('click', () => {
      wCount += 1;
      const div = document.createElement('div');
      div.setAttribute('data-repeatable-entry', 'work-' + wCount);
      div.innerHTML =
        '<label>Job Title</label><input name="workTitle' + wCount + '" type="text" />' +
        '<label>Company</label><input name="workCompany' + wCount + '" type="text" />' +
        '<label>From</label><input name="workStart' + wCount + '" type="text" placeholder="MM/YYYY" />' +
        '<label>To</label><input name="workEnd' + wCount + '" type="text" placeholder="MM/YYYY" />';
      document.getElementById('workExpRows').appendChild(div);
    });

    let eCount = 0;
    document.getElementById('addEduBtn').addEventListener('click', () => {
      eCount += 1;
      const div = document.createElement('div');
      div.setAttribute('data-repeatable-entry', 'edu-' + eCount);
      div.innerHTML =
        '<label>School or University</label><input name="eduSchool' + eCount + '" type="text" />' +
        '<label>Degree</label><input name="eduDegree' + eCount + '" type="text" />' +
        '<label>Field of Study</label><input name="eduField' + eCount + '" type="text" />';
      document.getElementById('eduRows').appendChild(div);
    });

    let cCount = 0;
    document.getElementById('addCertBtn').addEventListener('click', () => {
      cCount += 1;
      const div = document.createElement('div');
      div.setAttribute('data-repeatable-entry', 'cert-' + cCount);
      div.innerHTML =
        '<label>Certification Name</label><input name="certName' + cCount + '" type="text" />' +
        '<label>Issuer</label><input name="certIssuer' + cCount + '" type="text" />';
      document.getElementById('certRows').appendChild(div);
    });

    let lCount = 0;
    document.getElementById('addLangBtn').addEventListener('click', () => {
      lCount += 1;
      const div = document.createElement('div');
      div.setAttribute('data-repeatable-entry', 'lang-' + lCount);
      div.innerHTML =
        '<label>Language</label><input name="langName' + lCount + '" type="text" />' +
        '<label>Overall Proficiency</label><input name="langProf' + lCount + '" type="text" />';
      document.getElementById('langRows').appendChild(div);
    });

    const ALL_SKILLS = ['Node.js', 'React', 'MongoDB', 'Java', 'Spring Boot'];
    const skillsInput = document.getElementById('skillsInput');
    const skillDropdown = document.getElementById('skillDropdown');
    const skillChips = document.getElementById('skillChips');
    skillsInput.addEventListener('input', () => {
      const q = skillsInput.value.trim().toLowerCase();
      skillDropdown.innerHTML = '';
      if (!q) { skillDropdown.style.display = 'none'; return; }
      const matches = ALL_SKILLS.filter((s) => s.toLowerCase().includes(q));
      matches.forEach((s) => {
        const li = document.createElement('li');
        li.setAttribute('role', 'option');
        li.textContent = s;
        li.addEventListener('click', () => {
          const chip = document.createElement('span');
          chip.setAttribute('data-automation-id', 'selectedItem');
          chip.textContent = s;
          skillChips.appendChild(chip);
          skillsInput.value = '';
          skillDropdown.style.display = 'none';
        });
        skillDropdown.appendChild(li);
      });
      skillDropdown.style.display = matches.length ? 'block' : 'none';
    });
  </script>
</body>
</html>`;

test.describe('Workday Fill Application reliability (Real Chromium MV3 — Controlled Fixture)', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    server = http.createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(WORKDAY_FIXTURE_HTML);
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

  test('ignores languageSelectorButton, detects My Experience, strips +91 duplicate, fills Work/Edu/Cert/Lang repeatable sections and verifies Skills chips', async () => {
    const page = await ext.context.newPage();
    await page.goto(`${baseUrl}/workday-apply`, { waitUntil: 'domcontentloaded' });
    const tabId = await ext.findTabIdByUrlPrefix(`${baseUrl}/workday-apply`);
    expect(tabId).toBeTruthy();

    await ext.injectContentScript(tabId);

    // 1. Scan must ignore languageSelectorButton, detect "My Experience" step, and detect country-code sibling (+91)!
    const scanRes = await ext.sendToTab(tabId, { type: EXTENSION_MESSAGES.DETECTION_SCAN, rescan: true });
    expect(scanRes.ok).toBe(true);
    const scanData = scanRes.result || scanRes;
    expect(scanData.stepInfo.stepLabel).toBe('My Experience');
    const labels = (scanData.fields || []).map((f) => `${f.id} ${f.label}`);
    expect(labels.some((l) => /languageSelectorButton/i.test(l))).toBe(false);

    const phoneField = scanData.fields.find((f) => f.name === 'phoneNumber');
    expect(phoneField).toBeTruthy();
    expect(phoneField.hasCountryCodeSibling).toBe(true);

    // 2. Execute phone fill -> MUST enter ONLY "8982174979" (no duplicate +91)!
    const fillRes = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_EXECUTE,
      items: [
        {
          fieldId: phoneField.id,
          label: phoneField.label,
          expectedType: 'tel',
          expectedName: 'phoneNumber',
          matchSource: 'profile.personal.phone',
          value: '+91 8982174979',
          approved: true,
        },
      ],
    });
    expect(fillRes.ok).toBe(true);
    expect(await page.locator('#phoneInput').inputValue()).toBe('8982174979');

    // 3. Execute repeatable sections + Skills autocomplete in one click!
    const repRes = await ext.sendToTab(tabId, {
      type: EXTENSION_MESSAGES.AUTOFILL_FILL_REPEATABLE,
      jdText: 'Seeking Node.js, React, and MongoDB engineer.',
      profile: {
        skills: ['Node.js', 'React', 'MongoDB'],
        education: [
          {
            institution: 'Oriental College of Technology',
            degree: 'B.Tech',
            field: 'Information Technology',
            startYear: '2022',
            endYear: '2026',
          },
        ],
        internships: [
          {
            company: 'Ypsilon IT Solution',
            jobTitle: 'Web Design Intern',
            startDate: 'July 2023',
            endDate: 'August 2023',
          },
          {
            company: 'Codentrixx Innovation Solution',
            jobTitle: 'Software Developer Trainee/Intern',
            startDate: 'August 2026',
            endDate: 'December 2026',
          },
        ],
        certifications: [
          { name: 'Java Programming Certificate', issuer: 'NPTEL' },
        ],
        languages: [
          { language: 'English', proficiency: 'Fluent' },
          { language: 'Hindi', proficiency: 'Native' },
        ],
      },
    });

    expect(repRes.ok).toBe(true);
    expect(await page.locator('input[name="workCompany1"]').inputValue()).toBe('Ypsilon IT Solution');
    expect(await page.locator('input[name="workTitle1"]').inputValue()).toBe('Web Design Intern');
    expect(await page.locator('input[name="workStart1"]').inputValue()).toBe('07/2023');
    expect(await page.locator('input[name="workEnd1"]').inputValue()).toBe('08/2023');
    expect(await page.locator('input[name="workCompany2"]').inputValue()).toBe('Codentrixx Innovation Solution');
    expect(await page.locator('input[name="workTitle2"]').inputValue()).toBe('Software Developer Trainee/Intern');
    expect(await page.locator('input[name="workStart2"]').inputValue()).toBe('08/2026');
    expect(await page.locator('input[name="workEnd2"]').inputValue()).toBe('12/2026');

    expect(await page.locator('input[name="eduSchool1"]').inputValue()).toBe('Oriental College of Technology');
    expect(await page.locator('input[name="eduDegree1"]').inputValue()).toBe('B.Tech');
    expect(await page.locator('input[name="eduField1"]').inputValue()).toBe('Information Technology');

    expect(await page.locator('input[name="certName1"]').inputValue()).toBe('Java Programming Certificate');
    expect(await page.locator('input[name="certIssuer1"]').inputValue()).toBe('NPTEL');

    expect(await page.locator('input[name="langName1"]').inputValue()).toBe('English');
    expect(await page.locator('input[name="langProf1"]').inputValue()).toBe('Fluent');
    expect(await page.locator('input[name="langName2"]').inputValue()).toBe('Hindi');

    // Verified Skills chips added from autocomplete!
    const chips = await page.locator('#skillChips [data-automation-id="selectedItem"]').allTextContents();
    expect(chips.sort()).toEqual(['MongoDB', 'Node.js', 'React']);
    expect(repRes.skills?.added?.sort()).toEqual(['MongoDB', 'Node.js', 'React']);

    await page.close();
  });
});

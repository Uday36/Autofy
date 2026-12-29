import http from 'node:http';

const PAGES = {
  '/greenhouse': `<!doctype html>
<html><head><title>Figma — Software Engineer</title></head>
<body>
  <main>
    <h1>Software Engineer — Figma Weave</h1>
    <form id="application_form">
      <label for="first_name">First Name *</label>
      <input id="first_name" name="job_application[first_name]" type="text" required />

      <label for="last_name">Last Name *</label>
      <input id="last_name" name="job_application[last_name]" type="text" required />

      <label for="email">Email *</label>
      <input id="email" name="job_application[email]" type="email" required />

      <div role="group" aria-label="Phone">
        <div role="combobox" aria-label="Country" aria-haspopup="menu">India (+91)</div>
        <label for="phone">Phone *</label>
        <input id="phone" name="job_application[phone]" type="tel" required />
      </div>

      <label for="linkedin">LinkedIn Profile</label>
      <input id="linkedin" name="job_application[linkedin]" type="url" />

      <label for="why_figma">Why do you want to join Figma? *</label>
      <textarea id="why_figma" name="job_application[why]" required></textarea>

      <div class="dropzone">
        <label for="resume_file">Resume/CV *</label>
        <input id="resume_file" name="resume" type="file" style="opacity:0" required />
      </div>

      <label>
        <input id="consent_tos" name="consent" type="checkbox" value="yes" />
        I agree to the privacy policy and certify my answers are accurate.
      </label>

      <button type="submit">Submit application</button>
    </form>
  </main>
</body></html>`,

  '/lever': `<!doctype html>
<html><head><title>Palantir — DevOps Engineer</title></head>
<body>
  <main>
    <h1>DevOps Engineer</h1>
    <form id="lever-form" action="#never-submit">
      <input type="text" data-qa="name-input" aria-label="Full name" required />
      <input id="lv_email" name="email" type="email" aria-label="Email" required />
      <input id="lv_phone" name="phone" type="tel" aria-label="Phone" />
      <input id="lv_loc" name="location" type="text" aria-label="Current location" required />

      <div class="application-question">
        <div class="text">Preferred Name</div>
        <div class="field">
          <input id="lv_pref" name="cards[0][field0]" type="text" placeholder="Type your response" />
        </div>
      </div>

      <div class="application-question">
        <div class="text">Tell us about your key project</div>
        <div class="field">
          <textarea id="lv_project" name="cards[0][field1]"></textarea>
        </div>
      </div>

      <label for="lv_uni">University *</label>
      <select id="lv_uni" name="university" required>
        <option value="">Select...</option>
        <option value="MIT">MIT</option>
        <option value="IIT Delhi">IIT Delhi</option>
        <option value="Stanford University">Stanford University</option>
      </select>

      <label for="lv_resume">Resume/CV *</label>
      <input id="lv_resume" name="resume" type="file" required />

      <fieldset>
        <legend>Are you legally authorized to work?</legend>
        <label><input type="radio" name="work_auth" value="Yes" /> Yes</label>
        <label><input type="radio" name="work_auth" value="No" /> No</label>
      </fieldset>

      <button type="submit">SUBMIT APPLICATION</button>
    </form>
  </main>
</body></html>`,

  '/workday': `<!doctype html>
<html><head><title>Qualys — Software Engineer</title></head>
<body>
  <main>
    <p id="step-indicator">Step 1 of 2 — My Information</p>
    <form id="wd-form">
      <div id="step-1">
        <input type="text" data-automation-id="legalNameSection_fullName" aria-label="Full Name" required />
        <input type="email" data-automation-id="emailAddress" aria-label="Email" required />
        <div class="phone-row">
          <div role="listbox" aria-label="items selected">
            <div role="option" aria-selected="true">India (+91), press delete to clear value.</div>
          </div>
          <input type="tel" data-automation-id="phone-number" aria-label="Phone Number" required />
        </div>
        <button id="wd-next" type="button">Save and Continue</button>
      </div>
      <div id="step-2" style="display:none">
        <h2>My Experience</h2>
        <input type="text" data-automation-id="school" aria-label="University" required />
        <input type="text" data-automation-id="degree" aria-label="Degree" required />
        <input id="wd_resume" type="file" aria-label="Resume" />
        <button type="submit">Submit</button>
      </div>
    </form>
  </main>
  <script>
    document.getElementById('wd-next').addEventListener('click', () => {
      document.getElementById('step-1').style.display = 'none';
      document.getElementById('step-2').style.display = 'block';
      document.getElementById('step-indicator').textContent = 'Step 2 of 2 — My Experience';
    });
  </script>
</body></html>`,

  '/ashby': `<!doctype html>
<html><head><title>Linear — Fullstack Engineer</title></head>
<body>
  <main>
    <h1>Senior Fullstack Engineer</h1>
    <div role="tabpanel" aria-label="Application">
      <label for="ash_name">Name *</label>
      <input id="ash_name" type="text" required />

      <label for="ash_email">Email *</label>
      <input id="ash_email" type="email" required />

      <label for="ash_github">GitHub *</label>
      <input id="ash_github" type="url" required />

      <div id="ash_degree" role="radiogroup" aria-label="Highest Degree">
        <div role="radio" data-value="B.Tech" aria-label="B.Tech" aria-checked="false" tabindex="0">B.Tech</div>
        <div role="radio" data-value="MS" aria-label="MS" aria-checked="false" tabindex="0">MS</div>
      </div>

      <div role="group" aria-label="Are you based in a US or equivalent timezone?">
        <button type="button">Yes</button>
        <button type="button">No</button>
      </div>

      <label for="ash_autofill">Autofill from resume</label>
      <input id="ash_autofill" type="file" />

      <label for="ash_resume">Resume *</label>
      <input id="ash_resume" type="file" required />

      <button type="button">Submit Application</button>
    </div>
  </main>
  <script>
    const radios = Array.from(document.querySelectorAll('#ash_degree [role="radio"]'));
    radios.forEach((r) => {
      r.addEventListener('click', () => {
        radios.forEach((other) => other.setAttribute('aria-checked', other === r ? 'true' : 'false'));
      });
    });
  </script>
</body></html>`,

  '/smartrecruiters': `<!doctype html>
<html><head><title>Grab — Senior Software Engineer</title></head>
<body>
  <main>
    <p id="sr-step">Step 1 of 2</p>
    <form id="sr-form">
      <div id="sr-step-1">
        <label for="sr_fn">First name *</label>
        <input id="sr_fn" name="firstName" type="text" required />
        <label for="sr_ln">Last name *</label>
        <input id="sr_ln" name="lastName" type="text" required />
        <label for="sr_em">Email *</label>
        <input id="sr_em" name="email" type="email" required />
        <label for="sr_em2">Confirm your email *</label>
        <input id="sr_em2" name="confirmEmail" type="email" required />
        <label for="sr_easy">Easy Apply</label>
        <input id="sr_easy" type="file" />
        <label for="sr_cv">Resume *</label>
        <input id="sr_cv" type="file" required />
        <button id="sr-next" type="button">Next</button>
      </div>
      <div id="sr-step-2" style="display:none">
        <label for="sr_why">Let the company know about your interest</label>
        <textarea id="sr_why" name="message"></textarea>
        <button type="submit">Submit</button>
      </div>
    </form>
  </main>
  <script>
    document.getElementById('sr-next').addEventListener('click', () => {
      document.getElementById('sr-step-1').style.display = 'none';
      document.getElementById('sr-step-2').style.display = 'block';
      document.getElementById('sr-step').textContent = 'Step 2 of 2';
    });
  </script>
</body></html>`,

  '/linkedin': `<!doctype html>
<html><head><title>LinkedIn Easy Apply Test</title></head>
<body>
  <main>
    <h1>Developer Projects (.NET)</h1>
    <div role="dialog" aria-modal="true" aria-label="Apply to Secure">
      <p id="li-step">1 / 2 — Contact info</p>
      <div id="li-step-1">
        <label for="li_email">Email address *</label>
        <select id="li_email" name="email" required>
          <option value="">Select an option</option>
          <option value="aarav@example.com">aarav@example.com</option>
        </select>

        <label for="li_cc">Phone country code *</label>
        <select id="li_cc" name="countryCode" required>
          <option value="US">United States (+1)</option>
          <option value="IN" selected>India (+91)</option>
        </select>

        <label for="li_phone">Mobile phone number *</label>
        <input id="li_phone" name="phoneNumber" type="tel" required />

        <button id="li-next" type="button">Next</button>
      </div>
      <div id="li-step-2" style="display:none">
        <label for="li_resume">Resume *</label>
        <input id="li_resume" type="file" />
        <button type="button">Submit application</button>
      </div>
    </div>
  </main>
  <script>
    document.getElementById('li-next').addEventListener('click', () => {
      document.getElementById('li-step-1').style.display = 'none';
      document.getElementById('li-step-2').style.display = 'block';
      document.getElementById('li-step').textContent = '2 / 2 — Resume';
    });
  </script>
</body></html>`,

  '/custom': `<!doctype html>
<html><head><title>Anteelo — Full Stack Developer</title></head>
<body>
  <main>
    <h1>Full Stack Developer (Remote)</h1>
    <form id="custom-form">
      <input id="c_name" type="text" placeholder="Your Name*" required />
      <input id="c_email" type="email" placeholder="Your Email*" required />
      <input id="c_phone" type="tel" placeholder="Your Mobile Number*" required />
      <label for="c_college">College Name</label>
      <input id="c_college" type="text" />
      <label for="c_year">Year of Passing</label>
      <select id="c_year" name="passingYear">
        <option value="">Choose</option>
        <option value="2025">2025</option>
        <option value="2026">2026</option>
      </select>
      <label for="c_cv">Attach CV *</label>
      <input id="c_cv" type="file" required />
      <button type="submit">Submit</button>
    </form>
  </main>
</body></html>`,

  '/workable-repeatable': `<!doctype html>
<html><head><title>Apna / Workable Repeatable Test</title></head>
<body>
  <main>
    <h1>Full Stack Software Developer</h1>
    <form id="wk-form">
      <section>
        <h2>Personal information</h2>
        <label for="wk_fn">First name *</label>
        <input id="wk_fn" name="firstname" type="text" required />
        <label for="wk_ln">Last name *</label>
        <input id="wk_ln" name="lastname" type="text" required />
        <label for="wk_em">Email *</label>
        <input id="wk_em" name="email" type="email" required />
      </section>

      <section id="wk-profile">
        <h2>Profile</h2>
        <section id="wk-edu-section">
          <h3>Education (Optional)</h3>
          <button id="wk-edu-add" type="button" disabled>+ Add</button>
          <div id="wk-edu-saved"></div>
          <div id="wk-edu-editor"></div>
        </section>

        <section id="wk-exp-section">
          <h3>Experience (Optional)</h3>
          <button id="wk-exp-add" type="button" disabled>+ Add</button>
          <div id="wk-exp-saved"></div>
          <div id="wk-exp-editor"></div>
        </section>
      </section>

      <button type="submit">Submit application</button>
    </form>
  </main>
  <script>
    function setupEditorSection(cfg) {
      let seq = 1;
      const addBtn = document.getElementById(cfg.addBtnId);
      const savedHost = document.getElementById(cfg.savedHostId);
      const editorHost = document.getElementById(cfg.editorHostId);

      function renderEditor() {
        const idNum = seq++;
        addBtn.disabled = true;
        const wrap = document.createElement('div');
        wrap.setAttribute('data-repeatable-editor', 'true');
        wrap.className = 'editor-card';
        wrap.innerHTML = cfg.fields.map((f) => {
          const fid = cfg.prefix + '_' + idNum + '_' + f.key;
          if (f.type === 'textarea') {
            return '<label for="' + fid + '">' + f.label + '</label><textarea id="' + fid + '" name="' + f.key + '"></textarea>';
          }
          if (f.type === 'checkbox') {
            return '<label><input id="' + fid + '" name="' + f.key + '" type="checkbox" /> ' + f.label + '</label>';
          }
          return '<label for="' + fid + '">' + f.label + '</label><input id="' + fid + '" name="' + f.key + '" type="text" placeholder="' + (f.placeholder || '') + '" />';
        }).join('') + '<button type="button" class="update-btn">Update</button>';

        wrap.querySelector('.update-btn').addEventListener('click', () => {
          const vals = cfg.fields.map((f) => {
            const node = wrap.querySelector('[name="' + f.key + '"]');
            return node ? (node.type === 'checkbox' ? (node.checked ? 'Current' : '') : node.value.trim()) : '';
          }).filter(Boolean).join(' · ');
          wrap.remove();
          const card = document.createElement('div');
          card.setAttribute('data-saved-entry', 'true');
          card.className = 'saved-entry';
          card.innerHTML = '<span>' + vals + '</span> <button type="button" aria-label="Edit">Edit</button>';
          savedHost.appendChild(card);
          addBtn.disabled = false;
        });

        editorHost.appendChild(wrap);
      }

      renderEditor();
      addBtn.addEventListener('click', () => {
        if (addBtn.disabled) return;
        setTimeout(renderEditor, 90);
      });
    }

    setupEditorSection({
      prefix: 'wk_edu',
      addBtnId: 'wk-edu-add',
      savedHostId: 'wk-edu-saved',
      editorHostId: 'wk-edu-editor',
      fields: [
        { key: 'school', label: 'School' },
        { key: 'degree', label: 'Degree' },
        { key: 'field', label: 'Field of study' },
      ],
    });

    setupEditorSection({
      prefix: 'wk_exp',
      addBtnId: 'wk-exp-add',
      savedHostId: 'wk-exp-saved',
      editorHostId: 'wk-exp-editor',
      fields: [
        { key: 'title', label: 'Title' },
        { key: 'company', label: 'Company' },
        { key: 'summary', label: 'Summary', type: 'textarea' },
        { key: 'startDate', label: 'Start date', placeholder: 'MM/YYYY' },
        { key: 'current', label: 'I currently work here', type: 'checkbox' },
      ],
    });
  </script>
</body></html>`,

  '/multi-row-repeatable': `<!doctype html>
<html><head><title>Multi-Row Append Repeatable Test</title></head>
<body>
  <main>
    <h1>Software Engineer</h1>
    <form id="mr-form">
      <section id="mr-edu-sec">
        <h2>Education</h2>
        <div id="mr-edu-rows">
          <fieldset data-repeatable-entry="true">
            <label for="mr_s1">School</label><input id="mr_s1" name="school_1" type="text" />
            <label for="mr_d1">Degree</label><input id="mr_d1" name="degree_1" type="text" />
          </fieldset>
        </div>
        <button id="mr-add-edu" type="button">+ Add another</button>
      </section>
      <button type="submit">Submit</button>
    </form>
  </main>
  <script>
    let rowCount = 1;
    document.getElementById('mr-add-edu').addEventListener('click', () => {
      setTimeout(() => {
        rowCount += 1;
        const fs = document.createElement('fieldset');
        fs.setAttribute('data-repeatable-entry', 'true');
        fs.innerHTML =
          '<label for="mr_s' + rowCount + '">School</label><input id="mr_s' + rowCount + '" name="school_' + rowCount + '" type="text" />' +
          '<label for="mr_d' + rowCount + '">Degree</label><input id="mr_d' + rowCount + '" name="degree_' + rowCount + '" type="text" />';
        document.getElementById('mr-edu-rows').appendChild(fs);
      }, 80);
    });
  </script>
</body></html>`,

  '/broken-add-repeatable': `<!doctype html>
<html><head><title>Broken Add Button Test</title></head>
<body>
  <main>
    <h1>Engineer</h1>
    <form id="bk-form">
      <section id="bk-edu">
        <h2>Education</h2>
        <fieldset data-repeatable-entry="true">
          <label for="bk_s1">School</label><input id="bk_s1" name="school" type="text" />
          <label for="bk_d1">Degree</label><input id="bk_d1" name="degree" type="text" />
        </fieldset>
        <button id="bk-add" type="button">+ Add</button>
      </section>
      <button type="submit">Submit</button>
    </form>
  </main>
  <script>
    window.__addClicks = 0;
    document.getElementById('bk-add').addEventListener('click', () => {
      window.__addClicks += 1; // Intentionally does NOT create a new row!
    });
  </script>
</body></html>`,

  '/job-listing': `<!doctype html>
<html><head><title>Software Developer Internship — Boatigo</title><meta property="og:site_name" content="Boatigo" /></head>
<body>
  <main>
    <h1>Software Developer Internship</h1>
    <p>Boatigo</p>
    <div id="jd-slot">Loading details...</div>
    <button id="quick-apply-btn" type="button">Quick Apply</button>
  </main>
  <script>
    setTimeout(() => {
      document.getElementById('jd-slot').innerHTML =
        '<div id="job-description">Location: Remote, India. Fresher internship. Skills: React, Node.js, JavaScript, REST APIs, PostgreSQL, Python. Join our team to build web and mobile experiences.</div>';
    }, 120);
    document.getElementById('quick-apply-btn').addEventListener('click', () => {
      window.location.href = '/job-apply-redirect';
    });
  </script>
</body></html>`,

  '/job-apply-redirect': `<!doctype html>
<html><head><title>Register — Boatigo</title></head>
<body>
  <main id="app-root">
    <p id="loading-msg">Please Wait</p>
  </main>
  <script>
    setTimeout(() => {
      document.getElementById('app-root').innerHTML =
        '<h1>Application Form</h1>' +
        '<form id="delayed-form">' +
        '<label for="df_fn">First Name *</label><input id="df_fn" name="firstName" type="text" required />' +
        '<label for="df_em">Email *</label><input id="df_em" name="email" type="email" required />' +
        '<label for="df_cv">Resume *</label><input id="df_cv" name="resume" type="file" required />' +
        '<button type="submit">Submit</button>' +
        '</form>';
    }, 300);
  </script>
</body></html>`,
};

export function startAtsFixtureServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const pathOnly = new URL(req.url || '/', 'http://127.0.0.1').pathname;
      const html = PAGES[pathOnly];
      if (!html) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

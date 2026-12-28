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

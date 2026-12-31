import { expect, test } from '@playwright/test';
import http from 'node:http';
import { EXTENSION_MESSAGES } from '../shared/constants.js';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

function buildFixtures() {
  return {
    '/linkedin-search': `<!DOCTYPE html><html><head><meta charset="utf-8"><title>LinkedIn Jobs</title></head><body>
      <ul class="jobs-search__results-list">
        <li class="scaffold-layout__list-item" data-occludable-job-id="4012345678">
          <div class="job-card-container">
            <a class="job-card-list__title--link">Backend Engineer</a>
            <div class="artdeco-entity-lockup__subtitle">Acme Global</div>
            <div class="artdeco-entity-lockup__caption">Remote</div>
          </div>
        </li>
        <li class="scaffold-layout__list-item" data-occludable-job-id="4098765432">
          <div class="job-card-container">
            <a class="job-card-list__title--link">Full Stack Developer</a>
            <div class="artdeco-entity-lockup__subtitle">Beta Labs</div>
            <div class="artdeco-entity-lockup__caption">Bengaluru, India</div>
          </div>
        </li>
        <li class="sponsored" data-sponsored="true">
          <div class="job-card-container"><a href="/career-guide">Career Guidance</a></div>
        </li>
      </ul>
    </body></html>`,
    '/long-form': `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Application Form</title></head><body>
      <form id="app-form" style="min-height: 2200px; display: flex; flex-direction: column; justify-content: space-between;">
        <div>
          <h1>Backend Engineer Application</h1>
          <label>Full Name <input id="name" name="name" required value="Utkarsh Sahu" /></label>
          <label>Email <input id="email" type="email" name="email" required value="usahu4996@gmail.com" /></label>
        </div>
        <div id="lazy-footer"></div>
      </form>
      <script>
        let revealed = false;
        window.addEventListener('scroll', () => {
          if (revealed) return;
          if (window.scrollY > 200) {
            revealed = true;
            const footer = document.getElementById('lazy-footer');
            const inp = document.createElement('input');
            inp.id = 'portfolio';
            inp.name = 'portfolio';
            inp.value = 'https://github.com/utkarsh';
            const btn = document.createElement('button');
            btn.type = 'submit';
            btn.textContent = 'Submit Application';
            footer.appendChild(inp);
            footer.appendChild(btn);
          }
        });
        document.getElementById('app-form').addEventListener('submit', (e) => {
          e.preventDefault();
          document.body.innerHTML = '<h1>Thank you for applying!</h1><p>Your application has been submitted successfully.</p>';
        });
      </script>
    </body></html>`,
    '/normal-tab': `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Normal Site</title></head><body><h1>Unrelated Tab</h1></body></html>`,
  };
}

test.describe('Auto Apply Master — LinkedIn split-pane extraction, scroll discovery & autonomous submit (Chromium)', () => {
  let server;
  let baseUrl;
  let ext;

  test.beforeAll(async () => {
    const pages = buildFixtures();
    server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(pages[req.url] || pages['/normal-tab']);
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

  test('extracts LinkedIn split-pane cards, scrolls to discover lazy Submit button, submits autonomously, confirms, and leaves normal tab untouched', async () => {
    const liPage = await ext.context.newPage();
    const formPage = await ext.context.newPage();
    const normalPage = await ext.context.newPage();

    await liPage.goto(`${baseUrl}/linkedin-search`, { waitUntil: 'domcontentloaded' });
    await formPage.goto(`${baseUrl}/long-form`, { waitUntil: 'domcontentloaded' });
    await normalPage.goto(`${baseUrl}/normal-tab`, { waitUntil: 'domcontentloaded' });

    const liTab = await ext.findTabIdByUrlPrefix(`${baseUrl}/linkedin-search`);
    const formTab = await ext.findTabIdByUrlPrefix(`${baseUrl}/long-form`);

    await ext.injectContentScript(liTab);
    await ext.injectContentScript(formTab);

    // 1. LinkedIn split-pane card extraction synthesizes canonical /jobs/view/<id>/ URLs and skips sponsored ad
    const discovered = await ext.sendToTab(liTab, { type: EXTENSION_MESSAGES.AGENT_DISCOVER_LISTING });
    // Note: on local fixture hostname, test portalExtractor directly with portalId: 'linkedin'
    const liExtracted = await ext.sendToTab(liTab, {
      type: EXTENSION_MESSAGES.DISCOVERY_EXTRACT_PORTAL,
      portalId: 'linkedin',
    });
    expect(liExtracted.ok).toBe(true);
    expect(liExtracted.jobs.length).toBe(2);
    expect(liExtracted.jobs.map((j) => j.title).sort()).toEqual(['Backend Engineer', 'Full Stack Developer']);
    expect(liExtracted.jobs.every((j) => /^https:\/\/www\.linkedin\.com\/jobs\/view\/\d+\/$/.test(j.applyUrl))).toBe(true);
    expect(discovered.ok).toBe(true);

    // 2. Before scrolling, Submit button does not exist yet
    const pre = await ext.sendToTab(formTab, { type: EXTENSION_MESSAGES.AGENT_INSPECT_PAGE });
    expect(pre.controls?.hasSubmitControl).toBe(false);

    // 3. AGENT_SCROLL_DISCOVER scrolls window, triggers lazy-loaded field + Submit button
    const scrollRes = await ext.sendToTab(formTab, {
      type: EXTENSION_MESSAGES.AGENT_SCROLL_DISCOVER,
      maxSteps: 4,
    });
    expect(scrollRes.ok).toBe(true);
    expect(scrollRes.scrolledWindow).toBe(true);
    expect(scrollRes.discoveredMore).toBe(true);
    expect(scrollRes.hasSubmitControl).toBe(true);

    // 4. Autonomous submit clicks Submit Application and confirmation is verified
    const submitRes = await ext.sendToTab(formTab, {
      type: EXTENSION_MESSAGES.AGENT_CLICK_SUBMIT,
      mode: 'autonomous',
    });
    expect(submitRes.ok).toBe(true);

    const confirmRes = await ext.sendToTab(formTab, {
      type: EXTENSION_MESSAGES.AGENT_DETECT_SUBMISSION,
    });
    expect(confirmRes.confirmed).toBe(true);
    expect(confirmRes.confirmationText).toMatch(/thank you for applying/i);

    // 5. Normal unrelated tab has NO Auto Apply overlay or mutations
    expect(await normalPage.locator('#autofy-agent-tab-progress-host').count()).toBe(0);
    expect(await normalPage.textContent('h1')).toBe('Unrelated Tab');

    await liPage.close();
    await formPage.close();
    await normalPage.close();
  });
});

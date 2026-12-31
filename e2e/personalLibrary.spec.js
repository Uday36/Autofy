import { expect, test, chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const EXTENSION_DIST_PATH = path.resolve('extension/dist');
const API_ORIGIN = 'https://autofy-api-c94a.onrender.com';

const SAMPLE_QUESTIONS = [
  { id: 'q1', questionText: 'Portfolio URL?', category: 'links', description: '', active: true, linkedAnswerCount: 1 },
  { id: 'q2', questionText: 'What is your full name?', category: 'personal', description: '', active: true, linkedAnswerCount: 1 },
];

const SAMPLE_ANSWERS = [
  { id: 'a1', answerText: 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/', category: 'links', answerType: 'url', approved: true, active: true, linkedQuestionCount: 1 },
  { id: 'a2', answerText: 'Uday Sahu', category: 'personal', answerType: 'text', approved: true, active: true, linkedQuestionCount: 1 },
];

test.describe('Personal Answer Library UI — Real Chromium Runtime (Mocked API)', () => {
  let context;
  let sw;
  let extId;
  let tempExt;
  let tempProfile;
  let apiMode = 'ok';

  test.beforeAll(async () => {
    tempExt = fs.mkdtempSync(path.join(os.tmpdir(), 'autofy-lib-e2e-ext-'));
    tempProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'autofy-lib-e2e-prof-'));
    fs.cpSync(EXTENSION_DIST_PATH, tempExt, { recursive: true });

    context = await chromium.launchPersistentContext(tempProfile, {
      headless: false,
      args: [
        `--disable-extensions-except=${tempExt}`,
        `--load-extension=${tempExt}`,
        '--no-first-run',
        '--no-default-browser-check',
      ],
    });

    await context.route(`${API_ORIGIN}/**`, async (route) => {
      const url = route.request().url();
      const parsed = new URL(url);
      if (url.includes('/api/auth/me')) {
        return route.fulfill({ json: { user: { id: 'u_owner', email: 'usahu4996@gmail.com', status: 'active' } } });
      }
      if (url.includes('/api/profile')) {
        return route.fulfill({ json: { profile: { personal: { fullName: 'Uday Sahu', email: 'usahu4996@gmail.com' } } } });
      }
      if (url.includes('/api/resumes/current')) {
        return route.fulfill({ json: { resume: null } });
      }
      if (url.includes('/api/personal-library/questions')) {
        if (apiMode === 'error') {
          return route.fulfill({ status: 503, json: { error: 'Database is currently unavailable.' } });
        }
        const q = (parsed.searchParams.get('q') || '').toLowerCase();
        const cat = parsed.searchParams.get('category') || 'all';
        const filtered = SAMPLE_QUESTIONS.filter((item) => {
          if (cat !== 'all' && item.category !== cat) return false;
          if (q && !item.questionText.toLowerCase().includes(q)) return false;
          return true;
        });
        return route.fulfill({ json: { ok: true, items: filtered, total: filtered.length, page: 1, limit: 250, hasMore: false } });
      }
      if (url.includes('/api/personal-library/answers')) {
        if (apiMode === 'error') {
          return route.fulfill({ status: 503, json: { error: 'Database is currently unavailable.' } });
        }
        const q = (parsed.searchParams.get('q') || '').toLowerCase();
        const cat = parsed.searchParams.get('category') || 'all';
        const filtered = SAMPLE_ANSWERS.filter((item) => {
          if (cat !== 'all' && item.category !== cat) return false;
          if (q && !item.answerText.toLowerCase().includes(q)) return false;
          return true;
        });
        return route.fulfill({ json: { ok: true, items: filtered, total: filtered.length, page: 1, limit: 250, hasMore: false } });
      }
      return route.fulfill({ json: { ok: true } });
    });

    sw = context.serviceWorkers()[0];
    if (!sw) sw = await context.waitForEvent('serviceworker', { timeout: 15_000 });
    extId = new URL(sw.url()).host;

    await sw.evaluate(async () => {
      await chrome.storage.local.set({
        fillo_auth_session: {
          accessToken: 'mock_owner_access',
          refreshToken: 'mock_owner_refresh',
          accessTokenExpiresAt: Date.now() + 3600_000,
          user: { id: 'u_owner', email: 'usahu4996@gmail.com', status: 'active' },
        },
      });
    });
  });

  test.afterAll(async () => {
    await context?.close().catch(() => {});
    if (tempExt) fs.rmSync(tempExt, { recursive: true, force: true });
    if (tempProfile) fs.rmSync(tempProfile, { recursive: true, force: true });
  });

  test('displays real questions/answers, filters cleanly, and shows error + Retry instead of empty state on 503', async () => {
    apiMode = 'ok';
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extId}/index.html?view=sidepanel`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('text=Tailor to Fill', { timeout: 10_000 });

    // Open Profile Menu -> Personal Answer Library
    await page.getByRole('button', { name: /account|profile|menu/i }).first().click();
    await page.getByRole('menuitem', { name: /Answer Library/i }).click();

    await expect(page.getByText('Questions (2)')).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Answers (2)')).toBeVisible();
    await expect(page.getByText('Portfolio URL?')).toBeVisible();

    // Switch to Answers tab
    await page.getByRole('tab', { name: /Answers \(2\)/ }).click();
    await expect(page.getByText('https://portfolio-two-mu-thdvrbhxbc.vercel.app/')).toBeVisible();

    // Search returning zero items shows "No matching answers found." (not "No answers saved yet.")
    await page.getByLabel('Search answers').fill('zzzzzz');
    await expect(page.getByText('No matching answers found.')).toBeVisible();
    await page.getByLabel('Search answers').fill('');

    // Trigger 503 API error via category filter change -> MUST show error + Retry, NEVER "No answers saved yet."
    apiMode = 'error';
    await page.getByLabel('Filter by category').selectOption('links');
    await expect(page.getByText('Failed to load Personal Answer Library.')).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
    expect(await page.innerText('main')).not.toMatch(/No (?:questions|answers) saved yet\./i);

    // Retry once API recovers
    apiMode = 'ok';
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByText('Answers (1)')).toBeVisible({ timeout: 5000 });

    await page.close();
  });
});

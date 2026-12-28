import { chromium } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EXTENSION_MESSAGES } from '../shared/constants.js';
import { buildAutofillPlan } from '../extension/src/content/autofill/fieldMatcher.js';
import { buildDirectAutofillPayload } from '../extension/src/popup/utils/fillWorkflow.js';

const EXT_DIST = path.resolve('extension/dist');
const MANIFEST_ORIGINS = [
  'https://job-boards.greenhouse.io/*',
  'https://boards.greenhouse.io/*',
  'https://jobs.lever.co/*',
  'https://jobs.ashbyhq.com/*',
  'https://jobs.smartrecruiters.com/*',
  'https://*.myworkdayjobs.com/*',
  'https://www.linkedin.com/*',
  'https://anteelo.com/*',
];

// Strictly synthetic placeholder test data — never submitted anywhere.
const SYNTHETIC_PROFILE = {
  personal: {
    fullName: 'Aarav Test',
    email: 'autofy.test@example.com',
    phone: '+919000000000',
    location: 'Bengaluru, Karnataka, India',
  },
  links: {
    linkedin: 'https://linkedin.com/in/aarav-test-example',
    github: 'https://github.com/aarav-test-example',
    portfolio: 'https://example.com/aarav',
  },
  education: [
    {
      institution: 'Indian Institute of Technology Delhi',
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

const TARGETS = [
  {
    name: 'Greenhouse',
    url: 'https://job-boards.greenhouse.io/figma/jobs/6073106004?gh_jid=6073106004',
  },
  {
    name: 'Lever',
    url: 'https://jobs.lever.co/palantir/c3f40e41-6258-4233-a7f9-091bf67df30b/apply',
  },
  {
    name: 'Ashby',
    url: 'https://jobs.ashbyhq.com/linear/cd5ae036-0223-427a-b038-ba16ef9dcb32/application',
  },
  {
    name: 'SmartRecruiters',
    url: 'https://jobs.smartrecruiters.com/Grab/744000164457409-senior-software-engineer-mobile-android-',
  },
  {
    name: 'Workday',
    url: 'https://qualys.wd5.myworkdayjobs.com/en-US/Careers/job/Pune/Software-Engineer_R0004973/apply/applyManually',
  },
  {
    name: 'LinkedIn Easy Apply',
    url: 'https://www.linkedin.com/jobs/view/4501305796/',
  },
  {
    name: 'Custom Career Page',
    url: 'https://anteelo.com/full-stack-developer-remote/#apply',
  },
];

function detectGate(text = '', finalUrl = '') {
  const lower = text.toLowerCase();
  const urlLower = finalUrl.toLowerCase();
  if (/captcha-delivery\.com|datadome|verify you are human|are you a robot|just a moment/.test(lower + ' ' + urlLower)) {
    return 'BOT_OR_CAPTCHA_GATE';
  }
  if (/\/login|\/signin|authwall|checkpoint/.test(urlLower) || (/sign in to linkedin|join linkedin/.test(lower) && urlLower.includes('linkedin.com'))) {
    return 'LOGIN_GATE';
  }
  if (/create account\s*\/\s*sign in|sign in with email/.test(lower) && urlLower.includes('myworkdayjobs.com')) {
    return 'LOGIN_GATE';
  }
  return null;
}

const prodManifest = JSON.parse(fs.readFileSync(path.join(EXT_DIST, 'manifest.json'), 'utf8'));
console.log('PROD_MANIFEST_HOST_PERMISSIONS:', prodManifest.host_permissions);

const tempExtCopy = fs.mkdtempSync(path.join(os.tmpdir(), 'autofy-live-ext-'));
const tempUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'autofy-live-ud-'));
fs.cpSync(EXT_DIST, tempExtCopy, { recursive: true });
const copyManifestPath = path.join(tempExtCopy, 'manifest.json');
const copyManifest = JSON.parse(fs.readFileSync(copyManifestPath, 'utf8'));
copyManifest.host_permissions = Array.from(new Set([...(copyManifest.host_permissions || []), ...MANIFEST_ORIGINS]));
fs.writeFileSync(copyManifestPath, JSON.stringify(copyManifest, null, 2));

const report = { sidePanel: null, platforms: [] };
let context;

try {
  context = await chromium.launchPersistentContext(tempUserData, {
    headless: false,
    args: [
      `--disable-extensions-except=${tempExtCopy}`,
      `--load-extension=${tempExtCopy}`,
      '--no-first-run',
      '--no-default-browser-check',
    ],
  });

  let sw = context.serviceWorkers()[0];
  if (!sw) sw = await context.waitForEvent('serviceworker', { timeout: 15000 });
  const extId = new URL(sw.url()).host;

  // 1. Check real Side Panel mount & production Render connectivity
  const sp = await context.newPage();
  const spErrors = [];
  sp.on('pageerror', (e) => spErrors.push(e.message));
  sp.on('console', (m) => {
    if (m.type() === 'error') spErrors.push(m.text());
  });
  await sp.goto(`chrome-extension://${extId}/index.html?view=sidepanel`, { waitUntil: 'domcontentloaded' });
  await sp.waitForTimeout(3000);
  const spText = (await sp.innerText('body')).replace(/\s+/g, ' ').trim();
  report.sidePanel = {
    extId,
    loaded: spText.length > 0,
    isSignedOut: /continue with google|send code|sign in/i.test(spText),
    unreachableError: /unable to reach the server/i.test(spText),
    textSnippet: spText.slice(0, 260),
    errors: spErrors,
  };
  await sp.close();

  // 2. Test each real public ATS page
  for (const target of TARGETS) {
    const entry = {
      name: target.name,
      requestedUrl: target.url,
      finalUrl: '',
      httpStatus: null,
      gate: null,
      error: null,
      scan: null,
      planCounts: null,
      execSummary: null,
      fieldDetails: [],
      fileInputsUntouched: null,
      consoleErrors: [],
    };

    const page = await context.newPage();
    page.on('pageerror', (e) => entry.consoleErrors.push(e.message));
    try {
      const resp = await page.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      entry.httpStatus = resp?.status() ?? null;
      await page.waitForTimeout(4500);
      entry.finalUrl = page.url();

      const bodyText = await page.evaluate(() => document.body?.innerText?.slice(0, 6000) || '');
      entry.gate = detectGate(bodyText, entry.finalUrl);

      // Find exact tabId in Chrome SW
      const tabId = await sw.evaluate(async (targetUrl) => {
        const tabs = await chrome.tabs.query({});
        const match = tabs.find((t) => t.url === targetUrl) || tabs.find((t) => String(t.url || '').startsWith(targetUrl.split('?')[0]));
        return match?.id ?? null;
      }, entry.finalUrl);

      if (!tabId) {
        entry.error = 'Could not locate tabId in service worker.';
        continue;
      }

      if (entry.gate === 'BOT_OR_CAPTCHA_GATE') {
        continue;
      }

      await sw.evaluate(async (id) => {
        await chrome.scripting.executeScript({
          target: { tabId: id },
          files: ['content/contentScript.js'],
        });
      }, tabId);

      const scan = await sw.evaluate(async (id) => {
        return chrome.tabs.sendMessage(id, { type: 'AUTOFY_DETECTION_SCAN' });
      }, tabId);

      entry.scan = {
        ok: scan?.ok,
        adapterId: scan?.adapterId,
        isApplicationPage: scan?.isApplicationPage,
        confidence: scan?.confidence,
        totalFields: scan?.fields?.length || 0,
        requiredFields: scan?.summary?.required || 0,
        ignoredSensitive: scan?.summary?.ignoredSensitive || 0,
        unsupportedCount: scan?.unsupportedFields?.length || 0,
        unsupportedRoles: Array.from(new Set((scan?.unsupportedFields || []).map((u) => u.role))),
        unsupportedSample: (scan?.unsupportedFields || []).slice(0, 10).map((u) => ({ label: u.label, role: u.role })),
        stepInfo: scan?.stepInfo
          ? {
              isMultiPage: scan.stepInfo.isMultiPage,
              stepLabel: scan.stepInfo.stepLabel,
              hasNextControl: scan.stepInfo.hasNextControl,
              hasSubmitControl: scan.stepInfo.hasSubmitControl,
              hasCaptcha: scan.stepInfo.hasCaptcha,
            }
          : null,
        fields: (scan?.fields || []).map((f) => ({
          id: f.id,
          label: f.label,
          type: f.type,
          category: f.category,
          required: f.required,
          method: f.detectionMethod,
          locatorUnstable: Boolean(f.locatorUnstable),
          isAutofillHelperFile: Boolean(f.isAutofillHelperFile),
          isCombobox: Boolean(f.isCombobox),
          hasCountryCodeSibling: Boolean(f.hasCountryCodeSibling),
          detectedCountryCode: f.detectedCountryCode || '',
          optionCount: f.options?.length || 0,
        })),
      };

      if (entry.gate === 'LOGIN_GATE' || !scan?.fields?.length) {
        continue;
      }

      const plan = buildAutofillPlan({
        fields: scan.fields,
        profile: SYNTHETIC_PROFILE,
        hasUploadedResume: true,
      });
      entry.planCounts = plan.reduce((acc, item) => {
        acc[item.status] = (acc[item.status] || 0) + 1;
        return acc;
      }, {});

      const payload = buildDirectAutofillPayload(plan, { allowAiAnswers: false });
      const exec = await sw.evaluate(
        async ({ id, items }) => chrome.tabs.sendMessage(id, { type: 'AUTOFY_AUTOFILL_EXECUTE', items }),
        { id: tabId, items: payload }
      );
      entry.execSummary = exec?.summary || null;

      // Capture detailed outcomes for ready/filled/failed/manual items
      entry.fieldDetails = (exec?.results || []).map((r) => {
        const p = plan.find((x) => x.fieldId === r.fieldId);
        return {
          fieldId: r.fieldId,
          label: r.label,
          planStatus: p?.status,
          matchSource: r.matchSource || p?.matchSource,
          outcome: r.outcome,
          verified: r.verified,
          reason: r.reason,
        };
      });

      // Verify zero file inputs were silently populated
      entry.fileInputsUntouched = await page.evaluate(() => {
        const files = Array.from(document.querySelectorAll('input[type="file"]'));
        return files.every((f) => f.files.length === 0);
      });
    } catch (err) {
      entry.error = err.message;
    } finally {
      await page.close().catch(() => {});
      report.platforms.push(entry);
    }
  }
} finally {
  if (context) await context.close().catch(() => {});
  fs.rmSync(tempExtCopy, { recursive: true, force: true });
  fs.rmSync(tempUserData, { recursive: true, force: true });
}

const outPath = path.resolve('test-results/real-ats-live-report.json');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log('LIVE_REPORT_WRITTEN:', outPath);
console.log(JSON.stringify(report.sidePanel, null, 2));
for (const p of report.platforms) {
  console.log(`\n=== ${p.name} ===`);
  console.log({
    status: p.httpStatus,
    finalUrl: p.finalUrl,
    gate: p.gate,
    error: p.error,
    adapterId: p.scan?.adapterId,
    totalFields: p.scan?.totalFields,
    required: p.scan?.requiredFields,
    ignoredSensitive: p.scan?.ignoredSensitive,
    unsupportedCount: p.scan?.unsupportedCount,
    unsupportedRoles: p.scan?.unsupportedRoles,
    hasCaptcha: p.scan?.stepInfo?.hasCaptcha,
    planCounts: p.planCounts,
    execSummary: p.execSummary,
    fileInputsUntouched: p.fileInputsUntouched,
  });
}

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { FILL_OUTCOME, MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import {
  buildApplicationRecord,
  buildReusePreview,
  classifyFieldForReuse,
  clearApplicationHistory,
  deleteApplicationRecord,
  getApplicationHistory,
  getLastApplication,
  saveApplicationRecord,
} from '../src/services/applicationHistory.js';
import {
  configureSidePanelBehavior,
  isRunningInSidePanel,
  isSidePanelSupported,
  openSidePanel,
} from '../src/services/sidePanel.js';
import {
  clearAllTabStates,
  clearTabState,
  loadTabState,
  saveTabState,
} from '../src/services/tabStateStore.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

function makeFakeStorage() {
  const data = new Map();
  return {
    async get(key) {
      return { [key]: data.get(key) };
    },
    async set(obj) {
      for (const [k, v] of Object.entries(obj)) {
        data.set(k, structuredClone(v));
      }
    },
    async remove(key) {
      data.delete(key);
    },
    _dump() {
      return Object.fromEntries(data.entries());
    },
  };
}

describe('Persistent Chrome Side Panel helper & configuration', () => {
  it('detects side-panel context, configures openPanelOnActionClick, and opens safely', async () => {
    assert.equal(isRunningInSidePanel({ search: '?view=sidepanel' }), true);
    assert.equal(isRunningInSidePanel({ search: '' }), false);
    assert.equal(isSidePanelSupported({}), false);

    let panelBehavior = null;
    let openedWindowId = null;
    const fakeChrome = {
      sidePanel: {
        async setPanelBehavior(cfg) {
          panelBehavior = cfg;
        },
        async open({ windowId }) {
          openedWindowId = windowId;
        },
      },
      windows: {
        async getLastFocused() {
          return { id: 42 };
        },
      },
    };

    assert.equal(isSidePanelSupported(fakeChrome), true);
    const cfgRes = await configureSidePanelBehavior(fakeChrome);
    assert.deepEqual(cfgRes, { ok: true, supported: true });
    assert.deepEqual(panelBehavior, { openPanelOnActionClick: true });

    const openRes = await openSidePanel({ chromeApi: fakeChrome });
    assert.deepEqual(openRes, { ok: true, supported: true });
    assert.equal(openedWindowId, 42);
  });

  it('wires MV3 lifecycle events, SPA pushState/replaceState guards, and race protection', () => {
    const swSrc = fs.readFileSync(path.join(extensionRoot, 'src/background/serviceWorker.js'), 'utf8');
    assert.match(swSrc, /configureSidePanelBehavior\(/);
    assert.match(swSrc, /chrome\.tabs\.onActivated\.addListener/);
    assert.match(swSrc, /chrome\.tabs\.onUpdated\.addListener/);
    assert.match(swSrc, /chrome\.tabs\.onRemoved\.addListener/);
    assert.match(swSrc, /clearTabState\(tabId\)/);
    assert.match(swSrc, /CONTENT_NAV_CHANGED/);

    const csSrc = fs.readFileSync(path.join(extensionRoot, 'src/content/contentScript.js'), 'utf8');
    assert.match(csSrc, /autofy-history-patched/);
    assert.match(csSrc, /pushState/);
    assert.match(csSrc, /replaceState/);
    assert.match(csSrc, /autofy-content-script-ready/);
    assert.match(csSrc, /lastResult = null/);

    const fillSrc = fs.readFileSync(path.join(extensionRoot, 'src/popup/components/fill/FillScreen.jsx'), 'utf8');
    assert.match(fillSrc, /syncRequestIdRef/);
    assert.match(fillSrc, /TAB_CONTEXT_CHANGED/);
    assert.match(fillSrc, /loadTabState/);
    assert.match(fillSrc, /saveTabState/);
    assert.match(fillSrc, /Nothing to fill automatically on this page/);
  });
});

describe('Per-tab state isolation & service worker suspension recovery', () => {
  it('isolates state per tabId, resets on origin change, prefers storage.session, and clears on removal', async () => {
    const session = makeFakeStorage();
    const local = makeFakeStorage();
    const chromeApi = { storage: { session, local } };

    await clearAllTabStates({ chromeApi });

    const baseMs = Date.now();
    await saveTabState(
      10,
      { url: 'https://boards.greenhouse.io/acme/jobs/1', detection: { companyName: 'Acme' }, fillResults: [{ fieldId: 'a' }] },
      { chromeApi, nowMs: baseMs }
    );
    await saveTabState(
      20,
      { url: 'https://jobs.lever.co/beta/2', detection: { companyName: 'Beta' }, fillResults: [{ fieldId: 'b' }] },
      { chromeApi, nowMs: baseMs }
    );

    // Stored in storage.session (survives SW suspension without writing ephemeral tab state to disk).
    assert.ok(Object.keys(session._dump()).length === 1);
    assert.ok(Object.keys(local._dump()).length === 0);

    // Restoring matching tab + origin succeeds.
    const tab10 = await loadTabState(10, 'https://boards.greenhouse.io/acme/jobs/1/apply', { chromeApi });
    const tab20 = await loadTabState(20, 'https://jobs.lever.co/beta/2', { chromeApi });
    assert.equal(tab10.detection.companyName, 'Acme');
    assert.equal(tab20.detection.companyName, 'Beta');

    // Cross-origin access on same tabId returns null (no leakage across navigation).
    const crossOrigin = await loadTabState(10, 'https://example.com/other', { chromeApi });
    assert.equal(crossOrigin, null);

    // Saving a new origin on tab 10 wipes the previous origin's detection/fill state.
    const updated10 = await saveTabState(10, { url: 'https://example.org/new' }, { chromeApi, nowMs: baseMs + 500 });
    assert.equal(updated10.detection, undefined);
    assert.equal(updated10.fillResults, undefined);

    // Closing tab 10 removes only tab 10, leaving tab 20 intact.
    await clearTabState(10, { chromeApi });
    assert.equal(await loadTabState(10, '', { chromeApi }), null);
    assert.equal((await loadTabState(20, 'https://jobs.lever.co/beta/2', { chromeApi })).detection.companyName, 'Beta');
  });
});

describe('Last application history & safe reuse preview', () => {
  it('separates safe personal data from sensitive and company-specific fields', () => {
    assert.equal(
      classifyFieldForReuse({ label: 'Email', matchSource: 'personal.email', value: 'jane@example.com' }).category,
      'reusable_personal'
    );
    assert.equal(
      classifyFieldForReuse({ label: 'Expected Salary', matchSource: 'personal.salary', value: '120000' }).category,
      'context_dependent'
    );
    assert.equal(
      classifyFieldForReuse({ label: 'Notice period', matchSource: 'manual_only_question', value: '30 days' }).category,
      'context_dependent'
    );
    assert.equal(
      classifyFieldForReuse({ label: 'Why do you want to join Acme?', matchSource: 'open_ended_question', value: 'Because Acme builds widgets' }).category,
      'context_dependent'
    );
    assert.equal(
      classifyFieldForReuse({ label: 'I agree to terms', matchSource: 'legal_declaration', value: 'true' }).category,
      'context_dependent'
    );
  });

  it('persists per-user history, excludes sensitive values, and protects existing/profile fields during reuse preview', async () => {
    const local = makeFakeStorage();
    const chromeApi = { storage: { local } };
    await clearApplicationHistory('user_a', { chromeApi });
    await clearApplicationHistory('user_b', { chromeApi });

    const rec = buildApplicationRecord({
      userId: 'user_a',
      url: 'https://boards.greenhouse.io/acme/jobs/1?gh_src=token123',
      domain: 'boards.greenhouse.io',
      companyName: 'Acme',
      jobTitle: 'Backend Engineer',
      status: 'ready_to_submit',
      resume: { originalFileName: 'Jane_Resume.pdf', uploadedAt: '2026-12-01T00:00:00.000Z' },
      plan: [
        { fieldId: 'email', label: 'Email', matchSource: 'personal.email', proposedValue: 'jane@example.com' },
        { fieldId: 'phone', label: 'Phone', matchSource: 'personal.phone', proposedValue: '+15551234567' },
        { fieldId: 'salary', label: 'Expected Salary', matchSource: 'manual_only_question', proposedValue: '150000' },
        { fieldId: 'why', label: 'Why Acme?', matchSource: 'open_ended_question', aiAnswer: 'Love Acme!' },
      ],
      fillResults: [
        { fieldId: 'email', label: 'Email', matchSource: 'personal.email', outcome: FILL_OUTCOME.FILLED, verified: true },
        { fieldId: 'phone', label: 'Phone', matchSource: 'personal.phone', outcome: FILL_OUTCOME.FILLED, verified: true },
        { fieldId: 'salary', label: 'Expected Salary', matchSource: 'manual_only_question', outcome: FILL_OUTCOME.MANUAL_ACTION_REQUIRED, verified: false },
        { fieldId: 'why', label: 'Why Acme?', matchSource: 'open_ended_question', outcome: FILL_OUTCOME.FILLED, verified: true },
      ],
      now: '2026-12-20T10:00:00.000Z',
    });

    // Query tokens sanitized out; sensitive/company-specific answers excluded from reusableFields.
    assert.equal(rec.url, 'https://boards.greenhouse.io/acme/jobs/1');
    assert.equal(rec.reusableFields.length, 2);
    assert.equal(rec.reusableFields.some((f) => /salary|why/i.test(f.label)), false);
    assert.equal(rec.contextDependentFields.length, 2);

    await saveApplicationRecord('user_a', rec, { chromeApi });
    assert.equal((await getApplicationHistory('user_a', { chromeApi })).length, 1);
    assert.equal((await getApplicationHistory('user_b', { chromeApi })).length, 0);

    // Excludes same job URL when finding last application to reuse.
    assert.equal(await getLastApplication('user_a', { excludeUrl: rec.url, chromeApi }), null);
    const prev = await getLastApplication('user_a', { excludeUrl: 'https://jobs.lever.co/beta/99', chromeApi });
    assert.equal(prev.companyName, 'Acme');

    // Preview protects differing profile data, already populated page fields, and ignores sensitive questions.
    const preview = buildReusePreview({
      lastApp: prev,
      currentPlan: [
        { fieldId: 'new_email', label: 'Email', matchSource: 'personal.email', status: MATCH_STATUS.READY, proposedValue: 'jane@example.com' },
        { fieldId: 'new_phone', label: 'Phone', matchSource: 'personal.phone', status: MATCH_STATUS.READY, proposedValue: '+15559999999' },
        { fieldId: 'new_salary', label: 'Expected Salary', matchSource: 'manual_only_question', status: MATCH_STATUS.MANUAL_ACTION_REQUIRED },
      ],
    });
    assert.equal(preview.safeItems.length, 1);
    assert.equal(preview.safeItems[0].label, 'Email');
    assert.equal(preview.protectedItems.length, 1);
    assert.equal(preview.protectedItems[0].label, 'Phone');
    assert.equal(preview.contextWarnings.length, 2);

    // Delete removes the record cleanly.
    const remaining = await deleteApplicationRecord('user_a', rec.id, { chromeApi });
    assert.equal(remaining.length, 0);
  });
});

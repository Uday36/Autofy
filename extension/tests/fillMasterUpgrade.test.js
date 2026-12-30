import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { FILL_LIFECYCLE_STATES } from '../../shared/constants.js';
import { buildProfileValueMap } from '../src/content/autofill/valueResolver.js';
import {
  __resetFillSessionsMemoryForTests,
  FILL_SESSIONS_STORAGE_KEY,
  getFillSession,
  handleTabStepTransition,
  listFillSessions,
  recoverInterruptedFillSessions,
  removeFillSession,
  requestStopFillSession,
  runBackgroundFillCycle,
  upsertFillSession,
} from '../src/services/fillSessionManager.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const fillScreenSrc = fs.readFileSync(
  path.resolve(currentDir, '../src/popup/components/fill/FillScreen.jsx'),
  'utf8'
);

function createMockChromeStorage() {
  const store = {};
  const broadcasts = [];
  return {
    store,
    broadcasts,
    storage: {
      local: {
        async get(key) {
          return { [key]: store[key] };
        },
        async set(obj) {
          Object.assign(store, obj);
        },
        async remove(key) {
          delete store[key];
        },
      },
    },
    runtime: {
      async sendMessage(msg) {
        broadcasts.push(msg);
        return { ok: true };
      },
    },
    tabs: {
      async sendMessage() {
        return { ok: true };
      },
    },
  };
}

function makeScanResult(stepFp, { url = 'https://jobs.example.com/apply', fields = [], hasNext = true, hasSubmit = false, captcha = false } = {}) {
  return {
    ok: true,
    result: {
      ok: true,
      domain: 'jobs.example.com',
      fields: fields.length > 0 ? fields : [
        { id: 'id:email', name: 'email', type: 'email', label: 'Email', category: 'contact', currentValue: '' },
      ],
      stepInfo: {
        sanitizedUrl: url,
        stepFingerprint: stepFp,
        hasNextControl: hasNext,
        hasSubmitControl: hasSubmit,
        captchaDetected: captcha,
      },
    },
  };
}

describe('Fill Application Master Upgrade — Independent Multi-Tab Sessions', () => {
  beforeEach(() => {
    __resetFillSessionsMemoryForTests();
  });

  it('runs 4 simultaneous independent application tabs, isolates failures, and survives tab removal', async () => {
    const mockChrome = createMockChromeStorage();
    const profile = { personal: { fullName: 'Aarav Patel', email: 'aarav@example.com' } };

    const commonDeps = {
      chromeApi: mockChrome,
      prepareFormScanOnTab: async (tabId) => {
        if (tabId === 202) return { ok: false, error: 'Tab B network error' };
        return makeScanResult(`step_${tabId}_1`, { url: `https://site${tabId}.example.com/apply` });
      },
      executeAutofillOnTab: async (tabId, payload) => {
        await new Promise((r) => setTimeout(r, tabId === 201 ? 25 : 5));
        return {
          ok: true,
          summary: { filled: payload.length, stoppedEarly: false },
          results: payload.map((p) => ({ fieldId: p.fieldId, outcome: 'filled', verified: true })),
        };
      },
      executeRepeatableSectionsOnTab: async () => ({ ok: true, sections: [] }),
    };

    const [r1, r2, r3, r4] = await Promise.all([
      runBackgroundFillCycle({ tabId: 201, userId: 'u1', url: 'https://site201.example.com/apply', profile, resume: null, savedMemories: [] }, commonDeps),
      runBackgroundFillCycle({ tabId: 202, userId: 'u1', url: 'https://site202.example.com/apply', profile, resume: null, savedMemories: [] }, commonDeps),
      runBackgroundFillCycle({ tabId: 203, userId: 'u1', url: 'https://site203.example.com/apply', profile, resume: null, savedMemories: [] }, commonDeps),
      runBackgroundFillCycle({ tabId: 204, userId: 'u1', url: 'https://site204.example.com/apply', profile, resume: null, savedMemories: [] }, commonDeps),
    ]);

    assert.equal(r1.ok, true);
    assert.equal(r2.ok, false); // Tab B failed cleanly
    assert.equal(r3.ok, true);
    assert.equal(r4.ok, true);

    assert.equal(r1.session.lifecycleState, FILL_LIFECYCLE_STATES.WAITING_TRANSITION);
    assert.equal(r2.session.lifecycleState, FILL_LIFECYCLE_STATES.FAILED);
    assert.equal(r3.session.lifecycleState, FILL_LIFECYCLE_STATES.WAITING_TRANSITION);
    assert.equal(r4.session.lifecycleState, FILL_LIFECYCLE_STATES.WAITING_TRANSITION);

    const sessionIds = new Set([r1.session.sessionId, r2.session.sessionId, r3.session.sessionId, r4.session.sessionId]);
    assert.equal(sessionIds.size, 4);

    // Removing Tab 203 must NOT disturb Tabs 201, 202, or 204.
    await removeFillSession(203, { chromeApi: mockChrome });
    assert.equal(await getFillSession(203, { chromeApi: mockChrome }), null);
    assert.ok(await getFillSession(201, { chromeApi: mockChrome }));
    assert.ok(await getFillSession(204, { chromeApi: mockChrome }));
    assert.equal((await listFillSessions({ chromeApi: mockChrome })).length, 3);
  });

  it('prevents duplicate concurrent fill loops on the same tabId', async () => {
    const mockChrome = createMockChromeStorage();
    let execCalls = 0;
    const deps = {
      chromeApi: mockChrome,
      prepareFormScanOnTab: async () => {
        await new Promise((r) => setTimeout(r, 40));
        return makeScanResult('fp_dup_1');
      },
      executeAutofillOnTab: async (_tabId, payload) => {
        execCalls += 1;
        return {
          ok: true,
          summary: { filled: payload.length, stoppedEarly: false },
          results: payload.map((p) => ({ fieldId: p.fieldId, outcome: 'filled', verified: true })),
        };
      },
      executeRepeatableSectionsOnTab: async () => ({ ok: true, sections: [] }),
    };

    const [first, second] = await Promise.all([
      runBackgroundFillCycle({ tabId: 301, userId: 'u1', url: 'https://jobs.example.com/apply', profile: { personal: { email: 'a@b.com' } }, resume: null, savedMemories: [] }, deps),
      runBackgroundFillCycle({ tabId: 301, userId: 'u1', url: 'https://jobs.example.com/apply', profile: { personal: { email: 'a@b.com' } }, resume: null, savedMemories: [] }, deps),
    ]);

    assert.equal(first.ok, true);
    assert.equal(second.busy, true);
    assert.equal(execCalls, 1);
  });

  it('recovers interrupted filling sessions cleanly after MV3 service worker restart', async () => {
    const mockChrome = createMockChromeStorage();
    await upsertFillSession(
      401,
      {
        userId: 'u1',
        url: 'https://jobs.example.com/apply',
        lifecycleState: FILL_LIFECYCLE_STATES.FILLING,
        autoContinue: true,
      },
      { chromeApi: mockChrome }
    );
    await upsertFillSession(
      402,
      {
        userId: 'u1',
        url: 'https://other.example.com/apply',
        lifecycleState: FILL_LIFECYCLE_STATES.CONTINUING,
        autoContinue: false,
      },
      { chromeApi: mockChrome }
    );

    const rec = await recoverInterruptedFillSessions({ chromeApi: mockChrome });
    assert.equal(rec.recovered, 2);

    const s1 = await getFillSession(401, { chromeApi: mockChrome });
    const s2 = await getFillSession(402, { chromeApi: mockChrome });
    assert.equal(s1.lifecycleState, FILL_LIFECYCLE_STATES.WAITING_TRANSITION);
    assert.equal(s2.lifecycleState, FILL_LIFECYCLE_STATES.PAUSED);
    assert.ok(mockChrome.store[FILL_SESSIONS_STORAGE_KEY]);
  });

  it('resets origin-scoped session data when a tab navigates to a different origin', async () => {
    const mockChrome = createMockChromeStorage();
    await upsertFillSession(
      501,
      { url: 'https://site-a.example.com/apply', processedStepFingerprints: ['s1'], stepCount: 1 },
      { chromeApi: mockChrome }
    );
    // Loading with wrong expectedUrl returns null (zero cross-origin bleed).
    assert.equal(
      await getFillSession(501, { expectedUrl: 'https://site-b.example.com/apply', chromeApi: mockChrome }),
      null
    );
  });

  it('automatically continues multi-step forms, skips duplicate steps, pauses on CAPTCHA, and never clicks Submit', async () => {
    const mockChrome = createMockChromeStorage();
    const deps = {
      chromeApi: mockChrome,
      waitFn: async () => {},
      fetchProfile: async () => ({ ok: true, data: { profile: { personal: { email: 'a@b.com', fullName: 'Sam Lee' } } } }),
      fetchCurrentResume: async () => ({ ok: true, data: { resume: null } }),
      fetchAnswerMemories: async () => ({ ok: true, data: { items: [] } }),
      getLocalSavedAnswers: async () => [],
      prepareFormScanOnTab: async () =>
        makeScanResult('step_2_final', {
          url: 'https://jobs.example.com/apply/step-2',
          hasNext: false,
          hasSubmit: true,
        }),
      executeAutofillOnTab: async (_tabId, payload) => ({
        ok: true,
        summary: { filled: payload.length, stoppedEarly: false },
        results: payload.map((p) => ({ fieldId: p.fieldId, outcome: 'filled', verified: true })),
      }),
      executeRepeatableSectionsOnTab: async () => ({ ok: true, sections: [] }),
    };

    await upsertFillSession(
      601,
      {
        userId: 'u1',
        url: 'https://jobs.example.com/apply/step-1',
        lifecycleState: FILL_LIFECYCLE_STATES.WAITING_TRANSITION,
        autoContinue: true,
        processedStepFingerprints: ['step_1'],
        stepCount: 1,
      },
      { chromeApi: mockChrome }
    );

    // Same fingerprint must NOT re-run (prevents infinite loops).
    const dup = await handleTabStepTransition(
      {
        tabId: 601,
        url: 'https://jobs.example.com/apply/step-1',
        detection: makeScanResult('step_1').result,
      },
      deps
    );
    assert.equal(dup.continued, false);
    assert.equal(dup.reason, 'already_processed_step');

    // CAPTCHA pauses safely without bypassing.
    const cap = await handleTabStepTransition(
      {
        tabId: 601,
        url: 'https://jobs.example.com/apply/captcha',
        detection: makeScanResult('step_cap', { captcha: true }).result,
      },
      deps
    );
    assert.equal(cap.continued, false);
    assert.equal(cap.reason, 'captcha_detected');

    // New Step 2 (final submit step) continues automatically and stops at COMPLETED without clicking Submit.
    const next = await handleTabStepTransition(
      {
        tabId: 601,
        url: 'https://jobs.example.com/apply/step-2',
        detection: makeScanResult('step_2_final', { hasNext: false, hasSubmit: true }).result,
      },
      deps
    );
    assert.equal(next.continued, true);
    assert.equal(next.result.session.lifecycleState, FILL_LIFECYCLE_STATES.COMPLETED);
    assert.equal(next.result.session.autoContinue, false);
    assert.equal(next.result.session.stepCount, 2);

    // Stopping pauses cleanly.
    const paused = await requestStopFillSession(601, { chromeApi: mockChrome });
    assert.equal(paused.lifecycleState, FILL_LIFECYCLE_STATES.PAUSED);
    assert.equal(paused.autoContinue, false);
  });
});

describe('Resume category separation & FillScreen regression guards', () => {
  it('never leaks internship entries into full-time latestExperienceCompany or latestExperienceTitle', () => {
    const map = buildProfileValueMap({
      personal: { fullName: 'Neha Singh' },
      experience: [],
      internships: [{ company: 'StartupX', jobTitle: 'Backend Intern' }],
    });
    assert.equal(map.latestExperienceCompany, '');
    assert.equal(map.latestExperienceTitle, '');
    assert.equal(map.internshipCompany, 'StartupX');
    assert.equal(map.internshipTitle, 'Backend Intern');
  });

  it('fixes Answer Memory ReferenceError, removes broken open_ended_question gate, and wires resumeVersion invalidation', () => {
    assert.doesNotMatch(fillScreenSrc, /const isServerAllowed = item\.matchSource === 'open_ended_question'/);
    assert.doesNotMatch(fillScreenSrc, /\[jobTitle, companyName\]\.filter\(Boolean\)\.join\(' @ '\)/);
    assert.match(fillScreenSrc, /resolvedHintTitle/);
    assert.match(fillScreenSrc, /FILL_SESSION_UPDATED/);
    assert.match(fillScreenSrc, /lastResumeVersionRef/);
    assert.match(fillScreenSrc, /cloud save failed/i);
  });
});

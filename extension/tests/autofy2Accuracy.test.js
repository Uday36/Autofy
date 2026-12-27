import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { selectAdapterForUrl } from '../src/content/adapters/index.js';
import { MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { buildAutofillPlan, isCoverLetterField } from '../src/content/autofill/fieldMatcher.js';
import {
  APPLICATION_STATUS,
  buildApplicationRecord,
  clearApplicationHistory,
  getApplicationHistory,
  normalizeApplicationStatus,
  saveApplicationRecord,
  updateApplicationStatus,
} from '../src/services/applicationHistory.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

function makeMemoryStorage() {
  const map = new Map();
  return {
    async get(key) {
      return { [key]: map.get(key) };
    },
    async set(obj) {
      for (const [k, v] of Object.entries(obj)) map.set(k, structuredClone(v));
    },
    async remove(key) {
      map.delete(key);
    },
  };
}

describe('Autofy 2.0 — Third-party negative matching & representative accuracy benchmark', () => {
  const profile = {
    personal: {
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      phone: '+15551234567',
      location: 'Austin, TX, USA',
    },
    links: {
      linkedin: 'https://linkedin.com/in/janedoe',
      github: 'https://github.com/janedoe',
      portfolio: 'https://janedoe.dev',
    },
    education: [{ institution: 'UT Austin', degree: 'B.S.', field: 'Computer Science' }],
  };

  it('never inserts personal contact details into third-party fields or company websites', () => {
    const plan = buildAutofillPlan({
      profile,
      fields: [
        { id: 'id:ref_email', label: 'Reference Email', type: 'email', autocomplete: 'email' },
        { id: 'id:mgr_phone', label: 'Manager Phone', type: 'tel' },
        { id: 'id:em_phone', label: 'Emergency Contact Phone', type: 'tel' },
        { id: 'id:emp_email', label: 'Employer Email', type: 'email' },
        { id: 'id:co_web', label: 'Company Website', type: 'url' },
        { id: 'id:school_web', label: 'University Website', type: 'url' },
        { id: 'id:own_email', label: 'Email Address', type: 'email' },
        { id: 'id:own_phone', label: 'Phone Number', type: 'tel' },
        { id: 'id:own_site', label: 'Personal Website', type: 'url' },
      ],
    });

    const byId = Object.fromEntries(plan.map((item) => [item.fieldId, item]));
    for (const blockedId of [
      'id:ref_email',
      'id:mgr_phone',
      'id:em_phone',
      'id:emp_email',
      'id:co_web',
      'id:school_web',
    ]) {
      assert.notEqual(byId[blockedId].status, MATCH_STATUS.READY, `False positive on ${blockedId}`);
      assert.equal(byId[blockedId].proposedValue, '', `Leaked value into ${blockedId}`);
    }

    assert.equal(byId['id:own_email'].status, MATCH_STATUS.READY);
    assert.equal(byId['id:own_phone'].status, MATCH_STATUS.READY);
    assert.equal(byId['id:own_site'].status, MATCH_STATUS.READY);
  });

  it('achieves 100% expected outcomes across a 16-field synthetic ATS evaluation matrix', () => {
    const cases = [
      { field: { id: 'id:fn', label: 'First Name', type: 'text' }, expectStatus: MATCH_STATUS.READY, expectVal: 'Jane' },
      { field: { id: 'id:ln', label: 'Last Name', type: 'text' }, expectStatus: MATCH_STATUS.READY, expectVal: 'Doe' },
      { field: { id: 'id:em', label: 'Email', type: 'email' }, expectStatus: MATCH_STATUS.READY, expectVal: 'jane@example.com' },
      { field: { id: 'id:ph', label: 'Mobile Phone', type: 'tel' }, expectStatus: MATCH_STATUS.READY, expectVal: '+15551234567' },
      { field: { id: 'id:li', label: 'LinkedIn URL', type: 'url' }, expectStatus: MATCH_STATUS.READY, expectVal: 'https://linkedin.com/in/janedoe' },
      { field: { id: 'id:gh', label: 'GitHub', type: 'url' }, expectStatus: MATCH_STATUS.READY, expectVal: 'https://github.com/janedoe' },
      { field: { id: 'id:ci', label: 'City', type: 'text' }, expectStatus: MATCH_STATUS.READY, expectVal: 'Austin' },
      { field: { id: 'id:ed', label: 'University', type: 'text' }, expectStatus: MATCH_STATUS.READY, expectVal: 'UT Austin' },
      { field: { id: 'id:dg', label: 'Degree', type: 'text' }, expectStatus: MATCH_STATUS.READY, expectVal: 'B.S.' },
      { field: { id: 'id:re', label: 'Resume', type: 'file' }, expectStatus: MATCH_STATUS.MANUAL_ACTION_REQUIRED },
      { field: { id: 'id:wa', label: 'Are you authorized to work in the US?', type: 'radio' }, expectStatus: MATCH_STATUS.MANUAL_ACTION_REQUIRED },
      { field: { id: 'id:sa', label: 'Expected Salary', type: 'number' }, expectStatus: MATCH_STATUS.MANUAL_ACTION_REQUIRED },
      { field: { id: 'id:np', label: 'Notice Period', type: 'text' }, expectStatus: MATCH_STATUS.MANUAL_ACTION_REQUIRED },
      { field: { id: 'id:ag', label: 'I agree to the privacy policy', type: 'checkbox' }, expectStatus: MATCH_STATUS.MANUAL_ACTION_REQUIRED },
      { field: { id: 'id:wy', label: 'Why do you want to join our company?', type: 'textarea' }, expectStatus: MATCH_STATUS.MANUAL_ACTION_REQUIRED },
      { field: { id: 'id:rf', label: 'Reference Email', type: 'email' }, expectStatus: MATCH_STATUS.SKIPPED },
    ];

    const plan = buildAutofillPlan({
      profile,
      hasUploadedResume: true,
      fields: cases.map((c) => c.field),
    });

    let correct = 0;
    for (let i = 0; i < cases.length; i += 1) {
      const actual = plan[i];
      const expected = cases[i];
      assert.equal(actual.status, expected.expectStatus, `Mismatch on ${expected.field.id}`);
      if (expected.expectVal !== undefined) {
        assert.equal(actual.proposedValue, expected.expectVal, `Value mismatch on ${expected.field.id}`);
      }
      correct += 1;
    }

    const pct = Math.round((correct / cases.length) * 100);
    assert.equal(pct, 100);
    console.info(`[accuracy] Synthetic 16-field ATS matrix: ${correct}/${cases.length} (${pct}%) exact match, 0 false positives`);
  });

  it('detects cover letter fields cleanly', () => {
    assert.equal(isCoverLetterField({ label: 'Cover Letter', type: 'file' }), true);
    assert.equal(isCoverLetterField({ label: 'Upload motivation letter', type: 'file' }), true);
    assert.equal(isCoverLetterField({ label: 'Resume', type: 'file' }), false);
  });
});

describe('Autofy 2.0 — Honest ATS recognition & history statuses', () => {
  it('recognizes Ashby, iCIMS, and SmartRecruiters honestly without claiming unverified support', () => {
    for (const [url, expectedId] of [
      ['https://jobs.ashbyhq.com/acme/123', 'ashby'],
      ['https://careers-acme.icims.com/jobs/123/job', 'icims'],
      ['https://jobs.smartrecruiters.com/Acme/123', 'smartrecruiters'],
    ]) {
      const adapter = selectAdapterForUrl(url);
      assert.equal(adapter.id, expectedId);
      assert.equal(adapter.tested, false);
      assert.equal(adapter.genericVerified, false);
      assert.equal(adapter.adapterVerified, false);
      assert.ok(adapter.atsHints?.note);
    }
  });

  it('normalizes legacy statuses and requires explicit user confirmation for submitted_by_user', async () => {
    assert.equal(normalizeApplicationStatus('completed'), APPLICATION_STATUS.READY_TO_REVIEW);
    assert.equal(normalizeApplicationStatus('incomplete'), APPLICATION_STATUS.NEEDS_ATTENTION);
    assert.equal(normalizeApplicationStatus('submitted_by_user'), APPLICATION_STATUS.SUBMITTED_BY_USER);

    const local = makeMemoryStorage();
    const chromeApi = { storage: { local } };
    await clearApplicationHistory('u1', { chromeApi });

    const rec = buildApplicationRecord({
      userId: 'u1',
      url: 'https://jobs.ashbyhq.com/acme/1',
      companyName: 'Acme',
      jobTitle: 'SWE',
      location: 'Remote',
      status: 'ready_to_review',
      coverLetterStatus: 'required_manual',
      now: '2026-12-28T00:00:00.000Z',
    });
    await saveApplicationRecord('u1', rec, { chromeApi });

    // Unconfirmed attempt MUST NOT mark submitted.
    await updateApplicationStatus('u1', rec.id, APPLICATION_STATUS.SUBMITTED_BY_USER, {
      userConfirmed: false,
      chromeApi,
    });
    assert.equal((await getApplicationHistory('u1', { chromeApi }))[0].status, APPLICATION_STATUS.READY_TO_REVIEW);

    // Explicit user confirmation succeeds.
    await updateApplicationStatus('u1', rec.id, APPLICATION_STATUS.SUBMITTED_BY_USER, {
      userConfirmed: true,
      chromeApi,
    });
    const updated = (await getApplicationHistory('u1', { chromeApi }))[0];
    assert.equal(updated.status, APPLICATION_STATUS.SUBMITTED_BY_USER);
    assert.ok(updated.submittedConfirmedAt);
  });

  it('wires ProfileMenu items and unified single primary Fill Application CTA', () => {
    const menuSrc = fs.readFileSync(
      path.join(extensionRoot, 'src/popup/components/layout/ProfileMenu.jsx'),
      'utf8'
    );
    for (const label of [
      'My Profile',
      'Saved Answers',
      'Resume',
      'Application History',
      'Docs & Cover Letters',
      'Settings',
      'Help',
      'Sign Out',
    ]) {
      assert.ok(menuSrc.includes(label), `Missing menu item: ${label}`);
    }

    const fillSrc = fs.readFileSync(
      path.join(extensionRoot, 'src/popup/components/fill/FillScreen.jsx'),
      'utf8'
    );
    assert.match(fillSrc, /Fill Application \(/);
    assert.doesNotMatch(fillSrc, /Analyze &amp; Prepare Docs/);
  });
});

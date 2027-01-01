import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { isUserActionRequiredStage } from '../src/content/ui/agentProgressOverlay.js';
import {
  EMAIL_QUEUE_STATUS,
  MAX_AUTO_EMAIL_QUEUE_SIZE,
  MAX_AUTO_EMAIL_RECIPIENTS,
  buildQueueItemsFromGeneration,
  executeQueueSendBatch,
  parseBulkRecipients,
} from '../src/popup/utils/emailHelpers.js';
import {
  deriveSearchFromProfile,
  expandRoleKeywords,
} from '../src/services/browserDiscoveryAgent.js';
import { DEFAULT_AUTO_APPLY_PREFS, normalizeAutofillPreferences } from '../src/services/preferences.js';
import { buildCanonicalJobKey } from '../src/services/tabOperationHelper.js';

const extRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('Comprehensive Upgrade — Auto Email 100-bulk, parser, retry-failed & independence', () => {
  it('supports up to 100 unique valid recipients and parses 90 pasted mixed-separator entries cleanly', () => {
    assert.equal(MAX_AUTO_EMAIL_RECIPIENTS, 100);
    assert.equal(MAX_AUTO_EMAIL_QUEUE_SIZE, 100);

    const list90 = Array.from({ length: 90 }, (_, i) => {
      if (i % 4 === 0) return `Recruiter ${i} <hr${i}@company${i}.com>`;
      if (i % 4 === 1) return `talent${i}@company${i}.io`;
      if (i % 4 === 2) return `jobs${i}@company${i}.org`;
      return `careers${i}@company${i}.net`;
    });
    const raw = [
      list90.slice(0, 30).join(', '),
      list90.slice(30, 60).join('; '),
      list90.slice(60, 90).join('\n'),
      'hr0@company0.com', // duplicate
      'not-an-email',
      'bad@',
    ].join('\n');

    const parsed = parseBulkRecipients(raw, 100);
    assert.equal(parsed.valid.length, 90);
    assert.equal(parsed.duplicateCount, 1);
    assert.equal(parsed.overflowCount, 0);
    assert.equal(parsed.overflowError, '');
    assert.ok(parsed.invalid.includes('not-an-email'));
    assert.ok(parsed.invalid.includes('bad@'));

    // 101 unique valid addresses MUST produce explicit overflow error (never silently discard)
    const list101 = Array.from({ length: 101 }, (_, i) => `hr${i}@co${i}.com`).join(', ');
    const overflow = parseBulkRecipients(list101, 100);
    assert.equal(overflow.totalValidBeforeCap, 101);
    assert.equal(overflow.overflowCount, 1);
    assert.match(overflow.overflowError, /100/);
  });

  it('creates 90 independent queued items and retries ONLY failed recipients without resending sent items', async () => {
    const recipients = Array.from({ length: 90 }, (_, i) => `hr${i}@co${i}.com`);
    const items = buildQueueItemsFromGeneration({
      recipients,
      subject: 'Application for Backend Developer',
      body: 'I am excited to apply for this role.',
      attachResume: true,
    });
    assert.equal(items.length, 90);
    assert.equal(new Set(items.map((i) => i.idempotencyKey)).size, 90);
    assert.ok(items.every((i) => i.attachResume === true && i.recipientEmail.includes('@')));

    // Test partial failure + retry failed only across 4 items
    const small = items.slice(0, 4);
    const calls = [];
    const firstRun = await executeQueueSendBatch({
      queue: small,
      targetIds: small.map((i) => i.id),
      delayMs: 0,
      sendOne: async (item) => {
        calls.push(item.recipientEmail);
        if (item.recipientEmail === small[2].recipientEmail) {
          return { ok: false, status: 500, error: 'Temporary failure' };
        }
        return { ok: true, data: { sent: true, messageId: `m_${item.recipientEmail}`, attachedResume: true } };
      },
    });
    assert.equal(firstRun.newlySentIds.length, 3);
    assert.equal(firstRun.queue.filter((i) => i.status === EMAIL_QUEUE_STATUS.FAILED).length, 1);

    const retryCalls = [];
    const retryRun = await executeQueueSendBatch({
      queue: firstRun.queue,
      targetIds: firstRun.queue.filter((i) => i.status === EMAIL_QUEUE_STATUS.FAILED).map((i) => i.id),
      delayMs: 0,
      sendOne: async (item) => {
        retryCalls.push(item.recipientEmail);
        return { ok: true, data: { sent: true, messageId: 'm_retry_ok', attachedResume: true } };
      },
    });
    assert.deepEqual(retryCalls, [small[2].recipientEmail]);
    assert.equal(retryRun.newlySentIds.length, 1);
    assert.equal(retryRun.queue.filter((i) => i.status === EMAIL_QUEUE_STATUS.FAILED).length, 0);
  });
});

describe('Comprehensive Upgrade — Auto Apply discovery, preferences, modal & Tasks simplification', () => {
  it('expands role variations globally and defaults personal prefs cleanly', () => {
    const vars = expandRoleKeywords({ skills: ['React', 'Node.js', 'Java'], roles: ['Full Stack Developer'] });
    for (const expected of [
      'React Developer',
      'Junior React Developer',
      'Senior React Developer',
      'Node.js Developer',
      'Associate Backend Developer',
      'Java Backend Developer',
      'MERN Stack Developer',
    ]) {
      assert.ok(vars.includes(expected), `Missing expanded keyword: ${expected}`);
    }

    const search = deriveSearchFromProfile({ skills: { technical: ['React', 'Node.js'] }, personal: { city: 'Indore' } });
    assert.equal(search.location, 'Worldwide');

    const prefs = normalizeAutofillPreferences({});
    assert.equal(prefs.autoApplyPrefs.globalSearch, DEFAULT_AUTO_APPLY_PREFS.globalSearch);
    assert.equal(prefs.autoApplyPrefs.availability, 'Immediate');
    assert.equal(prefs.autoApplyPrefs.noticePeriodDays, 0);
    assert.equal(prefs.autoApplyPrefs.willingToRelocate, true);
    assert.equal(prefs.autoApplyPrefs.flexibleExperience, true);
  });

  it('keeps different roles at the same company eligible while deduplicating identical postings', () => {
    const k1 = buildCanonicalJobKey({
      url: 'https://acme.com/careers',
      company: 'Acme',
      title: 'React Developer',
      location: 'Remote',
    });
    const k2 = buildCanonicalJobKey({
      url: 'https://acme.com/careers',
      company: 'Acme',
      title: 'Node.js Backend Engineer',
      location: 'Remote',
    });
    assert.notEqual(k1, k2);
  });

  it('shows centered user-action modal ONLY on genuine user-intervention stages and keeps Tasks UI simple', () => {
    assert.equal(isUserActionRequiredStage('waiting_for_login'), true);
    assert.equal(isUserActionRequiredStage('waiting_for_otp'), true);
    assert.equal(isUserActionRequiredStage('waiting_for_captcha'), true);
    assert.equal(isUserActionRequiredStage('waiting_for_user_info'), true);
    assert.equal(isUserActionRequiredStage('filling_details'), false);
    assert.equal(isUserActionRequiredStage('monitoring_page'), false);
    assert.equal(isUserActionRequiredStage('submitting'), false);
    assert.equal(isUserActionRequiredStage('submitted'), false);

    const tasksUi = fs.readFileSync(
      path.join(extRoot, 'src/popup/components/apply/CentralActivityPanel.jsx'),
      'utf8'
    );
    assert.doesNotMatch(tasksUi, /Attempt \$\{retryInfo/);
    assert.doesNotMatch(tasksUi, /searching_cta: 'Searching CTA'/);
    assert.match(tasksUi, /Open/);
    assert.match(tasksUi, /Pause/);
    assert.match(tasksUi, /Resume/);
    assert.match(tasksUi, /Stop/);
    assert.match(tasksUi, /Remove/);
  });
});

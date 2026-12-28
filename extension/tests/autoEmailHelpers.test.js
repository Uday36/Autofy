import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  extractContactEmails,
  isValidEmailAddress,
  resolveRecipientList,
} from '../src/popup/utils/emailHelpers.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

describe('Auto Email helpers — extraction, deduplication & priority', () => {
  it('extracts valid contact emails prioritized by hiring role and filters noreply addresses', () => {
    const sample =
      'Reach out to alice@company.com or hr@company.com (ignore noreply@company.com and bad@icon.png).';
    assert.deepEqual(extractContactEmails(sample), ['hr@company.com', 'alice@company.com']);
    assert.equal(isValidEmailAddress('hr@company.com'), true);
    assert.equal(isValidEmailAddress('not-an-email'), false);
  });

  it('prioritizes manually entered emails over auto-detected emails from Data', () => {
    assert.deepEqual(
      resolveRecipientList({
        manualEmails: ['Manual@Company.com', ''],
        selectedDetectedEmails: ['hr@company.com'],
      }),
      ['manual@company.com']
    );

    assert.deepEqual(
      resolveRecipientList({
        manualEmails: [],
        selectedDetectedEmails: ['hr@company.com', 'talent@company.com'],
      }),
      ['hr@company.com', 'talent@company.com']
    );
  });

  it('keeps AutoEmailScreen minimal with Email + Data* + optional Extra Notes + multiple recipients', () => {
    const src = fs.readFileSync(
      path.resolve(extensionRoot, 'src/popup/components/email/AutoEmailScreen.jsx'),
      'utf8'
    );
    assert.match(src, /Add another recipient email/);
    assert.match(src, /Data <span className="text-rose-600">\*<\/span>/);
    assert.match(src, /Extra Notes/);
    assert.match(src, /Create \$\{draftCount\} Gmail Drafts/);
    assert.doesNotMatch(src, /placeholder="Acme Inc\."/);
    assert.doesNotMatch(src, /Company \(optional\)/);
    assert.doesNotMatch(src, /Role \(optional\)/);
  });
});

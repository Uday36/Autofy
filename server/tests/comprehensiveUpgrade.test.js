import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import {
  __resetEmailSendIdempotencyForTests,
  applyRequestedOpeningSentence,
  ensureVerifiedContactSignature,
  sendGmailEmail,
} from '../src/services/applicationEmailService.js';
import { evaluateJobEligibility } from '../src/services/jobDiscoveryService.js';
import {
  MAX_BULK_RECIPIENTS,
  generateApplicationEmailSchema,
} from '../src/validators/applicationEmailValidators.js';

describe('Comprehensive Upgrade — Auto Email 100-bulk, opening, signature & strict attachment', () => {
  it('validates up to 100 recipients and rejects 101 explicitly', () => {
    assert.equal(MAX_BULK_RECIPIENTS, 100);
    const ok100 = generateApplicationEmailSchema.safeParse({
      recipientEmails: Array.from({ length: 100 }, (_, i) => `hr${i}@company${i}.com`),
      jobDescription: 'Hiring a Node.js backend developer for global remote work.',
    });
    assert.equal(ok100.success, true);

    const bad101 = generateApplicationEmailSchema.safeParse({
      recipientEmails: Array.from({ length: 101 }, (_, i) => `hr${i}@company${i}.com`),
      jobDescription: 'Hiring a Node.js backend developer for global remote work.',
    });
    assert.equal(bad101.success, false);
  });

  it('enforces "I am excited to apply" opening and appends verified contact signature without duplication', () => {
    const updated = applyRequestedOpeningSentence(
      'I am interested in applying for the Backend Developer role at Acme.\n\nI built APIs with Node.js.'
    );
    assert.ok(updated.startsWith('I am excited to apply'));
    assert.ok(!updated.includes('I am interested in applying'));

    const signed = ensureVerifiedContactSignature('Hello team,\n\nRegards,\nUday Sahu', {
      phone: '+91 8982174979',
      portfolio: 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/',
      github: 'https://github.com/Uday36',
      linkedin: 'https://linkedin.com/in/udaysahuu',
    });
    assert.ok(signed.includes('+91 8982174979'));
    assert.ok(signed.includes('https://portfolio-two-mu-thdvrbhxbc.vercel.app/'));
    assert.ok(signed.includes('https://github.com/Uday36'));
    assert.ok(signed.includes('https://linkedin.com/in/udaysahuu'));

    // Calling again must NOT duplicate any line
    const signedTwice = ensureVerifiedContactSignature(signed, {
      phone: '+91 8982174979',
      portfolio: 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/',
      github: 'https://github.com/Uday36',
      linkedin: 'https://linkedin.com/in/udaysahuu',
    });
    assert.equal(signedTwice, signed);
  });

  it('refuses to silently send an email when attachResume=true and no resume exists', async () => {
    __resetEmailSendIdempotencyForTests();
    const origReady = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      await assert.rejects(
        () =>
          sendGmailEmail(
            {
              userId: '507f1f77bcf86cd799439011',
              recipientEmail: 'hr@example.com',
              subject: 'Application',
              body: 'I am excited to apply.',
              gmailAccessToken: 'test-token',
              attachResume: true,
              idempotencyKey: 'idem_missing_resume_strict',
            },
            {
              SendRecordModel: null,
              ResumeModel: {
                findOne: () => ({
                  select: () => ({ lean: async () => null }),
                }),
              },
            }
          ),
        (err) => err?.statusCode === 404 && err?.code === 'RESUME_NOT_FOUND'
      );
    } finally {
      if (origReady) Object.defineProperty(mongoose.connection, 'readyState', origReady);
      else delete mongoose.connection.readyState;
    }
  });
});

describe('Comprehensive Upgrade — Flexible experience eligibility', () => {
  it('allows 0-4 / 0-5 / 2+ / Senior React software roles when flexibleExperience=true while blocking Principal/Lead and sales', () => {
    const fresher = {
      careerLevel: 'fresher',
      careerRank: 0,
      estimatedYears: 0,
      roleFamilies: new Set(['software_engineering']),
      skills: ['React', 'Node.js'],
      location: { countryCode: 'IN' },
    };

    const flexSenior = evaluateJobEligibility(
      { title: 'Senior React Developer', experienceLevel: 'senior', skills: ['React'], descriptionExcerpt: '0-5 years experience building React UIs.' },
      fresher,
      { flexibleExperience: true }
    );
    assert.equal(flexSenior.status, 'eligible');

    const leadRole = evaluateJobEligibility(
      { title: 'Principal Architect', experienceLevel: 'principal', skills: ['React'], descriptionExcerpt: '10+ years required.' },
      fresher,
      { flexibleExperience: true }
    );
    assert.equal(leadRole.status, 'not_eligible');

    const salesRole = evaluateJobEligibility(
      { title: 'Sales Executive', tags: ['B2B Sales'], descriptionExcerpt: 'Manage field sales quota.' },
      fresher,
      { flexibleExperience: true }
    );
    assert.equal(salesRole.status, 'not_eligible');
  });
});

import assert from 'node:assert/strict';
import http from 'node:http';
import { Readable } from 'node:stream';
import mongoose from 'mongoose';
import { describe, it } from 'node:test';
import { RESUME_MIME_TYPES } from '../../shared/constants.js';
import { createApp } from '../src/app.js';
import {
  __resetEmailSendIdempotencyForTests,
  buildJobToCandidateAlignment,
  buildMimeMessageWithAttachment,
  extractContactEmailsFromText,
  generateApplicationEmail,
  sendGmailEmail,
} from '../src/services/applicationEmailService.js';
import {
  connectGmailAccount,
  decryptGmailSecret,
  encryptGmailSecret,
  getValidServerGmailAccessToken,
  GMAIL_SEND_SCOPE,
} from '../src/services/gmailConnectionService.js';
import {
  connectGmailSchema,
  generateApplicationEmailSchema,
  sendGmailEmailSchema,
} from '../src/validators/applicationEmailValidators.js';

function withConnectedDb(fn) {
  return async () => {
    const prev = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      await fn();
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', { value: prev, configurable: true });
    }
  };
}

describe('Auto Email service, MIME builder, direct Gmail send & auth guards', () => {
  it('validates input schemas and prevents header injection in MIME messages', () => {
    assert.equal(
      generateApplicationEmailSchema.safeParse({
        recipientEmail: 'not-an-email',
        jobDescription: 'Hiring a Node.js engineer.',
      }).success,
      false
    );
    assert.equal(
      generateApplicationEmailSchema.safeParse({
        recipientEmail: 'hr@acme.com',
        jobDescription: 'Hiring a Node.js engineer with MongoDB experience.',
      }).success,
      true
    );
    assert.equal(
      sendGmailEmailSchema.safeParse({
        recipientEmail: 'hr@acme.com',
        subject: 'Application',
        body: 'Hello team',
        gmailAccessToken: 'short',
      }).success,
      false
    );
    assert.equal(
      sendGmailEmailSchema.safeParse({
        recipientEmail: 'hr@acme.com',
        subject: 'Application',
        body: 'Hello team',
        gmailAccessToken: 'ya29.fake_valid_length_access_token_12345',
        idempotencyKey: 'send_key_123456',
      }).success,
      true
    );

    const mime = buildMimeMessageWithAttachment({
      to: 'hr@acme.com\r\nBcc: evil@attacker.com',
      subject: 'Backend Engineer\r\nInjected: Header',
      body: 'Hello,\nPlease find my resume attached.',
      attachment: {
        fileName: 'Jane_Resume.pdf',
        mimeType: RESUME_MIME_TYPES.PDF,
        buffer: Buffer.from('%PDF-1.4 test'),
      },
    });
    assert.match(mime, /^To: hr@acme\.com Bcc: evil@attacker\.com/m);
    assert.doesNotMatch(mime, /^Bcc:/m);
    assert.doesNotMatch(mime, /^Injected:/m);
    assert.match(mime, /Content-Type: multipart\/mixed;/);
    assert.match(mime, /Content-Disposition: attachment; filename="Jane_Resume\.pdf"/);
  });

  it(
    'generates an email from profile/resume and sends directly via users.messages.send with attached PDF and duplicate prevention',
    withConnectedDb(async () => {
      __resetEmailSendIdempotencyForTests();
      let genSelectedFields = '';
      let sendSelectedFields = '';
      const emailRes = await generateApplicationEmail(
        {
          userId: '507f1f77bcf86cd799439011',
          recipientEmail: 'hr@acme.com',
          jobTitle: 'Backend Engineer',
          companyName: 'Acme Corp',
          jobDescription: 'Build Node.js and MongoDB APIs.',
        },
        {
          ProfileModel: {
            findOne: () => ({
              lean: async () => ({
                personal: { fullName: 'Jane Doe', email: 'jane@example.com' },
                skills: { technical: ['Node.js', 'MongoDB'] },
              }),
            }),
          },
          ResumeModel: {
            findOne: () => ({
              select(fields) {
                genSelectedFields = fields;
                return this;
              },
              lean: async () => ({
                storedFileKey: 'gridfs:507f1f77bcf86cd799439011/abc.pdf',
                originalFileName: 'Jane_Doe_CV.pdf',
                mimeType: RESUME_MIME_TYPES.PDF,
                fileSizeBytes: 1234,
              }),
            }),
          },
          aiRunner: async ({ hasResume }) => {
            assert.equal(hasResume, true);
            return {
              provider: 'gemini',
              model: 'gemini-3.5-flash-lite',
              subject: 'Application for Backend Engineer — Jane Doe',
              body: 'Dear Hiring Team,\n\nI am excited to apply for Backend Engineer at Acme Corp.',
              evidenceSources: ['profile.skills'],
              warnings: [],
            };
          },
        }
      );

      assert.equal(genSelectedFields, '+storedFileKey +rawText');
      assert.equal(emailRes.resume.available, true);
      assert.equal(emailRes.resume.fileName, 'Jane_Doe_CV.pdf');

      let fetchCalls = 0;
      let capturedAuth = '';
      let capturedUrl = '';
      let capturedRaw = '';
      const deps = {
        ResumeModel: {
          findOne: () => ({
            select(fields) {
              sendSelectedFields = fields;
              return this;
            },
            lean: async () => ({
              storedFileKey: 'gridfs:507f1f77bcf86cd799439011/abc.pdf',
              originalFileName: 'Jane_Doe_CV.pdf',
              mimeType: RESUME_MIME_TYPES.PDF,
            }),
          }),
        },
        openStream: async () => Readable.from([Buffer.from('%PDF-1.4 sample-bytes')]),
        fetchImpl: async (url, init) => {
          fetchCalls += 1;
          capturedUrl = url;
          capturedAuth = init.headers.Authorization;
          capturedRaw = JSON.parse(init.body).raw;
          return {
            ok: true,
            status: 200,
            json: async () => ({ id: 'msg_sent_789', threadId: 'thr_123' }),
          };
        },
      };

      const sendRes = await sendGmailEmail(
        {
          userId: '507f1f77bcf86cd799439011',
          recipientEmail: 'hr@acme.com',
          subject: emailRes.subject,
          body: emailRes.body,
          gmailAccessToken: 'ya29.fake_valid_length_access_token_12345',
          attachResume: true,
          idempotencyKey: 'idem_test_001',
        },
        deps
      );

      assert.equal(sendSelectedFields, '+storedFileKey');
      assert.equal(capturedUrl, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
      assert.doesNotMatch(capturedUrl, /drafts/);
      assert.match(capturedAuth, /^Bearer ya29\./);
      const decoded = Buffer.from(capturedRaw, 'base64url').toString('utf8');
      assert.match(decoded, /Content-Type: multipart\/mixed;/);
      assert.match(decoded, /Jane_Doe_CV\.pdf/);
      assert.match(decoded, /To: hr@acme\.com/);
      assert.equal(sendRes.sent, true);
      assert.equal(sendRes.messageId, 'msg_sent_789');
      assert.equal(sendRes.attachedResume, true);
      assert.equal(fetchCalls, 1);

      // Duplicate click with the same idempotencyKey must NOT call Gmail API a second time!
      const dupRes = await sendGmailEmail(
        {
          userId: '507f1f77bcf86cd799439011',
          recipientEmail: 'hr@acme.com',
          subject: emailRes.subject,
          body: emailRes.body,
          gmailAccessToken: 'ya29.fake_valid_length_access_token_12345',
          attachResume: true,
          idempotencyKey: 'idem_test_001',
        },
        deps
      );
      assert.equal(dupRes.duplicatePrevented, true);
      assert.equal(dupRes.messageId, 'msg_sent_789');
      assert.equal(fetchCalls, 1);

      // Must fail honestly if Gmail does not return a message id confirmation.
      await assert.rejects(
        () =>
          sendGmailEmail(
            {
              userId: '507f1f77bcf86cd799439011',
              recipientEmail: 'hr@acme.com',
              subject: 'Test',
              body: 'Hello',
              gmailAccessToken: 'ya29.fake_valid_length_access_token_12345',
              attachResume: false,
            },
            {
              fetchImpl: async () => ({
                ok: true,
                status: 200,
                json: async () => ({}),
              }),
            }
          ),
        (err) => err.code === 'GMAIL_UNCONFIRMED_SEND'
      );

      // 403 maps cleanly to GMAIL_AUTH_FAILED; Gmail 401 maps to HTTP 403 + GMAIL_TOKEN_EXPIRED
      // so the extension does not confuse an expired Gmail token with an Autofy session expiry.
      await assert.rejects(
        () =>
          sendGmailEmail(
            {
              userId: '507f1f77bcf86cd799439011',
              recipientEmail: 'hr@acme.com',
              subject: 'Test',
              body: 'Hello',
              gmailAccessToken: 'ya29.fake_valid_length_access_token_12345',
              attachResume: false,
            },
            {
              fetchImpl: async () => ({ ok: false, status: 403 }),
            }
          ),
        (err) => err.statusCode === 403 && err.code === 'GMAIL_AUTH_FAILED'
      );

      await assert.rejects(
        () =>
          sendGmailEmail(
            {
              userId: '507f1f77bcf86cd799439011',
              recipientEmail: 'hr@acme.com',
              subject: 'Test',
              body: 'Hello',
              gmailAccessToken: 'ya29.fake_valid_length_access_token_12345',
              attachResume: false,
            },
            {
              fetchImpl: async () => ({ ok: false, status: 401 }),
            }
          ),
        (err) => err.statusCode === 403 && err.code === 'GMAIL_TOKEN_EXPIRED'
      );

      await assert.rejects(
        () =>
          sendGmailEmail(
            {
              userId: '507f1f77bcf86cd799439011',
              recipientEmail: 'hr@acme.com',
              subject: 'Test',
              body: 'Hello',
              gmailAccessToken: 'ya29.fake_valid_length_access_token_12345',
              attachResume: false,
            },
            {
              fetchImpl: async () => ({ ok: false, status: 429 }),
            }
          ),
        (err) => err.statusCode === 429 && err.code === 'GMAIL_RATE_LIMITED'
      );
    })
  );

  it('extracts real contact emails verbatim, ignores noreply/hallucinations, and supports multiple recipients', withConnectedDb(async () => {
    const found = extractContactEmailsFromText(
      'Send CV to careers@acme.com or dev@acme.com. Do not reply to noreply@acme.com. Logo banner@2x.png.'
    );
    assert.deepEqual(found, ['careers@acme.com', 'dev@acme.com']);

    assert.equal(
      generateApplicationEmailSchema.safeParse({
        recipientEmails: ['hr@acme.com', 'lead@acme.com'],
        jobDescription: 'Hiring a Backend Engineer. Reach out directly.',
      }).success,
      true
    );

    const emailRes = await generateApplicationEmail(
      {
        userId: '507f1f77bcf86cd799439011',
        jobDescription: 'Hiring Backend Developer at Acme Corp. Email hr@acme.com with CV.',
      },
      {
        ProfileModel: { findOne: () => ({ lean: async () => ({ personal: { fullName: 'Sam Lee' }, skills: { technical: ['Node.js'] } }) }) },
        ResumeModel: {
          findOne: () => ({
            select() { return this; },
            lean: async () => null,
          }),
        },
        aiRunner: async () => ({
          provider: 'gemini',
          model: 'gemini-3.5-flash-lite',
          subject: 'Application: Backend Developer',
          body: 'Hi Acme team, I built Node.js APIs and would love to be considered.',
          extractedJobTitle: 'Backend Developer',
          extractedCompanyName: 'Acme Corp',
          extractedRecipientEmails: ['hr@acme.com', 'hallucinated@acme.com'],
          evidenceSources: ['profile.skills'],
          warnings: [],
        }),
      }
    );

    assert.deepEqual(emailRes.extracted.recipientEmails, ['hr@acme.com']);
    assert.deepEqual(emailRes.resolvedRecipients, ['hr@acme.com']);
    assert.equal(emailRes.extracted.companyName, 'Acme Corp');
    assert.equal(emailRes.extracted.jobTitle, 'Backend Developer');
  }));

  it('protects Auto Email endpoints with 401 authentication', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const genRes = await fetch(`${base}/api/application-emails/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobDescription: 'Node.js role at Acme Corp.' }),
      });
      assert.equal(genRes.status, 401);

      const sendRes = await fetch(`${base}/api/application-emails/gmail-send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(sendRes.status, 401);

      const statusRes = await fetch(`${base}/api/application-emails/gmail-status`);
      assert.equal(statusRes.status, 401);

      const connectRes = await fetch(`${base}/api/application-emails/gmail-connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(connectRes.status, 401);

      const disconnectRes = await fetch(`${base}/api/application-emails/gmail-disconnect`, {
        method: 'DELETE',
      });
      assert.equal(disconnectRes.status, 401);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it(
    'encrypts one-time Gmail refresh tokens with AES-256-GCM, auto-refreshes expired tokens, and retries once on Gmail 401',
    withConnectedDb(async () => {
      const testConfig = {
        googleClientId: 'cid.apps.googleusercontent.com',
        googleClientSecret: 'super_secret_client_value',
        googleAllowedRedirectUris: ['https://dffcbapgnplmdaalbgegmljbjhcdehnf.chromiumapp.org/google'],
        accessTokenSecret: 'test_access_token_secret_at_least_32_characters_long',
      };

      const encrypted = encryptGmailSecret('1//0g_real_refresh_token', testConfig);
      assert.doesNotMatch(encrypted, /real_refresh_token/);
      assert.equal(decryptGmailSecret(encrypted, testConfig), '1//0g_real_refresh_token');
      assert.equal(decryptGmailSecret(`${encrypted}tampered`, testConfig), '');

      assert.equal(
        connectGmailSchema.safeParse({
          code: '4/0Acv_code_123456',
          codeVerifier: 'v'.repeat(43),
          redirectUri: testConfig.googleAllowedRedirectUris[0],
        }).success,
        true
      );

      let storedDoc = null;
      const ConnectionModel = {
        findOne: () => ({
          select() { return this; },
          lean: async () => storedDoc,
        }),
        findOneAndUpdate: (_q, update) => ({
          lean: async () => {
            storedDoc = { ...storedDoc, ...update.$set };
            return storedDoc;
          },
        }),
        updateOne: async (_q, update) => {
          storedDoc = { ...storedDoc, ...update.$set };
        },
      };

      const status = await connectGmailAccount(
        {
          userId: '507f1f77bcf86cd799439011',
          code: '4/0Acv_code_123456',
          codeVerifier: 'v'.repeat(43),
          redirectUri: testConfig.googleAllowedRedirectUris[0],
        },
        {
          config: testConfig,
          ConnectionModel,
          oauthClient: {
            getToken: async () => ({
              tokens: {
                scope: GMAIL_SEND_SCOPE,
                refresh_token: '1//0g_refresh_abc',
                access_token: 'ya29.access_1',
                expiry_date: Date.now() + 3600_000,
              },
            }),
          },
        }
      );

      assert.equal(status.connected, true);
      assert.equal('encryptedRefreshToken' in status, false);
      assert.equal('refreshToken' in status, false);

      // Valid cached token returned without calling refreshAccessToken.
      let refreshCount = 0;
      const cached = await getValidServerGmailAccessToken(
        { userId: '507f1f77bcf86cd799439011' },
        {
          config: testConfig,
          ConnectionModel,
          oauthClient: {
            setCredentials() {},
            refreshAccessToken: async () => {
              refreshCount += 1;
              return { credentials: { access_token: 'ya29.access_2', expiry_date: Date.now() + 3600_000 } };
            },
          },
        }
      );
      assert.equal(cached, 'ya29.access_1');
      assert.equal(refreshCount, 0);

      // Server-managed send retries once after forceRefresh when Gmail responds 401.
      let gmailCalls = 0;
      const sent = await sendGmailEmail(
        {
          userId: '507f1f77bcf86cd799439011',
          recipientEmail: 'recipient@example.com',
          subject: 'Hello',
          body: 'Test body',
          attachResume: false,
          idempotencyKey: 'idem_server_conn_1',
        },
        {
          resolveServerToken: async ({ forceRefresh }) => {
            if (forceRefresh) return 'ya29.refreshed_token_val';
            return 'ya29.expired_token_val';
          },
          fetchImpl: async (_url, init) => {
            gmailCalls += 1;
            if (gmailCalls === 1) {
              assert.equal(init.headers.Authorization, 'Bearer ya29.expired_token_val');
              return { ok: false, status: 401 };
            }
            assert.equal(init.headers.Authorization, 'Bearer ya29.refreshed_token_val');
            return { ok: true, status: 200, json: async () => ({ id: 'msg_srv_1', threadId: 'thr_srv_1' }) };
          },
        }
      );
      assert.equal(gmailCalls, 2);
      assert.equal(sent.sent, true);
      assert.equal(sent.messageId, 'msg_srv_1');

      // Revoked refresh token marks revokedAt and throws GMAIL_RECONNECT_REQUIRED.
      await assert.rejects(
        () =>
          getValidServerGmailAccessToken(
            { userId: '507f1f77bcf86cd799439011', forceRefresh: true },
            {
              config: testConfig,
              ConnectionModel,
              oauthClient: {
                setCredentials() {},
                refreshAccessToken: async () => {
                  const e = new Error('invalid_grant');
                  e.response = { data: { error: 'invalid_grant' } };
                  throw e;
                },
              },
            }
          ),
        (err) => err.statusCode === 403 && err.code === 'GMAIL_RECONNECT_REQUIRED'
      );
      assert.ok(storedDoc.revokedAt instanceof Date);
    })
  );

  it(
    'aligns real JD requirements with ranked resume/profile evidence, passes rawText, avoids Java/JavaScript collision, and flags unverified metrics',
    withConnectedDb(async () => {
      const jd = [
        'Role: Backend Developer',
        'Company: Zenith Labs',
        'Location: Bengaluru',
        'Responsibilities:',
        '- Design and scale Node.js REST APIs with MongoDB.',
        '- Optimize database queries and webhook reliability.',
        'Required:',
        '- Node.js, MongoDB, Java, Docker',
      ].join('\n');

      const snapshot = {
        fullName: 'Aarav Patel',
        skills: ['JavaScript', 'Node.js', 'MongoDB', 'React'],
        experience: [
          {
            jobTitle: 'UI Intern',
            company: 'Pixel Studio',
            responsibilities: ['Styled marketing pages with CSS and Figma'],
          },
          {
            jobTitle: 'Backend Intern',
            company: 'FinStack',
            responsibilities: ['Built Node.js REST APIs backed by MongoDB and handled webhooks'],
          },
        ],
        projects: [
          {
            name: 'Portfolio Site',
            description: 'Static landing page',
            technologies: ['HTML', 'CSS'],
          },
          {
            name: 'OrderFlow API',
            description: 'REST API for order queues using Node.js and MongoDB',
            technologies: ['Node.js', 'MongoDB'],
          },
        ],
        resumeExperience: [],
        resumeProjects: [],
        education: [{ institution: 'IIT Indore', degree: 'B.Tech', field: 'CS' }],
        achievements: ['Winner, Smart India Hackathon 2025'],
        hasEvidence: true,
        allowedMetrics: new Set(['40%']),
      };

      const aligned = buildJobToCandidateAlignment({
        jobDescription: jd,
        snapshot,
        resumeRawText: 'OrderFlow API reduced latency by 40% using Node.js and MongoDB.',
      });

      assert.equal(aligned.jdContext.jobTitle, 'Backend Developer');
      assert.equal(aligned.jdContext.companyName, 'Zenith Labs');
      assert.equal(aligned.jdContext.hasSubstantialJd, true);
      assert.ok(aligned.matchedEvidence.matchedSkills.includes('Node.js'));
      assert.ok(aligned.matchedEvidence.matchedSkills.includes('MongoDB'));
      // "Java" must NOT match "JavaScript"
      assert.ok(aligned.matchedEvidence.missingSkills.includes('Java'));
      assert.ok(aligned.matchedEvidence.missingSkills.includes('Docker'));
      // Matching Backend Intern & OrderFlow API must rank #1
      assert.equal(aligned.matchedEvidence.relevantExperience[0].company, 'FinStack');
      assert.equal(aligned.matchedEvidence.relevantProjects[0].name, 'OrderFlow API');

      let capturedArgs = null;
      const genRes = await generateApplicationEmail(
        {
          userId: '507f1f77bcf86cd799439011',
          jobDescription: jd,
          notes: 'Available to join in June.',
        },
        {
          ProfileModel: {
            findOne: () => ({
              lean: async () => ({
                personal: { fullName: 'Aarav Patel', email: 'aarav@example.com' },
                skills: { technical: ['JavaScript', 'Node.js', 'MongoDB'] },
                experience: snapshot.experience,
                projects: snapshot.projects,
                education: snapshot.education,
                achievements: snapshot.achievements,
              }),
            }),
          },
          ResumeModel: {
            findOne: () => ({
              select() { return this; },
              lean: async () => ({
                storedFileKey: 'gridfs:u/cv.pdf',
                originalFileName: 'Aarav_Patel_Resume.pdf',
                mimeType: RESUME_MIME_TYPES.PDF,
                rawText: 'Built OrderFlow API reducing latency by 40% with Node.js and MongoDB.',
                parsedData: {},
              }),
            }),
          },
          aiRunner: async (args) => {
            capturedArgs = args;
            return {
              provider: 'gemini',
              model: 'gemini-3.5-flash-lite',
              subject: 'Application for Backend Developer — Aarav Patel',
              body: 'Hi Zenith Labs team, I built OrderFlow API with Node.js and MongoDB cutting latency by 40% and improving throughput by 99%.',
              extractedJobTitle: '',
              extractedCompanyName: '',
              extractedRecipientEmails: [],
              evidenceSources: ['profile.projects', 'resume.rawText'],
              warnings: [],
            };
          },
        }
      );

      assert.equal(capturedArgs.jdContext.jobTitle, 'Backend Developer');
      assert.equal(capturedArgs.jdContext.companyName, 'Zenith Labs');
      assert.match(capturedArgs.resumeRawText, /OrderFlow API/);
      assert.equal(capturedArgs.notes, 'Available to join in June.');
      // Falls back to deterministic JD hints when AI omits them
      assert.equal(genRes.extracted.jobTitle, 'Backend Developer');
      assert.equal(genRes.extracted.companyName, 'Zenith Labs');
      // 40% is verified (no warning), 99% is unverified (flagged!)
      assert.equal(genRes.warnings.some((w) => w.includes('40%')), false);
      assert.equal(genRes.warnings.some((w) => w.includes('99%')), true);
    })
  );

  it(
    'works when Resume.parsedData is empty but rawText contains real resume details',
    withConnectedDb(async () => {
      const res = await generateApplicationEmail(
        {
          userId: '507f1f77bcf86cd799439011',
          jobDescription: 'Hiring Frontend Developer.',
        },
        {
          ProfileModel: { findOne: () => ({ lean: async () => null }) },
          ResumeModel: {
            findOne: () => ({
              select() { return this; },
              lean: async () => ({
                storedFileKey: 'gridfs:u/raw.pdf',
                originalFileName: 'Resume.pdf',
                mimeType: RESUME_MIME_TYPES.PDF,
                rawText: 'React and TypeScript developer with 2 internships building web apps.',
                parsedData: {},
              }),
            }),
          },
          aiRunner: async ({ resumeRawText, jdContext }) => {
            assert.match(resumeRawText, /React and TypeScript/);
            assert.equal(jdContext.hasSubstantialJd, false);
            return {
              provider: 'gemini',
              model: 'gemini-3.5-flash-lite',
              subject: 'Frontend Developer Application',
              body: 'Hi team, I have built web apps using React and TypeScript across two internships. Resume attached.',
              evidenceSources: ['resume.rawText'],
              warnings: [],
            };
          },
        }
      );

      assert.equal(res.resume.available, true);
      assert.match(res.body, /React and TypeScript/);
    })
  );
});

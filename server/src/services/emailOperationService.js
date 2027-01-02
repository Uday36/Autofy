import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  EMAIL_OPERATION_STATUSES,
  EMAIL_RECIPIENT_STATUSES,
  MAX_EMAIL_OPERATION_RECIPIENTS,
  NORMAL_EMAIL_MODE_MAX_RECIPIENTS,
} from '../../../shared/constants.js';
import { EmailOperation } from '../models/EmailOperation.js';
import { EmailOperationRecipient } from '../models/EmailOperationRecipient.js';
import { EmailSendRecord } from '../models/EmailSendRecord.js';
import { AppError } from '../utils/appError.js';
import {
  generateApplicationEmail,
  sendGmailEmail,
  verifyEmailSendStatus,
} from './applicationEmailService.js';

const LEASE_DURATION_MS = 2 * 60 * 1000;
const DEFAULT_MAX_RATE_LIMIT_RETRIES = 3;
const DEFAULT_BASE_BACKOFF_MS = 1000;
const DEFAULT_MAX_BACKOFF_MS = 15000;
const DEFAULT_JITTER_RATIO = 0.25;

// Tracks active in-process operation runners so duplicate triggers coalesce cleanly.
// Authoritative durability ALWAYS lives in MongoDB (`EmailOperation` + `EmailOperationRecipient`).
const activeOperationRunners = new Map();

const GENERIC_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.in', 'outlook.com',
  'hotmail.com', 'live.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com',
  'aol.com', 'zoho.com', 'mail.com', 'gmx.com', 'yandex.com', 'rediffmail.com',
]);

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

function defaultSleep(ms) {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function deriveCompanyHintFromEmail(email = '') {
  const match = String(email || '').trim().toLowerCase().match(/@([a-z0-9.-]+\.[a-z]{2,24})$/);
  if (!match) return '';
  const domain = match[1].replace(/^mail\.|^jobs\.|^careers\./, '');
  if (!domain || GENERIC_DOMAINS.has(domain)) return '';
  const label = domain.split('.')[0] || '';
  if (label.length < 2) return '';
  return label
    .split(/[-_]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

export function computeOperationBackoffMs({
  attempt = 1,
  retryAfterSeconds = 0,
  baseBackoffMs = DEFAULT_BASE_BACKOFF_MS,
  maxBackoffMs = DEFAULT_MAX_BACKOFF_MS,
  jitterRatio = DEFAULT_JITTER_RATIO,
  randomFn = Math.random,
} = {}) {
  const cap = Math.max(0, Number(maxBackoffMs) || 0);
  const base = Math.max(0, Number(baseBackoffMs) || 0);
  const retryAfterMs = Number(retryAfterSeconds) > 0 ? Math.ceil(Number(retryAfterSeconds) * 1000) : 0;
  if (retryAfterMs > 0) {
    const jitter = Math.round(Math.min(1000, retryAfterMs * Math.max(0, jitterRatio)) * randomFn());
    return Math.min(cap, retryAfterMs + jitter);
  }
  const exp = Math.min(cap, base * Math.pow(2, Math.max(0, attempt - 1)));
  const jitter = Math.round(exp * Math.max(0, jitterRatio) * randomFn());
  return Math.min(cap, exp + jitter);
}

function classifyProviderErrorSource(err, phase = 'ai') {
  const code = String(err?.code || '');
  const status = Number(err?.statusCode || err?.status || 0);
  if (code === 'GMAIL_RATE_LIMITED') return 'gmail_api';
  if (code === 'GMAIL_AUTH_FAILED' || code === 'GMAIL_TOKEN_EXPIRED' || code === 'GMAIL_RECONNECT_REQUIRED') {
    return 'gmail_auth';
  }
  if (code === 'RESUME_NOT_FOUND' || code === 'RESUME_FILE_MISSING') return 'resume_storage';
  if (status === 429 && phase === 'ai') return 'gemini_api';
  if (status === 429 && phase === 'gmail') return 'gmail_api';
  return phase === 'ai' ? 'gemini_api' : 'gmail_api';
}

function isRetryableGenerationError(err) {
  const status = Number(err?.statusCode || err?.status || 0);
  const code = String(err?.code || '');
  if (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    status === 404 ||
    code === 'INSUFFICIENT_PROFILE_DATA' ||
    code === 'AI_CONTENT_BLOCKED' ||
    code === 'RESUME_NOT_FOUND' ||
    code === 'RESUME_FILE_MISSING'
  ) {
    return false;
  }
  return status === 429 || status === 502 || status === 503 || status === 504 || code === 'AI_OVERLOADED' || code === 'AI_RATE_LIMITED';
}

function isRetryableGmailError(err) {
  const status = Number(err?.statusCode || err?.status || 0);
  const code = String(err?.code || '');
  // Never auto-retry ambiguous delivery errors or permanent auth/attachment errors!
  if (
    code === 'GMAIL_TIMEOUT' ||
    code === 'GMAIL_UNCONFIRMED_SEND' ||
    code === 'GMAIL_AUTH_FAILED' ||
    code === 'GMAIL_TOKEN_EXPIRED' ||
    code === 'GMAIL_RECONNECT_REQUIRED' ||
    code === 'MISSING_GMAIL_SEND_SCOPE' ||
    code === 'RESUME_NOT_FOUND' ||
    code === 'RESUME_FILE_MISSING' ||
    code === 'DUPLICATE_SEND_IN_PROGRESS' ||
    status === 400 ||
    status === 401 ||
    status === 403 ||
    status === 404
  ) {
    return false;
  }
  return status === 429 || code === 'GMAIL_RATE_LIMITED';
}

function isAmbiguousDeliveryError(err) {
  const status = Number(err?.statusCode || err?.status || 0);
  const code = String(err?.code || '');
  return (
    code === 'GMAIL_TIMEOUT' ||
    code === 'GMAIL_UNCONFIRMED_SEND' ||
    code === 'NETWORK_ERROR' ||
    status === 504
  );
}

export function buildRecipientIdempotencyKey(operationId, email) {
  const digest = crypto
    .createHash('sha256')
    .update(`${String(operationId)}:${String(email).trim().toLowerCase()}`)
    .digest('hex')
    .slice(0, 24);
  return `opmail_${digest}`;
}

export function computeOperationCounts(recipients = []) {
  const counts = {
    total: 0,
    generated: 0,
    sent: 0,
    pending: 0,
    generating: 0,
    ready: 0,
    sending: 0,
    aiFailed: 0,
    gmailFailed: 0,
    uncertain: 0,
  };
  for (const r of Array.isArray(recipients) ? recipients : []) {
    if (!r) continue;
    counts.total += 1;
    if (r.generationStatus === 'completed' || (r.subject && r.body)) {
      counts.generated += 1;
    }
    switch (r.status) {
      case EMAIL_RECIPIENT_STATUSES.PENDING:
        counts.pending += 1;
        break;
      case EMAIL_RECIPIENT_STATUSES.GENERATING:
        counts.generating += 1;
        break;
      case EMAIL_RECIPIENT_STATUSES.READY:
        counts.ready += 1;
        break;
      case EMAIL_RECIPIENT_STATUSES.SENDING:
        counts.sending += 1;
        break;
      case EMAIL_RECIPIENT_STATUSES.SENT:
        counts.sent += 1;
        break;
      case EMAIL_RECIPIENT_STATUSES.AI_FAILED:
        counts.aiFailed += 1;
        break;
      case EMAIL_RECIPIENT_STATUSES.GMAIL_FAILED:
        counts.gmailFailed += 1;
        break;
      case EMAIL_RECIPIENT_STATUSES.UNCERTAIN:
        counts.uncertain += 1;
        break;
      default:
        counts.pending += 1;
        break;
    }
  }
  return counts;
}

function resolveOperationStatus(counts, { isRunning = false, waitingRateLimit = false } = {}) {
  if (waitingRateLimit) return EMAIL_OPERATION_STATUSES.WAITING_RATE_LIMIT;
  if (isRunning || counts.generating > 0 || counts.sending > 0) {
    return EMAIL_OPERATION_STATUSES.RUNNING;
  }
  if (counts.total > 0 && counts.sent === counts.total) {
    return EMAIL_OPERATION_STATUSES.COMPLETED;
  }
  if (counts.pending > 0 || counts.ready > 0) {
    return counts.sent > 0 || counts.aiFailed > 0 || counts.gmailFailed > 0 || counts.uncertain > 0
      ? EMAIL_OPERATION_STATUSES.PAUSED
      : EMAIL_OPERATION_STATUSES.PENDING;
  }
  if (counts.aiFailed > 0 || counts.gmailFailed > 0 || counts.uncertain > 0) {
    return EMAIL_OPERATION_STATUSES.COMPLETED_WITH_ERRORS;
  }
  return EMAIL_OPERATION_STATUSES.PENDING;
}

function sanitizePublicRecipient(doc) {
  return {
    id: doc.recipientEmail,
    recipientEmail: doc.recipientEmail,
    recipientName: doc.recipientName || '',
    companyHint: doc.companyHint || '',
    status: doc.status,
    generationStatus: doc.generationStatus || 'pending',
    sendStatus: doc.sendStatus || 'pending',
    subject: doc.subject || '',
    body: doc.body || '',
    warnings: Array.isArray(doc.warnings) ? doc.warnings : [],
    messageId: doc.messageId || null,
    threadId: doc.threadId || null,
    attachedResume: Boolean(doc.attachedResume),
    fileName: doc.fileName || null,
    idempotencyKey: doc.idempotencyKey,
    attemptCount: doc.attemptCount || 0,
    generateAttempts: doc.generateAttempts || 0,
    sendAttempts: doc.sendAttempts || 0,
    lastError: doc.lastError || '',
    lastErrorCode: doc.lastErrorCode || '',
    lastErrorSource: doc.lastErrorSource || '',
    lastAttemptAt: doc.lastAttemptAt ? new Date(doc.lastAttemptAt).toISOString() : null,
    nextRetryAt: doc.nextRetryAt ? new Date(doc.nextRetryAt).toISOString() : null,
    deliveryVerificationState: doc.deliveryVerificationState || 'not_needed',
    deliveryVerificationNote: doc.deliveryVerificationNote || '',
    sentAt: doc.sentAt ? new Date(doc.sentAt).toISOString() : null,
  };
}

function sanitizePublicOperation(op, recipients = null) {
  const counts = recipients ? computeOperationCounts(recipients) : op.counts || {};
  return {
    operationId: op.operationId,
    mode: op.mode,
    status: op.status,
    jobTitle: op.jobTitle || '',
    companyName: op.companyName || '',
    attachResume: Boolean(op.attachResume),
    totalCount: op.totalCount || counts.total || 0,
    counts,
    lastError: op.lastError || '',
    rateLimitPausedUntil: op.rateLimitPausedUntil
      ? new Date(op.rateLimitPausedUntil).toISOString()
      : null,
    createdAt: op.createdAt ? new Date(op.createdAt).toISOString() : null,
    updatedAt: op.updatedAt ? new Date(op.updatedAt).toISOString() : null,
    startedAt: op.startedAt ? new Date(op.startedAt).toISOString() : null,
    completedAt: op.completedAt ? new Date(op.completedAt).toISOString() : null,
    ...(recipients ? { recipients: recipients.map(sanitizePublicRecipient) } : {}),
  };
}

/**
 * Creates a persistent user-scoped email operation (auto-selecting `normal` for
 * 1-2 recipients with zero artificial delay, or `bulk` for 3-200 recipients with
 * controlled concurrency & adaptive spacing).
 */
export async function createEmailOperation(
  {
    userId,
    recipients = [],
    jobTitle = '',
    companyName = '',
    jobDescription = '',
    notes = '',
    attachResume = true,
    operationId = '',
  },
  {
    OperationModel = EmailOperation,
    RecipientModel = EmailOperationRecipient,
  } = {}
) {
  assertDatabaseConnected();

  const seen = new Set();
  const normalizedRecipients = [];
  for (const raw of Array.isArray(recipients) ? recipients : []) {
    const email = String(raw?.email || raw || '').trim().toLowerCase();
    const name = String(raw?.name || '').trim().slice(0, 160);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;
    if (seen.has(email)) continue;
    seen.add(email);
    normalizedRecipients.push({
      email,
      name,
      companyHint: companyName || deriveCompanyHintFromEmail(email),
    });
  }

  if (normalizedRecipients.length === 0) {
    throw new AppError(400, 'Provide at least one valid recipient email address.', {
      code: 'NO_VALID_RECIPIENTS',
    });
  }
  if (normalizedRecipients.length > MAX_EMAIL_OPERATION_RECIPIENTS) {
    throw new AppError(
      400,
      `Maximum ${MAX_EMAIL_OPERATION_RECIPIENTS} unique recipients per operation. Found ${normalizedRecipients.length}.`,
      { code: 'RECIPIENT_LIMIT_EXCEEDED' }
    );
  }

  const cleanOpId =
    operationId && /^[A-Za-z0-9_-]{8,120}$/.test(operationId)
      ? operationId
      : `eop_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;

  // Idempotent return if same operationId already exists for this user.
  const existing = await OperationModel.findOne({ userId, operationId: cleanOpId }).lean();
  if (existing) {
    const existingRecipients = await RecipientModel.find({ userId, operationId: cleanOpId }).lean();
    return sanitizePublicOperation(existing, existingRecipients);
  }

  const isNormalMode = normalizedRecipients.length <= NORMAL_EMAIL_MODE_MAX_RECIPIENTS;
  const mode = isNormalMode ? 'normal' : 'bulk';

  const recipientDocs = normalizedRecipients.map((r) => ({
    operationId: cleanOpId,
    userId,
    recipientEmail: r.email,
    recipientName: r.name,
    companyHint: r.companyHint,
    status: EMAIL_RECIPIENT_STATUSES.PENDING,
    generationStatus: 'pending',
    sendStatus: 'pending',
    subject: '',
    body: '',
    warnings: [],
    messageId: null,
    threadId: null,
    attachedResume: false,
    fileName: null,
    idempotencyKey: buildRecipientIdempotencyKey(cleanOpId, r.email),
    attemptCount: 0,
    generateAttempts: 0,
    sendAttempts: 0,
    lastError: '',
    lastErrorCode: '',
    lastErrorSource: '',
    lastAttemptAt: null,
    nextRetryAt: null,
    deliveryVerificationState: 'not_needed',
    deliveryVerificationNote: '',
    sentAt: null,
    leaseExpiresAt: null,
  }));

  const initialCounts = computeOperationCounts(recipientDocs);
  const opDoc = await OperationModel.create({
    operationId: cleanOpId,
    userId,
    mode,
    status: EMAIL_OPERATION_STATUSES.PENDING,
    jobTitle: String(jobTitle || '').trim(),
    companyName: String(companyName || '').trim(),
    jobDescription: String(jobDescription || '').trim(),
    notes: String(notes || '').trim(),
    attachResume: Boolean(attachResume),
    totalCount: recipientDocs.length,
    // Normal 1-2 recipients: zero artificial delay! Bulk 3-200: controlled concurrency & spacing.
    aiConcurrency: isNormalMode ? 2 : 2,
    aiSpacingMs: isNormalMode ? 0 : 350,
    gmailConcurrency: 1,
    gmailSpacingMs: isNormalMode ? 0 : 250,
    counts: initialCounts,
  });

  await RecipientModel.insertMany(recipientDocs);
  return sanitizePublicOperation(opDoc.toObject ? opDoc.toObject() : opDoc, recipientDocs);
}

export async function listEmailOperations(
  { userId, limit = 10 },
  { OperationModel = EmailOperation } = {}
) {
  assertDatabaseConnected();
  const docs = await OperationModel.find({ userId })
    .sort({ createdAt: -1 })
    .limit(Math.min(50, Math.max(1, Number(limit) || 10)))
    .lean();
  return docs.map((d) => sanitizePublicOperation(d));
}

export async function getEmailOperationDetail(
  { userId, operationId },
  {
    OperationModel = EmailOperation,
    RecipientModel = EmailOperationRecipient,
  } = {}
) {
  assertDatabaseConnected();
  const op = await OperationModel.findOne({ userId, operationId }).lean();
  if (!op) {
    throw new AppError(404, 'Email operation not found.', { code: 'OPERATION_NOT_FOUND' });
  }
  const recipients = await RecipientModel.find({ userId, operationId }).sort({ createdAt: 1 }).lean();
  return sanitizePublicOperation(op, recipients);
}

async function syncOperationCounts(userId, operationId, { OperationModel, RecipientModel, isRunning = false, waitingRateLimit = false, lastError = undefined, rateLimitPausedUntil = undefined } = {}) {
  const recipients = await RecipientModel.find({ userId, operationId }).lean();
  const counts = computeOperationCounts(recipients);
  const status = resolveOperationStatus(counts, { isRunning, waitingRateLimit });
  const setPatch = {
    counts,
    status,
    ...(lastError !== undefined ? { lastError: String(lastError || '').slice(0, 500) } : {}),
    ...(rateLimitPausedUntil !== undefined ? { rateLimitPausedUntil } : {}),
  };
  if (status === EMAIL_OPERATION_STATUSES.COMPLETED || status === EMAIL_OPERATION_STATUSES.COMPLETED_WITH_ERRORS) {
    setPatch.completedAt = new Date();
  }
  await OperationModel.updateOne({ userId, operationId }, { $set: setPatch });
  return { counts, status, recipients };
}

/**
 * Recovers interrupted recipient leases after a backend process restart:
 * - Expired `generating` leases return safely to `pending` so generation resumes.
 * - Expired `sending` leases become `uncertain` (`Sending Confirmation Unknown`)
 *   so uncertain deliveries are NEVER blindly resent.
 */
export async function recoverInterruptedEmailOperations(
  {
    userId = null,
    nowMs = Date.now(),
    OperationModel = EmailOperation,
    RecipientModel = EmailOperationRecipient,
  } = {}
) {
  assertDatabaseConnected();
  const now = new Date(nowMs);
  const scope = userId ? { userId } : {};

  const genRecovered = await RecipientModel.updateMany(
    {
      ...scope,
      status: EMAIL_RECIPIENT_STATUSES.GENERATING,
      $or: [{ leaseExpiresAt: null }, { leaseExpiresAt: { $lte: now } }],
    },
    {
      $set: {
        status: EMAIL_RECIPIENT_STATUSES.PENDING,
        generationStatus: 'pending',
        leaseExpiresAt: null,
        lastError: 'Generation interrupted by server restart — queued to resume.',
      },
    }
  );

  const sendRecovered = await RecipientModel.updateMany(
    {
      ...scope,
      status: EMAIL_RECIPIENT_STATUSES.SENDING,
      $or: [{ leaseExpiresAt: null }, { leaseExpiresAt: { $lte: now } }],
    },
    {
      $set: {
        status: EMAIL_RECIPIENT_STATUSES.UNCERTAIN,
        sendStatus: 'uncertain',
        leaseExpiresAt: null,
        deliveryVerificationState: 'unverifiable',
        deliveryVerificationNote: 'Send interrupted by server restart. Verify delivery before retrying.',
        lastError: 'Delivery interrupted by server restart. Verify delivery status before retrying.',
        lastErrorCode: 'GMAIL_UNCONFIRMED_SEND',
      },
    }
  );

  // Refresh affected operation counts
  const activeOps = await OperationModel.find({
    ...scope,
    status: { $in: [EMAIL_OPERATION_STATUSES.RUNNING, EMAIL_OPERATION_STATUSES.WAITING_RATE_LIMIT] },
  }).lean();
  for (const op of activeOps) {
    await syncOperationCounts(op.userId, op.operationId, {
      OperationModel,
      RecipientModel,
      isRunning: false,
      waitingRateLimit: false,
    });
  }

  return {
    recoveredGenerating: genRecovered?.modifiedCount || 0,
    recoveredSendingToUncertain: sendRecovered?.modifiedCount || 0,
  };
}

/**
 * Verifies all `uncertain` recipients in an operation against persisted `EmailSendRecord`.
 * Never fabricates Sent status and honestly documents Gmail send-only scope (`gmail.send`).
 */
export async function verifyOperationUncertainRecipients(
  { userId, operationId },
  {
    OperationModel = EmailOperation,
    RecipientModel = EmailOperationRecipient,
    SendRecordModel = EmailSendRecord,
    verifyFn = verifyEmailSendStatus,
  } = {}
) {
  assertDatabaseConnected();
  const op = await OperationModel.findOne({ userId, operationId }).lean();
  if (!op) {
    throw new AppError(404, 'Email operation not found.', { code: 'OPERATION_NOT_FOUND' });
  }

  const uncertain = await RecipientModel.find({
    userId,
    operationId,
    status: EMAIL_RECIPIENT_STATUSES.UNCERTAIN,
  }).lean();

  if (uncertain.length === 0) {
    const detail = await getEmailOperationDetail({ userId, operationId }, { OperationModel, RecipientModel });
    return {
      operation: detail,
      verifiedSentCount: 0,
      confirmedAbsentCount: 0,
      stillUnknownCount: 0,
      gmailReadScopeAvailable: false,
      note: 'No uncertain recipients to verify.',
    };
  }

  const keys = uncertain.map((r) => r.idempotencyKey);
  const vRes = await verifyFn({ userId, idempotencyKeys: keys }, { SendRecordModel });
  const statuses = vRes?.statuses || {};

  let verifiedSentCount = 0;
  let confirmedAbsentCount = 0;
  let stillUnknownCount = 0;

  for (const r of uncertain) {
    const entry = statuses[r.idempotencyKey];
    if (entry?.status === 'sent' && entry.messageId) {
      verifiedSentCount += 1;
      await RecipientModel.updateOne(
        { userId, operationId, recipientEmail: r.recipientEmail },
        {
          $set: {
            status: EMAIL_RECIPIENT_STATUSES.SENT,
            sendStatus: 'sent',
            messageId: entry.messageId,
            threadId: entry.threadId || null,
            attachedResume: Boolean(entry.attachedResume),
            fileName: entry.fileName || null,
            sentAt: entry.sentAt ? new Date(entry.sentAt) : new Date(),
            lastError: '',
            lastErrorCode: '',
            lastErrorSource: '',
            deliveryVerificationState: 'confirmed_sent',
            deliveryVerificationNote: 'Confirmed via persisted delivery record.',
            leaseExpiresAt: null,
          },
        }
      );
    } else if (entry?.status === 'not_found') {
      confirmedAbsentCount += 1;
      await RecipientModel.updateOne(
        { userId, operationId, recipientEmail: r.recipientEmail },
        {
          $set: {
            deliveryVerificationState: 'confirmed_absent',
            deliveryVerificationNote:
              'No send record exists in Autofy. Gmail send-only scope cannot inspect the Sent folder directly; confirm before retrying.',
          },
        }
      );
    } else {
      stillUnknownCount += 1;
      await RecipientModel.updateOne(
        { userId, operationId, recipientEmail: r.recipientEmail },
        {
          $set: {
            deliveryVerificationState: 'unverifiable',
            deliveryVerificationNote:
              entry?.status === 'in_flight'
                ? 'Previous send is still marked in-flight. Wait before retrying.'
                : 'Delivery cannot be verified automatically (gmail.send scope). Check your Sent folder before retrying.',
          },
        }
      );
    }
  }

  await syncOperationCounts(userId, operationId, { OperationModel, RecipientModel });
  const detail = await getEmailOperationDetail({ userId, operationId }, { OperationModel, RecipientModel });
  return {
    operation: detail,
    verifiedSentCount,
    confirmedAbsentCount,
    stillUnknownCount,
    gmailReadScopeAvailable: Boolean(vRes?.gmailReadScopeAvailable),
    note: vRes?.note || 'Verified against persisted delivery records.',
  };
}

/**
 * Processes an email operation end-to-end (Phase 1: personalized AI generation,
 * Phase 2: individual Gmail delivery), strictly respecting per-recipient leases,
 * idempotency keys, adaptive spacing, exponential backoff + jitter, and Retry-After.
 *
 * - Normal mode (1-2 recipients): zero artificial spacing.
 * - Bulk mode (3-200 recipients): controlled concurrency & adaptive spacing.
 * - Already `sent` recipients are NEVER regenerated or resent.
 * - Already `ready` / `gmail_failed` recipients reuse saved content (zero extra AI calls!).
 */
export async function processEmailOperation(
  {
    userId,
    operationId,
    aiConcurrency,
    aiSpacingMs,
    gmailConcurrency,
    gmailSpacingMs,
    sendAfterGenerate = true,
    maxRateLimitRetries = DEFAULT_MAX_RATE_LIMIT_RETRIES,
    baseBackoffMs = DEFAULT_BASE_BACKOFF_MS,
    maxBackoffMs = DEFAULT_MAX_BACKOFF_MS,
    jitterRatio = DEFAULT_JITTER_RATIO,
    retryOnlyEligible = false,
    targetEmails = null,
  },
  {
    OperationModel = EmailOperation,
    RecipientModel = EmailOperationRecipient,
    SendRecordModel = EmailSendRecord,
    generateFn = generateApplicationEmail,
    sendFn = sendGmailEmail,
    sleepFn = defaultSleep,
    randomFn = Math.random,
    nowFn = () => Date.now(),
  } = {}
) {
  assertDatabaseConnected();
  const lockKey = `${String(userId)}:${String(operationId)}`;
  if (activeOperationRunners.has(lockKey)) {
    return activeOperationRunners.get(lockKey);
  }

  const runPromise = (async () => {
    const op = await OperationModel.findOne({ userId, operationId }).lean();
    if (!op) {
      throw new AppError(404, 'Email operation not found.', { code: 'OPERATION_NOT_FOUND' });
    }

    const isNormal = op.mode === 'normal' || op.totalCount <= NORMAL_EMAIL_MODE_MAX_RECIPIENTS;
    const effAiConcurrency = Math.max(1, Math.min(5, aiConcurrency ?? op.aiConcurrency ?? 2));
    let effAiSpacingMs = Math.max(0, isNormal ? (aiSpacingMs ?? 0) : (aiSpacingMs ?? op.aiSpacingMs ?? 350));
    const effGmailConcurrency = Math.max(1, Math.min(3, gmailConcurrency ?? op.gmailConcurrency ?? 1));
    let effGmailSpacingMs = Math.max(0, isNormal ? (gmailSpacingMs ?? 0) : (gmailSpacingMs ?? op.gmailSpacingMs ?? 250));

    await OperationModel.updateOne(
      { userId, operationId },
      {
        $set: {
          status: EMAIL_OPERATION_STATUSES.RUNNING,
          startedAt: op.startedAt || new Date(nowFn()),
          lastError: '',
          rateLimitPausedUntil: null,
        },
      }
    );

    const allowedEmailSet =
      Array.isArray(targetEmails) && targetEmails.length > 0
        ? new Set(targetEmails.map((e) => String(e || '').trim().toLowerCase()))
        : null;

    const allRecipients = await RecipientModel.find({ userId, operationId }).sort({ createdAt: 1 }).lean();

    // Filter eligible recipients for generation (pending, OR ai_failed on retry).
    // NEVER regenerate sent, ready, gmail_failed, sending, or uncertain recipients!
    const genQueue = allRecipients.filter((r) => {
      if (allowedEmailSet && !allowedEmailSet.has(r.recipientEmail)) return false;
      if (r.status === EMAIL_RECIPIENT_STATUSES.SENT) return false;
      if (r.status === EMAIL_RECIPIENT_STATUSES.UNCERTAIN) return false;
      if (r.subject && r.body && r.generationStatus === 'completed') return false;
      if (retryOnlyEligible) return r.status === EMAIL_RECIPIENT_STATUSES.AI_FAILED;
      return r.status === EMAIL_RECIPIENT_STATUSES.PENDING;
    });

    // Helper: acquire atomic lease per recipient so concurrent runs never double-process.
    const tryAcquireLease = async (recipientEmail, expectedStatuses, setPatch) => {
      const now = nowFn();
      const updated = await RecipientModel.findOneAndUpdate(
        {
          userId,
          operationId,
          recipientEmail,
          status: { $in: expectedStatuses },
          $or: [{ leaseExpiresAt: null }, { leaseExpiresAt: { $lte: new Date(now) } }],
        },
        {
          $set: {
            ...setPatch,
            lastAttemptAt: new Date(now),
            leaseExpiresAt: new Date(now + LEASE_DURATION_MS),
          },
        },
        { new: true }
      );
      return updated ? (updated.toObject ? updated.toObject() : updated) : null;
    };

    // --- PHASE 1: CONTROLLED AI GENERATION ---
    let lastAiLaunchMs = 0;
    let genIdx = 0;
    const runAiWorker = async () => {
      while (genIdx < genQueue.length) {
        const current = genQueue[genIdx];
        genIdx += 1;

        if (effAiSpacingMs > 0 && genIdx > 1) {
          const wait = effAiSpacingMs - (nowFn() - lastAiLaunchMs);
          if (wait > 0) await sleepFn(wait);
        }
        lastAiLaunchMs = nowFn();

        const leased = await tryAcquireLease(
          current.recipientEmail,
          [EMAIL_RECIPIENT_STATUSES.PENDING, EMAIL_RECIPIENT_STATUSES.AI_FAILED],
          {
            status: EMAIL_RECIPIENT_STATUSES.GENERATING,
            generationStatus: 'generating',
            lastError: '',
            lastErrorCode: '',
            lastErrorSource: '',
            nextRetryAt: null,
          }
        );
        if (!leased) continue;

        let generated = null;
        let lastErr = null;
        let genAttemptsUsed = 0;
        const personalizedNotes = [
          op.notes || '',
          current.recipientName ? `Recipient name: ${current.recipientName}.` : '',
        ]
          .filter(Boolean)
          .join(' ')
          .trim();

        for (let attempt = 0; attempt <= maxRateLimitRetries; attempt += 1) {
          genAttemptsUsed = attempt + 1;
          try {
            generated = await generateFn({
              userId,
              recipientEmail: current.recipientEmail,
              recipientEmails: [current.recipientEmail],
              jobTitle: op.jobTitle || '',
              companyName: op.companyName || current.companyHint || '',
              jobDescription: op.jobDescription,
              notes: personalizedNotes,
            });
            lastErr = null;
            break;
          } catch (err) {
            lastErr = err;
            if (attempt < maxRateLimitRetries && isRetryableGenerationError(err)) {
              const backoffMs = computeOperationBackoffMs({
                attempt: attempt + 1,
                retryAfterSeconds: err?.retryAfterSeconds || 0,
                baseBackoffMs,
                maxBackoffMs,
                jitterRatio,
                randomFn,
              });
              // Adaptive spacing: slow down subsequent AI launches slightly after a 429.
              if (Number(err?.statusCode || err?.status) === 429 && !isNormal) {
                effAiSpacingMs = Math.min(5000, Math.max(effAiSpacingMs * 1.5, 500));
              }
              await RecipientModel.updateOne(
                { userId, operationId, recipientEmail: current.recipientEmail },
                {
                  $set: {
                    nextRetryAt: new Date(nowFn() + backoffMs),
                    lastError: err?.message || 'Temporary AI rate limit — retrying automatically.',
                    lastErrorCode: String(err?.code || 'AI_RATE_LIMITED'),
                    lastErrorSource: classifyProviderErrorSource(err, 'ai'),
                  },
                }
              );
              await sleepFn(backoffMs);
              continue;
            }
            break;
          }
        }

        if (generated?.subject && generated?.body) {
          await RecipientModel.updateOne(
            { userId, operationId, recipientEmail: current.recipientEmail },
            {
              $set: {
                status: EMAIL_RECIPIENT_STATUSES.READY,
                generationStatus: 'completed',
                subject: String(generated.subject).slice(0, 200),
                body: String(generated.body).slice(0, 12000),
                warnings: Array.isArray(generated.warnings) ? generated.warnings.slice(0, 4) : [],
                lastError: '',
                lastErrorCode: '',
                lastErrorSource: '',
                nextRetryAt: null,
                leaseExpiresAt: null,
              },
              $inc: {
                attemptCount: genAttemptsUsed,
                generateAttempts: genAttemptsUsed,
              },
            }
          );
        } else {
          await RecipientModel.updateOne(
            { userId, operationId, recipientEmail: current.recipientEmail },
            {
              $set: {
                status: EMAIL_RECIPIENT_STATUSES.AI_FAILED,
                generationStatus: 'failed',
                lastError: String(lastErr?.message || 'AI email generation failed.').slice(0, 500),
                lastErrorCode: String(lastErr?.code || 'AI_GENERATION_FAILED'),
                lastErrorSource: classifyProviderErrorSource(lastErr, 'ai'),
                nextRetryAt: null,
                leaseExpiresAt: null,
              },
              $inc: {
                attemptCount: genAttemptsUsed,
                generateAttempts: genAttemptsUsed,
              },
            }
          );
        }
      }
    };

    if (genQueue.length > 0) {
      const workers = Math.max(1, Math.min(effAiConcurrency, genQueue.length));
      await Promise.all(Array.from({ length: workers }, () => runAiWorker()));
    }

    // --- PHASE 2: CONTROLLED GMAIL DELIVERY ---
    let authHaltedError = '';
    if (sendAfterGenerate) {
      const refreshedRecipients = await RecipientModel.find({ userId, operationId })
        .sort({ createdAt: 1 })
        .lean();

      const sendQueue = refreshedRecipients.filter((r) => {
        if (allowedEmailSet && !allowedEmailSet.has(r.recipientEmail)) return false;
        if (r.status === EMAIL_RECIPIENT_STATUSES.SENT) return false;
        if (r.status === EMAIL_RECIPIENT_STATUSES.UNCERTAIN) return false;
        if (!r.subject || !r.body) return false;
        if (retryOnlyEligible) {
          return (
            r.status === EMAIL_RECIPIENT_STATUSES.READY ||
            r.status === EMAIL_RECIPIENT_STATUSES.GMAIL_FAILED
          );
        }
        return (
          r.status === EMAIL_RECIPIENT_STATUSES.READY ||
          r.status === EMAIL_RECIPIENT_STATUSES.GMAIL_FAILED
        );
      });

      let lastGmailLaunchMs = 0;
      let sendIdx = 0;
      const runGmailWorker = async () => {
        while (sendIdx < sendQueue.length && !authHaltedError) {
          const current = sendQueue[sendIdx];
          sendIdx += 1;

          if (effGmailSpacingMs > 0 && sendIdx > 1) {
            const wait = effGmailSpacingMs - (nowFn() - lastGmailLaunchMs);
            if (wait > 0) await sleepFn(wait);
          }
          lastGmailLaunchMs = nowFn();

          const leased = await tryAcquireLease(
            current.recipientEmail,
            [EMAIL_RECIPIENT_STATUSES.READY, EMAIL_RECIPIENT_STATUSES.GMAIL_FAILED],
            {
              status: EMAIL_RECIPIENT_STATUSES.SENDING,
              sendStatus: 'sending',
              lastError: '',
              lastErrorCode: '',
              lastErrorSource: '',
              nextRetryAt: null,
            }
          );
          if (!leased) continue;

          let sendRes = null;
          let lastErr = null;
          let sendAttemptsUsed = 0;

          for (let attempt = 0; attempt <= maxRateLimitRetries; attempt += 1) {
            sendAttemptsUsed = attempt + 1;
            try {
              sendRes = await sendFn({
                userId,
                recipientEmail: current.recipientEmail,
                subject: current.subject,
                body: current.body,
                attachResume: Boolean(op.attachResume),
                idempotencyKey: current.idempotencyKey,
              });
              lastErr = null;
              break;
            } catch (err) {
              lastErr = err;
              if (attempt < maxRateLimitRetries && isRetryableGmailError(err)) {
                const backoffMs = computeOperationBackoffMs({
                  attempt: attempt + 1,
                  retryAfterSeconds: err?.retryAfterSeconds || 0,
                  baseBackoffMs,
                  maxBackoffMs,
                  jitterRatio,
                  randomFn,
                });
                if (Number(err?.statusCode || err?.status) === 429 && !isNormal) {
                  effGmailSpacingMs = Math.min(5000, Math.max(effGmailSpacingMs * 1.5, 400));
                }
                await RecipientModel.updateOne(
                  { userId, operationId, recipientEmail: current.recipientEmail },
                  {
                    $set: {
                      nextRetryAt: new Date(nowFn() + backoffMs),
                      lastError: err?.message || 'Temporary Gmail rate limit — retrying automatically.',
                      lastErrorCode: String(err?.code || 'GMAIL_RATE_LIMITED'),
                      lastErrorSource: 'gmail_api',
                    },
                  }
                );
                await sleepFn(backoffMs);
                continue;
              }
              break;
            }
          }

          if (sendRes?.sent && sendRes?.messageId) {
            await RecipientModel.updateOne(
              { userId, operationId, recipientEmail: current.recipientEmail },
              {
                $set: {
                  status: EMAIL_RECIPIENT_STATUSES.SENT,
                  sendStatus: 'sent',
                  messageId: String(sendRes.messageId),
                  threadId: sendRes.threadId || null,
                  attachedResume: Boolean(sendRes.attachedResume),
                  fileName: sendRes.fileName || null,
                  sentAt: sendRes.sentAt ? new Date(sendRes.sentAt) : new Date(nowFn()),
                  lastError: '',
                  lastErrorCode: '',
                  lastErrorSource: '',
                  nextRetryAt: null,
                  deliveryVerificationState: 'confirmed_sent',
                  deliveryVerificationNote: sendRes.duplicatePrevented
                    ? 'Duplicate prevented — already confirmed sent.'
                    : 'Confirmed by Gmail API.',
                  leaseExpiresAt: null,
                },
                $inc: {
                  attemptCount: sendAttemptsUsed,
                  sendAttempts: sendAttemptsUsed,
                },
              }
            );
            continue;
          }

          // Ambiguous delivery (timeout, network drop, missing messageId) -> NEVER blindly retry!
          if (!lastErr || isAmbiguousDeliveryError(lastErr)) {
            await RecipientModel.updateOne(
              { userId, operationId, recipientEmail: current.recipientEmail },
              {
                $set: {
                  status: EMAIL_RECIPIENT_STATUSES.UNCERTAIN,
                  sendStatus: 'uncertain',
                  lastError: String(
                    lastErr?.message ||
                      'Delivery confirmation could not be verified. Check delivery status before retrying.'
                  ).slice(0, 500),
                  lastErrorCode: String(lastErr?.code || 'GMAIL_UNCONFIRMED_SEND'),
                  lastErrorSource: 'gmail_api',
                  deliveryVerificationState: 'unverifiable',
                  deliveryVerificationNote:
                    'Gmail send timed out or returned no message ID. Verify before retrying.',
                  nextRetryAt: null,
                  leaseExpiresAt: null,
                },
                $inc: {
                  attemptCount: sendAttemptsUsed,
                  sendAttempts: sendAttemptsUsed,
                },
              }
            );
            continue;
          }

          await RecipientModel.updateOne(
            { userId, operationId, recipientEmail: current.recipientEmail },
            {
              $set: {
                status: EMAIL_RECIPIENT_STATUSES.GMAIL_FAILED,
                sendStatus: 'failed',
                lastError: String(lastErr?.message || 'Gmail sending failed.').slice(0, 500),
                lastErrorCode: String(lastErr?.code || 'GMAIL_PROVIDER_ERROR'),
                lastErrorSource: classifyProviderErrorSource(lastErr, 'gmail'),
                nextRetryAt: null,
                leaseExpiresAt: null,
              },
              $inc: {
                attemptCount: sendAttemptsUsed,
                sendAttempts: sendAttemptsUsed,
              },
            }
          );

          const code = String(lastErr?.code || '');
          if (
            code === 'GMAIL_AUTH_FAILED' ||
            code === 'GMAIL_TOKEN_EXPIRED' ||
            code === 'GMAIL_RECONNECT_REQUIRED' ||
            code === 'MISSING_GMAIL_SEND_SCOPE'
          ) {
            authHaltedError = lastErr.message || 'Gmail authorization required. Reconnect Gmail to resume.';
            break;
          }
        }
      };

      if (sendQueue.length > 0) {
        const workers = Math.max(1, Math.min(effGmailConcurrency, sendQueue.length));
        await Promise.all(Array.from({ length: workers }, () => runGmailWorker()));
      }
    }

    await syncOperationCounts(userId, operationId, {
      OperationModel,
      RecipientModel,
      isRunning: false,
      waitingRateLimit: false,
      ...(authHaltedError ? { lastError: authHaltedError } : {}),
    });

    return getEmailOperationDetail(
      { userId, operationId },
      { OperationModel, RecipientModel }
    );
  })().finally(() => {
    activeOperationRunners.delete(lockKey);
  });

  activeOperationRunners.set(lockKey, runPromise);
  return runPromise;
}

/**
 * Retries ONLY eligible failed recipients for a user's operation:
 * - `ai_failed` -> regenerates personalized email + sends through Gmail.
 * - `failed` (`gmail_failed`) -> reuses saved generated email + retries Gmail send.
 * - `uncertain` -> verified FIRST via persisted `EmailSendRecord`; NEVER blindly resent!
 * - `sent` -> ALWAYS skipped!
 */
export async function retryFailedOperationRecipients(
  { userId, operationId, recipientEmails = null, includeVerifiedAbsent = true },
  deps = {}
) {
  const {
    OperationModel = EmailOperation,
    RecipientModel = EmailOperationRecipient,
    SendRecordModel = EmailSendRecord,
    verifyFn = verifyEmailSendStatus,
  } = deps;

  assertDatabaseConnected();
  const op = await OperationModel.findOne({ userId, operationId }).lean();
  if (!op) {
    throw new AppError(404, 'Email operation not found.', { code: 'OPERATION_NOT_FOUND' });
  }

  // First check any uncertain recipients safely — promote confirmed `sent` immediately.
  const uncertainBefore = await RecipientModel.countDocuments({
    userId,
    operationId,
    status: EMAIL_RECIPIENT_STATUSES.UNCERTAIN,
  });
  if (uncertainBefore > 0) {
    await verifyOperationUncertainRecipients(
      { userId, operationId },
      { OperationModel, RecipientModel, SendRecordModel, verifyFn }
    );
    if (includeVerifiedAbsent) {
      await RecipientModel.updateMany(
        {
          userId,
          operationId,
          status: EMAIL_RECIPIENT_STATUSES.UNCERTAIN,
          deliveryVerificationState: 'confirmed_absent',
        },
        {
          $set: {
            status: EMAIL_RECIPIENT_STATUSES.GMAIL_FAILED,
            sendStatus: 'failed',
            lastError: 'Verified no prior send record exists — eligible for retry.',
          },
        }
      );
    }
  }

  return processEmailOperation(
    {
      userId,
      operationId,
      retryOnlyEligible: true,
      targetEmails: recipientEmails,
      sendAfterGenerate: true,
      maxRateLimitRetries: deps.maxRateLimitRetries ?? DEFAULT_MAX_RATE_LIMIT_RETRIES,
      baseBackoffMs: deps.baseBackoffMs ?? DEFAULT_BASE_BACKOFF_MS,
      maxBackoffMs: deps.maxBackoffMs ?? DEFAULT_MAX_BACKOFF_MS,
      jitterRatio: deps.jitterRatio ?? DEFAULT_JITTER_RATIO,
    },
    deps
  );
}

export function __resetOperationRunnersForTests() {
  activeOperationRunners.clear();
}

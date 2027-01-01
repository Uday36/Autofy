import { cleanPlainTextEmail } from '../../../../shared/contactFormat.js';

const EMAIL_EXTRACT_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g;
const HIRING_EMAIL_PRIORITY_RE = /^(hr|hiring|careers?|jobs?|talent|recruit(er|ing|ment)?|people|apply|team|hello|contact|founder|ceo|cto)@/i;
const IGNORED_EMAIL_RE = /^(noreply|no-reply|donotreply|do-not-reply|privacy|legal|abuse|security|billing)/i;
const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MAX_AUTO_EMAIL_RECIPIENTS = 100;
export const MAX_AUTO_EMAIL_QUEUE_SIZE = 100;
export const AUTO_EMAIL_SEND_DELAY_MS = 250;
const AUTO_EMAIL_STORAGE_PREFIX = 'autofy_auto_email_state_v2';
const MAX_SENT_KEY_HISTORY = 250;

export const EMAIL_QUEUE_STATUS = Object.freeze({
  PENDING: 'pending',
  SENDING: 'sending',
  SENT: 'sent',
  FAILED: 'failed',
  UNCERTAIN: 'uncertain',
});

export function isValidEmailAddress(value = '') {
  return VALID_EMAIL_RE.test(String(value || '').trim());
}

/**
 * Parses a pasted block of recipient emails (comma, semicolon, newline, whitespace,
 * or "Full Name <email@domain>" lists). Deduplicates exact matches, separates valid
 * vs invalid entries, and explicitly flags overflow beyond `maxRecipients` (never
 * silently discards addresses).
 */
export function parseBulkRecipients(rawText = '', maxRecipients = MAX_AUTO_EMAIL_RECIPIENTS) {
  const input = String(rawText || '').trim();
  if (!input) {
    return {
      valid: [],
      invalid: [],
      duplicateCount: 0,
      totalValidBeforeCap: 0,
      overflowCount: 0,
      overflowError: '',
    };
  }

  // First extract angle-bracketed addresses (e.g. "Jane Doe <jane@acme.com>"),
  // removing matched display names so names aren't flagged as invalid tokens.
  const validSeen = new Set();
  const valid = [];
  const invalidSeen = new Set();
  const invalid = [];
  let duplicateCount = 0;

  const addCandidateEmail = (rawEmail) => {
    const cleaned = String(rawEmail || '').trim().replace(/^[<"'(]+|[>"'),;:!?]+$/g, '').toLowerCase();
    if (!cleaned) return;
    if (!isValidEmailAddress(cleaned)) {
      if (!invalidSeen.has(cleaned)) {
        invalidSeen.add(cleaned);
        invalid.push(String(rawEmail || '').trim());
      }
      return;
    }
    if (validSeen.has(cleaned)) {
      duplicateCount += 1;
      return;
    }
    validSeen.add(cleaned);
    valid.push(cleaned);
  };

  // Handle "Name <email>" entries cleanly first.
  const withoutAngleEntries = input.replace(/[^,;\r\n<>]*<\s*([^<>\s]+)\s*>/g, (_m, addr) => {
    addCandidateEmail(addr);
    return ' ';
  });

  // Split remaining entries on commas, semicolons, and newlines/whitespace.
  const segments = withoutAngleEntries.split(/[,;\r\n]+/).map((s) => s.trim()).filter(Boolean);
  for (const seg of segments) {
    const embedded = seg.match(EMAIL_EXTRACT_REGEX);
    if (embedded && embedded.length > 0) {
      // Check each whitespace token so garbage tokens mixed with emails are flagged too.
      const tokens = seg.split(/\s+/).filter(Boolean);
      for (const tok of tokens) {
        const cleaned = tok.replace(/^[<"'(]+|[>"'),;:!?]+$/g, '');
        if (!cleaned) continue;
        if (cleaned.includes('@')) {
          addCandidateEmail(cleaned);
        }
      }
    } else {
      // Tokenize standalone whitespace-separated invalid entries
      for (const tok of seg.split(/\s+/).filter(Boolean)) {
        const cleaned = tok.replace(/^[<"'(]+|[>"'),;:!?]+$/g, '');
        if (cleaned && !invalidSeen.has(cleaned.toLowerCase())) {
          invalidSeen.add(cleaned.toLowerCase());
          invalid.push(cleaned);
        }
      }
    }
  }

  const totalValidBeforeCap = valid.length;
  const overflowCount = Math.max(0, totalValidBeforeCap - maxRecipients);
  const overflowError =
    overflowCount > 0
      ? `Maximum ${maxRecipients} unique recipients per bulk operation. Found ${totalValidBeforeCap} valid addresses (${overflowCount} over the limit). Remove ${overflowCount} address${overflowCount === 1 ? '' : 'es'} to continue.`
      : '';

  return {
    valid: valid.slice(0, maxRecipients),
    invalid,
    duplicateCount,
    totalValidBeforeCap,
    overflowCount,
    overflowError,
  };
}

/**
 * Returns deduplicated trimmed non-empty recipient inputs that are not valid email addresses.
 * Preserves the exact order entered so the UI can flag them clearly without silently skipping.
 */
export function findInvalidEmailInputs(emailInputs = []) {
  const seen = new Set();
  const invalid = [];
  for (const raw of Array.isArray(emailInputs) ? emailInputs : []) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (!isValidEmailAddress(trimmed)) {
      invalid.push(trimmed);
    }
  }
  return invalid;
}

/**
 * Extracts deduplicated real contact email addresses literally present in pasted job text.
 * Ranks hiring/recruiter addresses first and never invents or guesses email addresses.
 */
export function extractContactEmails(text = '') {
  const matches = String(text || '').match(EMAIL_EXTRACT_REGEX) || [];
  const seen = new Set();
  const ranked = [];

  for (const raw of matches) {
    const cleaned = raw.trim().replace(/[.,;:!?)]+$/, '');
    const lower = cleaned.toLowerCase();
    if (!lower || seen.has(lower) || IGNORED_EMAIL_RE.test(lower)) continue;
    if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.svg')) continue;
    seen.add(lower);
    ranked.push({
      email: lower,
      priority: HIRING_EMAIL_PRIORITY_RE.test(lower) ? 0 : 1,
    });
  }

  return ranked
    .sort((a, b) => a.priority - b.priority)
    .map((entry) => entry.email)
    .slice(0, MAX_AUTO_EMAIL_RECIPIENTS);
}

/**
 * Resolves final recipients cleanly: manually entered valid emails take priority;
 * otherwise falls back to user-selected emails detected inside pasted job Data.
 */
export function resolveRecipientList({ manualEmails = [], selectedDetectedEmails = [] } = {}) {
  const cleanManual = Array.from(
    new Set(
      (Array.isArray(manualEmails) ? manualEmails : [])
        .map((e) => String(e || '').trim().toLowerCase())
        .filter(isValidEmailAddress)
    )
  );
  if (cleanManual.length > 0) {
    return cleanManual.slice(0, MAX_AUTO_EMAIL_RECIPIENTS);
  }
  return Array.from(
    new Set(
      (Array.isArray(selectedDetectedEmails) ? selectedDetectedEmails : [])
        .map((e) => String(e || '').trim().toLowerCase())
        .filter(isValidEmailAddress)
    )
  ).slice(0, MAX_AUTO_EMAIL_RECIPIENTS);
}

export function createEmailQueueId() {
  return `qmail_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function makeSendIdempotencyKey(toEmail = '') {
  const suffix = String(toEmail || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
  return `send_${Date.now()}_${Math.random().toString(36).slice(2, 10)}_${suffix || 'mail'}`;
}

/**
 * Builds one or more independent queued email items from a single AI generation response.
 * When multiple recipients were supplied for the same JD, each recipient gets its own
 * independent item (unique id, recipientEmail, editable subject/body, attachResume, idempotencyKey).
 */
export function buildQueueItemsFromGeneration({
  recipients = [],
  subject = '',
  body = '',
  extractedMeta = {},
  attachResume = false,
  warnings = [],
  makeId = createEmailQueueId,
  makeKey = makeSendIdempotencyKey,
} = {}) {
  const cleanRecipients = Array.from(
    new Set(
      (Array.isArray(recipients) ? recipients : [])
        .map((e) => String(e || '').trim().toLowerCase())
        .filter(isValidEmailAddress)
    )
  ).slice(0, MAX_AUTO_EMAIL_RECIPIENTS);

  const targetList = cleanRecipients.length > 0 ? cleanRecipients : [''];
  const cleanMeta = {
    companyName: String(extractedMeta?.companyName || '').trim(),
    jobTitle: String(extractedMeta?.jobTitle || '').trim(),
  };
  const cleanWarnings = Array.isArray(warnings) ? warnings.map((w) => String(w || '')).filter(Boolean) : [];

  const cleanedText = cleanPlainTextEmail({ subject, body });
  return targetList.map((recipientEmail) => ({
    id: makeId(),
    recipientEmail,
    companyName: cleanMeta.companyName,
    jobTitle: cleanMeta.jobTitle,
    subject: cleanedText.subject,
    body: cleanedText.body,
    attachResume: Boolean(attachResume),
    status: EMAIL_QUEUE_STATUS.PENDING,
    idempotencyKey: makeKey(recipientEmail),
    error: '',
    errorCode: '',
    messageId: null,
    attachedResume: false,
    fileName: null,
    sentAt: null,
    warnings: cleanWarnings.slice(0, 2),
  }));
}

/**
 * Appends new generated email items without ever overwriting or discarding existing queued items.
 */
export function appendEmailsToQueue(
  existingQueue = [],
  newItems = [],
  maxQueueSize = MAX_AUTO_EMAIL_QUEUE_SIZE
) {
  const current = Array.isArray(existingQueue) ? existingQueue : [];
  const additions = Array.isArray(newItems) ? newItems : [];
  if (current.length + additions.length > maxQueueSize) {
    return {
      ok: false,
      queue: current,
      error: `Queue limit reached (${maxQueueSize} emails). Send or remove queued emails before adding more.`,
    };
  }
  return {
    ok: true,
    queue: [...current, ...additions],
  };
}

/**
 * Immutably updates a single queued email by id.
 * - Never edits an email that Gmail already confirmed as sent.
 * - Regenerates `idempotencyKey` whenever content (recipient, subject, body, attachment) changes.
 */
export function updateQueuedEmail(
  queue = [],
  id = '',
  patch = {},
  { makeKey = makeSendIdempotencyKey } = {}
) {
  const list = Array.isArray(queue) ? queue : [];
  return list.map((item) => {
    if (!item || item.id !== id) return item;
    if (item.status === EMAIL_QUEUE_STATUS.SENT) return item;

    const nextRecipient =
      patch.recipientEmail !== undefined ? String(patch.recipientEmail) : item.recipientEmail;
    const nextSubject = patch.subject !== undefined ? String(patch.subject) : item.subject;
    const nextBody = patch.body !== undefined ? String(patch.body) : item.body;
    const nextAttach =
      patch.attachResume !== undefined ? Boolean(patch.attachResume) : item.attachResume;

    const contentChanged =
      nextRecipient.trim().toLowerCase() !== String(item.recipientEmail || '').trim().toLowerCase() ||
      nextSubject !== item.subject ||
      nextBody !== item.body ||
      nextAttach !== Boolean(item.attachResume);

    return {
      ...item,
      recipientEmail: nextRecipient,
      subject: nextSubject,
      body: nextBody,
      attachResume: nextAttach,
      idempotencyKey: contentChanged ? makeKey(nextRecipient) : item.idempotencyKey,
      status:
        contentChanged &&
        (item.status === EMAIL_QUEUE_STATUS.FAILED || item.status === EMAIL_QUEUE_STATUS.UNCERTAIN)
          ? EMAIL_QUEUE_STATUS.PENDING
          : item.status,
      error: contentChanged ? '' : item.error,
      errorCode: contentChanged ? '' : item.errorCode,
    };
  });
}

export function removeQueuedEmail(queue = [], id = '') {
  return (Array.isArray(queue) ? queue : []).filter((item) => item && item.id !== id);
}

/**
 * Validates every targeted queue item before starting a send batch.
 * Never silently skips invalid or incomplete items.
 */
export function validateQueueBeforeSend(queue = [], targetIds = null) {
  const allowedIds = Array.isArray(targetIds) ? new Set(targetIds) : null;
  const targets = (Array.isArray(queue) ? queue : []).filter((item) => {
    if (!item || item.status === EMAIL_QUEUE_STATUS.SENT) return false;
    return allowedIds ? allowedIds.has(item.id) : true;
  });

  if (targets.length === 0) {
    return { ok: false, error: 'No pending emails to send.', invalidIds: [] };
  }

  const invalidIds = [];
  const errors = [];

  for (let i = 0; i < targets.length; i += 1) {
    const item = targets[i];
    const label = item.companyName || item.recipientEmail || `Email ${i + 1}`;
    if (!isValidEmailAddress(item.recipientEmail)) {
      invalidIds.push(item.id);
      errors.push(`Enter a valid recipient email for ${label}.`);
    } else if (!String(item.subject || '').trim()) {
      invalidIds.push(item.id);
      errors.push(`Subject is required for ${item.recipientEmail}.`);
    } else if (!String(item.body || '').trim()) {
      invalidIds.push(item.id);
      errors.push(`Body is required for ${item.recipientEmail}.`);
    }
  }

  if (errors.length > 0) {
    return { ok: false, error: errors[0], errors, invalidIds };
  }
  return { ok: true, error: '', errors: [], invalidIds: [] };
}

export function partitionEmailQueue(queue = []) {
  const pending = [];
  const sending = [];
  const sent = [];
  const failed = [];
  const uncertain = [];

  for (const item of Array.isArray(queue) ? queue : []) {
    if (!item) continue;
    switch (item.status) {
      case EMAIL_QUEUE_STATUS.SENDING:
        sending.push(item);
        break;
      case EMAIL_QUEUE_STATUS.SENT:
        sent.push(item);
        break;
      case EMAIL_QUEUE_STATUS.FAILED:
        failed.push(item);
        break;
      case EMAIL_QUEUE_STATUS.UNCERTAIN:
        uncertain.push(item);
        break;
      default:
        pending.push(item);
        break;
    }
  }

  return { pending, sending, sent, failed, uncertain };
}

export function formatBatchSummary({ sentCount = 0, failedCount = 0, uncertainCount = 0 } = {}) {
  const parts = [];
  if (sentCount > 0) parts.push(`${sentCount} sent`);
  if (failedCount > 0) parts.push(`${failedCount} failed`);
  if (uncertainCount > 0) parts.push(`${uncertainCount} unconfirmed`);
  return parts.join(' · ');
}

export function formatQueueSendButtonLabel({
  pendingCount = 0,
  busyProgress = null,
} = {}) {
  if (busyProgress && busyProgress.total > 0) {
    return `Sending ${busyProgress.current} of ${busyProgress.total}...`;
  }
  if (pendingCount > 1) {
    return `Send All Emails (${pendingCount})`;
  }
  return 'Send Email';
}

export function formatSuccessHeading(count = 0) {
  return count === 1 ? 'Email Sent!' : 'Emails Sent!';
}

export function formatSuccessSubtitle(count = 0) {
  return count === 1
    ? '1 email successfully sent.'
    : `${count} emails successfully sent.`;
}

/**
 * Classifies a backend send response honestly without ever treating an unconfirmed
 * or dropped response as sent or blindly retryable.
 */
export function classifySendOutcome(sendRes) {
  if (sendRes?.ok === true) {
    if (sendRes.data?.sent === true && sendRes.data?.messageId) {
      return {
        status: EMAIL_QUEUE_STATUS.SENT,
        messageId: String(sendRes.data.messageId),
        attachedResume: Boolean(sendRes.data?.attachedResume),
        fileName: sendRes.data?.fileName || null,
        sentAt: sendRes.data?.sentAt || new Date().toISOString(),
        error: '',
        errorCode: '',
      };
    }
    return {
      status: EMAIL_QUEUE_STATUS.UNCERTAIN,
      error: 'Delivery unconfirmed by Gmail. Check your Sent folder before retrying.',
      errorCode: 'GMAIL_UNCONFIRMED_SEND',
    };
  }

  const code = String(sendRes?.code || '');
  if (
    sendRes?.status === 0 ||
    sendRes?.status === 504 ||
    code === 'NETWORK_ERROR' ||
    code === 'GMAIL_TIMEOUT' ||
    code === 'GMAIL_UNCONFIRMED_SEND'
  ) {
    return {
      status: EMAIL_QUEUE_STATUS.UNCERTAIN,
      error:
        sendRes?.error ||
        'Delivery could not be confirmed. Check your Sent folder before retrying.',
      errorCode: code || 'GMAIL_UNCONFIRMED_SEND',
    };
  }

  return {
    status: EMAIL_QUEUE_STATUS.FAILED,
    error: sendRes?.error || 'Could not send email.',
    errorCode: code,
  };
}

/**
 * Controlled sequential queue sender.
 * - Sends ONLY targeted items that are NOT already sent (and skips already-sent idempotency keys).
 * - Sends one independent message per item (never combining recipients into To/CC/BCC).
 * - Marks `sent` ONLY after Gmail confirms `sent: true` + `messageId`.
 * - Marks dropped/timed-out/unconfirmed outcomes `uncertain` (never falsely `sent` or blindly retried).
 * - Stops remaining calls immediately on Autofy 401, Gmail auth/scope/expiry failure, or 429 rate limit.
 */
export async function executeQueueSendBatch({
  queue = [],
  targetIds = [],
  sentKeyHistory = [],
  sendOne,
  delayMs = AUTO_EMAIL_SEND_DELAY_MS,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  onProgress = () => {},
  onItemUpdate = () => {},
} = {}) {
  const sentKeysSet = new Set(Array.isArray(sentKeyHistory) ? sentKeyHistory : []);
  const targetSet = new Set(Array.isArray(targetIds) ? targetIds : []);
  let currentQueue = (Array.isArray(queue) ? queue : []).map((item) => ({ ...item }));

  const targets = currentQueue.filter(
    (item) =>
      targetSet.has(item.id) &&
      item.status !== EMAIL_QUEUE_STATUS.SENT &&
      !sentKeysSet.has(item.idempotencyKey)
  );

  const newlySentIds = [];
  const newlySentKeys = [];
  let unauthorizedHit = false;
  let unauthorizedError = '';
  let gmailAuthFailed = false;
  let gmailAuthError = '';
  let rateLimited = false;
  let rateLimitError = '';
  let attemptedCount = 0;

  const updateItem = (id, patch) => {
    currentQueue = currentQueue.map((item) => (item.id === id ? { ...item, ...patch } : item));
    onItemUpdate(currentQueue, id, patch);
  };

  for (let idx = 0; idx < targets.length; idx += 1) {
    const item = targets[idx];
    const cleanRecipient = String(item.recipientEmail || '').trim().toLowerCase();
    onProgress({
      current: idx + 1,
      total: targets.length,
      email: cleanRecipient,
      id: item.id,
    });

    if (idx > 0 && delayMs > 0) {
      await sleep(delayMs);
    }

    updateItem(item.id, {
      status: EMAIL_QUEUE_STATUS.SENDING,
      error: '',
      errorCode: '',
    });

    attemptedCount += 1;
    let sendRes;
    try {
      sendRes = await sendOne({
        ...item,
        recipientEmail: cleanRecipient,
        subject: String(item.subject || '').trim(),
        body: String(item.body || '').trim(),
      });
    } catch {
      updateItem(item.id, {
        status: EMAIL_QUEUE_STATUS.UNCERTAIN,
        error: 'Network interrupted. Check your Sent folder before retrying.',
        errorCode: 'NETWORK_ERROR',
      });
      continue;
    }

    if (!sendRes?.ok && sendRes?.status === 401) {
      updateItem(item.id, {
        status: EMAIL_QUEUE_STATUS.FAILED,
        error: sendRes.error || 'Session expired. Please sign in again.',
        errorCode: 'SESSION_EXPIRED',
      });
      unauthorizedHit = true;
      unauthorizedError = sendRes.error || 'Session expired. Please sign in again.';
      break;
    }

    const outcome = classifySendOutcome(sendRes);
    if (outcome.status === EMAIL_QUEUE_STATUS.SENT) {
      sentKeysSet.add(item.idempotencyKey);
      newlySentIds.push(item.id);
      newlySentKeys.push(item.idempotencyKey);
      updateItem(item.id, outcome);
      continue;
    }

    updateItem(item.id, outcome);

    if (
      outcome.errorCode === 'GMAIL_AUTH_FAILED' ||
      outcome.errorCode === 'GMAIL_TOKEN_EXPIRED' ||
      outcome.errorCode === 'MISSING_GMAIL_SEND_SCOPE' ||
      sendRes?.needsReauth
    ) {
      gmailAuthFailed = true;
      gmailAuthError = outcome.error;
      break;
    }
    if (outcome.errorCode === 'GMAIL_RATE_LIMITED') {
      rateLimited = true;
      rateLimitError = outcome.error;
      break;
    }
  }

  return {
    queue: currentQueue,
    newlySentIds,
    newlySentKeys,
    targetedCount: targets.length,
    attemptedCount,
    unauthorizedHit,
    unauthorizedError,
    gmailAuthFailed,
    gmailAuthError,
    rateLimited,
    rateLimitError,
  };
}

export function getAutoEmailStorageKey(userId = '') {
  const cleanId = String(userId || '').trim();
  return cleanId ? `${AUTO_EMAIL_STORAGE_PREFIX}:${cleanId}` : AUTO_EMAIL_STORAGE_PREFIX;
}

function sanitizeQueueItem(item, { preserveSending = false } = {}) {
  if (!item || typeof item !== 'object' || !item.id) return null;
  const rawStatus = String(item.status || EMAIL_QUEUE_STATUS.PENDING);
  // If the extension closed while an item was mid-flight ('sending') AND the service worker
  // is no longer actively sending, treat it honestly as 'uncertain'.
  const status =
    rawStatus === EMAIL_QUEUE_STATUS.SENDING && !preserveSending
      ? EMAIL_QUEUE_STATUS.UNCERTAIN
      : Object.values(EMAIL_QUEUE_STATUS).includes(rawStatus)
        ? rawStatus
        : EMAIL_QUEUE_STATUS.PENDING;

  // Never restore a 'sent' status without a confirmed messageId.
  const safeStatus =
    status === EMAIL_QUEUE_STATUS.SENT && !item.messageId
      ? EMAIL_QUEUE_STATUS.UNCERTAIN
      : status;

  return {
    id: String(item.id).slice(0, 120),
    recipientEmail: String(item.recipientEmail || '').slice(0, 254),
    companyName: String(item.companyName || '').slice(0, 180),
    jobTitle: String(item.jobTitle || '').slice(0, 180),
    subject: String(item.subject || '').slice(0, 200),
    body: String(item.body || '').slice(0, 12000),
    attachResume: Boolean(item.attachResume),
    status: safeStatus,
    idempotencyKey:
      typeof item.idempotencyKey === 'string' && item.idempotencyKey.trim()
        ? item.idempotencyKey.trim().slice(0, 160)
        : makeSendIdempotencyKey(item.recipientEmail),
    error:
      rawStatus === EMAIL_QUEUE_STATUS.SENDING && !preserveSending
        ? 'Interrupted while sending. Check your Sent folder before retrying.'
        : String(item.error || '').slice(0, 500),
    errorCode: String(item.errorCode || '').slice(0, 80),
    messageId: item.messageId ? String(item.messageId).slice(0, 160) : null,
    attachedResume: Boolean(item.attachedResume),
    fileName: item.fileName ? String(item.fileName).slice(0, 120) : null,
    sentAt: item.sentAt ? String(item.sentAt) : null,
    warnings: Array.isArray(item.warnings)
      ? item.warnings.map((w) => String(w || '').slice(0, 240)).filter(Boolean).slice(0, 2)
      : [],
  };
}

/**
 * Allowlists only non-secret draft inputs, queued emails, and delivery metadata.
 * Never persists OAuth access tokens, refresh tokens, passwords, or client secrets.
 */
export function sanitizePersistedAutoEmailState(state = {}, options = {}) {
  const safe = state && typeof state === 'object' ? state : {};
  const emailInputs =
    Array.isArray(safe.emailInputs) && safe.emailInputs.length > 0
      ? safe.emailInputs.slice(0, MAX_AUTO_EMAIL_RECIPIENTS).map((v) => String(v || ''))
      : [''];

  const queue = Array.isArray(safe.queue)
    ? safe.queue
        .map((item) => sanitizeQueueItem(item, options))
        .filter(Boolean)
        .slice(0, MAX_AUTO_EMAIL_QUEUE_SIZE)
    : [];

  const sentKeyHistory = Array.isArray(safe.sentKeyHistory)
    ? Array.from(
        new Set(
          safe.sentKeyHistory
            .filter((k) => typeof k === 'string' && k.trim().length > 0)
            .map((k) => k.trim().slice(0, 160))
        )
      ).slice(-MAX_SENT_KEY_HISTORY)
    : [];

  const batchSentCount =
    Number.isInteger(safe.batchSentCount) && safe.batchSentCount >= 0
      ? safe.batchSentCount
      : 0;

  const lastBatchSuccess =
    safe.lastBatchSuccess &&
    typeof safe.lastBatchSuccess === 'object' &&
    Number.isInteger(safe.lastBatchSuccess.count) &&
    safe.lastBatchSuccess.count > 0
      ? {
          count: safe.lastBatchSuccess.count,
          sentAt: Number(safe.lastBatchSuccess.sentAt) || Date.now(),
        }
      : null;

  return {
    emailInputs,
    jobData: String(safe.jobData || ''),
    extraNotes: String(safe.extraNotes || ''),
    selectedDetectedEmails: Array.isArray(safe.selectedDetectedEmails)
      ? safe.selectedDetectedEmails
          .map((e) => String(e || '').trim().toLowerCase())
          .filter(isValidEmailAddress)
          .slice(0, MAX_AUTO_EMAIL_RECIPIENTS)
      : [],
    serverDetectedEmails: Array.isArray(safe.serverDetectedEmails)
      ? safe.serverDetectedEmails
          .map((e) => String(e || '').trim().toLowerCase())
          .filter(isValidEmailAddress)
          .slice(0, MAX_AUTO_EMAIL_RECIPIENTS)
      : [],
    defaultAttachResume:
      safe.defaultAttachResume !== undefined ? Boolean(safe.defaultAttachResume) : undefined,
    queue,
    batchSentCount,
    sentKeyHistory,
    lastBatchSuccess,
    updatedAt: Date.now(),
  };
}

function getDefaultStorageArea() {
  if (typeof chrome === 'undefined' || !chrome.storage) return null;
  // Local storage (restricted to TRUSTED_CONTEXTS by serviceWorker.js) persists
  // the non-secret email queue across side panel close/reopen, extension refresh,
  // navigation, and browser restarts. Raw OAuth tokens are never stored here.
  if (chrome.storage.local && typeof chrome.storage.local.get === 'function') {
    return chrome.storage.local;
  }
  if (chrome.storage.session && typeof chrome.storage.session.get === 'function') {
    return chrome.storage.session;
  }
  return null;
}

export async function loadAutoEmailState(userId = '', storageArea = getDefaultStorageArea(), options = {}) {
  if (!storageArea || typeof storageArea.get !== 'function') return null;
  const key = getAutoEmailStorageKey(userId);
  try {
    const result = await storageArea.get(key);
    if (!result || !result[key]) return null;
    return sanitizePersistedAutoEmailState(result[key], options);
  } catch {
    return null;
  }
}

export async function saveAutoEmailState(
  userId = '',
  state = {},
  storageArea = getDefaultStorageArea()
) {
  if (!storageArea || typeof storageArea.set !== 'function') return false;
  const key = getAutoEmailStorageKey(userId);
  try {
    await storageArea.set({ [key]: sanitizePersistedAutoEmailState(state) });
    return true;
  } catch {
    return false;
  }
}

export async function clearAutoEmailState(userId = '', storageArea = getDefaultStorageArea()) {
  if (!storageArea || typeof storageArea.remove !== 'function') return false;
  const key = getAutoEmailStorageKey(userId);
  try {
    await storageArea.remove(key);
    return true;
  } catch {
    return false;
  }
}

import { cleanPlainTextEmail } from '../../../../shared/contactFormat.js';

const EMAIL_EXTRACT_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g;
const HIRING_EMAIL_PRIORITY_RE = /^(hr|hiring|careers?|jobs?|talent|recruit(er|ing|ment)?|people|apply|team|hello|contact|founder|ceo|cto)@/i;
const IGNORED_EMAIL_RE = /^(noreply|no-reply|donotreply|do-not-reply|privacy|legal|abuse|security|billing)/i;
const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const NORMAL_EMAIL_MODE_MAX = 2;
export const MAX_AUTO_EMAIL_RECIPIENTS = 200;
export const MAX_AUTO_EMAIL_QUEUE_SIZE = 200;
export const AUTO_EMAIL_SEND_DELAY_MS = 250;
const AUTO_EMAIL_STORAGE_PREFIX = 'autofy_auto_email_state_v2';
const MAX_SENT_KEY_HISTORY = 500;

export function resolveEmailOperatingMode(recipientCount = 0) {
  return Number(recipientCount) > NORMAL_EMAIL_MODE_MAX ? 'bulk' : 'normal';
}

export const EMAIL_BULK_DEFAULTS = Object.freeze({
  generateConcurrency: 2,
  generateSpacingMs: 350,
  sendSpacingMs: AUTO_EMAIL_SEND_DELAY_MS,
  maxRateLimitRetries: 3,
  baseBackoffMs: 1200,
  maxBackoffMs: 15000,
  jitterRatio: 0.25,
});

export const EMAIL_QUEUE_STATUS = Object.freeze({
  PENDING: 'pending',
  GENERATING: 'generating',
  READY: 'ready',
  SENDING: 'sending',
  SENT: 'sent',
  AI_FAILED: 'ai_failed',
  FAILED: 'failed',
  UNCERTAIN: 'uncertain',
});

export function isValidEmailAddress(value = '') {
  return VALID_EMAIL_RE.test(String(value || '').trim());
}

/**
 * Computes exponential backoff delay with jitter, honoring server/provider Retry-After
 * hints when present and capping waits to `maxBackoffMs`.
 */
export function computeBackoffDelayMs({
  attempt = 1,
  retryAfterSeconds = 0,
  baseBackoffMs = EMAIL_BULK_DEFAULTS.baseBackoffMs,
  maxBackoffMs = EMAIL_BULK_DEFAULTS.maxBackoffMs,
  jitterRatio = EMAIL_BULK_DEFAULTS.jitterRatio,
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

/**
 * Distinguishes retryable rate-limit / temporary gateway failures from permanent errors
 * and from ambiguous Gmail send timeouts (which must NEVER be blindly auto-retried).
 */
export function isRetryableRateLimitOrTransient(res, { allowTransientGateway = true } = {}) {
  if (!res || res.ok) return false;
  const status = Number(res.status || 0);
  const code = String(res.code || '');
  // Permanent auth/config/validation/attachment/duplicate errors must never be retried.
  if (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    status === 404 ||
    status === 409 ||
    status === 422 ||
    code === 'RESUME_NOT_FOUND' ||
    code === 'RESUME_FILE_MISSING' ||
    code === 'DUPLICATE_SEND_IN_PROGRESS' ||
    code === 'GMAIL_TOKEN_EXPIRED' ||
    code === 'GMAIL_AUTH_FAILED' ||
    code === 'MISSING_GMAIL_SEND_SCOPE' ||
    code === 'GMAIL_TIMEOUT' ||
    code === 'GMAIL_UNCONFIRMED_SEND' ||
    code === 'NETWORK_ERROR'
  ) {
    return false;
  }
  if (status === 429) return true;
  if (
    code === 'GMAIL_RATE_LIMITED' ||
    code === 'GMAIL_SEND_RATE_LIMITED' ||
    code === 'EMAIL_GENERATE_RATE_LIMITED' ||
    code === 'AI_RATE_LIMITED' ||
    code === 'AI_OVERLOADED'
  ) {
    return true;
  }
  if (allowTransientGateway && (status === 502 || status === 503 || code === 'SERVER_UNAVAILABLE')) {
    return true;
  }
  return false;
}

/**
 * Returns a human-readable source label for a rate-limit error so AI limits,
 * backend send limits, and Gmail API limits are clearly distinguished.
 */
export function formatRateLimitSource(res = {}) {
  const code = String(res?.code || '');
  const service = String(res?.service || '').toLowerCase();
  if (code === 'GMAIL_RATE_LIMITED' || service === 'gmail') return 'Gmail API rate limit';
  if (code === 'GMAIL_SEND_RATE_LIMITED' || service === 'auto_email_send') return 'Autofy send rate limit';
  if (code === 'EMAIL_GENERATE_RATE_LIMITED' || service === 'auto_email_ai') return 'Auto Email AI rate limit';
  if (code === 'AI_RATE_LIMITED' || code === 'AI_OVERLOADED' || service === 'gemini') return 'AI provider rate limit';
  return 'Rate limit';
}

const GENERIC_EMAIL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.in', 'outlook.com',
  'hotmail.com', 'live.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com',
  'aol.com', 'zoho.com', 'mail.com', 'gmx.com', 'yandex.com', 'rediffmail.com',
]);

/**
 * Extracts a safe display company name from a corporate email domain when distinct
 * from generic free-mail providers (never guesses or fabricates for gmail/yahoo/etc.).
 */
export function deriveCompanyHintFromEmail(email = '') {
  const match = String(email || '').trim().toLowerCase().match(/@([a-z0-9.-]+\.[a-z]{2,24})$/);
  if (!match) return '';
  const domain = match[1].replace(/^mail\.|^jobs\.|^careers\./, '');
  if (!domain || GENERIC_EMAIL_DOMAINS.has(domain)) return '';
  const label = domain.split('.')[0] || '';
  if (label.length < 2) return '';
  return label
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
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
      namesByEmail: {},
      invalid: [],
      duplicateCount: 0,
      totalValidBeforeCap: 0,
      overflowCount: 0,
      overflowError: '',
    };
  }

  // First extract angle-bracketed addresses (e.g. "Jane Doe <jane@acme.com>"),
  // capturing display names safely and removing them so names aren't flagged as invalid tokens.
  const validSeen = new Set();
  const valid = [];
  const namesByEmail = {};
  const invalidSeen = new Set();
  const invalid = [];
  let duplicateCount = 0;

  const addCandidateEmail = (rawEmail, rawName = '') => {
    const cleaned = String(rawEmail || '').trim().replace(/^[<"'(]+|[>"'),;:!?]+$/g, '').toLowerCase();
    if (!cleaned) return;
    if (!isValidEmailAddress(cleaned)) {
      if (!invalidSeen.has(cleaned)) {
        invalidSeen.add(cleaned);
        invalid.push(String(rawEmail || '').trim());
      }
      return;
    }
    if (rawName && !namesByEmail[cleaned]) {
      const cleanName = String(rawName).trim().replace(/^["']+|["']+$/g, '').slice(0, 120);
      if (cleanName) namesByEmail[cleaned] = cleanName;
    }
    if (validSeen.has(cleaned)) {
      duplicateCount += 1;
      return;
    }
    validSeen.add(cleaned);
    valid.push(cleaned);
  };

  // Handle "Name <email>" entries cleanly first.
  const withoutAngleEntries = input.replace(/([^,;\r\n<>]*)<\s*([^<>\s]+)\s*>/g, (_m, name, addr) => {
    addCandidateEmail(addr, name);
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
    namesByEmail,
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
  return targetList.map((recipientEmail) => {
    const recipientCompany = cleanMeta.companyName || deriveCompanyHintFromEmail(recipientEmail);
    const hasContent = Boolean(cleanedText.subject && cleanedText.body && isValidEmailAddress(recipientEmail));
    return {
      id: makeId(),
      recipientEmail,
      companyName: recipientCompany,
      jobTitle: cleanMeta.jobTitle,
      subject: cleanedText.subject,
      body: cleanedText.body,
      attachResume: Boolean(attachResume),
      status: hasContent ? EMAIL_QUEUE_STATUS.READY : EMAIL_QUEUE_STATUS.PENDING,
      idempotencyKey: makeKey(recipientEmail),
      error: '',
      errorCode: '',
      errorSource: '',
      attempts: 0,
      messageId: null,
      attachedResume: false,
      fileName: null,
      sentAt: null,
      warnings: cleanWarnings.slice(0, 2),
    };
  });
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
  const generating = [];
  const ready = [];
  const sending = [];
  const sent = [];
  const aiFailed = [];
  const failed = [];
  const uncertain = [];

  for (const item of Array.isArray(queue) ? queue : []) {
    if (!item) continue;
    switch (item.status) {
      case EMAIL_QUEUE_STATUS.GENERATING:
        generating.push(item);
        break;
      case EMAIL_QUEUE_STATUS.READY:
        ready.push(item);
        break;
      case EMAIL_QUEUE_STATUS.SENDING:
        sending.push(item);
        break;
      case EMAIL_QUEUE_STATUS.SENT:
        sent.push(item);
        break;
      case EMAIL_QUEUE_STATUS.AI_FAILED:
        aiFailed.push(item);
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

  return { pending, generating, ready, sending, sent, aiFailed, failed, uncertain };
}

export function getBatchCounts(queue = [], externalSentCount = 0) {
  const parts = partitionEmailQueue(queue);
  const sentCount = Math.max(parts.sent.length, Number(externalSentCount) || 0);
  const pendingCount = parts.pending.length + parts.ready.length + parts.generating.length;
  const failedCount = parts.aiFailed.length + parts.failed.length;
  const uncertainCount = parts.uncertain.length;
  const totalCount = Math.max(
    Array.isArray(queue) ? queue.length : 0,
    sentCount + pendingCount + parts.sending.length + failedCount + uncertainCount
  );
  return {
    total: totalCount,
    sent: sentCount,
    pending: pendingCount,
    generating: parts.generating.length,
    ready: parts.ready.length,
    sending: parts.sending.length,
    aiFailed: parts.aiFailed.length,
    gmailFailed: parts.failed.length,
    failed: failedCount,
    uncertain: uncertainCount,
  };
}

/**
 * Controlled bulk AI generation runner with bounded concurrency, request spacing,
 * and exponential backoff with jitter respecting Retry-After headers.
 * Never overwrites already `sent`, `sending`, or `ready` items, and never halts
 * other recipients when one recipient fails permanently.
 */
export async function executeBulkEmailGeneration({
  queue = [],
  targetIds = null,
  generateOne,
  concurrency = EMAIL_BULK_DEFAULTS.generateConcurrency,
  spacingMs = EMAIL_BULK_DEFAULTS.generateSpacingMs,
  maxRetries = EMAIL_BULK_DEFAULTS.maxRateLimitRetries,
  baseBackoffMs = EMAIL_BULK_DEFAULTS.baseBackoffMs,
  maxBackoffMs = EMAIL_BULK_DEFAULTS.maxBackoffMs,
  jitterRatio = EMAIL_BULK_DEFAULTS.jitterRatio,
  randomFn = Math.random,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  onProgress = () => {},
  onItemUpdate = () => {},
} = {}) {
  const targetSet = Array.isArray(targetIds) ? new Set(targetIds) : null;
  let currentQueue = (Array.isArray(queue) ? queue : []).map((item) => ({ ...item }));
  const targets = currentQueue.filter((item) => {
    if (!item) return false;
    if (targetSet && !targetSet.has(item.id)) return false;
    return (
      item.status === EMAIL_QUEUE_STATUS.PENDING ||
      item.status === EMAIL_QUEUE_STATUS.AI_FAILED
    );
  });

  const maxWorkers = Math.max(1, Math.min(Number(concurrency) || 1, targets.length || 1));
  let nextIdx = 0;
  let completed = 0;
  let generatedCount = 0;
  let failedCount = 0;
  let unauthorizedHit = false;
  let unauthorizedError = '';
  let lastLaunchMs = 0;

  const updateItem = (id, patch) => {
    currentQueue = currentQueue.map((item) => (item.id === id ? { ...item, ...patch } : item));
    onItemUpdate(currentQueue, id, patch);
  };

  const runWorker = async () => {
    while (nextIdx < targets.length && !unauthorizedHit) {
      const idx = nextIdx;
      nextIdx += 1;
      const item = targets[idx];
      if (spacingMs > 0 && idx > 0) {
        const wait = spacingMs - (Date.now() - lastLaunchMs);
        if (wait > 0) await sleep(wait);
      }
      lastLaunchMs = Date.now();

      updateItem(item.id, {
        status: EMAIL_QUEUE_STATUS.GENERATING,
        error: '',
        errorCode: '',
        errorSource: '',
      });

      let success = false;
      let lastRes = null;
      let attemptsUsed = 0;

      for (let attempt = 0; attempt <= Math.max(0, maxRetries); attempt += 1) {
        if (unauthorizedHit) break;
        attemptsUsed = attempt + 1;
        try {
          lastRes = await generateOne(item, attempt);
        } catch (err) {
          lastRes = { ok: false, status: 0, code: 'NETWORK_ERROR', error: err?.message || 'Generation failed.' };
        }
        if (lastRes?.ok && lastRes.data?.subject && lastRes.data?.body) {
          const cleaned = cleanPlainTextEmail({
            subject: lastRes.data.subject,
            body: lastRes.data.body,
          });
          updateItem(item.id, {
            subject: cleaned.subject,
            body: cleaned.body,
            companyName: lastRes.data.extracted?.companyName || item.companyName || deriveCompanyHintFromEmail(item.recipientEmail),
            jobTitle: lastRes.data.extracted?.jobTitle || item.jobTitle,
            status: EMAIL_QUEUE_STATUS.READY,
            attempts: attemptsUsed,
            error: '',
            errorCode: '',
            errorSource: '',
            warnings: Array.isArray(lastRes.data.warnings) ? lastRes.data.warnings.slice(0, 2) : item.warnings || [],
          });
          generatedCount += 1;
          success = true;
          break;
        }
        if (lastRes?.status === 401) {
          unauthorizedHit = true;
          unauthorizedError = lastRes.error || 'Session expired. Please sign in again.';
          break;
        }
        if (
          attempt < maxRetries &&
          isRetryableRateLimitOrTransient(lastRes, { allowTransientGateway: true })
        ) {
          const backoffMs = computeBackoffDelayMs({
            attempt: attempt + 1,
            retryAfterSeconds: lastRes.retryAfterSeconds,
            baseBackoffMs,
            maxBackoffMs,
            jitterRatio,
            randomFn,
          });
          await sleep(backoffMs);
          continue;
        }
        break;
      }

      if (!success) {
        failedCount += 1;
        const source = lastRes?.status === 429 ? formatRateLimitSource(lastRes) : '';
        const baseErr = lastRes?.error || 'Could not generate email.';
        updateItem(item.id, {
          status: EMAIL_QUEUE_STATUS.AI_FAILED,
          attempts: attemptsUsed,
          error: source && !baseErr.toLowerCase().includes(source.toLowerCase()) ? `${source}: ${baseErr}` : baseErr,
          errorCode: String(lastRes?.code || (lastRes?.status === 429 ? 'AI_RATE_LIMITED' : 'AI_GENERATION_FAILED')),
          errorSource: source || 'ai',
        });
      }

      completed += 1;
      onProgress({
        current: completed,
        total: targets.length,
        email: item.recipientEmail,
        id: item.id,
        phase: 'generate',
      });
    }
  };

  await Promise.all(Array.from({ length: maxWorkers }, () => runWorker()));

  return {
    queue: currentQueue,
    targetedCount: targets.length,
    generatedCount,
    failedCount,
    unauthorizedHit,
    unauthorizedError,
  };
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
  verifyBeforeRetry = null,
  delayMs = AUTO_EMAIL_SEND_DELAY_MS,
  maxRateLimitRetries = 0,
  baseBackoffMs = EMAIL_BULK_DEFAULTS.baseBackoffMs,
  maxBackoffMs = EMAIL_BULK_DEFAULTS.maxBackoffMs,
  jitterRatio = EMAIL_BULK_DEFAULTS.jitterRatio,
  randomFn = Math.random,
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
      item.status !== EMAIL_QUEUE_STATUS.SENDING &&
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
      phase: 'send',
    });

    // Verify uncertain deliveries BEFORE ever considering a resend (never blindly resend!).
    if (item.status === EMAIL_QUEUE_STATUS.UNCERTAIN && typeof verifyBeforeRetry === 'function') {
      try {
        const verifyRes = await verifyBeforeRetry([item.idempotencyKey]);
        const record = verifyRes?.statuses?.[item.idempotencyKey];
        if (record?.status === 'sent' && record.messageId) {
          sentKeysSet.add(item.idempotencyKey);
          newlySentIds.push(item.id);
          newlySentKeys.push(item.idempotencyKey);
          updateItem(item.id, {
            status: EMAIL_QUEUE_STATUS.SENT,
            messageId: record.messageId,
            attachedResume: Boolean(record.attachedResume),
            fileName: record.fileName || item.fileName || null,
            sentAt: record.sentAt || new Date().toISOString(),
            error: '',
            errorCode: '',
            errorSource: '',
          });
          continue;
        }
        if (record?.status !== 'not_found') {
          updateItem(item.id, {
            status: EMAIL_QUEUE_STATUS.UNCERTAIN,
            error:
              record?.status === 'in_flight'
                ? 'Previous send is still in flight or unconfirmed. Do not resend yet.'
                : 'Delivery could not be verified automatically (Gmail send-only scope). Check your Sent folder before retrying.',
            errorCode: 'GMAIL_UNCONFIRMED_SEND',
          });
          continue;
        }
      } catch {
        updateItem(item.id, {
          status: EMAIL_QUEUE_STATUS.UNCERTAIN,
          error: 'Could not verify delivery status right now. Check your Sent folder before retrying.',
          errorCode: 'GMAIL_UNCONFIRMED_SEND',
        });
        continue;
      }
    }

    if (idx > 0 && delayMs > 0) {
      await sleep(delayMs);
    }

    updateItem(item.id, {
      status: EMAIL_QUEUE_STATUS.SENDING,
      error: '',
      errorCode: '',
      errorSource: '',
    });

    attemptedCount += 1;
    let sendRes;
    let attemptsUsed = 0;
    let networkDropped = false;

    for (let attempt = 0; attempt <= Math.max(0, maxRateLimitRetries); attempt += 1) {
      attemptsUsed = attempt + 1;
      try {
        sendRes = await sendOne({
          ...item,
          recipientEmail: cleanRecipient,
          subject: String(item.subject || '').trim(),
          body: String(item.body || '').trim(),
        });
      } catch {
        networkDropped = true;
        break;
      }

      if (sendRes?.ok || sendRes?.status === 401) break;
      const is429 = sendRes?.status === 429 || sendRes?.code === 'GMAIL_RATE_LIMITED' || sendRes?.code === 'GMAIL_SEND_RATE_LIMITED';
      if (is429 && attempt < maxRateLimitRetries) {
        const backoffMs = computeBackoffDelayMs({
          attempt: attempt + 1,
          retryAfterSeconds: sendRes.retryAfterSeconds,
          baseBackoffMs,
          maxBackoffMs,
          jitterRatio,
          randomFn,
        });
        await sleep(backoffMs);
        continue;
      }
      break;
    }

    if (networkDropped) {
      updateItem(item.id, {
        status: EMAIL_QUEUE_STATUS.UNCERTAIN,
        attempts: attemptsUsed,
        error: 'Network interrupted. Check your Sent folder before retrying.',
        errorCode: 'NETWORK_ERROR',
      });
      continue;
    }

    if (!sendRes?.ok && sendRes?.status === 401) {
      updateItem(item.id, {
        status: EMAIL_QUEUE_STATUS.FAILED,
        attempts: attemptsUsed,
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
      updateItem(item.id, { ...outcome, attempts: attemptsUsed, errorSource: '' });
      continue;
    }

    const rateSource = sendRes?.status === 429 ? formatRateLimitSource(sendRes) : '';
    const finalError =
      rateSource && !outcome.error.toLowerCase().includes(rateSource.toLowerCase())
        ? `${rateSource}: ${outcome.error}`
        : outcome.error;
    updateItem(item.id, {
      ...outcome,
      error: finalError,
      attempts: attemptsUsed,
      errorSource: rateSource || (outcome.status === EMAIL_QUEUE_STATUS.FAILED ? 'gmail' : ''),
    });

    if (
      outcome.errorCode === 'GMAIL_AUTH_FAILED' ||
      outcome.errorCode === 'GMAIL_TOKEN_EXPIRED' ||
      outcome.errorCode === 'MISSING_GMAIL_SEND_SCOPE' ||
      sendRes?.needsReauth
    ) {
      gmailAuthFailed = true;
      gmailAuthError = finalError;
      break;
    }
    if (
      outcome.errorCode === 'GMAIL_RATE_LIMITED' ||
      outcome.errorCode === 'GMAIL_SEND_RATE_LIMITED' ||
      sendRes?.status === 429
    ) {
      rateLimited = true;
      rateLimitError = finalError;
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
  // Interrupted 'generating' returns safely to 'pending' so generation can resume.
  const status =
    rawStatus === EMAIL_QUEUE_STATUS.SENDING && !preserveSending
      ? EMAIL_QUEUE_STATUS.UNCERTAIN
      : rawStatus === EMAIL_QUEUE_STATUS.GENERATING && !preserveSending
        ? EMAIL_QUEUE_STATUS.PENDING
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
    errorSource: String(item.errorSource || '').slice(0, 80),
    attempts: Number.isInteger(item.attempts) && item.attempts >= 0 ? item.attempts : 0,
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
    activeOperationId:
      typeof safe.activeOperationId === 'string' && /^[A-Za-z0-9_-]{8,120}$/.test(safe.activeOperationId.trim())
        ? safe.activeOperationId.trim()
        : '',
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

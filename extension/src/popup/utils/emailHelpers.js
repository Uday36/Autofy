const EMAIL_EXTRACT_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g;
const HIRING_EMAIL_PRIORITY_RE = /^(hr|hiring|careers?|jobs?|talent|recruit(er|ing|ment)?|people|apply|team|hello|contact|founder|ceo|cto)@/i;
const IGNORED_EMAIL_RE = /^(noreply|no-reply|donotreply|do-not-reply|privacy|legal|abuse|security|billing)/i;
const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MAX_AUTO_EMAIL_RECIPIENTS = 10;
export const AUTO_EMAIL_SEND_DELAY_MS = 250;
const AUTO_EMAIL_STORAGE_PREFIX = 'autofy_auto_email_state_v1';

export function isValidEmailAddress(value = '') {
  return VALID_EMAIL_RE.test(String(value || '').trim());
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

/**
 * Partitions resolved recipients and recorded per-recipient statuses into separate
 * sent, failed, and pending lists while preserving order.
 */
export function partitionSendStatuses(recipients = [], statusByEmail = {}) {
  const safeMap = statusByEmail && typeof statusByEmail === 'object' ? statusByEmail : {};
  const sent = [];
  const failed = [];
  const pending = [];
  const seen = new Set();

  const ordered = [
    ...(Array.isArray(recipients) ? recipients : []),
    ...Object.keys(safeMap),
  ];

  for (const raw of ordered) {
    const email = String(raw || '').trim().toLowerCase();
    if (!email || seen.has(email)) continue;
    seen.add(email);
    const status = safeMap[email];
    if (status?.ok === true) {
      sent.push({ email, ...status });
    } else if (status && status.ok === false) {
      failed.push({ email, ...status });
    } else if (Array.isArray(recipients) && recipients.includes(email)) {
      pending.push(email);
    }
  }

  return { sent, failed, pending };
}

export function formatBatchSummary({ sentCount = 0, failedCount = 0 } = {}) {
  const parts = [];
  if (sentCount > 0) parts.push(`${sentCount} sent`);
  if (failedCount > 0) parts.push(`${failedCount} failed`);
  return parts.join(' · ');
}

export function formatPrimarySendLabel({
  totalRecipients = 0,
  pendingCount = 0,
  busyProgress = null,
} = {}) {
  if (busyProgress && busyProgress.total > 0) {
    return `Sending ${busyProgress.current} of ${busyProgress.total}`;
  }
  if (totalRecipients > 0 && pendingCount === 0) {
    return totalRecipients === 1 ? 'Email Sent' : 'Emails Sent';
  }
  const targetCount = pendingCount > 0 ? pendingCount : totalRecipients;
  return targetCount > 1 ? 'Send Emails' : 'Send Email';
}

export function makeSendIdempotencyKey(toEmail = '') {
  const suffix = String(toEmail || '').trim().toLowerCase().slice(0, 12);
  return `send_${Date.now()}_${Math.random().toString(36).slice(2, 10)}_${suffix}`;
}

/**
 * Controlled sequential bulk-send runner.
 * - Never sends to a recipient already marked ok:true in statusByEmail.
 * - Sends one individual request per recipient (never combined To/CC/BCC).
 * - Confirms success ONLY when `res.ok && res.data?.sent && res.data?.messageId`.
 * - Preserves already-sent results if a later recipient fails or throws.
 * - Stops remaining calls early on 401 session expiry, Gmail 403 auth failure, or 429 rate limit.
 */
export async function executeBulkEmailSend({
  recipients = [],
  statusByEmail = {},
  sendKeysByEmail = {},
  sendOne,
  delayMs = AUTO_EMAIL_SEND_DELAY_MS,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  onProgress = () => {},
  onItemStatus = () => {},
  makeKey = makeSendIdempotencyKey,
} = {}) {
  const nextStatuses = { ...(statusByEmail || {}) };
  const nextKeys = { ...(sendKeysByEmail || {}) };

  const targets = Array.from(
    new Set(
      (Array.isArray(recipients) ? recipients : [])
        .map((e) => String(e || '').trim().toLowerCase())
        .filter((e) => isValidEmailAddress(e) && !nextStatuses[e]?.ok)
    )
  );

  let unauthorizedHit = false;
  let unauthorizedError = '';
  let gmailAuthFailed = false;
  let gmailAuthError = '';
  let rateLimited = false;
  let rateLimitError = '';
  let attemptedCount = 0;

  for (let idx = 0; idx < targets.length; idx += 1) {
    const email = targets[idx];
    onProgress({ current: idx + 1, total: targets.length, email });

    if (idx > 0 && delayMs > 0) {
      await sleep(delayMs);
    }

    if (!nextKeys[email]) {
      nextKeys[email] = makeKey(email);
    }

    attemptedCount += 1;
    let sendRes;
    try {
      sendRes = await sendOne({ email, idempotencyKey: nextKeys[email] });
    } catch {
      const failedRecord = {
        ok: false,
        error: 'Network error. Check your Sent folder before retrying.',
        code: 'NETWORK_ERROR',
      };
      nextStatuses[email] = failedRecord;
      onItemStatus(email, failedRecord, nextStatuses, nextKeys);
      continue;
    }

    if (!sendRes?.ok) {
      if (sendRes?.status === 401) {
        unauthorizedHit = true;
        unauthorizedError = sendRes.error || 'Session expired. Please sign in again.';
        break;
      }

      const failedRecord = {
        ok: false,
        error: sendRes?.error || 'Could not send email.',
        code: sendRes?.code || '',
      };
      nextStatuses[email] = failedRecord;
      onItemStatus(email, failedRecord, nextStatuses, nextKeys);

      if (sendRes?.code === 'GMAIL_AUTH_FAILED') {
        gmailAuthFailed = true;
        gmailAuthError = failedRecord.error;
        break;
      }
      if (sendRes?.code === 'GMAIL_RATE_LIMITED') {
        rateLimited = true;
        rateLimitError = failedRecord.error;
        break;
      }
      continue;
    }

    if (!sendRes.data?.sent || !sendRes.data?.messageId) {
      const unconfirmedRecord = {
        ok: false,
        error: 'Gmail did not confirm delivery of this email.',
        code: 'GMAIL_UNCONFIRMED_SEND',
      };
      nextStatuses[email] = unconfirmedRecord;
      onItemStatus(email, unconfirmedRecord, nextStatuses, nextKeys);
      continue;
    }

    const sentRecord = {
      ok: true,
      messageId: sendRes.data.messageId,
      attachedResume: Boolean(sendRes.data?.attachedResume),
      fileName: sendRes.data?.fileName || null,
      sentAt: sendRes.data?.sentAt || new Date().toISOString(),
    };
    nextStatuses[email] = sentRecord;
    onItemStatus(email, sentRecord, nextStatuses, nextKeys);
  }

  return {
    statuses: nextStatuses,
    sendKeys: nextKeys,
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

/**
 * Allowlists only non-secret UI and recipient-level send status fields.
 * Never persists OAuth access tokens, refresh tokens, or credentials.
 */
export function sanitizePersistedAutoEmailState(state = {}) {
  const safe = state && typeof state === 'object' ? state : {};
  const emailInputs = Array.isArray(safe.emailInputs) && safe.emailInputs.length > 0
    ? safe.emailInputs.slice(0, MAX_AUTO_EMAIL_RECIPIENTS).map((v) => String(v || ''))
    : [''];

  const cleanStatuses = {};
  if (safe.sendStatusByEmail && typeof safe.sendStatusByEmail === 'object') {
    for (const [rawEmail, entry] of Object.entries(safe.sendStatusByEmail)) {
      const email = String(rawEmail || '').trim().toLowerCase();
      if (!email || !entry || typeof entry !== 'object') continue;
      if (entry.ok === true && entry.messageId) {
        cleanStatuses[email] = {
          ok: true,
          messageId: String(entry.messageId),
          attachedResume: Boolean(entry.attachedResume),
          fileName: entry.fileName ? String(entry.fileName) : null,
          sentAt: entry.sentAt ? String(entry.sentAt) : null,
        };
      } else if (entry.ok === false) {
        cleanStatuses[email] = {
          ok: false,
          error: String(entry.error || 'Could not send email.'),
          code: entry.code ? String(entry.code) : '',
        };
      }
    }
  }

  const cleanKeys = {};
  if (safe.sendKeysByEmail && typeof safe.sendKeysByEmail === 'object') {
    for (const [rawEmail, key] of Object.entries(safe.sendKeysByEmail)) {
      const email = String(rawEmail || '').trim().toLowerCase();
      if (!email || typeof key !== 'string' || !key.trim()) continue;
      cleanKeys[email] = key.trim().slice(0, 160);
    }
  }

  return {
    emailInputs,
    jobData: String(safe.jobData || ''),
    extraNotes: String(safe.extraNotes || ''),
    selectedDetectedEmails: Array.isArray(safe.selectedDetectedEmails)
      ? safe.selectedDetectedEmails.map((e) => String(e || '').trim().toLowerCase()).filter(isValidEmailAddress).slice(0, MAX_AUTO_EMAIL_RECIPIENTS)
      : [],
    serverDetectedEmails: Array.isArray(safe.serverDetectedEmails)
      ? safe.serverDetectedEmails.map((e) => String(e || '').trim().toLowerCase()).filter(isValidEmailAddress).slice(0, MAX_AUTO_EMAIL_RECIPIENTS)
      : [],
    subject: String(safe.subject || ''),
    body: String(safe.body || ''),
    extractedMeta: {
      jobTitle: String(safe.extractedMeta?.jobTitle || ''),
      companyName: String(safe.extractedMeta?.companyName || ''),
    },
    attachResume: Boolean(safe.attachResume),
    sendStatusByEmail: cleanStatuses,
    sendKeysByEmail: cleanKeys,
    updatedAt: Date.now(),
  };
}

function getDefaultStorageArea() {
  if (typeof chrome === 'undefined' || !chrome.storage) return null;
  if (chrome.storage.session && typeof chrome.storage.session.get === 'function') {
    return chrome.storage.session;
  }
  if (chrome.storage.local && typeof chrome.storage.local.get === 'function') {
    return chrome.storage.local;
  }
  return null;
}

export async function loadAutoEmailState(userId = '', storageArea = getDefaultStorageArea()) {
  if (!storageArea || typeof storageArea.get !== 'function') return null;
  const key = getAutoEmailStorageKey(userId);
  try {
    const result = await storageArea.get(key);
    if (!result || !result[key]) return null;
    return sanitizePersistedAutoEmailState(result[key]);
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

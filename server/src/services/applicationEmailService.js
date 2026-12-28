import mongoose from 'mongoose';
import { RESUME_MIME_TYPES } from '../../../shared/constants.js';
import { ProfessionalProfile } from '../models/ProfessionalProfile.js';
import { Resume } from '../models/Resume.js';
import { AppError } from '../utils/appError.js';
import { runGeminiApplicationEmail } from './aiProviderService.js';
import { buildVerifiedCandidateSnapshot } from './applicationAnswerGuardService.js';
import { openResumeReadStream } from './storageService.js';

const GMAIL_DRAFTS_ENDPOINT = 'https://gmail.googleapis.com/gmail/v1/users/me/drafts';

function assertDatabaseConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new AppError(503, 'Database is currently unavailable. Please try again shortly.', {
      code: 'DATABASE_UNAVAILABLE',
    });
  }
}

function sanitizeHeaderValue(value = '') {
  return String(value || '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

function sanitizeAttachmentFileName(rawName = 'resume.pdf') {
  const cleaned = String(rawName || 'resume.pdf')
    .replace(/[\r\n"\\/:*?<>|]+/g, '_')
    .trim();
  return cleaned.slice(0, 120) || 'resume.pdf';
}

function encodeBase64Url(buffer) {
  return Buffer.from(buffer)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function foldBase64(b64) {
  return b64.match(/.{1,76}/g)?.join('\r\n') || '';
}

function encodeMimeHeaderWord(text = '') {
  const safe = sanitizeHeaderValue(text);
  if (/^[\x20-\x7E]*$/.test(safe)) return safe;
  return `=?UTF-8?B?${Buffer.from(safe, 'utf8').toString('base64')}?=`;
}

async function readStreamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

/**
 * Builds an RFC 2822 MIME message (plain text or multipart/mixed with resume attachment).
 * Strips CR/LF from headers to prevent header injection.
 */
export function buildMimeMessageWithAttachment({
  to,
  subject,
  body,
  attachment = null,
}) {
  const safeTo = sanitizeHeaderValue(to);
  const safeSubject = encodeMimeHeaderWord(subject);
  const normalizedBody = String(body || '').replace(/\r?\n/g, '\r\n');

  if (!attachment?.buffer || !attachment.fileName) {
    return [
      `To: ${safeTo}`,
      `Subject: ${safeSubject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: 8bit',
      '',
      normalizedBody,
    ].join('\r\n');
  }

  const boundary = `autofy_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const safeFileName = sanitizeAttachmentFileName(attachment.fileName);
  const mimeType =
    attachment.mimeType === RESUME_MIME_TYPES.DOCX
      ? RESUME_MIME_TYPES.DOCX
      : RESUME_MIME_TYPES.PDF;
  const encodedFile = foldBase64(attachment.buffer.toString('base64'));

  return [
    `To: ${safeTo}`,
    `Subject: ${safeSubject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    normalizedBody,
    '',
    `--${boundary}`,
    `Content-Type: ${mimeType}; name="${safeFileName}"`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename="${safeFileName}"`,
    '',
    encodedFile,
    '',
    `--${boundary}--`,
  ].join('\r\n');
}

const EMAIL_EXTRACT_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g;
const HIRING_EMAIL_PRIORITY_RE = /^(hr|hiring|careers?|jobs?|talent|recruit(er|ing|ment)?|people|apply|team|hello|contact|founder|ceo|cto)@/i;
const IGNORED_EMAIL_RE = /^(noreply|no-reply|donotreply|do-not-reply|privacy|legal|abuse|security|billing|support@example\.)/i;

/**
 * Extracts real, deduplicated contact email addresses literally present in text.
 * Ranks hiring/recruiter addresses first and never invents or guesses addresses.
 */
export function extractContactEmailsFromText(text = '') {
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
    .map((item) => item.email)
    .slice(0, 10);
}

/**
 * Generates a tailored, factual job application email using Gemini,
 * the authenticated user's profile, and their uploaded resume.
 */
export async function generateApplicationEmail(
  {
    userId,
    recipientEmail = '',
    recipientEmails = [],
    jobTitle = '',
    companyName = '',
    jobDescription = '',
    notes = '',
  },
  {
    ProfileModel = ProfessionalProfile,
    ResumeModel = Resume,
    aiRunner = runGeminiApplicationEmail,
  } = {}
) {
  assertDatabaseConnected();

  const [profileDoc, resumeDoc] = await Promise.all([
    ProfileModel.findOne({ userId }).lean(),
    ResumeModel.findOne({ userId }).select('+storedFileKey').lean(),
  ]);

  const snapshot = buildVerifiedCandidateSnapshot(profileDoc, resumeDoc?.parsedData || null);
  if (!snapshot.hasEvidence) {
    throw new AppError(
      400,
      'Upload a resume or complete your profile before generating an application email.',
      { code: 'INSUFFICIENT_PROFILE_DATA' }
    );
  }

  const combinedSourceText = `${jobDescription}\n${notes}`;
  const regexEmails = extractContactEmailsFromText(combinedSourceText);
  const manualEmails = Array.from(
    new Set(
      [recipientEmail, ...(Array.isArray(recipientEmails) ? recipientEmails : [])]
        .map((e) => String(e || '').trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    )
  );

  const hasResume = Boolean(resumeDoc?.storedFileKey);
  const aiResult = await aiRunner({
    recipientEmail: manualEmails[0] || regexEmails[0] || '',
    jobTitle,
    companyName,
    jobDescription,
    notes,
    snapshot,
    hasResume,
  });

  // Strict grounding check: keep AI-reported emails ONLY if they literally appear in user input.
  const sourceLower = combinedSourceText.toLowerCase();
  const verifiedAiEmails = (Array.isArray(aiResult.extractedRecipientEmails)
    ? aiResult.extractedRecipientEmails
    : []
  )
    .map((e) => String(e || '').trim().toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && sourceLower.includes(e));

  const extractedRecipientEmails = Array.from(new Set([...regexEmails, ...verifiedAiEmails])).slice(0, 10);

  return {
    subject: sanitizeHeaderValue(aiResult.subject),
    body: String(aiResult.body || '').trim(),
    evidenceSources: aiResult.evidenceSources || [],
    warnings: aiResult.warnings || [],
    extracted: {
      jobTitle: String(aiResult.extractedJobTitle || jobTitle || '').trim(),
      companyName: String(aiResult.extractedCompanyName || companyName || '').trim(),
      recipientEmails: extractedRecipientEmails,
    },
    resolvedRecipients: manualEmails.length > 0 ? manualEmails : extractedRecipientEmails,
    resume: hasResume
      ? {
          available: true,
          fileName: resumeDoc.originalFileName || 'resume.pdf',
          mimeType: resumeDoc.mimeType || RESUME_MIME_TYPES.PDF,
          sizeBytes: resumeDoc.fileSizeBytes || 0,
        }
      : {
          available: false,
          fileName: null,
          mimeType: null,
          sizeBytes: 0,
        },
    meta: {
      provider: aiResult.provider || 'gemini',
      model: aiResult.model || null,
    },
  };
}

/**
 * Creates a real Gmail draft via the Gmail REST API using the user's OAuth
 * `gmail.compose` token. Reads the authenticated user's private saved resume
 * directly from storage and attaches it when `attachResume` is true.
 * Never sends emails automatically and never persists the Gmail token.
 */
export async function createGmailDraft(
  { userId, recipientEmail, subject, body, gmailAccessToken, attachResume = true },
  {
    ResumeModel = Resume,
    openStream = openResumeReadStream,
    fetchImpl = globalThis.fetch,
  } = {}
) {
  assertDatabaseConnected();

  let attachment = null;
  let resumeMeta = { attached: false, fileName: null };

  if (attachResume) {
    const resumeDoc = await ResumeModel.findOne({ userId }).select('+storedFileKey').lean();
    if (resumeDoc?.storedFileKey) {
      const stream = await openStream(resumeDoc.storedFileKey);
      const buffer = await readStreamToBuffer(stream);
      attachment = {
        fileName: resumeDoc.originalFileName || 'resume.pdf',
        mimeType: resumeDoc.mimeType || RESUME_MIME_TYPES.PDF,
        buffer,
      };
      resumeMeta = {
        attached: true,
        fileName: sanitizeAttachmentFileName(attachment.fileName),
      };
    }
  }

  const mimeMessage = buildMimeMessageWithAttachment({
    to: recipientEmail,
    subject,
    body,
    attachment,
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);
  let response;
  try {
    response = await fetchImpl(GMAIL_DRAFTS_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${gmailAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          raw: encodeBase64Url(Buffer.from(mimeMessage, 'utf8')),
        },
      }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new AppError(504, 'Gmail draft request timed out. Please try again.', {
        code: 'GMAIL_TIMEOUT',
      });
    }
    throw new AppError(502, 'Unable to reach Gmail API right now.', {
      code: 'GMAIL_UNREACHABLE',
    });
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new AppError(
        403,
        'Gmail draft permission was denied or expired. Reconnect Gmail access and verify Gmail API is enabled in Google Cloud.',
        { code: 'GMAIL_AUTH_FAILED' }
      );
    }
    if (response.status === 429) {
      throw new AppError(429, 'Gmail API rate limit reached. Please try again shortly.', {
        code: 'GMAIL_RATE_LIMITED',
      });
    }
    throw new AppError(502, 'Gmail API could not create the draft. Please try again.', {
      code: 'GMAIL_PROVIDER_ERROR',
    });
  }

  const payload = await response.json();
  return {
    draftId: payload?.id || null,
    messageId: payload?.message?.id || null,
    attachedResume: resumeMeta.attached,
    fileName: resumeMeta.fileName,
    gmailDraftUrl: 'https://mail.google.com/mail/#drafts',
  };
}

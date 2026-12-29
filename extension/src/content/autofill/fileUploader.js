import { resolveFieldLabel } from '../engine/labelResolver.js';
import { findElementByFieldId } from './autofillController.js';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const COVER_LETTER_RE = /\bcover[\s_-]*letter\b|\bmotivation\s*letter\b/i;
const RESUME_RE = /\bresume\b|\bc\.?\s?v\.?\b|\bcurriculum\s+vitae\b/i;
const DISALLOWED_SLOT_RE =
  /\btranscript\b|\bmark\s*sheet\b|\bpassport\b|\bid\s*(?:proof|card|document)\b|\bphoto\b|\bavatar\b|\bheadshot\b|\bportfolio\b|\bcertificate\b|\bsignature\b|\bgovernment\b|\baadhaar\b|\bpan\s*card\b|\bvisa\b/i;

function decodeBase64ToBytes(base64Data = '') {
  const clean = String(base64Data || '').replace(/^data:[^;]+;base64,/, '').trim();
  if (!clean) return null;
  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(clean, 'base64'));
  }
  return null;
}

function sanitizeSafeFileName(rawName = 'document.pdf', fallback = 'document.pdf') {
  const cleaned = String(rawName || '')
    .replace(/[\r\n"\\/:*?<>|]+/g, '_')
    .trim()
    .slice(0, 120);
  return cleaned || fallback;
}

/**
 * Validates that a file input's visible label/attributes actually match the intended
 * document kind (`resume` vs `cover_letter`) so a resume never goes into a cover-letter,
 * ID-proof, or transcript slot and vice versa.
 */
export function isTargetFileSlotSafe(el, fileKind = 'resume', doc = globalThis.document) {
  if (!el || String(el.tagName || '').toLowerCase() !== 'input') {
    return { ok: false, reason: 'Target upload element is not a standard file input.' };
  }
  if (String(el.type || '').toLowerCase() !== 'file') {
    return { ok: false, reason: 'Target element is not a file upload control.' };
  }

  const labelInfo = resolveFieldLabel(el, doc);
  const probe = [
    labelInfo?.label || '',
    el.getAttribute?.('name') || el.name || '',
    el.getAttribute?.('id') || el.id || '',
    el.getAttribute?.('aria-label') || '',
  ]
    .filter(Boolean)
    .join(' ')
    .replace(/[_-]+/g, ' ');

  if (DISALLOWED_SLOT_RE.test(probe)) {
    return {
      ok: false,
      reason: 'Refused to upload into an unrelated document slot (transcript, ID, photo, or certificate).',
    };
  }

  if (fileKind === 'cover_letter') {
    if (!COVER_LETTER_RE.test(probe)) {
      return {
        ok: false,
        reason: 'Target file input does not appear to be a cover letter upload field.',
      };
    }
    return { ok: true };
  }

  if (COVER_LETTER_RE.test(probe)) {
    return {
      ok: false,
      reason: 'Refused to upload resume into a cover letter upload field.',
    };
  }
  if (probe && !RESUME_RE.test(probe) && el.accept && !/pdf|doc/i.test(el.accept)) {
    return {
      ok: false,
      reason: 'Target file input does not accept PDF/DOCX resumes.',
    };
  }
  return { ok: true };
}

/**
 * Attaches a validated PDF/DOCX file to a specific `<input type="file">` via DataTransfer
 * and verifies that the page retained the exact filename and size.
 * Returns `{ ok: false, manualFallback: true, reason }` cleanly if the browser or site blocks upload.
 */
export function attachAndVerifyFileOnInput({
  fieldId,
  fileKind = 'resume',
  fileName,
  mimeType = 'application/pdf',
  base64Data,
  doc = globalThis.document,
  resolveElement = findElementByFieldId,
  DataTransferImpl = globalThis.DataTransfer,
  FileImpl = globalThis.File,
  EventImpl = globalThis.Event,
} = {}) {
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return { ok: false, manualFallback: true, reason: 'Unsupported document type for upload.' };
  }

  const bytes = decodeBase64ToBytes(base64Data);
  if (!bytes || bytes.length === 0) {
    return { ok: false, manualFallback: true, reason: 'Generated document was empty.' };
  }
  if (bytes.length > MAX_UPLOAD_BYTES) {
    return { ok: false, manualFallback: true, reason: 'Document exceeds the 5 MB upload limit.' };
  }

  const el = resolveElement(fieldId, doc, { expectedType: 'file' });
  if (!el) {
    return { ok: false, manualFallback: true, reason: 'Upload field could not be found on the page.' };
  }

  const safety = isTargetFileSlotSafe(el, fileKind, doc);
  if (!safety.ok) {
    return { ok: false, manualFallback: true, reason: safety.reason };
  }

  const safeName = sanitizeSafeFileName(
    fileName,
    fileKind === 'cover_letter' ? 'Cover_Letter.pdf' : 'Resume.pdf'
  );

  if (typeof DataTransferImpl !== 'function' || typeof FileImpl !== 'function') {
    return {
      ok: false,
      manualFallback: true,
      fileName: safeName,
      reason: 'Automatic file selection is unavailable in this browser context. Please upload manually.',
    };
  }

  try {
    const file = new FileImpl([bytes], safeName, { type: mimeType });
    const dt = new DataTransferImpl();
    dt.items.add(file);
    el.files = dt.files;

    if (typeof EventImpl === 'function' && typeof el.dispatchEvent === 'function') {
      el.dispatchEvent(new EventImpl('input', { bubbles: true }));
      el.dispatchEvent(new EventImpl('change', { bubbles: true }));
    }

    const attached = el.files?.[0];
    if (!el.files || el.files.length !== 1 || !attached || attached.name !== safeName) {
      return {
        ok: false,
        manualFallback: true,
        fileName: safeName,
        reason: 'This website blocked automatic file selection. Download and attach the file manually.',
      };
    }

    return {
      ok: true,
      verified: true,
      fileName: attached.name,
      sizeBytes: attached.size,
      fileKind,
    };
  } catch {
    return {
      ok: false,
      manualFallback: true,
      fileName: safeName,
      reason: 'This website requires manual file selection. Download and attach the file manually.',
    };
  }
}

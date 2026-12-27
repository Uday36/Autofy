import path from 'node:path';
import mammoth from 'mammoth';
import {
  RESUME_MAX_FILE_SIZE_BYTES,
  RESUME_MIME_TYPES,
} from '../../../shared/constants.js';
import { AppError } from '../utils/appError.js';

const PDF_SIGNATURE = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // "%PDF-"
const ZIP_SIGNATURES = [
  Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  Buffer.from([0x50, 0x4b, 0x05, 0x06]),
  Buffer.from([0x50, 0x4b, 0x07, 0x08]),
];

const EXTENSION_MIME_MAP = Object.freeze({
  pdf: RESUME_MIME_TYPES.PDF,
  docx: RESUME_MIME_TYPES.DOCX,
});

export function sanitizeDisplayFileName(rawName, fallbackExtension = 'pdf') {
  const baseName = path.basename(String(rawName || '').replace(/\\/g, '/'));
  // Strip control characters, path separators, quotes, and header-breaking chars.
  const cleaned = baseName
    .replace(/[\x00-\x1f\x7f"<>:|?*]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return `resume.${fallbackExtension}`;
  }

  if (cleaned.length <= 180) {
    return cleaned;
  }

  const ext = path.extname(cleaned);
  const stem = cleaned.slice(0, Math.max(1, 180 - ext.length));
  return `${stem}${ext}`;
}

function hasPdfMagicBytes(buffer) {
  return buffer.length >= PDF_SIGNATURE.length && buffer.subarray(0, 5).equals(PDF_SIGNATURE);
}

function hasZipMagicBytes(buffer) {
  if (buffer.length < 4) {
    return false;
  }
  const head = buffer.subarray(0, 4);
  return ZIP_SIGNATURES.some((sig) => head.equals(sig));
}

export function validateResumeUpload({
  originalName,
  mimeType,
  buffer,
  maxBytes = RESUME_MAX_FILE_SIZE_BYTES,
}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError(400, 'The uploaded file is empty.', { code: 'EMPTY_FILE' });
  }

  if (buffer.length > maxBytes) {
    const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    throw new AppError(413, `Resume file exceeds the maximum allowed size of ${maxMb} MB.`, {
      code: 'FILE_TOO_LARGE',
    });
  }

  const rawExt = path.extname(String(originalName || '')).replace(/^\./, '').toLowerCase();
  if (!EXTENSION_MIME_MAP[rawExt]) {
    throw new AppError(400, 'Only PDF (.pdf) and DOCX (.docx) files are supported.', {
      code: 'INVALID_FILE_TYPE',
    });
  }

  const expectedMime = EXTENSION_MIME_MAP[rawExt];
  const normalizedMime = String(mimeType || '').trim().toLowerCase();
  if (normalizedMime !== expectedMime) {
    throw new AppError(
      400,
      'File MIME type does not match its extension. Upload a valid PDF or DOCX file.',
      { code: 'MIME_TYPE_MISMATCH' }
    );
  }

  if (rawExt === 'pdf' && !hasPdfMagicBytes(buffer)) {
    throw new AppError(400, 'File content is not a valid PDF document.', {
      code: 'INVALID_FILE_SIGNATURE',
    });
  }

  if (rawExt === 'docx' && !hasZipMagicBytes(buffer)) {
    throw new AppError(400, 'File content is not a valid DOCX document.', {
      code: 'INVALID_FILE_SIGNATURE',
    });
  }

  return {
    fileExtension: rawExt,
    mimeType: expectedMime,
    originalFileName: sanitizeDisplayFileName(originalName, rawExt),
  };
}

async function extractTextFromPdf(buffer) {
  let pdfjsLib;
  try {
    pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  } catch {
    throw new AppError(500, 'PDF parsing engine is unavailable on the server.', {
      code: 'PDF_PARSER_UNAVAILABLE',
    });
  }

  let loadingTask;
  let pdfDocument;

  try {
    // Copy bytes into an isolated Uint8Array because pdfjs-dist v4 may transfer/detach
    // the underlying ArrayBuffer, which would empty the caller's Buffer before saving/hashing.
    const data = Uint8Array.from(buffer);
    loadingTask = pdfjsLib.getDocument({
      data,
      useSystemFonts: true,
      disableFontFace: true,
      isEvalSupported: false,
      verbosity: 0,
    });

    pdfDocument = await loadingTask.promise;
    const pages = [];

    for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum += 1) {
      const page = await pdfDocument.getPage(pageNum);
      const textContent = await page.getTextContent();
      const lines = [];
      let currentLine = '';
      let lastY = null;

      for (const item of textContent.items || []) {
        const str = typeof item?.str === 'string' ? item.str : '';
        const y = Array.isArray(item?.transform) ? item.transform[5] : null;

        if (lastY !== null && y !== null && Math.abs(y - lastY) > 2.5) {
          if (currentLine.trim()) {
            lines.push(currentLine.trim());
          }
          currentLine = '';
        }

        if (str) {
          currentLine += currentLine && !currentLine.endsWith(' ') && !str.startsWith(' ')
            ? ` ${str}`
            : str;
        }

        if (item?.hasEOL) {
          if (currentLine.trim()) {
            lines.push(currentLine.trim());
          }
          currentLine = '';
          lastY = null;
        } else if (y !== null) {
          lastY = y;
        }
      }

      if (currentLine.trim()) {
        lines.push(currentLine.trim());
      }

      if (lines.length > 0) {
        pages.push(lines.join('\n'));
      }
    }

    return pages.join('\n\n').trim();
  } catch (error) {
    const msg = String(error?.name || error?.message || '').toLowerCase();
    if (msg.includes('password')) {
      throw new AppError(
        422,
        'Password-protected PDF files cannot be parsed. Upload an unprotected PDF.',
        { code: 'ENCRYPTED_PDF' }
      );
    }

    throw new AppError(
      422,
      'This PDF file appears corrupted or unreadable. Please export it again and retry.',
      { code: 'CORRUPTED_FILE' }
    );
  } finally {
    if (pdfDocument && typeof pdfDocument.destroy === 'function') {
      await pdfDocument.destroy().catch(() => {});
    }
    if (loadingTask && typeof loadingTask.destroy === 'function') {
      await loadingTask.destroy().catch(() => {});
    }
  }
}

async function extractTextFromDocx(buffer) {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return String(result?.value || '').trim();
  } catch {
    throw new AppError(
      422,
      'This DOCX file appears corrupted or unreadable. Please re-save it as .docx and retry.',
      { code: 'CORRUPTED_FILE' }
    );
  }
}

export async function extractTextFromResumeBuffer({ buffer, fileExtension }) {
  const rawText =
    fileExtension === 'pdf'
      ? await extractTextFromPdf(buffer)
      : await extractTextFromDocx(buffer);

  const normalized = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!normalized || normalized.length < 10) {
    throw new AppError(
      422,
      'No readable text could be extracted from this file. Scanned or image-only resumes are not supported yet.',
      { code: 'NO_READABLE_TEXT' }
    );
  }

  return normalized;
}

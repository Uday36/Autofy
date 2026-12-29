import { isCoverLetterField } from '../../content/autofill/fieldMatcher.js';
import {
  buildCleanDocumentFileName,
  getJobDocumentBinding,
  resolveActiveResumeForContext,
  saveJobDocumentBinding,
  verifyDocumentForContext,
} from '../../services/jobDocumentStore.js';

/**
 * Converts a Blob into a raw base64 string safe to send over chrome.tabs.sendMessage.
 */
export async function blobToBase64(blob) {
  if (!blob) return '';
  if (typeof blob.arrayBuffer === 'function') {
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }
  return '';
}

/**
 * Formats a structured backend CoverLetter document into clean natural plain text
 * suitable for filling a cover-letter <textarea> or text field directly.
 */
export function formatCoverLetterText(letterContent = {}) {
  const parts = [];
  if (letterContent.salutation) {
    parts.push(String(letterContent.salutation).trim());
  }
  for (const p of letterContent.paragraphs || []) {
    const clean = String(p || '').trim();
    if (clean) parts.push(clean);
  }
  const closing = [
    String(letterContent.signOff || '').trim(),
    String(letterContent.signatureName || '').trim(),
  ]
    .filter(Boolean)
    .join('\n');
  if (closing) parts.push(closing);
  return parts.join('\n\n').trim();
}

/**
 * Splits detected fields into resume upload field(s) and cover letter text/file fields
 * (including both required and optional fields).
 */
export function findDocumentFields(fields = []) {
  const resumeUploadFields = [];
  const coverLetterTextFields = [];
  const coverLetterFileFields = [];

  for (const field of Array.isArray(fields) ? fields : []) {
    if (!field || !field.id) continue;
    const type = String(field.type || '').toLowerCase();
    if (isCoverLetterField(field)) {
      if (type === 'file') {
        coverLetterFileFields.push(field);
      } else if (type === 'textarea' || type === 'text' || type === '') {
        coverLetterTextFields.push(field);
      }
      continue;
    }
    if (type === 'file' && field.category === 'resume_upload') {
      resumeUploadFields.push(field);
    }
  }

  return {
    resumeUploadFields,
    coverLetterTextFields,
    coverLetterFileFields,
    hasCoverLetterField: coverLetterTextFields.length > 0 || coverLetterFileFields.length > 0,
  };
}

/**
 * Resolves and automatically uploads the correct resume (job-specific if explicitly
 * chosen & verified for THIS exact `jobContextId`, otherwise the original uploaded resume).
 * Never overwrites the original resume and never uploads another job's document.
 */
export async function runContextResumeUpload({
  userId,
  jobContextId,
  originalResume,
  targetTabId,
  resumeUploadFields = [],
  downloadOriginal,
  downloadJobSpecific,
  uploadFile,
  storageArea,
}) {
  if (!resumeUploadFields.length || !targetTabId) {
    return { attempted: false, ok: false, results: [] };
  }

  const activeDoc = await resolveActiveResumeForContext(userId, jobContextId, originalResume, {
    storageArea,
  });

  if (!activeDoc.resumeId && !originalResume) {
    return { attempted: false, ok: false, results: [], reason: 'No resume uploaded yet.' };
  }

  const verification = await verifyDocumentForContext(
    userId,
    {
      jobContextId,
      optimizedResumeId: activeDoc.isJobSpecific ? activeDoc.optimizedResumeId : null,
    },
    { storageArea }
  );

  if (!verification.ok) {
    return {
      attempted: true,
      ok: false,
      manualFallback: true,
      reason: verification.error,
      fileName: originalResume?.originalFileName || 'Resume.pdf',
      isJobSpecific: false,
      results: [],
    };
  }

  const downloadRes = activeDoc.isJobSpecific
    ? await downloadJobSpecific(activeDoc.optimizedResumeId)
    : await downloadOriginal();

  if (!downloadRes?.ok || !downloadRes.blob) {
    return {
      attempted: true,
      ok: false,
      manualFallback: true,
      fileName: activeDoc.fileName,
      isJobSpecific: activeDoc.isJobSpecific,
      reason: downloadRes?.error || 'Could not retrieve resume file for upload.',
      status: downloadRes?.status,
      results: [],
    };
  }

  const base64Data = await blobToBase64(downloadRes.blob);
  const fileName = activeDoc.isJobSpecific
    ? activeDoc.fileName
    : downloadRes.fileName || originalResume?.originalFileName || 'Resume.pdf';
  const mimeType =
    downloadRes.blob?.type ||
    (/\.docx$/i.test(fileName)
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : 'application/pdf');

  const results = [];
  let anyVerified = false;
  let anyFallback = false;

  for (const field of resumeUploadFields.slice(0, 2)) {
    const uploadRes = await uploadFile(targetTabId, {
      fieldId: field.id,
      fileKind: 'resume',
      fileName,
      mimeType,
      base64Data,
    });
    results.push({ fieldId: field.id, label: field.label || 'Resume', fileName, ...uploadRes });
    if (uploadRes?.ok && uploadRes.verified) anyVerified = true;
    else anyFallback = true;
  }

  return {
    attempted: true,
    ok: anyVerified,
    verified: anyVerified,
    manualFallback: anyFallback && !anyVerified,
    fileName,
    isJobSpecific: activeDoc.isJobSpecific,
    results,
  };
}

/**
 * Generates (or reuses for THIS exact jobContextId only) a job-specific cover letter,
 * then returns plain text for text fields and uploads/verifies the PDF for file upload fields.
 */
export async function runContextCoverLetterAutomation({
  userId,
  jobContextId,
  jobInfo = {},
  candidateFullName = '',
  originalResume = null,
  targetTabId,
  coverLetterTextFields = [],
  coverLetterFileFields = [],
  analyzeJob,
  generateLetter,
  downloadLetterPdf,
  uploadFile,
  storageArea,
}) {
  if (!coverLetterTextFields.length && !coverLetterFileFields.length) {
    return { attempted: false, text: '', fileResult: null, coverLetterId: null };
  }

  let binding = userId && jobContextId
    ? await getJobDocumentBinding(userId, jobContextId, { storageArea })
    : null;

  let coverLetterId = binding?.coverLetterId || null;
  let coverLetterText = binding?.coverLetterText || '';
  const coverLetterFileName =
    binding?.coverLetterFileName ||
    buildCleanDocumentFileName({
      fullName: candidateFullName,
      jobTitle: jobInfo.jobTitle || '',
      kind: 'cover_letter',
    });

  // Ensure a job-specific cover letter exists (never reuses another job's cover letter).
  if (!coverLetterId || (!coverLetterText && coverLetterTextFields.length > 0)) {
    let analysisId = binding?.jobAnalysisId || jobInfo.jobAnalysisId || null;
    if (!analysisId && String(jobInfo.jobDescription || '').trim().length >= 60) {
      const analysisRes = await analyzeJob({
        jobTitle: jobInfo.jobTitle || '',
        companyName: jobInfo.companyName || '',
        location: jobInfo.location || '',
        sourceUrl: jobInfo.url || '',
        jobDescription: String(jobInfo.jobDescription).slice(0, 20000),
      });
      if (!analysisRes?.ok) {
        return {
          attempted: true,
          ok: false,
          status: analysisRes?.status,
          error: analysisRes?.error || 'Could not analyze job description for cover letter.',
          text: '',
          fileResult: null,
        };
      }
      analysisId = analysisRes.data?.analysis?.id || analysisRes.data?.id || null;
    }

    if (!analysisId) {
      return {
        attempted: true,
        ok: false,
        manualFallback: true,
        error: 'Job description is needed to generate a job-specific cover letter.',
        text: '',
        fileResult: null,
      };
    }

    const genRes = await generateLetter({
      jobAnalysisId: analysisId,
      optimizedResumeId:
        binding?.useJobSpecificResume && binding?.jobSpecificResumeId
          ? binding.jobSpecificResumeId
          : null,
    });
    if (!genRes?.ok || !genRes.data?.coverLetter?.id) {
      return {
        attempted: true,
        ok: false,
        status: genRes?.status,
        error: genRes?.error || 'Could not generate cover letter.',
        text: '',
        fileResult: null,
      };
    }

    const letterDoc = genRes.data.coverLetter;
    coverLetterId = letterDoc.id;
    coverLetterText = formatCoverLetterText(letterDoc.letterContent || {});

    if (userId && jobContextId) {
      binding = await saveJobDocumentBinding(
        userId,
        {
          jobContextId,
          jobAnalysisId: analysisId,
          companyName: jobInfo.companyName || '',
          jobTitle: jobInfo.jobTitle || '',
          originalResumeId: originalResume?.id || originalResume?._id || null,
          originalResumeFileName: originalResume?.originalFileName || null,
          coverLetterId,
          coverLetterText,
          coverLetterFileName,
          coverLetterStatus: 'generated',
        },
        { storageArea }
      );
    }
  }

  let fileResult = null;
  if (coverLetterFileFields.length > 0 && coverLetterId && targetTabId) {
    const pdfRes = await downloadLetterPdf(coverLetterId);
    if (!pdfRes?.ok || !pdfRes.blob) {
      fileResult = {
        ok: false,
        manualFallback: true,
        fileName: coverLetterFileName,
        reason: pdfRes?.error || 'Could not download cover letter PDF.',
        status: pdfRes?.status,
      };
    } else {
      const base64Data = await blobToBase64(pdfRes.blob);
      const targetField = coverLetterFileFields[0];
      const uploadRes = await uploadFile(targetTabId, {
        fieldId: targetField.id,
        fileKind: 'cover_letter',
        fileName: coverLetterFileName,
        mimeType: 'application/pdf',
        base64Data,
      });
      fileResult = {
        ...uploadRes,
        fileName: uploadRes?.fileName || coverLetterFileName,
        coverLetterId,
      };
      if (userId && jobContextId) {
        await saveJobDocumentBinding(
          userId,
          {
            jobContextId,
            coverLetterStatus: uploadRes?.ok && uploadRes.verified ? 'uploaded' : 'manual_fallback',
          },
          { storageArea }
        );
      }
    }
  }

  return {
    attempted: true,
    ok: true,
    coverLetterId,
    text: coverLetterText,
    fileName: coverLetterFileName,
    fileResult,
  };
}

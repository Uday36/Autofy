import { useCallback, useEffect, useRef, useState } from 'react';
import {
  RESUME_ALLOWED_EXTENSIONS,
  RESUME_MAX_FILE_SIZE_BYTES,
  RESUME_MIME_TYPES,
  RESUME_STATUS,
} from '../../../../shared/constants.js';
import {
  deleteCurrentResume,
  downloadResumeFile,
  fetchCurrentResume,
  uploadResumeFile,
} from '../../services/api.js';
import Banner from './ui/Banner.jsx';

const EXPECTED_MIME_BY_EXT = {
  pdf: RESUME_MIME_TYPES.PDF,
  docx: RESUME_MIME_TYPES.DOCX,
};

const FIELD_LABELS = {
  fullName: 'Full name',
  email: 'Email',
  phone: 'Phone',
  location: 'Location',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  portfolio: 'Portfolio',
  summary: 'Summary',
  skills: 'Skills',
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  certifications: 'Certifications',
  achievements: 'Achievements',
  languages: 'Languages',
};

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(isoString) {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isSafeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function validateSelectedFile(file) {
  if (!file) {
    return 'Please select a file to upload.';
  }

  const nameParts = String(file.name || '').split('.');
  const ext = nameParts.length > 1 ? nameParts.pop().toLowerCase() : '';

  if (!RESUME_ALLOWED_EXTENSIONS.includes(ext)) {
    return 'Only PDF (.pdf) and DOCX (.docx) files are supported.';
  }

  if (file.size === 0) {
    return 'The selected file is empty.';
  }

  if (file.size > RESUME_MAX_FILE_SIZE_BYTES) {
    return 'Resume file exceeds the maximum allowed size of 5 MB.';
  }

  const expectedMime = EXPECTED_MIME_BY_EXT[ext];
  if (file.type && file.type.toLowerCase() !== expectedMime) {
    return 'File MIME type does not match its extension. Please select a valid PDF or DOCX resume.';
  }

  return null;
}

function PreviewSection({ title, items }) {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  return (
    <div className="border-t border-slate-100 pt-2.5">
      <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
        {title} ({items.length})
      </h4>
      <ul className="space-y-1 text-[11px] leading-snug text-slate-700">
        {items.map((item, idx) => (
          <li key={`${title}-${idx}`} className="rounded bg-slate-50 px-2 py-1">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ResumePanel({
  embedded = false,
  onBack,
  onUnauthorized,
  onClearGlobalBanners,
  onResumeChanged,
}) {
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [resume, setResume] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  const [uploadStage, setUploadStage] = useState(null); // null | 'uploading' | 'parsing'
  const [uploadProgress, setUploadProgress] = useState(0);
  const [busyAction, setBusyAction] = useState(null); // 'download' | 'delete' | null
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadResume = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');

    const result = await fetchCurrentResume();
    if (!result.ok) {
      setLoading(false);
      if (result.status === 401 && onUnauthorized) {
        onUnauthorized(result.error);
        return;
      }
      setErrorMessage(result.error || 'Unable to load resume status.');
      return;
    }

    setResume(result.data?.resume || null);
    setLoading(false);
  }, [onUnauthorized]);

  useEffect(() => {
    loadResume();
  }, [loadResume]);

  const handleFileUpload = async (file) => {
    setErrorMessage('');
    setSuccessMessage('');
    setConfirmDelete(false);

    const validationError = validateSelectedFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setUploadProgress(0);
    setUploadStage('uploading');

    try {
      const result = await uploadResumeFile(file, {
        onProgress: (percent) => setUploadProgress(percent),
        onStageChange: (stage) => setUploadStage(stage),
      });

      if (!result.ok) {
        if (result.status === 401 && onUnauthorized) {
          onUnauthorized(result.error);
          return;
        }
        setErrorMessage(result.error || 'Unable to upload and parse resume.');
        return;
      }

      setResume(result.data.resume);
      if (onResumeChanged) onResumeChanged(result.data.resume);
      setSuccessMessage(
        result.data.replaced
          ? 'Resume replaced and parsed successfully.'
          : 'Resume uploaded and parsed successfully.'
      );
    } finally {
      setUploadStage(null);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleInputChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);

    if (uploadStage || busyAction) {
      return;
    }

    const file = event.dataTransfer?.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!uploadStage && !busyAction) {
      setDragActive(true);
    }
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
  };

  const handleDownload = async () => {
    setErrorMessage('');
    setSuccessMessage('');
    setBusyAction('download');

    try {
      const result = await downloadResumeFile();
      if (!result.ok) {
        if (result.status === 401 && onUnauthorized) {
          onUnauthorized(result.error);
          return;
        }
        setErrorMessage(result.error || 'Unable to download resume.');
        return;
      }

      const blobUrl = URL.createObjectURL(result.blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = result.fileName || resume?.originalFileName || 'resume';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async () => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setBusyAction('delete');

    try {
      const result = await deleteCurrentResume();
      if (!result.ok) {
        if (result.status === 401 && onUnauthorized) {
          onUnauthorized(result.error);
          return;
        }
        setErrorMessage(result.error || 'Unable to delete resume.');
        return;
      }

      setResume(null);
      if (onResumeChanged) onResumeChanged(null);
      setConfirmDelete(false);
      setSuccessMessage('Resume deleted.');
    } finally {
      setBusyAction(null);
    }
  };

  const isBusy = Boolean(uploadStage || busyAction);
  const parsed = resume?.parsedData;
  const contactLinks = [
    { label: 'LinkedIn', url: parsed?.links?.linkedin },
    { label: 'GitHub', url: parsed?.links?.github },
    { label: 'Portfolio', url: parsed?.links?.portfolio },
  ].filter((item) => item.url && isSafeExternalUrl(item.url));

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Your Resume</h2>
          <p className="text-[11px] text-slate-500">PDF or DOCX · Max 5 MB</p>
        </div>
        {!embedded && onBack && (
          <button
            type="button"
            onClick={onBack}
            disabled={isBusy}
            className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
          >
            Back
          </button>
        )}
      </div>

      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={successMessage} onDismiss={() => setSuccessMessage('')} />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleInputChange}
        className="hidden"
      />

      {loading ? (
        <div className="py-6 text-center">
          <div className="mx-auto mb-2 h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
          <p className="text-xs text-slate-500">Loading resume...</p>
        </div>
      ) : (
        <>
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`rounded-lg border-2 border-dashed p-3.5 text-center transition ${
              dragActive
                ? 'border-indigo-500 bg-indigo-50'
                : 'border-slate-200 bg-slate-50 hover:border-slate-300'
            }`}
          >
            {uploadStage ? (
              <div className="space-y-2 py-1">
                <p className="text-xs font-medium text-slate-800">
                  {uploadStage === 'uploading'
                    ? `Uploading resume... ${uploadProgress}%`
                    : 'Parsing resume text & structure...'}
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full bg-indigo-600 transition-all ${
                      uploadStage === 'parsing' ? 'w-full animate-pulse' : ''
                    }`}
                    style={
                      uploadStage === 'uploading' ? { width: `${uploadProgress}%` } : undefined
                    }
                  />
                </div>
              </div>
            ) : (
              <>
                <p className="text-xs font-medium text-slate-700">
                  {resume ? 'Drag & drop a new file to replace' : 'Drag & drop your resume here'}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {resume
                    ? 'Your current resume is kept if the new file fails validation.'
                    : 'Supported formats: .pdf, .docx (up to 5 MB)'}
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isBusy}
                  className="mt-2.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {resume ? 'Replace resume' : 'Browse files'}
                </button>
              </>
            )}
          </div>

          {!resume ? (
            <p className="text-center text-[11px] text-slate-400">
              No resume uploaded yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {resume.originalFileName}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {resume.fileExtension?.toUpperCase()} · {formatFileSize(resume.fileSizeBytes)} ·{' '}
                      {formatDate(resume.uploadedAt)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${
                      resume.parsingStatus === RESUME_STATUS.PARSED
                        ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                        : 'bg-amber-50 text-amber-700 ring-amber-200'
                    }`}
                  >
                    {resume.parsingStatus === RESUME_STATUS.PARSED ? 'Parsed' : resume.parsingStatus}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={isBusy}
                    className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    {busyAction === 'download' ? 'Downloading...' : 'Download'}
                  </button>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      disabled={isBusy}
                      className="rounded-md border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleDelete}
                        disabled={isBusy}
                        className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        {busyAction === 'delete' ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        disabled={isBusy}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {parsed && (
                <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2.5">
                  <div>
                    <h3 className="text-[11px] font-semibold text-slate-900">
                      Parsed Preview
                    </h3>
                    <dl className="mt-1.5 space-y-1 text-[11px]">
                      {parsed.fullName && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">Name</dt>
                          <dd className="truncate font-medium text-slate-800">{parsed.fullName}</dd>
                        </div>
                      )}
                      {parsed.email && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">Email</dt>
                          <dd className="truncate text-slate-700">{parsed.email}</dd>
                        </div>
                      )}
                      {parsed.phone && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">Phone</dt>
                          <dd className="truncate text-slate-700">{parsed.phone}</dd>
                        </div>
                      )}
                      {parsed.location && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">Location</dt>
                          <dd className="truncate text-slate-700">{parsed.location}</dd>
                        </div>
                      )}
                    </dl>

                    {contactLinks.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {contactLinks.map((item) => (
                          <a
                            key={item.label}
                            href={item.url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700 hover:bg-indigo-100"
                          >
                            {item.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  {parsed.summary && (
                    <div className="border-t border-slate-100 pt-2.5">
                      <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Summary
                      </h4>
                      <p className="text-[11px] leading-snug text-slate-700">{parsed.summary}</p>
                    </div>
                  )}

                  {parsed.skills?.length > 0 && (
                    <div className="border-t border-slate-100 pt-2.5">
                      <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Skills ({parsed.skills.length})
                      </h4>
                      <div className="flex flex-wrap gap-1">
                        {parsed.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <PreviewSection title="Experience & Internships" items={parsed.experience} />
                  <PreviewSection title="Education" items={parsed.education} />
                  <PreviewSection title="Projects" items={parsed.projects} />
                  <PreviewSection title="Certifications" items={parsed.certifications} />
                  <PreviewSection title="Achievements" items={parsed.achievements} />

                  {parsed.languages?.length > 0 && (
                    <div className="border-t border-slate-100 pt-2.5">
                      <h4 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Languages ({parsed.languages.length})
                      </h4>
                      <p className="text-[11px] text-slate-700">{parsed.languages.join(', ')}</p>
                    </div>
                  )}

                  {resume.missingFields?.length > 0 && (
                    <div className="border-t border-slate-100 pt-2">
                      <p className="text-[10px] text-slate-400">
                        Not found in resume:{' '}
                        {resume.missingFields.map((f) => FIELD_LABELS[f] || f).join(', ')}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

import { useEffect, useState } from 'react';
import { EXTENSION_MESSAGES } from '../../../../../shared/constants.js';
import {
  createGmailDraft,
  generateApplicationEmail,
} from '../../../services/api.js';
import Banner from '../ui/Banner.jsx';
import { IconCheckCircle, IconMail } from '../ui/Icons.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';

export default function AutoEmailScreen({
  resume = null,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [notes, setNotes] = useState('');

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachResume, setAttachResume] = useState(Boolean(resume));
  const [resumeInfo, setResumeInfo] = useState(
    resume
      ? { available: true, fileName: resume.originalFileName || 'resume.pdf' }
      : { available: false, fileName: null }
  );
  const [warnings, setWarnings] = useState([]);
  const [draftResult, setDraftResult] = useState(null);

  const [busy, setBusy] = useState(null); // 'generate' | 'draft' | null
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (resume) {
      setResumeInfo({
        available: true,
        fileName: resume.originalFileName || 'resume.pdf',
      });
      setAttachResume(true);
    }
  }, [resume]);

  const handleGenerate = async (event) => {
    if (event) event.preventDefault();
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setDraftResult(null);

    if (jobDescription.trim().length < 10) {
      setErrorMessage('Enter the job description or role details (at least 10 characters).');
      return;
    }

    setBusy('generate');
    try {
      const res = await generateApplicationEmail({
        recipientEmail: recipientEmail.trim(),
        jobTitle: jobTitle.trim(),
        companyName: companyName.trim(),
        jobDescription: jobDescription.trim(),
        notes: notes.trim(),
      });
      if (!res.ok) {
        if (res.status === 401 && onUnauthorized) {
          onUnauthorized(res.error);
          return;
        }
        setErrorMessage(res.error || 'Could not generate application email.');
        return;
      }

      setSubject(res.data?.subject || '');
      setBody(res.data?.body || '');
      setWarnings(Array.isArray(res.data?.warnings) ? res.data.warnings : []);
      if (res.data?.resume) {
        setResumeInfo(res.data.resume);
        setAttachResume(Boolean(res.data.resume.available));
      }
      setSuccessMessage('Email draft generated. Review or edit below, then create your Gmail draft.');
    } finally {
      setBusy(null);
    }
  };

  const handleCreateGmailDraft = async () => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setDraftResult(null);

    const trimmedEmail = recipientEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Enter a valid recipient email address before creating a Gmail draft.');
      return;
    }
    if (!subject.trim() || !body.trim()) {
      setErrorMessage('Generate or enter both a subject and email body.');
      return;
    }

    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
      setErrorMessage('Gmail draft integration requires running Autofy as a Chrome extension.');
      return;
    }

    setBusy('draft');
    try {
      const authRes = await chrome.runtime.sendMessage({
        type: EXTENSION_MESSAGES.GMAIL_CONNECT,
      });
      if (!authRes?.ok || !authRes.accessToken) {
        setErrorMessage(authRes?.error || 'Gmail authorization was not completed.');
        return;
      }

      const draftRes = await createGmailDraft({
        recipientEmail: trimmedEmail,
        subject: subject.trim(),
        body: body.trim(),
        gmailAccessToken: authRes.accessToken,
        attachResume: Boolean(attachResume && resumeInfo.available),
      });

      if (!draftRes.ok) {
        if (draftRes.status === 401 && onUnauthorized) {
          onUnauthorized(draftRes.error);
          return;
        }
        setErrorMessage(draftRes.error || 'Could not create Gmail draft.');
        return;
      }

      setDraftResult(draftRes.data);
      setSuccessMessage(
        draftRes.data?.attachedResume
          ? `Gmail draft created with ${draftRes.data.fileName} attached. Review and send in Gmail.`
          : 'Gmail draft created. Review and send manually in Gmail.'
      );
    } catch {
      setErrorMessage('Unable to connect to Gmail right now.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-3">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={successMessage} onDismiss={() => setSuccessMessage('')} />
      )}

      <form
        onSubmit={handleGenerate}
        className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <IconMail className="h-3.5 w-3.5 text-indigo-600" />
            <h2 className="text-[11px] font-semibold text-slate-900">Job &amp; Recipient</h2>
          </div>
          <StatusBadge
            label={resumeInfo.available ? 'Resume ready' : 'No resume'}
            tone={resumeInfo.available ? 'emerald' : 'amber'}
            dot={false}
          />
        </div>

        <label className="block space-y-1">
          <span className="text-[10px] font-medium text-slate-600">Recipient Email</span>
          <input
            type="email"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="hiring@company.com"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-[10px] font-medium text-slate-600">Company (optional)</span>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme Inc."
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[10px] font-medium text-slate-600">Role (optional)</span>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Software Engineer"
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-[10px] font-medium text-slate-600">Job Description / Details</span>
          <textarea
            rows={4}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job post or key details about the role..."
            className="w-full resize-none rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[10px] font-medium text-slate-600">Extra Notes (optional)</span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Mention referral or portfolio project"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </label>

        <button
          type="submit"
          disabled={busy !== null}
          className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60"
        >
          {busy === 'generate' ? 'Generating email...' : 'Generate Email'}
        </button>
      </form>

      {(subject || body) && (
        <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
          <h3 className="text-[11px] font-semibold text-slate-900">Review Email Draft</h3>

          {warnings.length > 0 && (
            <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] text-amber-800">
              {warnings[0]}
            </p>
          )}

          <label className="block space-y-1">
            <span className="text-[10px] font-medium text-slate-600">Subject</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[10px] font-medium text-slate-600">Body</span>
            <textarea
              rows={7}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full resize-y rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </label>

          {resumeInfo.available && (
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-700">
              <input
                type="checkbox"
                checked={attachResume}
                onChange={(e) => setAttachResume(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-indigo-600"
              />
              <span className="truncate">Attach resume ({resumeInfo.fileName})</span>
            </label>
          )}

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleCreateGmailDraft}
            className="w-full rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-60"
          >
            {busy === 'draft' ? 'Creating Gmail draft...' : 'Create Gmail Draft'}
          </button>

          <p className="text-[10px] text-slate-500">
            Autofy only creates a draft using Google&apos;s compose-only permission. You review and send manually in Gmail.
          </p>

          {draftResult?.gmailDraftUrl && (
            <a
              href={draftResult.gmailDraftUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-800 transition hover:bg-emerald-100"
            >
              <IconCheckCircle className="h-3.5 w-3.5" />
              Open Gmail Drafts
            </a>
          )}
        </section>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { EXTENSION_MESSAGES } from '../../../../../shared/constants.js';
import {
  createGmailDraft,
  generateApplicationEmail,
} from '../../../services/api.js';
import {
  extractContactEmails,
  isValidEmailAddress,
  resolveRecipientList,
} from '../../utils/emailHelpers.js';
import Banner from '../ui/Banner.jsx';
import { IconCheckCircle, IconMail } from '../ui/Icons.jsx';

export default function AutoEmailScreen({
  resume = null,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const [emailInputs, setEmailInputs] = useState(['']);
  const [jobData, setJobData] = useState('');
  const [extraNotes, setExtraNotes] = useState('');
  const [selectedDetectedEmails, setSelectedDetectedEmails] = useState([]);
  const [serverDetectedEmails, setServerDetectedEmails] = useState([]);

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [extractedMeta, setExtractedMeta] = useState({ jobTitle: '', companyName: '' });
  const [attachResume, setAttachResume] = useState(Boolean(resume));
  const [resumeInfo, setResumeInfo] = useState(
    resume
      ? { available: true, fileName: resume.originalFileName || 'resume.pdf' }
      : { available: false, fileName: null }
  );
  const [warnings, setWarnings] = useState([]);
  const [draftStatuses, setDraftStatuses] = useState([]); // [{ email, ok, error?, gmailDraftUrl? }]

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

  // Live detection of contact emails literally present inside pasted Data.
  const localDetectedEmails = useMemo(
    () => extractContactEmails(`${jobData}\n${extraNotes}`),
    [jobData, extraNotes]
  );

  const detectedEmails = useMemo(
    () => Array.from(new Set([...localDetectedEmails, ...serverDetectedEmails])).slice(0, 10),
    [localDetectedEmails, serverDetectedEmails]
  );

  // Auto-select detected email(s) when none have been picked manually yet.
  useEffect(() => {
    if (detectedEmails.length === 0) {
      setSelectedDetectedEmails([]);
      return;
    }
    setSelectedDetectedEmails((prev) => {
      const stillValid = prev.filter((e) => detectedEmails.includes(e));
      if (stillValid.length > 0) return stillValid;
      return [detectedEmails[0]];
    });
  }, [detectedEmails]);

  const manualValidEmails = useMemo(
    () =>
      emailInputs
        .map((val) => val.trim().toLowerCase())
        .filter(isValidEmailAddress),
    [emailInputs]
  );

  const resolvedRecipients = useMemo(
    () =>
      resolveRecipientList({
        manualEmails: manualValidEmails,
        selectedDetectedEmails,
      }),
    [manualValidEmails, selectedDetectedEmails]
  );

  const updateEmailInput = (index, value) => {
    setEmailInputs((prev) => prev.map((entry, idx) => (idx === index ? value : entry)));
  };

  const addEmailInput = () => {
    setEmailInputs((prev) => (prev.length >= 10 ? prev : [...prev, '']));
  };

  const removeEmailInput = (index) => {
    setEmailInputs((prev) => (prev.length <= 1 ? [''] : prev.filter((_, idx) => idx !== index)));
  };

  const toggleDetectedEmail = (email) => {
    setSelectedDetectedEmails((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]
    );
  };

  const handleGenerate = async (event) => {
    if (event) event.preventDefault();
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setDraftStatuses([]);

    const trimmedData = jobData.trim();
    if (trimmedData.length < 10) {
      setErrorMessage('Paste job details or a job description (at least 10 characters).');
      return;
    }

    const invalidManual = emailInputs
      .map((val) => val.trim())
      .find((val) => val.length > 0 && !isValidEmailAddress(val));
    if (invalidManual) {
      setErrorMessage(`Invalid email address: ${invalidManual}`);
      return;
    }

    setBusy('generate');
    try {
      const res = await generateApplicationEmail({
        recipientEmail: resolvedRecipients[0] || '',
        recipientEmails: resolvedRecipients,
        jobDescription: trimmedData,
        notes: extraNotes.trim(),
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
      if (res.data?.extracted) {
        setExtractedMeta({
          jobTitle: res.data.extracted.jobTitle || '',
          companyName: res.data.extracted.companyName || '',
        });
        if (Array.isArray(res.data.extracted.recipientEmails)) {
          setServerDetectedEmails(res.data.extracted.recipientEmails);
        }
      }
      if (res.data?.resume) {
        setResumeInfo(res.data.resume);
        setAttachResume(Boolean(res.data.resume.available));
      }

      const recipientCount = resolvedRecipients.length || (res.data?.extracted?.recipientEmails?.length || 0);
      setSuccessMessage(
        recipientCount === 0
          ? 'Email generated. Enter a recipient email above before creating a Gmail draft.'
          : 'Email generated. Review or edit below, then create your Gmail draft.'
      );
    } finally {
      setBusy(null);
    }
  };

  const handleCreateGmailDrafts = async () => {
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');
    setDraftStatuses([]);

    if (resolvedRecipients.length === 0) {
      setErrorMessage('No recipient email found. Enter an email address above before creating a draft.');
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

      const results = [];
      let unauthorizedHit = false;
      for (const toEmail of resolvedRecipients) {
        const draftRes = await createGmailDraft({
          recipientEmail: toEmail,
          subject: subject.trim(),
          body: body.trim(),
          gmailAccessToken: authRes.accessToken,
          attachResume: Boolean(attachResume && resumeInfo.available),
        });
        if (!draftRes.ok) {
          if (draftRes.status === 401 && onUnauthorized) {
            onUnauthorized(draftRes.error);
            unauthorizedHit = true;
            break;
          }
          results.push({
            email: toEmail,
            ok: false,
            error: draftRes.error || 'Could not create draft.',
          });
        } else {
          results.push({
            email: toEmail,
            ok: true,
            attachedResume: Boolean(draftRes.data?.attachedResume),
            fileName: draftRes.data?.fileName || null,
            gmailDraftUrl: draftRes.data?.gmailDraftUrl || 'https://mail.google.com/mail/#drafts',
          });
        }
      }

      if (unauthorizedHit) return;
      setDraftStatuses(results);

      const okCount = results.filter((r) => r.ok).length;
      if (okCount === results.length) {
        setSuccessMessage(
          okCount === 1
            ? 'Gmail draft created. Review and send manually in Gmail.'
            : `${okCount} Gmail drafts created. Review and send manually in Gmail.`
        );
      } else if (okCount > 0) {
        setSuccessMessage(`Created ${okCount} of ${results.length} Gmail drafts. Check errors below.`);
      } else {
        setErrorMessage(results[0]?.error || 'Could not create Gmail drafts.');
      }
    } catch {
      setErrorMessage('Unable to connect to Gmail right now.');
    } finally {
      setBusy(null);
    }
  };

  const extractedLine = [extractedMeta.jobTitle, extractedMeta.companyName]
    .filter(Boolean)
    .join(' · ');
  const draftCount = resolvedRecipients.length;
  const anyDraftCreated = draftStatuses.some((r) => r.ok);

  return (
    <div className="space-y-3">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />
      {!errorMessage && (
        <Banner tone="success" message={successMessage} onDismiss={() => setSuccessMessage('')} />
      )}

      <form
        onSubmit={handleGenerate}
        className="space-y-3 rounded-[4px] border border-[#dcd5c8] bg-white p-3.5 shadow-[0_1px_3px_rgba(16,55,48,0.04)]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <IconMail className="h-3.5 w-3.5 text-[#114239]" />
            <h2 className="text-[12px] font-bold text-[#114239]">Auto Email</h2>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              resumeInfo.available
                ? 'bg-[#edf7f0] text-[#14532d]'
                : 'bg-amber-50 text-amber-800'
            }`}
          >
            {resumeInfo.available ? 'Resume ready' : 'No resume'}
          </span>
        </div>

        {/* First: Email (optional when pasted Data includes an email) + simple "+" directly below */}
        <div className="space-y-1.5">
          <label
            htmlFor="auto-email-recipient-0"
            className="block text-[11px] font-semibold text-[#18221f]"
          >
            Email
          </label>
          <div className="space-y-1.5">
            {emailInputs.map((val, index) => (
              <div key={index} className="flex items-center gap-1.5">
                <input
                  id={`auto-email-recipient-${index}`}
                  type="email"
                  value={val}
                  onChange={(e) => updateEmailInput(index, e.target.value)}
                  placeholder="hiring@company.com"
                  aria-label={`Recipient email ${index + 1}`}
                  className="h-9 w-full rounded-[4px] border border-[#d7d0c3] bg-white px-2.5 text-[12px] text-[#18221f] outline-none placeholder:text-[#8c8982] focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
                />
                {emailInputs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeEmailInput(index)}
                    aria-label={`Remove email ${index + 1}`}
                    title="Remove email"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#d7d0c3] bg-white text-sm text-[#5c6562] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
          {emailInputs.length < 10 && (
            <button
              type="button"
              onClick={addEmailInput}
              aria-label="Add another recipient email"
              title="Add another recipient email"
              className="inline-flex h-6 items-center gap-1 rounded-[4px] border border-[#d7d0c3] bg-[#faf8f4] px-2 text-[11px] font-semibold text-[#114239] transition hover:bg-[#f1ece2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
            >
              <span aria-hidden="true" className="text-[13px] leading-none">+</span>
              <span>Add email</span>
            </button>
          )}
        </div>

        {/* Second: Data * (required single large textarea) */}
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-[#18221f]">
            Data <span className="text-rose-600">*</span>
          </span>
          <textarea
            rows={5}
            required
            value={jobData}
            onChange={(e) => setJobData(e.target.value)}
            placeholder="Paste job description or hiring details..."
            className="w-full resize-y rounded-[4px] border border-[#d7d0c3] bg-white px-2.5 py-2 text-[12px] leading-relaxed text-[#18221f] outline-none placeholder:text-[#8c8982] focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
          />
        </label>

        {/* Automatically detected contact emails from Data (selectable, manual takes priority) */}
        {detectedEmails.length > 0 && manualValidEmails.length === 0 && (
          <div className="space-y-1 rounded-[4px] border border-[#e3dcd0] bg-[#faf8f3] px-2.5 py-2">
            <p className="text-[10px] font-semibold text-[#114239]">
              {detectedEmails.length === 1
                ? 'Detected recipient from Data:'
                : 'Detected emails from Data (select one or more):'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {detectedEmails.map((email) => {
                const selected = selectedDetectedEmails.includes(email);
                return (
                  <button
                    key={email}
                    type="button"
                    onClick={() => toggleDetectedEmail(email)}
                    aria-pressed={selected}
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                      selected
                        ? 'border-[#114239] bg-[#114239] text-white'
                        : 'border-[#d5cdbe] bg-white text-[#3b4441] hover:bg-[#f2ede2]'
                    }`}
                  >
                    {email}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Optional Extra Notes (no asterisk) */}
        <label className="block space-y-1">
          <span className="text-[11px] font-medium text-[#5c6562]">Extra Notes</span>
          <input
            type="text"
            value={extraNotes}
            onChange={(e) => setExtraNotes(e.target.value)}
            placeholder="Optional context (e.g., referral or availability)"
            className="h-9 w-full rounded-[4px] border border-[#d7d0c3] bg-white px-2.5 text-[12px] text-[#18221f] outline-none placeholder:text-[#8c8982] focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
          />
        </label>

        <button
          type="submit"
          disabled={busy !== null}
          className="h-10 w-full rounded-[4px] bg-[#114239] px-3 text-[12px] font-semibold text-white transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/40 disabled:opacity-60"
        >
          {busy === 'generate' ? 'Generating email...' : 'Generate Email'}
        </button>
      </form>

      {(subject || body) && (
        <section className="space-y-2.5 rounded-[4px] border border-[#dcd5c8] bg-white p-3.5 shadow-[0_1px_3px_rgba(16,55,48,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[12px] font-bold text-[#114239]">Review Email Draft</h3>
            {extractedLine && (
              <span className="truncate text-[10px] font-medium text-[#5c6562]">
                {extractedLine}
              </span>
            )}
          </div>

          {warnings.length > 0 && (
            <p className="rounded-[4px] border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10px] text-amber-800">
              {warnings[0]}
            </p>
          )}

          {resolvedRecipients.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 text-[10px]">
              <span className="font-semibold text-[#5c6562]">To:</span>
              {resolvedRecipients.map((addr) => (
                <span
                  key={addr}
                  className="rounded-full bg-[#edf7f0] px-2 py-0.5 font-medium text-[#14532d]"
                >
                  {addr}
                </span>
              ))}
            </div>
          )}

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[#18221f]">Subject</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-9 w-full rounded-[4px] border border-[#d7d0c3] bg-white px-2.5 text-[12px] text-[#18221f] outline-none focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold text-[#18221f]">Body</span>
            <textarea
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full resize-y rounded-[4px] border border-[#d7d0c3] bg-white px-2.5 py-2 text-[12px] leading-relaxed text-[#18221f] outline-none focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
            />
          </label>

          {resumeInfo.available && (
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#3b4441]">
              <input
                type="checkbox"
                checked={attachResume}
                onChange={(e) => setAttachResume(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#114239]"
              />
              <span className="truncate">Attach resume ({resumeInfo.fileName})</span>
            </label>
          )}

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleCreateGmailDrafts}
            className="h-10 w-full rounded-[4px] bg-[#114239] px-3 text-[12px] font-semibold text-white transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/40 disabled:opacity-60"
          >
            {busy === 'draft'
              ? 'Creating Gmail draft...'
              : draftCount > 1
                ? `Create ${draftCount} Gmail Drafts`
                : 'Create Gmail Draft'}
          </button>

          {draftStatuses.length > 0 && (
            <ul className="space-y-1 rounded-[4px] border border-[#ece6da] bg-[#faf8f4] p-2 text-[10px]">
              {draftStatuses.map((item) => (
                <li
                  key={item.email}
                  className={item.ok ? 'text-[#14532d]' : 'text-rose-700'}
                >
                  {item.ok
                    ? `✓ Draft created for ${item.email}`
                    : `× ${item.email}: ${item.error}`}
                </li>
              ))}
            </ul>
          )}

          <p className="text-[10px] text-[#6a726f]">
            Autofy only creates drafts with Google&apos;s compose-only permission. Review and send manually in Gmail.
          </p>

          {anyDraftCreated && (
            <a
              href="https://mail.google.com/mail/#drafts"
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-9 items-center justify-center gap-1.5 rounded-[4px] border border-[#cde5d3] bg-[#edf7f0] px-3 text-[11px] font-semibold text-[#14532d] transition hover:bg-[#dff1e5]"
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

import { useEffect, useMemo, useRef, useState } from 'react';
import { EXTENSION_MESSAGES } from '../../../../../shared/constants.js';
import {
  generateApplicationEmail,
  sendGmailEmail,
} from '../../../services/api.js';
import {
  AUTO_EMAIL_SEND_DELAY_MS,
  MAX_AUTO_EMAIL_RECIPIENTS,
  executeBulkEmailSend,
  extractContactEmails,
  findInvalidEmailInputs,
  formatBatchSummary,
  formatPrimarySendLabel,
  isValidEmailAddress,
  loadAutoEmailState,
  partitionSendStatuses,
  resolveRecipientList,
  saveAutoEmailState,
} from '../../utils/emailHelpers.js';
import Banner from '../ui/Banner.jsx';
import { IconMail } from '../ui/Icons.jsx';

export default function AutoEmailScreen({
  user = null,
  resume = null,
  onUnauthorized,
  onClearGlobalBanners,
}) {
  const userId = user?.id || user?._id || '';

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
  const [sendStatusByEmail, setSendStatusByEmail] = useState({});
  const [sendProgress, setSendProgress] = useState(null); // { current, total, email } | null
  const [hydrated, setHydrated] = useState(false);

  const [busy, setBusy] = useState(null); // 'generate' | 'send' | null
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Synchronous duplicate-click guard + persisted per-recipient idempotency keys.
  const sendingRef = useRef(false);
  const sendKeysRef = useRef({});
  const hydratedUserRef = useRef(null);

  // Restore non-secret Auto Email state & recipient send statuses across refreshes/navigation.
  useEffect(() => {
    let active = true;
    hydratedUserRef.current = userId;
    setHydrated(false);
    loadAutoEmailState(userId).then((saved) => {
      if (!active || hydratedUserRef.current !== userId) return;
      if (saved) {
        setEmailInputs(saved.emailInputs);
        setJobData(saved.jobData);
        setExtraNotes(saved.extraNotes);
        setSelectedDetectedEmails(saved.selectedDetectedEmails);
        setServerDetectedEmails(saved.serverDetectedEmails);
        setSubject(saved.subject);
        setBody(saved.body);
        setExtractedMeta(saved.extractedMeta);
        if (resume) {
          setAttachResume(saved.attachResume);
        }
        setSendStatusByEmail(saved.sendStatusByEmail);
        sendKeysRef.current = saved.sendKeysByEmail || {};
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist non-secret form and recipient-level sending status on change (never tokens).
  useEffect(() => {
    if (!hydrated) return;
    saveAutoEmailState(userId, {
      emailInputs,
      jobData,
      extraNotes,
      selectedDetectedEmails,
      serverDetectedEmails,
      subject,
      body,
      extractedMeta,
      attachResume,
      sendStatusByEmail,
      sendKeysByEmail: sendKeysRef.current,
    });
  }, [
    hydrated,
    userId,
    emailInputs,
    jobData,
    extraNotes,
    selectedDetectedEmails,
    serverDetectedEmails,
    subject,
    body,
    extractedMeta,
    attachResume,
    sendStatusByEmail,
  ]);

  const resumeSetRef = useRef(Boolean(resume));

  useEffect(() => {
    if (resume) {
      setResumeInfo({
        available: true,
        fileName: resume.originalFileName || 'resume.pdf',
      });
      if (!resumeSetRef.current) {
        resumeSetRef.current = true;
        setAttachResume(true);
      }
    }
  }, [resume]);

  // Live detection of contact emails literally present inside pasted Data.
  const localDetectedEmails = useMemo(
    () => extractContactEmails(`${jobData}\n${extraNotes}`),
    [jobData, extraNotes]
  );

  const detectedEmails = useMemo(
    () =>
      Array.from(new Set([...localDetectedEmails, ...serverDetectedEmails])).slice(
        0,
        MAX_AUTO_EMAIL_RECIPIENTS
      ),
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

  const invalidManualEmails = useMemo(
    () => findInvalidEmailInputs(emailInputs),
    [emailInputs]
  );

  const invalidManualSet = useMemo(
    () => new Set(invalidManualEmails.map((v) => v.toLowerCase())),
    [invalidManualEmails]
  );

  const manualValidEmails = useMemo(
    () =>
      Array.from(
        new Set(
          emailInputs
            .map((val) => val.trim().toLowerCase())
            .filter(isValidEmailAddress)
        )
      ),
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

  const { sent: sentRecipients, failed: failedRecipients, pending: pendingRecipients } = useMemo(
    () => partitionSendStatuses(resolvedRecipients, sendStatusByEmail),
    [resolvedRecipients, sendStatusByEmail]
  );

  const summaryText = useMemo(
    () =>
      formatBatchSummary({
        sentCount: sentRecipients.length,
        failedCount: failedRecipients.length,
      }),
    [sentRecipients.length, failedRecipients.length]
  );

  const updateEmailInput = (index, value) => {
    setEmailInputs((prev) => prev.map((entry, idx) => (idx === index ? value : entry)));
  };

  const addEmailInput = () => {
    setEmailInputs((prev) =>
      prev.length >= MAX_AUTO_EMAIL_RECIPIENTS ? prev : [...prev, '']
    );
  };

  const removeEmailInput = (index) => {
    setEmailInputs((prev) => (prev.length <= 1 ? [''] : prev.filter((_, idx) => idx !== index)));
  };

  const toggleDetectedEmail = (email) => {
    setSelectedDetectedEmails((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]
    );
  };

  const validateBeforeBatch = () => {
    if (invalidManualEmails.length > 0) {
      const label =
        invalidManualEmails.length === 1
          ? `Invalid email address: ${invalidManualEmails[0]}`
          : `Invalid email addresses: ${invalidManualEmails.join(', ')}`;
      setErrorMessage(label);
      return false;
    }
    if (resolvedRecipients.length === 0) {
      setErrorMessage('Enter at least one valid recipient email address.');
      return false;
    }
    if (!subject.trim() || !body.trim()) {
      setErrorMessage('Generate or enter both a subject and email body.');
      return false;
    }
    return true;
  };

  const handleGenerate = async (event) => {
    if (event) event.preventDefault();
    if (busy !== null) return;
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');

    const trimmedData = jobData.trim();
    if (trimmedData.length < 10) {
      setErrorMessage('Paste job details or a job description (at least 10 characters).');
      return;
    }

    if (invalidManualEmails.length > 0) {
      const label =
        invalidManualEmails.length === 1
          ? `Invalid email address: ${invalidManualEmails[0]}`
          : `Invalid email addresses: ${invalidManualEmails.join(', ')}`;
      setErrorMessage(label);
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

      // Reset batch tracking only once a new email has actually been generated.
      setSendStatusByEmail({});
      setSendProgress(null);
      sendKeysRef.current = {};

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

      const recipientCount =
        resolvedRecipients.length || (res.data?.extracted?.recipientEmails?.length || 0);
      setSuccessMessage(
        recipientCount === 0
          ? 'Email generated. Add a recipient email before sending.'
          : 'Email generated.'
      );
    } finally {
      setBusy(null);
    }
  };

  const runSendBatch = async (targetRecipients) => {
    if (sendingRef.current || busy !== null) return;
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setSuccessMessage('');

    if (!validateBeforeBatch()) return;

    const recipientsToSend = Array.from(
      new Set(
        (Array.isArray(targetRecipients) ? targetRecipients : [])
          .map((e) => String(e || '').trim().toLowerCase())
          .filter((e) => isValidEmailAddress(e) && !sendStatusByEmail[e]?.ok)
      )
    );

    if (recipientsToSend.length === 0) {
      setSuccessMessage('All listed recipients have already been sent.');
      return;
    }

    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
      setErrorMessage('Direct Gmail sending requires running Autofy as a Chrome extension.');
      return;
    }

    sendingRef.current = true;
    setBusy('send');
    setSendProgress({ current: 1, total: recipientsToSend.length, email: recipientsToSend[0] });

    try {
      const authRes = await chrome.runtime.sendMessage({
        type: EXTENSION_MESSAGES.GMAIL_CONNECT,
      });
      if (!authRes?.ok || !authRes.accessToken) {
        setErrorMessage(authRes?.error || 'Gmail authorization was not completed.');
        return;
      }

      const trimmedSubject = subject.trim();
      const trimmedBody = body.trim();
      const shouldAttach = Boolean(attachResume && resumeInfo.available);

      const batchResult = await executeBulkEmailSend({
        recipients: recipientsToSend,
        statusByEmail: sendStatusByEmail,
        sendKeysByEmail: sendKeysRef.current,
        delayMs: AUTO_EMAIL_SEND_DELAY_MS,
        sendOne: ({ email, idempotencyKey }) =>
          sendGmailEmail({
            recipientEmail: email,
            subject: trimmedSubject,
            body: trimmedBody,
            gmailAccessToken: authRes.accessToken,
            attachResume: shouldAttach,
            idempotencyKey,
          }),
        onProgress: (progress) => setSendProgress(progress),
        onItemStatus: (_email, _record, nextStatuses, nextKeys) => {
          sendKeysRef.current = nextKeys;
          const updated = { ...nextStatuses };
          setSendStatusByEmail(updated);
          saveAutoEmailState(userId, {
            emailInputs,
            jobData,
            extraNotes,
            selectedDetectedEmails,
            serverDetectedEmails,
            subject: trimmedSubject,
            body: trimmedBody,
            extractedMeta,
            attachResume: shouldAttach,
            sendStatusByEmail: updated,
            sendKeysByEmail: nextKeys,
          });
        },
      });

      if (batchResult.unauthorizedHit) {
        if (onUnauthorized) onUnauthorized(batchResult.unauthorizedError);
        return;
      }

      const finalPartition = partitionSendStatuses(resolvedRecipients, batchResult.statuses);
      const finalSummary = formatBatchSummary({
        sentCount: finalPartition.sent.length,
        failedCount: finalPartition.failed.length,
      });

      if (batchResult.gmailAuthFailed) {
        setErrorMessage(
          `Gmail authorization stopped the batch (${finalSummary || '0 sent'}). Reauthorize and retry failed recipients.`
        );
      } else if (batchResult.rateLimited) {
        setErrorMessage(
          `Gmail rate limit reached (${finalSummary || '0 sent'}). Retry remaining recipients shortly.`
        );
      } else if (finalPartition.failed.length > 0 && finalPartition.sent.length > 0) {
        setSuccessMessage(finalSummary);
      } else if (finalPartition.failed.length > 0) {
        setErrorMessage(finalPartition.failed[0]?.error || 'Could not send email.');
      } else if (finalPartition.sent.length > 0) {
        setSuccessMessage(
          finalPartition.sent.length === 1
            ? 'Email sent.'
            : `${finalPartition.sent.length} emails sent.`
        );
      }
    } catch {
      setErrorMessage('Unable to reach Gmail right now. Check your Sent folder before retrying.');
    } finally {
      sendingRef.current = false;
      setSendProgress(null);
      setBusy(null);
    }
  };

  const handleSendPending = () => runSendBatch(pendingRecipients);
  const handleRetryFailed = () => runSendBatch(failedRecipients.map((item) => item.email));

  const extractedLine = [extractedMeta.jobTitle, extractedMeta.companyName]
    .filter(Boolean)
    .join(' · ');

  const allSentSuccessfully =
    resolvedRecipients.length > 0 &&
    pendingRecipients.length === 0 &&
    failedRecipients.length === 0 &&
    sentRecipients.length >= resolvedRecipients.length;

  const showPrimarySendButton = pendingRecipients.length > 0 || failedRecipients.length === 0 || busy === 'send';
  const primarySendLabel = formatPrimarySendLabel({
    totalRecipients: resolvedRecipients.length,
    pendingCount: pendingRecipients.length,
    busyProgress: busy === 'send' ? sendProgress : null,
  });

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
        <div className="flex items-center gap-1.5">
          <IconMail className="h-3.5 w-3.5 text-[#114239]" />
          <h2 className="text-[12px] font-bold text-[#114239]">Auto Email</h2>
        </div>

        {/* Recipient Emails: heading on left, + Add email fixed on the same row at right */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="auto-email-recipient-0"
              className="text-[11px] font-semibold text-[#18221f]"
            >
              Email
            </label>
            <button
              type="button"
              onClick={addEmailInput}
              disabled={emailInputs.length >= MAX_AUTO_EMAIL_RECIPIENTS}
              aria-label="Add another recipient email"
              title="Add another recipient email"
              className="inline-flex h-6 shrink-0 items-center gap-1 rounded-[4px] border border-[#d7d0c3] bg-[#faf8f4] px-2 text-[11px] font-semibold text-[#114239] transition hover:bg-[#f1ece2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30 disabled:opacity-45"
            >
              <span aria-hidden="true" className="text-[13px] leading-none">+</span>
              <span>Add email</span>
            </button>
          </div>
          <div className="space-y-1.5">
            {emailInputs.map((val, index) => {
              const trimmedLower = val.trim().toLowerCase();
              const isInvalid = trimmedLower.length > 0 && invalidManualSet.has(trimmedLower);
              return (
                <div key={index} className="flex items-center gap-1.5">
                  <input
                    id={`auto-email-recipient-${index}`}
                    type="email"
                    value={val}
                    onChange={(e) => updateEmailInput(index, e.target.value)}
                    aria-label={`Recipient email ${index + 1}`}
                    aria-invalid={isInvalid || undefined}
                    className={`h-9 w-full rounded-[4px] border bg-white px-2.5 text-[12px] text-[#18221f] outline-none focus:ring-2 ${
                      isInvalid
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                        : 'border-[#d7d0c3] focus:border-[#114239] focus:ring-[#114239]/15'
                    }`}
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
              );
            })}
          </div>
        </div>

        {/* Data * */}
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-[#18221f]">
            Data <span className="text-rose-600">*</span>
          </span>
          <textarea
            rows={5}
            required
            value={jobData}
            onChange={(e) => setJobData(e.target.value)}
            placeholder="Paste job description"
            className="w-full resize-y rounded-[4px] border border-[#d7d0c3] bg-white px-2.5 py-2 text-[12px] leading-relaxed text-[#18221f] outline-none placeholder:text-[#8c8982] focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
          />
        </label>

        {/* Detected contact emails from Data (selectable, manual takes priority) */}
        {detectedEmails.length > 0 && manualValidEmails.length === 0 && (
          <div className="space-y-1 rounded-[4px] border border-[#e3dcd0] bg-[#faf8f3] px-2.5 py-2">
            <p className="text-[10px] font-semibold text-[#114239]">
              Detected recipients ({detectedEmails.length}):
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

        {/* Optional Extra Notes */}
        <label className="block space-y-1">
          <span className="text-[11px] font-medium text-[#5c6562]">Extra Notes</span>
          <input
            type="text"
            value={extraNotes}
            onChange={(e) => setExtraNotes(e.target.value)}
            className="h-9 w-full rounded-[4px] border border-[#d7d0c3] bg-white px-2.5 text-[12px] text-[#18221f] outline-none focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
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
            <h3 className="text-[12px] font-bold text-[#114239]">Review &amp; Send</h3>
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
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-[#5c6562]">
                <span className="font-semibold">
                  {resolvedRecipients.length}{' '}
                  {resolvedRecipients.length === 1 ? 'recipient' : 'recipients'}
                </span>
                {summaryText && (
                  <span className="font-semibold text-[#114239]">{summaryText}</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1 text-[10px]">
                {resolvedRecipients.map((addr) => {
                  const status = sendStatusByEmail[addr];
                  const pillTone = status?.ok
                    ? 'bg-[#edf7f0] text-[#14532d]'
                    : status && !status.ok
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-[#f4f1ea] text-[#3b4441]';
                  return (
                    <span
                      key={addr}
                      className={`rounded-full px-2 py-0.5 font-medium ${pillTone}`}
                    >
                      {addr}
                    </span>
                  );
                })}
              </div>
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

          {busy === 'send' && sendProgress && (
            <div className="space-y-1 rounded-[4px] border border-[#e3dcd0] bg-[#faf8f3] px-2.5 py-2">
              <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#114239]">
                <span>
                  Sending {sendProgress.current} of {sendProgress.total}
                </span>
                <span className="truncate font-normal text-[#5c6562]">{sendProgress.email}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e6dfd2]">
                <div
                  className="h-full rounded-full bg-[#114239] transition-all duration-200"
                  style={{
                    width: `${Math.min(100, Math.round((sendProgress.current / sendProgress.total) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            {showPrimarySendButton && (
              <button
                type="button"
                disabled={busy !== null || allSentSuccessfully}
                onClick={handleSendPending}
                className="h-10 w-full rounded-[4px] bg-[#114239] px-3 text-[12px] font-semibold text-white transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/40 disabled:opacity-60"
              >
                {primarySendLabel}
              </button>
            )}

            {failedRecipients.length > 0 && busy !== 'send' && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleRetryFailed}
                className="h-9 w-full rounded-[4px] border border-rose-300 bg-rose-50 px-3 text-[12px] font-semibold text-rose-800 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:opacity-60"
              >
                Retry Failed ({failedRecipients.length})
              </button>
            )}
          </div>

          {(sentRecipients.length > 0 || failedRecipients.length > 0) && (
            <div className="space-y-2 rounded-[4px] border border-[#ece6da] bg-[#faf8f4] p-2.5 text-[10px]">
              {summaryText && (
                <p className="font-bold text-[#114239]">{summaryText}</p>
              )}

              {sentRecipients.length > 0 && (
                <div className="space-y-1">
                  <p className="font-semibold text-[#14532d]">Sent ({sentRecipients.length})</p>
                  <ul className="space-y-0.5 text-[#14532d]">
                    {sentRecipients.map((item) => (
                      <li key={item.email} className="truncate">
                        ✓ {item.email}
                        {item.attachedResume && item.fileName ? ` (${item.fileName})` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {failedRecipients.length > 0 && (
                <div className="space-y-1">
                  <p className="font-semibold text-rose-700">Failed ({failedRecipients.length})</p>
                  <ul className="space-y-0.5 text-rose-700">
                    {failedRecipients.map((item) => (
                      <li key={item.email}>
                        × {item.email}: {item.error}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

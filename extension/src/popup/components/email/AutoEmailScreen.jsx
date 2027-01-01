import { useEffect, useMemo, useRef, useState } from 'react';
import { EXTENSION_MESSAGES } from '../../../../../shared/constants.js';
import { generateApplicationEmail } from '../../../services/api.js';
import {
  AUTO_EMAIL_SEND_DELAY_MS,
  EMAIL_QUEUE_STATUS,
  MAX_AUTO_EMAIL_QUEUE_SIZE,
  MAX_AUTO_EMAIL_RECIPIENTS,
  appendEmailsToQueue,
  buildQueueItemsFromGeneration,
  executeQueueSendBatch,
  extractContactEmails,
  findInvalidEmailInputs,
  formatBatchSummary,
  formatQueueSendButtonLabel,
  isValidEmailAddress,
  loadAutoEmailState,
  parseBulkRecipients,
  partitionEmailQueue,
  removeQueuedEmail,
  resolveRecipientList,
  saveAutoEmailState,
  updateQueuedEmail,
  validateQueueBeforeSend,
} from '../../utils/emailHelpers.js';
import Banner from '../ui/Banner.jsx';
import { IconChevronRight, IconMail } from '../ui/Icons.jsx';
import AutoEmailSuccessCard from './AutoEmailSuccessCard.jsx';

const STATUS_BADGE_META = {
  [EMAIL_QUEUE_STATUS.PENDING]: {
    label: 'Pending',
    className: 'bg-[#f4f1ea] text-[#3b4441]',
  },
  [EMAIL_QUEUE_STATUS.SENDING]: {
    label: 'Sending',
    className: 'bg-[#e6f0ee] text-[#114239]',
  },
  [EMAIL_QUEUE_STATUS.SENT]: {
    label: 'Sent',
    className: 'bg-[#edf7f0] text-[#14532d]',
  },
  [EMAIL_QUEUE_STATUS.FAILED]: {
    label: 'Failed',
    className: 'bg-rose-50 text-rose-700',
  },
  [EMAIL_QUEUE_STATUS.UNCERTAIN]: {
    label: 'Unconfirmed',
    className: 'bg-amber-50 text-amber-800',
  },
};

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

  const [resumeInfo, setResumeInfo] = useState(
    resume
      ? { available: true, fileName: resume.originalFileName || 'resume.pdf' }
      : { available: false, fileName: null }
  );
  const [defaultAttachResume, setDefaultAttachResume] = useState(Boolean(resume));

  const [queue, setQueue] = useState([]);
  const [expandedIds, setExpandedIds] = useState([]);
  const [batchSentCount, setBatchSentCount] = useState(0);
  const [sentKeyHistory, setSentKeyHistory] = useState([]);
  const [lastBatchSuccess, setLastBatchSuccess] = useState(null); // { count, sentAt } | null
  const [sendProgress, setSendProgress] = useState(null); // { current, total, email, id } | null
  const [invalidQueueIds, setInvalidQueueIds] = useState([]);
  const [bulkRecipientsText, setBulkRecipientsText] = useState('');
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailBusy, setGmailBusy] = useState(false);

  const [hydrated, setHydrated] = useState(false);
  const [busy, setBusy] = useState(null); // 'generate' | 'send' | null
  const [errorMessage, setErrorMessage] = useState('');

  // Synchronous duplicate-click guards.
  const sendingRef = useRef(false);
  const generatingRef = useRef(false);
  const hydratedUserRef = useRef(null);
  const skipNextSaveRef = useRef(false);
  const resumeSetRef = useRef(Boolean(resume));
  const queueRef = useRef(queue);
  queueRef.current = queue;
  const sentKeyHistoryRef = useRef(sentKeyHistory);
  sentKeyHistoryRef.current = sentKeyHistory;
  const batchSentCountRef = useRef(batchSentCount);
  batchSentCountRef.current = batchSentCount;

  // Query non-secret Gmail connection status from the background service worker.
  useEffect(() => {
    let active = true;
    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
      return undefined;
    }
    chrome.runtime
      .sendMessage({ type: EXTENSION_MESSAGES.GMAIL_STATUS })
      .then((res) => {
        if (active && res?.ok) {
          setGmailConnected(Boolean(res.connected));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  // Listen for independent Auto Email background batch progress & completion updates.
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return undefined;
    const onMsg = (msg) => {
      if (msg?.type !== EXTENSION_MESSAGES.AUTO_EMAIL_UPDATED) return;
      if (userId && msg.userId && msg.userId !== userId) return;
      // Service worker already persisted the updated queue/delivery state; avoid immediately
      // re-writing stale React draft state back over storage on this render.
      skipNextSaveRef.current = true;
      if (Array.isArray(msg.queue)) setQueue(msg.queue);
      if (msg.sending) {
        setBusy('send');
        if (msg.sendProgress) setSendProgress(msg.sendProgress);
        return;
      }
      sendingRef.current = false;
      setBusy(null);
      setSendProgress(null);
      if (Number.isInteger(msg.batchSentCount)) {
        setBatchSentCount(msg.batchSentCount);
        batchSentCountRef.current = msg.batchSentCount;
      }
      if (Array.isArray(msg.sentKeyHistory)) {
        setSentKeyHistory(msg.sentKeyHistory);
        sentKeyHistoryRef.current = msg.sentKeyHistory;
      }
      if (msg.lastBatchSuccess) {
        setLastBatchSuccess(msg.lastBatchSuccess);
        setExpandedIds([]);
      }
      if (msg.unauthorizedHit && onUnauthorized) {
        onUnauthorized(msg.unauthorizedError);
      } else if (msg.gmailAuthFailed) {
        setGmailConnected(false);
        setErrorMessage(msg.gmailAuthError || 'Gmail authorization expired. Reconnect Gmail.');
      } else if (msg.rateLimited) {
        setErrorMessage('Gmail rate limit reached. Retry remaining emails shortly.');
      } else if (msg.remainingUncertainCount > 0 && msg.remainingFailedCount === 0) {
        setErrorMessage('Some deliveries could not be confirmed. Check your Sent folder before retrying.');
      }
    };
    chrome.runtime.onMessage.addListener(onMsg);
    return () => chrome.runtime.onMessage.removeListener(onMsg);
  }, [userId, onUnauthorized]);

  // Restore non-secret queue state across side panel close/reopen, refresh & navigation.
  // Also query active background send status so returning mid-batch shows "Sending..."
  // instead of prematurely converting the in-flight item to uncertain.
  useEffect(() => {
    let active = true;
    hydratedUserRef.current = userId;
    setHydrated(false);
    const statusPromise =
      typeof chrome !== 'undefined' && chrome.runtime?.sendMessage
        ? chrome.runtime
            .sendMessage({ type: EXTENSION_MESSAGES.AUTO_EMAIL_STATUS })
            .catch(() => null)
        : Promise.resolve(null);

    statusPromise.then(async (statusRes) => {
      const isSendingNow = Boolean(statusRes?.ok && statusRes.sending);
      const saved = await loadAutoEmailState(userId, undefined, { preserveSending: isSendingNow });
      if (!active || hydratedUserRef.current !== userId) return;
      if (isSendingNow) {
        sendingRef.current = true;
        setBusy('send');
        setSendProgress(statusRes.sendProgress || null);
      }
      if (saved) {
        setEmailInputs(saved.emailInputs);
        setJobData(saved.jobData);
        setExtraNotes(saved.extraNotes);
        setSelectedDetectedEmails(saved.selectedDetectedEmails);
        setServerDetectedEmails(saved.serverDetectedEmails);
        if (saved.defaultAttachResume !== undefined) {
          setDefaultAttachResume(saved.defaultAttachResume);
          resumeSetRef.current = true;
        }
        setQueue(saved.queue);
        setBatchSentCount(saved.batchSentCount);
        setSentKeyHistory(saved.sentKeyHistory);
        setLastBatchSuccess(saved.queue.length === 0 ? saved.lastBatchSuccess : null);
        if (saved.queue.length === 1) {
          setExpandedIds([saved.queue[0].id]);
        } else {
          setExpandedIds([]);
        }
      } else {
        setEmailInputs(['']);
        setJobData('');
        setExtraNotes('');
        setSelectedDetectedEmails([]);
        setServerDetectedEmails([]);
        setQueue([]);
        setBatchSentCount(0);
        setSentKeyHistory([]);
        setLastBatchSuccess(null);
        setExpandedIds([]);
      }
      skipNextSaveRef.current = true;
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  // Persist non-secret draft inputs, queue & delivery metadata on change (never tokens).
  useEffect(() => {
    if (!hydrated) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    saveAutoEmailState(userId, {
      emailInputs,
      jobData,
      extraNotes,
      selectedDetectedEmails,
      serverDetectedEmails,
      defaultAttachResume,
      queue,
      batchSentCount,
      sentKeyHistory,
      lastBatchSuccess,
    });
  }, [
    hydrated,
    userId,
    emailInputs,
    jobData,
    extraNotes,
    selectedDetectedEmails,
    serverDetectedEmails,
    defaultAttachResume,
    queue,
    batchSentCount,
    sentKeyHistory,
    lastBatchSuccess,
  ]);

  useEffect(() => {
    if (resume) {
      setResumeInfo({
        available: true,
        fileName: resume.originalFileName || 'resume.pdf',
      });
      if (!resumeSetRef.current) {
        resumeSetRef.current = true;
        setDefaultAttachResume(true);
      }
    } else {
      setResumeInfo({ available: false, fileName: null });
      setDefaultAttachResume(false);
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

  const parsedBulkRecipients = useMemo(
    () => parseBulkRecipients(bulkRecipientsText, MAX_AUTO_EMAIL_RECIPIENTS),
    [bulkRecipientsText]
  );

  const invalidManualEmails = useMemo(
    () => Array.from(new Set([...findInvalidEmailInputs(emailInputs), ...parsedBulkRecipients.invalid])),
    [emailInputs, parsedBulkRecipients.invalid]
  );

  const invalidManualSet = useMemo(
    () => new Set(invalidManualEmails.map((v) => v.toLowerCase())),
    [invalidManualEmails]
  );

  const manualValidEmails = useMemo(
    () =>
      Array.from(
        new Set([
          ...emailInputs
            .map((val) => val.trim().toLowerCase())
            .filter(isValidEmailAddress),
          ...parsedBulkRecipients.valid,
        ])
      ),
    [emailInputs, parsedBulkRecipients.valid]
  );

  const totalUniqueManualCount = useMemo(
    () =>
      new Set([
        ...emailInputs.map((v) => v.trim().toLowerCase()).filter(isValidEmailAddress),
        ...parsedBulkRecipients.valid,
      ]).size + parsedBulkRecipients.overflowCount,
    [emailInputs, parsedBulkRecipients.valid, parsedBulkRecipients.overflowCount]
  );

  const resolvedRecipients = useMemo(
    () =>
      resolveRecipientList({
        manualEmails: manualValidEmails,
        selectedDetectedEmails,
      }),
    [manualValidEmails, selectedDetectedEmails]
  );

  const {
    pending: pendingItems,
    failed: failedItems,
    uncertain: uncertainItems,
  } = useMemo(() => partitionEmailQueue(queue), [queue]);

  const batchSummaryText = useMemo(
    () =>
      formatBatchSummary({
        sentCount: batchSentCount,
        failedCount: failedItems.length,
        uncertainCount: uncertainItems.length,
      }),
    [batchSentCount, failedItems.length, uncertainItems.length]
  );

  const invalidQueueSet = useMemo(() => new Set(invalidQueueIds), [invalidQueueIds]);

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

  const toggleExpanded = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id]
    );
  };

  const handleEditQueuedItem = (id, patch) => {
    setQueue((prev) => updateQueuedEmail(prev, id, patch));
    setInvalidQueueIds((prev) => prev.filter((entry) => entry !== id));
  };

  const handleRemoveQueuedItem = (id) => {
    setQueue((prev) => {
      const next = removeQueuedEmail(prev, id);
      if (next.length === 0) {
        setBatchSentCount(0);
      }
      return next;
    });
    setExpandedIds((prev) => prev.filter((entry) => entry !== id));
    setInvalidQueueIds((prev) => prev.filter((entry) => entry !== id));
  };

  const handleConnectGmail = async () => {
    if (gmailBusy || busy === 'send') return;
    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
      setErrorMessage('Gmail connection requires running Autofy as a Chrome extension.');
      return;
    }
    setErrorMessage('');
    setGmailBusy(true);
    try {
      const authRes = await chrome.runtime.sendMessage({
        type: EXTENSION_MESSAGES.GMAIL_CONNECT,
      });
      if (!authRes?.ok) {
        setErrorMessage(authRes?.error || 'Could not connect Gmail.');
        return;
      }
      setGmailConnected(true);
    } catch {
      setErrorMessage('Unable to start Gmail authorization. Please try again.');
    } finally {
      setGmailBusy(false);
    }
  };

  const handleDisconnectGmail = async () => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) return;
    try {
      await chrome.runtime.sendMessage({ type: EXTENSION_MESSAGES.GMAIL_DISCONNECT });
    } catch {
      // Non-fatal
    }
    setGmailConnected(false);
  };

  const handleGenerate = async (event) => {
    if (event) event.preventDefault();
    if (generatingRef.current || busy !== null) return;
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');

    const trimmedData = jobData.trim();
    if (trimmedData.length < 10) {
      setErrorMessage('Paste job details or a job description (at least 10 characters).');
      return;
    }

    if (parsedBulkRecipients.overflowCount > 0 || totalUniqueManualCount > MAX_AUTO_EMAIL_RECIPIENTS) {
      setErrorMessage(
        parsedBulkRecipients.overflowError ||
          `Maximum ${MAX_AUTO_EMAIL_RECIPIENTS} unique recipients per bulk operation. Found ${totalUniqueManualCount} valid addresses.`
      );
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

    const projectedAddCount = Math.max(1, resolvedRecipients.length);
    if (queue.length + projectedAddCount > MAX_AUTO_EMAIL_QUEUE_SIZE) {
      setErrorMessage(
        `Queue limit reached (${MAX_AUTO_EMAIL_QUEUE_SIZE} emails). Send or remove queued emails before adding more.`
      );
      return;
    }

    generatingRef.current = true;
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
        // Failed generation must NEVER clear existing queued emails.
        setErrorMessage(res.error || 'Could not generate application email.');
        return;
      }

      const apiResume = res.data?.resume;
      if (apiResume) {
        setResumeInfo(apiResume);
      }
      const hasAvailableResume = Boolean(apiResume?.available ?? resumeInfo.available);
      const itemAttachResume = hasAvailableResume ? Boolean(defaultAttachResume) : false;

      const finalRecipients =
        resolvedRecipients.length > 0
          ? resolvedRecipients
          : Array.isArray(res.data?.extracted?.recipientEmails)
            ? res.data.extracted.recipientEmails
            : [];

      const newItems = buildQueueItemsFromGeneration({
        recipients: finalRecipients,
        subject: res.data?.subject || '',
        body: res.data?.body || '',
        extractedMeta: {
          jobTitle: res.data?.extracted?.jobTitle || '',
          companyName: res.data?.extracted?.companyName || '',
        },
        attachResume: itemAttachResume,
        warnings: Array.isArray(res.data?.warnings) ? res.data.warnings : [],
      });

      const appended = appendEmailsToQueue(queueRef.current, newItems, MAX_AUTO_EMAIL_QUEUE_SIZE);
      if (!appended.ok) {
        setErrorMessage(appended.error);
        return;
      }

      setQueue(appended.queue);
      // Generating a new email resets the previous completed-batch success presentation.
      setLastBatchSuccess(null);
      if (queueRef.current.length === 0) {
        setBatchSentCount(0);
      }

      // Keep newly created item(s) accessible cleanly (auto-expand first newly created when queue is short
      // or when a recipient email still needs to be filled in).
      const autoExpandIds = newItems
        .filter((item, idx) => !item.recipientEmail || (appended.queue.length <= 2 && idx === 0))
        .map((item) => item.id);
      setExpandedIds((prev) =>
        autoExpandIds.length > 0 ? Array.from(new Set([...prev, ...autoExpandIds])) : prev
      );

      // Reset job-specific inputs so the user can immediately enter another company's info.
      setEmailInputs(['']);
      setJobData('');
      setExtraNotes('');
      setSelectedDetectedEmails([]);
      setServerDetectedEmails([]);
    } finally {
      generatingRef.current = false;
      setBusy(null);
    }
  };

  const runSendIds = async (targetIds) => {
    if (sendingRef.current || busy !== null) return;
    if (onClearGlobalBanners) onClearGlobalBanners();
    setErrorMessage('');
    setInvalidQueueIds([]);

    const validation = validateQueueBeforeSend(queueRef.current, targetIds);
    if (!validation.ok) {
      setErrorMessage(validation.error);
      setInvalidQueueIds(validation.invalidIds);
      if (validation.invalidIds.length > 0) {
        setExpandedIds((prev) => Array.from(new Set([...prev, ...validation.invalidIds])));
      }
      return;
    }

    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
      setErrorMessage('Direct Gmail sending requires running Autofy as a Chrome extension.');
      return;
    }

    sendingRef.current = true;
    let delegatedToBackground = false;
    setBusy('send');
    setLastBatchSuccess(null);
    setSendProgress({ current: 1, total: targetIds.length, email: '', id: '' });

    try {
      // Ensure Gmail is connected ONCE before starting the batch (never once per recipient).
      if (!gmailConnected) {
        const authRes = await chrome.runtime.sendMessage({
          type: EXTENSION_MESSAGES.GMAIL_CONNECT,
        });
        if (!authRes?.ok) {
          setErrorMessage(authRes?.error || 'Connect Gmail once before sending emails.');
          return;
        }
        setGmailConnected(true);
      }

      // Delegate confirmed send batch to background service worker so closing the
      // side panel mid-batch never aborts delivery. Keeps Auto Email strictly independent.
      const batchAck = await chrome.runtime
        .sendMessage({
          type: EXTENSION_MESSAGES.GMAIL_SEND_BATCH,
          queue: queueRef.current,
          targetIds,
          sentKeyHistory: sentKeyHistoryRef.current,
          batchSentCount: batchSentCountRef.current,
        })
        .catch(() => null);
      if (batchAck?.ok && batchAck.accepted) {
        delegatedToBackground = true;
        return;
      }
      if (batchAck?.status === 401 && onUnauthorized) {
        sendingRef.current = false;
        setSendProgress(null);
        setBusy(null);
        onUnauthorized(batchAck.error);
        return;
      }

      const result = await executeQueueSendBatch({
        queue: queueRef.current,
        targetIds,
        sentKeyHistory: sentKeyHistoryRef.current,
        delayMs: AUTO_EMAIL_SEND_DELAY_MS,
        sendOne: (item) =>
          chrome.runtime.sendMessage({
            type: EXTENSION_MESSAGES.GMAIL_SEND_EMAIL,
            allowInteractive: false,
            payload: {
              recipientEmail: item.recipientEmail,
              subject: item.subject,
              body: item.body,
              attachResume: Boolean(item.attachResume && resumeInfo.available),
              idempotencyKey: item.idempotencyKey,
            },
          }),
        onProgress: (progress) => setSendProgress(progress),
        onItemUpdate: (nextQueue) => {
          setQueue(nextQueue);
        },
      });

      if (result.unauthorizedHit) {
        setQueue(result.queue);
        if (onUnauthorized) onUnauthorized(result.unauthorizedError);
        return;
      }

      if (result.gmailAuthFailed) {
        setGmailConnected(false);
      } else if (result.newlySentIds.length > 0) {
        setGmailConnected(true);
      }

      const newlySentSet = new Set(result.newlySentIds);
      const remainingQueue = result.queue.filter((item) => !newlySentSet.has(item.id));
      const updatedSentCount = batchSentCountRef.current + result.newlySentIds.length;
      const updatedKeyHistory = Array.from(
        new Set([...sentKeyHistoryRef.current, ...result.newlySentKeys])
      ).slice(-100);

      setSentKeyHistory(updatedKeyHistory);
      sentKeyHistoryRef.current = updatedKeyHistory;

      if (remainingQueue.length === 0 && updatedSentCount > 0) {
        // Every queued email is confirmed sent — remove the completed queue and
        // show exactly ONE reusable success indicator at the bottom.
        setQueue([]);
        setExpandedIds([]);
        setBatchSentCount(0);
        batchSentCountRef.current = 0;
        const successPayload = { count: updatedSentCount, sentAt: Date.now() };
        setLastBatchSuccess(successPayload);
        saveAutoEmailState(userId, {
          emailInputs,
          jobData,
          extraNotes,
          selectedDetectedEmails,
          serverDetectedEmails,
          defaultAttachResume,
          queue: [],
          batchSentCount: 0,
          sentKeyHistory: updatedKeyHistory,
          lastBatchSuccess: successPayload,
        });
      } else {
        // Partial failure or unconfirmed items remain in the queue for safe review/retry.
        setQueue(remainingQueue);
        setBatchSentCount(updatedSentCount);
        batchSentCountRef.current = updatedSentCount;
        setLastBatchSuccess(null);

        const remainingPart = partitionEmailQueue(remainingQueue);
        const partialSummary = formatBatchSummary({
          sentCount: updatedSentCount,
          failedCount: remainingPart.failed.length,
          uncertainCount: remainingPart.uncertain.length,
        });

        if (result.gmailAuthFailed) {
          setErrorMessage(
            result.gmailAuthError ||
              `Gmail authorization stopped the batch (${partialSummary || '0 sent'}).`
          );
        } else if (result.rateLimited) {
          setErrorMessage(
            `Gmail rate limit reached (${partialSummary || '0 sent'}). Retry remaining emails shortly.`
          );
        } else if (remainingPart.uncertain.length > 0 && remainingPart.failed.length === 0) {
          setErrorMessage(
            `Some deliveries could not be confirmed (${partialSummary}). Check your Sent folder before retrying.`
          );
        } else if (remainingPart.failed.length > 0 && updatedSentCount === 0) {
          setErrorMessage(remainingPart.failed[0]?.error || 'Could not send email.');
        }

        saveAutoEmailState(userId, {
          emailInputs,
          jobData,
          extraNotes,
          selectedDetectedEmails,
          serverDetectedEmails,
          defaultAttachResume,
          queue: remainingQueue,
          batchSentCount: updatedSentCount,
          sentKeyHistory: updatedKeyHistory,
          lastBatchSuccess: null,
        });
      }
    } catch {
      setErrorMessage('Unable to reach Gmail right now. Check your Sent folder before retrying.');
    } finally {
      if (!delegatedToBackground) {
        sendingRef.current = false;
        setSendProgress(null);
        setBusy(null);
      }
    }
  };

  const handleSendPending = () => runSendIds(pendingItems.map((item) => item.id));
  const handleRetryFailed = () => runSendIds(failedItems.map((item) => item.id));
  const handleRetrySingleItem = (id) => runSendIds([id]);

  const showPrimarySendButton = pendingItems.length > 0 || busy === 'send';
  const primarySendLabel = formatQueueSendButtonLabel({
    pendingCount: pendingItems.length,
    busyProgress: busy === 'send' ? sendProgress : null,
  });

  return (
    <div className="space-y-3">
      <Banner tone="error" message={errorMessage} onDismiss={() => setErrorMessage('')} />

      <form
        onSubmit={handleGenerate}
        className="space-y-3 rounded-[4px] border border-[#dcd5c8] bg-white p-3.5 shadow-[0_1px_3px_rgba(16,55,48,0.04)]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <IconMail className="h-3.5 w-3.5 text-[#114239]" />
            <h2 className="text-[12px] font-bold text-[#114239]">Auto Email</h2>
          </div>
          {gmailConnected ? (
            <button
              type="button"
              onClick={handleDisconnectGmail}
              className="text-[10px] font-medium text-[#166534] underline-offset-2 hover:text-[#114239] hover:underline"
            >
              Connected · Disconnect
            </button>
          ) : (
            <button
              type="button"
              disabled={gmailBusy || busy === 'send'}
              onClick={handleConnectGmail}
              className="rounded-[4px] border border-[#114239]/35 bg-[#faf8f4] px-2 py-0.5 text-[10px] font-semibold text-[#114239] transition hover:bg-[#f1ece2] disabled:opacity-50"
            >
              {gmailBusy ? 'Connecting...' : 'Connect Gmail'}
            </button>
          )}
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
          <label className="block space-y-1 pt-1">
            <span className="flex items-center justify-between text-[10.5px] font-medium text-[#5c6562]">
              <span>Or paste multiple emails (up to {MAX_AUTO_EMAIL_RECIPIENTS})</span>
              {manualValidEmails.length > 0 && (
                <span className="font-semibold text-[#114239]">
                  {manualValidEmails.length}/{MAX_AUTO_EMAIL_RECIPIENTS} valid
                  {parsedBulkRecipients.duplicateCount > 0
                    ? ` · ${parsedBulkRecipients.duplicateCount} dup removed`
                    : ''}
                </span>
              )}
            </span>
            <textarea
              rows={2}
              value={bulkRecipientsText}
              onChange={(e) => setBulkRecipientsText(e.target.value)}
              placeholder="hr@a.com, jobs@b.com; Name <recruiter@c.com>"
              aria-label="Paste bulk recipient email addresses"
              className="w-full resize-y rounded-[4px] border border-[#d7d0c3] bg-white px-2.5 py-1.5 text-[11.5px] text-[#18221f] outline-none placeholder:text-[#8c8982] focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15"
            />
            {parsedBulkRecipients.overflowError && (
              <p className="text-[10.5px] font-semibold text-rose-700">{parsedBulkRecipients.overflowError}</p>
            )}
            {parsedBulkRecipients.invalid.length > 0 && (
              <p className="text-[10.5px] text-rose-700">
                Invalid ({parsedBulkRecipients.invalid.length}): {parsedBulkRecipients.invalid.slice(0, 5).join(', ')}
                {parsedBulkRecipients.invalid.length > 5 ? '...' : ''}
              </p>
            )}
          </label>
        </div>

        {/* Data * */}
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-[#18221f]">
            Data <span className="text-rose-600">*</span>
          </span>
          <textarea
            rows={4}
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

        {resumeInfo.available && (
          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#3b4441]">
            <input
              type="checkbox"
              checked={defaultAttachResume}
              onChange={(e) => setDefaultAttachResume(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-[#114239]"
            />
            <span className="truncate">Attach resume ({resumeInfo.fileName})</span>
          </label>
        )}

        <button
          type="submit"
          disabled={busy !== null}
          className="h-10 w-full rounded-[4px] bg-[#114239] px-3 text-[12px] font-semibold text-white transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/40 disabled:opacity-60"
        >
          {busy === 'generate' ? 'Generating email...' : 'Generate Email'}
        </button>
      </form>

      {queue.length > 0 && (
        <section className="space-y-2.5 rounded-[4px] border border-[#dcd5c8] bg-white p-3.5 shadow-[0_1px_3px_rgba(16,55,48,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[12px] font-bold text-[#114239]">
              Review Emails ({queue.length})
            </h3>
            {batchSummaryText && (
              <span className="text-[10px] font-semibold text-[#5c6562]">
                {batchSummaryText}
              </span>
            )}
          </div>

          <div className="space-y-2">
            {queue.map((item) => {
              const isExpanded = expandedIds.includes(item.id);
              const badge =
                STATUS_BADGE_META[item.status] || STATUS_BADGE_META[EMAIL_QUEUE_STATUS.PENDING];
              const metaLine = [item.jobTitle, item.companyName].filter(Boolean).join(' · ');
              const isLocked =
                item.status === EMAIL_QUEUE_STATUS.SENT ||
                item.status === EMAIL_QUEUE_STATUS.SENDING ||
                busy === 'send';
              const hasValidationIssue = invalidQueueSet.has(item.id);

              return (
                <article
                  key={item.id}
                  data-email-id={item.id}
                  className={`rounded-[4px] border bg-[#faf8f4] ${
                    hasValidationIssue || item.status === EMAIL_QUEUE_STATUS.FAILED
                      ? 'border-rose-300'
                      : item.status === EMAIL_QUEUE_STATUS.UNCERTAIN
                        ? 'border-amber-300'
                        : 'border-[#e3dcd0]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 px-2.5 py-2">
                    <button
                      type="button"
                      onClick={() => toggleExpanded(item.id)}
                      aria-expanded={isExpanded}
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                    >
                      <IconChevronRight
                        className={`h-3.5 w-3.5 shrink-0 text-[#5c6562] transition-transform ${
                          isExpanded ? 'rotate-90' : ''
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-semibold text-[#18221f]">
                          {item.recipientEmail || 'Add recipient email'}
                        </p>
                        {metaLine && (
                          <p className="truncate text-[10px] text-[#5c6562]">{metaLine}</p>
                        )}
                      </div>
                    </button>

                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRemoveQueuedItem(item.id)}
                      disabled={busy === 'send'}
                      aria-label={`Remove queued email ${item.recipientEmail || item.companyName || ''}`.trim()}
                      title="Remove email"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] text-sm text-[#5c6562] transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
                    >
                      ×
                    </button>
                  </div>

                  {!isExpanded && item.error && (
                    <p
                      className={`border-t border-[#e7e0d4] px-2.5 py-1.5 text-[10px] ${
                        item.status === EMAIL_QUEUE_STATUS.UNCERTAIN
                          ? 'text-amber-800'
                          : 'text-rose-700'
                      }`}
                    >
                      {item.error}
                    </p>
                  )}

                  {isExpanded && (
                    <div className="space-y-2 border-t border-[#e7e0d4] bg-white px-2.5 py-2.5">
                      {item.warnings?.length > 0 && (
                        <p className="rounded-[4px] border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] text-amber-800">
                          {item.warnings[0]}
                        </p>
                      )}

                      {item.error && (
                        <p
                          className={`rounded-[4px] border px-2 py-1 text-[10px] ${
                            item.status === EMAIL_QUEUE_STATUS.UNCERTAIN
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-rose-200 bg-rose-50 text-rose-700'
                          }`}
                        >
                          {item.error}
                        </p>
                      )}

                      <label className="block space-y-1">
                        <span className="text-[10px] font-semibold text-[#18221f]">Recipient</span>
                        <input
                          type="email"
                          value={item.recipientEmail}
                          disabled={isLocked}
                          onChange={(e) =>
                            handleEditQueuedItem(item.id, { recipientEmail: e.target.value })
                          }
                          className="h-8 w-full rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] text-[#18221f] outline-none focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15 disabled:bg-[#f7f5f0]"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[10px] font-semibold text-[#18221f]">Subject</span>
                        <input
                          type="text"
                          value={item.subject}
                          disabled={isLocked}
                          onChange={(e) =>
                            handleEditQueuedItem(item.id, { subject: e.target.value })
                          }
                          className="h-8 w-full rounded-[4px] border border-[#d7d0c3] bg-white px-2 text-[11px] text-[#18221f] outline-none focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15 disabled:bg-[#f7f5f0]"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[10px] font-semibold text-[#18221f]">Body</span>
                        <textarea
                          rows={5}
                          value={item.body}
                          disabled={isLocked}
                          onChange={(e) =>
                            handleEditQueuedItem(item.id, { body: e.target.value })
                          }
                          className="w-full resize-y rounded-[4px] border border-[#d7d0c3] bg-white px-2 py-1.5 text-[11px] leading-relaxed text-[#18221f] outline-none focus:border-[#114239] focus:ring-2 focus:ring-[#114239]/15 disabled:bg-[#f7f5f0]"
                        />
                      </label>

                      {resumeInfo.available && (
                        <label className="flex cursor-pointer items-center gap-2 text-[10px] text-[#3b4441]">
                          <input
                            type="checkbox"
                            checked={Boolean(item.attachResume)}
                            disabled={isLocked}
                            onChange={(e) =>
                              handleEditQueuedItem(item.id, { attachResume: e.target.checked })
                            }
                            className="h-3.5 w-3.5 rounded accent-[#114239]"
                          />
                          <span className="truncate">Attach resume ({resumeInfo.fileName})</span>
                        </label>
                      )}

                      {item.status === EMAIL_QUEUE_STATUS.UNCERTAIN && busy !== 'send' && (
                        <button
                          type="button"
                          onClick={() => handleRetrySingleItem(item.id)}
                          className="h-8 w-full rounded-[4px] border border-amber-300 bg-amber-50 px-2 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100"
                        >
                          Retry this email
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {busy === 'send' && sendProgress && (
            <div className="space-y-1 rounded-[4px] border border-[#e3dcd0] bg-[#faf8f3] px-2.5 py-2">
              <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#114239]">
                <span>
                  Sending {sendProgress.current} of {sendProgress.total}...
                </span>
                {sendProgress.email && (
                  <span className="truncate font-normal text-[#5c6562]">{sendProgress.email}</span>
                )}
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
                disabled={busy !== null}
                onClick={handleSendPending}
                className="h-10 w-full rounded-[4px] bg-[#114239] px-3 text-[12px] font-semibold text-white transition hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/40 disabled:opacity-60"
              >
                {primarySendLabel}
              </button>
            )}

            {failedItems.length > 0 && busy !== 'send' && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleRetryFailed}
                className="h-9 w-full rounded-[4px] border border-rose-300 bg-rose-50 px-3 text-[12px] font-semibold text-rose-800 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 disabled:opacity-60"
              >
                Retry Failed ({failedItems.length})
              </button>
            )}
          </div>
        </section>
      )}

      {queue.length === 0 && lastBatchSuccess && lastBatchSuccess.count > 0 && (
        <AutoEmailSuccessCard count={lastBatchSuccess.count} />
      )}
    </div>
  );
}

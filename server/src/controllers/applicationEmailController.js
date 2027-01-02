import {
  generateApplicationEmail,
  sendGmailEmail,
  verifyEmailSendStatus,
} from '../services/applicationEmailService.js';
import {
  createEmailOperation,
  getEmailOperationDetail,
  listEmailOperations,
  processEmailOperation,
  retryFailedOperationRecipients,
  verifyOperationUncertainRecipients,
} from '../services/emailOperationService.js';
import {
  connectGmailAccount,
  disconnectGmailAccount,
  getGmailConnectionStatus,
} from '../services/gmailConnectionService.js';

export async function handleGenerateApplicationEmail(req, res, next) {
  try {
    const result = await generateApplicationEmail({
      userId: req.auth.userId,
      recipientEmail: req.body.recipientEmail,
      recipientEmails: req.body.recipientEmails,
      jobTitle: req.body.jobTitle,
      companyName: req.body.companyName,
      jobDescription: req.body.jobDescription,
      notes: req.body.notes,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function handleConnectGmail(req, res, next) {
  try {
    const status = await connectGmailAccount({
      userId: req.auth.userId,
      code: req.body.code,
      codeVerifier: req.body.codeVerifier,
      redirectUri: req.body.redirectUri,
    });
    res.status(200).json({ ok: true, ...status });
  } catch (error) {
    next(error);
  }
}

export async function handleGetGmailStatus(req, res, next) {
  try {
    const status = await getGmailConnectionStatus({
      userId: req.auth.userId,
    });
    res.status(200).json({ ok: true, ...status });
  } catch (error) {
    next(error);
  }
}

export async function handleDisconnectGmail(req, res, next) {
  try {
    const status = await disconnectGmailAccount({
      userId: req.auth.userId,
    });
    res.status(200).json({ ok: true, ...status });
  } catch (error) {
    next(error);
  }
}

export async function handleSendGmailEmail(req, res, next) {
  try {
    const result = await sendGmailEmail({
      userId: req.auth.userId,
      recipientEmail: req.body.recipientEmail,
      subject: req.body.subject,
      body: req.body.body,
      gmailAccessToken: req.body.gmailAccessToken,
      attachResume: req.body.attachResume,
      idempotencyKey: req.body.idempotencyKey,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function handleVerifyGmailSend(req, res, next) {
  try {
    const result = await verifyEmailSendStatus({
      userId: req.auth.userId,
      idempotencyKeys: req.body.idempotencyKeys,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function handleCreateEmailOperation(req, res, next) {
  try {
    const operation = await createEmailOperation({
      userId: req.auth.userId,
      recipients: req.body.recipients,
      jobTitle: req.body.jobTitle,
      companyName: req.body.companyName,
      jobDescription: req.body.jobDescription,
      notes: req.body.notes,
      attachResume: req.body.attachResume,
      operationId: req.body.operationId,
    });

    if (req.body.autoStart) {
      // Kick off processing asynchronously for bulk (3-200) or await fast normal (1-2)
      if (operation.mode === 'normal') {
        const finished = await processEmailOperation({
          userId: req.auth.userId,
          operationId: operation.operationId,
          sendAfterGenerate: true,
        });
        res.status(200).json({ ok: true, operation: finished });
        return;
      }
      processEmailOperation({
        userId: req.auth.userId,
        operationId: operation.operationId,
        sendAfterGenerate: true,
      }).catch(() => {
        // Recipient-level errors are persisted safely on EmailOperationRecipient.
      });
      res.status(202).json({ ok: true, operation });
      return;
    }

    res.status(201).json({ ok: true, operation });
  } catch (error) {
    next(error);
  }
}

export async function handleListEmailOperations(req, res, next) {
  try {
    const operations = await listEmailOperations({
      userId: req.auth.userId,
      limit: req.query?.limit,
    });
    res.status(200).json({ ok: true, operations });
  } catch (error) {
    next(error);
  }
}

export async function handleGetEmailOperation(req, res, next) {
  try {
    const operation = await getEmailOperationDetail({
      userId: req.auth.userId,
      operationId: req.params.operationId,
    });
    res.status(200).json({ ok: true, operation });
  } catch (error) {
    next(error);
  }
}

export async function handleProcessEmailOperation(req, res, next) {
  try {
    const detail = await getEmailOperationDetail({
      userId: req.auth.userId,
      operationId: req.params.operationId,
    });
    const opts = req.body || {};
    if (detail.mode === 'normal') {
      const finished = await processEmailOperation({
        userId: req.auth.userId,
        operationId: req.params.operationId,
        ...opts,
      });
      res.status(200).json({ ok: true, operation: finished });
      return;
    }
    processEmailOperation({
      userId: req.auth.userId,
      operationId: req.params.operationId,
      ...opts,
    }).catch(() => {});
    res.status(202).json({ ok: true, operation: detail });
  } catch (error) {
    next(error);
  }
}

export async function handleRetryEmailOperation(req, res, next) {
  try {
    const detail = await getEmailOperationDetail({
      userId: req.auth.userId,
      operationId: req.params.operationId,
    });
    const opts = req.body || {};
    if (detail.mode === 'normal') {
      const finished = await retryFailedOperationRecipients({
        userId: req.auth.userId,
        operationId: req.params.operationId,
        recipientEmails: opts.recipientEmails,
        includeVerifiedAbsent: opts.includeVerifiedAbsent,
      });
      res.status(200).json({ ok: true, operation: finished });
      return;
    }
    retryFailedOperationRecipients({
      userId: req.auth.userId,
      operationId: req.params.operationId,
      recipientEmails: opts.recipientEmails,
      includeVerifiedAbsent: opts.includeVerifiedAbsent,
    }).catch(() => {});
    res.status(202).json({ ok: true, operation: detail });
  } catch (error) {
    next(error);
  }
}

export async function handleVerifyEmailOperation(req, res, next) {
  try {
    const result = await verifyOperationUncertainRecipients({
      userId: req.auth.userId,
      operationId: req.params.operationId,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

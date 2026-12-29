import {
  generateApplicationEmail,
  sendGmailEmail,
} from '../services/applicationEmailService.js';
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

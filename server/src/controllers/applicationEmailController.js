import {
  generateApplicationEmail,
  sendGmailEmail,
} from '../services/applicationEmailService.js';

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

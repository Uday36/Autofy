import { z } from 'zod';

export const MAX_BULK_RECIPIENTS = 100;

export const generateApplicationEmailSchema = z
  .object({
    recipientEmail: z
      .string()
      .trim()
      .email('Enter a valid recipient email address.')
      .max(254)
      .or(z.literal(''))
      .optional()
      .default(''),
    recipientEmails: z
      .array(z.string().trim().email('Enter a valid recipient email address.').max(254))
      .max(MAX_BULK_RECIPIENTS, `Maximum ${MAX_BULK_RECIPIENTS} unique recipients per bulk operation.`)
      .optional()
      .default([]),
    jobTitle: z.string().trim().max(180).optional().default(''),
    companyName: z.string().trim().max(180).optional().default(''),
    jobDescription: z
      .string()
      .trim()
      .min(10, 'Paste job details or a job description (at least 10 characters).')
      .max(20000),
    notes: z.string().trim().max(1000).optional().default(''),
  })
  .strict();

export const connectGmailSchema = z
  .object({
    code: z.string().trim().min(6, 'Authorization code is required.').max(2048),
    codeVerifier: z.string().trim().min(32, 'Invalid PKCE verifier.').max(256),
    redirectUri: z.string().trim().url('Invalid redirect URI.').max(512),
  })
  .strict();

export const sendGmailEmailSchema = z
  .object({
    recipientEmail: z.string().trim().email('Enter a valid recipient email address.').max(254),
    subject: z.string().trim().min(1, 'Subject is required.').max(200),
    body: z.string().trim().min(1, 'Email body is required.').max(12000),
    gmailAccessToken: z.string().trim().min(20, 'Gmail authorization token is required.').max(4096).optional(),
    attachResume: z.boolean().optional().default(true),
    idempotencyKey: z.string().trim().min(8).max(160).optional(),
  })
  .strict();

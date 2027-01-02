import { z } from 'zod';

export const MAX_BULK_RECIPIENTS = 200;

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

export const verifyGmailSendSchema = z
  .object({
    idempotencyKeys: z
      .array(z.string().trim().min(8).max(160))
      .min(1, 'Provide at least one idempotency key to verify.')
      .max(MAX_BULK_RECIPIENTS, `Maximum ${MAX_BULK_RECIPIENTS} keys per verification request.`),
  })
  .strict();

const recipientEntrySchema = z.object({
  email: z.string().trim().email('Enter a valid recipient email address.').max(254),
  name: z.string().trim().max(160).optional().default(''),
});

export const createEmailOperationSchema = z
  .object({
    recipients: z
      .array(recipientEntrySchema)
      .min(1, 'Provide at least one valid recipient email address.')
      .max(
        MAX_BULK_RECIPIENTS,
        `Maximum ${MAX_BULK_RECIPIENTS} unique recipients per operation.`
      ),
    jobTitle: z.string().trim().max(180).optional().default(''),
    companyName: z.string().trim().max(180).optional().default(''),
    jobDescription: z
      .string()
      .trim()
      .min(10, 'Paste job details or a job description (at least 10 characters).')
      .max(20000),
    notes: z.string().trim().max(1000).optional().default(''),
    attachResume: z.boolean().optional().default(true),
    autoStart: z.boolean().optional().default(false),
    operationId: z.string().trim().min(8).max(120).optional(),
  })
  .strict();

export const processEmailOperationSchema = z
  .object({
    aiConcurrency: z.number().int().min(1).max(5).optional(),
    aiSpacingMs: z.number().int().min(0).max(30000).optional(),
    gmailConcurrency: z.number().int().min(1).max(3).optional(),
    gmailSpacingMs: z.number().int().min(0).max(30000).optional(),
    sendAfterGenerate: z.boolean().optional().default(true),
  })
  .strict()
  .optional()
  .default({});

export const retryEmailOperationSchema = z
  .object({
    recipientEmails: z
      .array(z.string().trim().email().max(254))
      .max(MAX_BULK_RECIPIENTS)
      .optional(),
    includeVerifiedAbsent: z.boolean().optional().default(true),
  })
  .strict()
  .optional()
  .default({});

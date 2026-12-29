import { z } from 'zod';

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
      .max(10)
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

export const sendGmailEmailSchema = z
  .object({
    recipientEmail: z.string().trim().email('Enter a valid recipient email address.').max(254),
    subject: z.string().trim().min(1, 'Subject is required.').max(200),
    body: z.string().trim().min(1, 'Email body is required.').max(12000),
    gmailAccessToken: z.string().trim().min(20, 'Gmail authorization token is required.').max(4096),
    attachResume: z.boolean().optional().default(true),
    idempotencyKey: z.string().trim().min(8).max(160).optional(),
  })
  .strict();

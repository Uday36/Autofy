import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid identifier.');

export const toneSchema = z
  .enum(['professional', 'concise', 'enthusiastic'])
  .optional()
  .default('professional');

const safeUrlSchema = z
  .string()
  .trim()
  .max(300)
  .default('')
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URLs must use http or https.' }
  );

export const generateCoverLetterSchema = z
  .object({
    jobAnalysisId: objectIdSchema,
    optimizedResumeId: objectIdSchema.nullable().optional().default(null),
    tone: toneSchema,
  })
  .strict();

export const regenerateCoverLetterSchema = z
  .object({
    tone: z.enum(['professional', 'concise', 'enthusiastic']).optional(),
  })
  .strict()
  .default({});

const letterContentSchema = z
  .object({
    contact: z
      .object({
        fullName: z.string().trim().max(120).default(''),
        email: z.string().trim().max(254).default(''),
        phone: z.string().trim().max(40).default(''),
        location: z.string().trim().max(160).default(''),
        links: z
          .object({
            linkedin: safeUrlSchema,
            github: safeUrlSchema,
            portfolio: safeUrlSchema,
          })
          .strict()
          .optional()
          .default({ linkedin: '', github: '', portfolio: '' }),
      })
      .strict(),
    dateLine: z.string().trim().max(60).default(''),
    recipientLine: z.string().trim().max(160).default('Hiring Team'),
    subject: z.string().trim().max(200).default(''),
    salutation: z.string().trim().max(120).default('Dear Hiring Team,'),
    paragraphs: z
      .array(z.string().trim().min(1).max(1600))
      .min(1, 'Cover letter must contain at least one paragraph.')
      .max(8, 'Cover letter may have at most 8 paragraphs.'),
    signOff: z.string().trim().max(80).default('Sincerely,'),
    signatureName: z.string().trim().max(120).default(''),
  })
  .strict();

export const updateCoverLetterSchema = z
  .object({
    title: z.string().trim().min(1, 'Title cannot be empty.').max(180).optional(),
    tone: z.enum(['professional', 'concise', 'enthusiastic']).optional(),
    letterContent: letterContentSchema.optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.title !== undefined || data.tone !== undefined || data.letterContent !== undefined,
    { message: 'Provide a title, tone, or cover letter content to update.' }
  );

export function parseHistoryLimit(rawLimit) {
  if (rawLimit === undefined || rawLimit === null || rawLimit === '') {
    return 20;
  }
  const num = Number(rawLimit);
  if (!Number.isInteger(num) || num < 1 || num > 50) {
    return 20;
  }
  return num;
}

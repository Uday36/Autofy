import { z } from 'zod';
import { env } from '../config/env.js';

function optionalTrimmedString(maxLen) {
  return z
    .string()
    .trim()
    .max(maxLen)
    .optional()
    .default('');
}

const optionalSafeHttpUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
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
    { message: 'Source URL must be a valid http or https URL.' }
  )
  .transform((value) => (value ? value : undefined));

export const analyzeJobSchema = z
  .object({
    jobDescription: z
      .string({ required_error: 'Job description is required.' })
      .transform((value) => value.trim())
      .refine((value) => value.length >= 40, {
        message: 'Please provide at least 40 characters of job description text.',
      })
      .refine((value) => value.length <= env.jobAnalysisMaxJdLength, {
        message: `Job description must be at most ${env.jobAnalysisMaxJdLength} characters.`,
      }),
    jobTitle: optionalTrimmedString(180),
    companyName: optionalTrimmedString(180),
    location: optionalTrimmedString(180),
    employmentType: optionalTrimmedString(80),
    sourceUrl: optionalSafeHttpUrl,
  })
  .strict();

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid analysis identifier.');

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

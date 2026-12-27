import { z } from 'zod';
import { ANSWER_SOURCES } from '../../../shared/constants.js';

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid identifier.');

const questionItemSchema = z
  .object({
    fieldId: z.string().trim().min(1, 'fieldId is required.').max(160),
    label: z.string().trim().min(1, 'Question label is required.').max(400),
    fieldType: z
      .enum(['text', 'textarea', 'contenteditable', 'select', 'custom-select', 'radio-group', 'checkbox-group'])
      .optional()
      .default('textarea'),
    options: z.array(z.string().trim().min(1).max(200)).max(60).optional().default([]),
    maxLength: z.number().int().min(20).max(5000).nullable().optional().default(null),
  })
  .strict();

const jobContextSchema = z
  .object({
    jobTitle: z.string().trim().max(180).optional().default(''),
    companyName: z.string().trim().max(180).optional().default(''),
    location: z.string().trim().max(180).optional().default(''),
    jobDescription: z.string().trim().max(20000).optional().default(''),
  })
  .strict()
  .optional()
  .default({});

export const generateApplicationAnswersSchema = z
  .object({
    questions: z
      .array(questionItemSchema)
      .min(1, 'Provide at least one application question.')
      .max(25, 'At most 25 questions can be processed per batch.'),
    jobContext: jobContextSchema,
    jobAnalysisId: objectIdSchema.nullable().optional().default(null),
  })
  .strict();

const memorySourceSchema = z.enum([
  ANSWER_SOURCES.USER_APPROVED,
  ANSWER_SOURCES.USER_EDITED,
  ANSWER_SOURCES.USER_CUSTOM,
]);

export const createAnswerMemorySchema = z
  .object({
    questionText: z.string().trim().min(3, 'Question must be at least 3 characters.').max(400),
    answerText: z.string().trim().min(1, 'Answer cannot be empty.').max(2500),
    source: memorySourceSchema.optional().default(ANSWER_SOURCES.USER_CUSTOM),
    jobContextHint: z.string().trim().max(200).optional().default(''),
  })
  .strict();

export const updateAnswerMemorySchema = z
  .object({
    questionText: z.string().trim().min(3).max(400).optional(),
    answerText: z.string().trim().min(1).max(2500).optional(),
    jobContextHint: z.string().trim().max(200).optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.questionText !== undefined ||
      data.answerText !== undefined ||
      data.jobContextHint !== undefined,
    { message: 'Provide a question, answer, or context hint to update.' }
  );

export function parseMemoryLimit(rawLimit) {
  if (rawLimit === undefined || rawLimit === null || rawLimit === '') {
    return 50;
  }
  const num = Number(rawLimit);
  if (!Number.isInteger(num) || num < 1 || num > 100) {
    return 50;
  }
  return num;
}

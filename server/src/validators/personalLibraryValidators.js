import { z } from 'zod';
import { PERSONAL_ANSWER_TYPES } from '../models/PersonalAnswer.js';

const objectIdString = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid identifier.');

export const createPersonalQuestionSchema = z
  .object({
    questionText: z.string().trim().min(2, 'Enter a question.').max(400),
    category: z.string().trim().max(80).optional().default('general'),
    description: z.string().trim().max(600).optional().default(''),
    active: z.boolean().optional().default(true),
  })
  .strict();

export const updatePersonalQuestionSchema = z
  .object({
    questionText: z.string().trim().min(2).max(400).optional(),
    category: z.string().trim().max(80).optional(),
    description: z.string().trim().max(600).optional(),
    active: z.boolean().optional(),
  })
  .strict();

export const createPersonalAnswerSchema = z
  .object({
    answerText: z.string().trim().min(1, 'Enter an answer.').max(4000),
    category: z.string().trim().max(80).optional().default('general'),
    answerType: z.enum(PERSONAL_ANSWER_TYPES).optional().default('text'),
    context: z.string().trim().max(300).optional().default(''),
    applicableRoles: z.array(z.string().trim().max(80)).max(20).optional().default([]),
    applicableIndustries: z.array(z.string().trim().max(80)).max(20).optional().default([]),
    priority: z.number().int().min(1).max(100).optional().default(5),
    approved: z.boolean().optional().default(true),
    active: z.boolean().optional().default(true),
    notes: z.string().trim().max(600).optional().default(''),
    key: z.string().trim().max(120).optional().default(''),
  })
  .strict();

export const updatePersonalAnswerSchema = z
  .object({
    answerText: z.string().trim().min(1).max(4000).optional(),
    category: z.string().trim().max(80).optional(),
    answerType: z.enum(PERSONAL_ANSWER_TYPES).optional(),
    context: z.string().trim().max(300).optional(),
    applicableRoles: z.array(z.string().trim().max(80)).max(20).optional(),
    applicableIndustries: z.array(z.string().trim().max(80)).max(20).optional(),
    priority: z.number().int().min(1).max(100).optional(),
    approved: z.boolean().optional(),
    active: z.boolean().optional(),
    notes: z.string().trim().max(600).optional(),
  })
  .strict();

export const createLinkSchema = z
  .object({
    questionId: objectIdString,
    answerId: objectIdString,
    priority: z.number().int().min(1).max(100).optional().default(5),
    contextOverride: z.string().trim().max(300).optional().default(''),
  })
  .strict();

export const updateLinkSchema = z
  .object({
    priority: z.number().int().min(1).max(100).optional(),
    contextOverride: z.string().trim().max(300).optional(),
  })
  .strict();

export const retrieveAnswersSchema = z
  .object({
    questionText: z.string().trim().min(1).max(400),
    role: z.string().trim().max(120).optional().default(''),
    industry: z.string().trim().max(120).optional().default(''),
    limit: z.number().int().min(1).max(20).optional().default(8),
  })
  .strict();

export const createLibraryEntrySchema = z
  .object({
    question: z.string().trim().min(1, 'Enter a question.').max(400),
    answer: z.string().trim().min(1, 'Enter an answer.').max(4000),
  })
  .strict();

export const updateLibraryEntrySchema = z
  .object({
    question: z.string().trim().min(1, 'Enter a question.').max(400),
    answer: z.string().trim().min(1, 'Enter an answer.').max(4000),
  })
  .strict();

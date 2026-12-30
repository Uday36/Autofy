import { z } from 'zod';
import {
  AUTO_APPLY_MODES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../../../shared/constants.js';

const taskIdSchema = z
  .string()
  .trim()
  .min(3)
  .max(120)
  .regex(/^[a-zA-Z0-9:_-]+$/, 'Invalid taskId format.');

export const upsertTaskSchema = z
  .object({
    taskId: taskIdSchema,
    tabId: z.number().int().min(1).max(2_000_000_000).nullable().optional(),
    workflow: z.enum(Object.values(TASK_WORKFLOWS)).optional(),
    mode: z.enum(['', ...Object.values(AUTO_APPLY_MODES)]).optional(),
    portalId: z.string().trim().max(80).optional(),
    portalName: z.string().trim().max(120).optional(),
    status: z.enum(Object.values(TASK_STATUSES)).optional(),
    stage: z.string().trim().max(80).optional(),
    stageMessage: z.string().trim().max(500).optional(),
    progress: z
      .object({
        current: z.number().int().min(0).max(100000).optional(),
        total: z.number().int().min(0).max(100000).optional(),
        filledCount: z.number().int().min(0).max(10000).optional(),
        stepsCompleted: z.number().int().min(0).max(500).optional(),
        submittedCount: z.number().int().min(0).max(100000).optional(),
        targetLimit: z.number().int().min(1).max(100000).nullable().optional(),
        unlimited: z.boolean().optional(),
      })
      .strict()
      .optional(),
    jobContext: z
      .object({
        jobId: z.string().trim().max(320).optional(),
        title: z.string().trim().max(220).optional(),
        company: z.string().trim().max(180).optional(),
        location: z.string().trim().max(180).optional(),
        url: z.string().trim().max(900).optional(),
      })
      .strict()
      .optional(),
    pauseReason: z.string().trim().max(200).optional(),
    error: z.string().trim().max(500).optional(),
    recovery: z
      .object({
        stepFingerprint: z.string().trim().max(180).optional(),
        entryHops: z.number().int().min(0).max(20).optional(),
        lastUrl: z.string().trim().max(900).optional(),
        actionSignatures: z.array(z.string().trim().max(320)).max(50).optional(),
      })
      .strict()
      .optional(),
    submissionEvidence: z
      .object({
        confirmed: z.boolean(),
        confirmationText: z.string().trim().max(300).optional(),
        confirmedAt: z.string().datetime().nullable().optional(),
        url: z.string().trim().max(900).optional(),
      })
      .strict()
      .optional(),
    leaseOwner: z.string().trim().max(120).optional(),
    leaseDurationMs: z.number().int().min(1000).max(15 * 60 * 1000).optional(),
  })
  .strict();

export const taskStatusPatchSchema = z
  .object({
    status: z.enum(Object.values(TASK_STATUSES)),
    stage: z.string().trim().max(80).optional(),
    stageMessage: z.string().trim().max(500).optional(),
    pauseReason: z.string().trim().max(200).optional(),
    error: z.string().trim().max(500).optional(),
    submissionEvidence: z
      .object({
        confirmed: z.boolean(),
        confirmationText: z.string().trim().max(300).optional(),
        confirmedAt: z.string().datetime().nullable().optional(),
        url: z.string().trim().max(900).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const listTasksQuerySchema = z.object({
  workflow: z.enum(Object.values(TASK_WORKFLOWS)).optional(),
  status: z.enum(Object.values(TASK_STATUSES)).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});

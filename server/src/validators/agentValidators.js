import { z } from 'zod';

export const agentReasonSchema = z
  .object({
    observation: z
      .object({
        url: z.string().trim().max(1000).optional().default(''),
        pageTitle: z.string().trim().max(240).optional().default(''),
        headings: z.array(z.string().trim().max(160)).max(12).optional().default([]),
        visibleButtons: z.array(z.string().trim().max(80)).max(30).optional().default([]),
        fieldCount: z.number().int().min(0).max(300).optional().default(0),
        requiredEmptyCount: z.number().int().min(0).max(100).optional().default(0),
        hasApplicationForm: z.boolean().optional().default(false),
        hasNextControl: z.boolean().optional().default(false),
        hasSubmitControl: z.boolean().optional().default(false),
        loginRequired: z.boolean().optional().default(false),
        captchaDetected: z.boolean().optional().default(false),
        validationErrors: z.array(z.string().trim().max(120)).max(12).optional().default([]),
        fieldSummaries: z
          .array(
            z.object({
              label: z.string().trim().max(100),
              type: z.string().trim().max(40).optional().default(''),
              required: z.boolean().optional().default(false),
              hasValue: z.boolean().optional().default(false),
            })
          )
          .max(30)
          .optional()
          .default([]),
        stepFingerprint: z.string().trim().max(160).optional().default(''),
      })
      .strict(),
    jobContext: z
      .object({
        jobTitle: z.string().trim().max(180).optional().default(''),
        companyName: z.string().trim().max(180).optional().default(''),
        location: z.string().trim().max(160).optional().default(''),
        jobDescription: z.string().trim().max(4000).optional().default(''),
      })
      .optional()
      .default({}),
    history: z
      .array(
        z.object({
          step: z.number().int().min(0).max(50).optional().default(0),
          pagePurpose: z.string().trim().max(60).optional().default(''),
          nextAction: z.string().trim().max(60).optional().default(''),
          targetLabel: z.string().trim().max(80).optional().default(''),
          stepFingerprint: z.string().trim().max(160).optional().default(''),
        })
      )
      .max(12)
      .optional()
      .default([]),
  })
  .strict();

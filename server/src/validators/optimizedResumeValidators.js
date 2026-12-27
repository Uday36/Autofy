import { z } from 'zod';
import { DEFAULT_RESUME_SECTION_ORDER } from '../models/OptimizedResume.js';

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid identifier.');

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

const experienceItemSchema = z
  .object({
    company: z.string().trim().max(200).default(''),
    jobTitle: z.string().trim().max(160).default(''),
    location: z.string().trim().max(160).default(''),
    startDate: z.string().trim().max(40).default(''),
    endDate: z.string().trim().max(40).default(''),
    bullets: z.array(z.string().trim().max(400)).max(20).default([]),
  })
  .strict();

const projectItemSchema = z
  .object({
    name: z.string().trim().max(160).default(''),
    description: z.string().trim().max(1200).default(''),
    technologies: z.array(z.string().trim().max(80)).max(20).default([]),
    url: safeUrlSchema,
  })
  .strict();

const educationItemSchema = z
  .object({
    institution: z.string().trim().max(200).default(''),
    degree: z.string().trim().max(160).default(''),
    field: z.string().trim().max(160).default(''),
    startYear: z.string().trim().max(16).default(''),
    endYear: z.string().trim().max(16).default(''),
    grade: z.string().trim().max(40).default(''),
  })
  .strict();

const certificationItemSchema = z
  .object({
    name: z.string().trim().max(200).default(''),
    issuer: z.string().trim().max(160).default(''),
    date: z.string().trim().max(40).default(''),
  })
  .strict();

const achievementItemSchema = z
  .object({
    title: z.string().trim().max(240).default(''),
    description: z.string().trim().max(600).default(''),
    date: z.string().trim().max(40).default(''),
  })
  .strict();

const languageItemSchema = z
  .object({
    name: z.string().trim().max(80).default(''),
    proficiency: z.string().trim().max(40).default(''),
  })
  .strict();

const resumeContentSchema = z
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
            otherWebsite: safeUrlSchema,
          })
          .strict()
          .optional()
          .default({ linkedin: '', github: '', portfolio: '', otherWebsite: '' }),
      })
      .strict(),
    sectionOrder: z
      .array(z.enum(DEFAULT_RESUME_SECTION_ORDER))
      .min(1)
      .max(DEFAULT_RESUME_SECTION_ORDER.length)
      .optional(),
    summary: z.string().trim().max(1500).default(''),
    skills: z.array(z.string().trim().max(80)).max(60).default([]),
    experience: z.array(experienceItemSchema).max(20).default([]),
    internships: z.array(experienceItemSchema).max(20).default([]),
    projects: z.array(projectItemSchema).max(20).default([]),
    education: z.array(educationItemSchema).max(15).default([]),
    certifications: z.array(certificationItemSchema).max(25).default([]),
    achievements: z.array(achievementItemSchema).max(25).default([]),
    languages: z.array(languageItemSchema).max(15).default([]),
  })
  .strict();

export const optimizeResumeSchema = z
  .object({
    jobAnalysisId: objectIdSchema,
  })
  .strict();

export const updateOptimizedResumeSchema = z
  .object({
    title: z.string().trim().min(1, 'Title cannot be empty.').max(180).optional(),
    resumeContent: resumeContentSchema.optional(),
  })
  .strict()
  .refine((data) => data.title !== undefined || data.resumeContent !== undefined, {
    message: 'Provide a title or resume content to update.',
  });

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

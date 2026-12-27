import { z } from 'zod';
import { DATA_ORIGINS } from '../../../shared/constants.js';

const originEnum = z.enum(Object.values(DATA_ORIGINS));

const safeOptionalString = (maxLength) =>
  z.string().trim().max(maxLength).optional().default('');

const safeOptionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .refine(
    (value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    'Please provide a valid email address.'
  );

const safeOptionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((value) => {
    if (value === '') {
      return true;
    }
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'URLs must start with http:// or https://.');

const stringListSchema = (maxItems = 50, maxLength = 80) =>
  z.array(z.string().trim().min(1).max(maxLength)).max(maxItems);

const personalSchema = z
  .object({
    fullName: z.string().trim().max(120).optional(),
    email: safeOptionalEmail.optional(),
    phone: z.string().trim().max(40).optional(),
    location: z.string().trim().max(160).optional(),
  })
  .strict();

const linksSchema = z
  .object({
    linkedin: safeOptionalUrl.optional(),
    github: safeOptionalUrl.optional(),
    portfolio: safeOptionalUrl.optional(),
    otherWebsite: safeOptionalUrl.optional(),
  })
  .strict();

const skillsSchema = z
  .object({
    technical: stringListSchema(80, 80).optional(),
    programming: stringListSchema(50, 80).optional(),
    frameworks: stringListSchema(50, 80).optional(),
    tools: stringListSchema(50, 80).optional(),
    databases: stringListSchema(50, 80).optional(),
  })
  .strict();

const educationEntrySchema = z
  .object({
    id: z.string().trim().min(1).max(80).optional(),
    institution: safeOptionalString(200),
    degree: safeOptionalString(160),
    field: safeOptionalString(160),
    startYear: safeOptionalString(16),
    endYear: safeOptionalString(16),
    grade: safeOptionalString(40),
    source: originEnum.optional(),
  })
  .strict();

const experienceEntrySchema = z
  .object({
    id: z.string().trim().min(1).max(80).optional(),
    company: safeOptionalString(200),
    jobTitle: safeOptionalString(160),
    employmentType: safeOptionalString(60),
    location: safeOptionalString(160),
    startDate: safeOptionalString(40),
    endDate: safeOptionalString(40),
    current: z.boolean().optional().default(false),
    responsibilities: stringListSchema(25, 400).optional().default([]),
    source: originEnum.optional(),
  })
  .strict();

const projectEntrySchema = z
  .object({
    id: z.string().trim().min(1).max(80).optional(),
    name: safeOptionalString(160),
    description: safeOptionalString(1000),
    technologies: stringListSchema(30, 60).optional().default([]),
    projectUrl: safeOptionalUrl.optional().default(''),
    githubUrl: safeOptionalUrl.optional().default(''),
    source: originEnum.optional(),
  })
  .strict();

const certificationEntrySchema = z
  .object({
    id: z.string().trim().min(1).max(80).optional(),
    name: safeOptionalString(200),
    issuer: safeOptionalString(160),
    date: safeOptionalString(40),
    credentialUrl: safeOptionalUrl.optional().default(''),
    source: originEnum.optional(),
  })
  .strict();

const achievementEntrySchema = z
  .object({
    id: z.string().trim().min(1).max(80).optional(),
    title: safeOptionalString(240),
    description: safeOptionalString(600),
    date: safeOptionalString(40),
    source: originEnum.optional(),
  })
  .strict();

const languageEntrySchema = z
  .object({
    id: z.string().trim().min(1).max(80).optional(),
    name: z.string().trim().min(1, 'Language name is required.').max(80),
    proficiency: safeOptionalString(40),
    source: originEnum.optional(),
  })
  .strict();

// Every top-level section is optional so saving one section never wipes other sections.
// Strict mode rejects client-supplied userId, _id, or unknown keys.
export const updateProfileSchema = z
  .object({
    personal: personalSchema.optional(),
    links: linksSchema.optional(),
    summary: z.string().trim().max(3000).optional(),
    skills: skillsSchema.optional(),
    education: z.array(educationEntrySchema).max(25).optional(),
    experience: z.array(experienceEntrySchema).max(30).optional(),
    internships: z.array(experienceEntrySchema).max(25).optional(),
    projects: z.array(projectEntrySchema).max(30).optional(),
    certifications: z.array(certificationEntrySchema).max(30).optional(),
    achievements: z.array(achievementEntrySchema).max(30).optional(),
    languages: z.array(languageEntrySchema).max(25).optional(),
  })
  .strict()
  .refine(
    (payload) => Object.keys(payload).length > 0,
    'Provide at least one profile section to update.'
  );

export const resumeSyncSchema = z
  .object({
    decisions: z
      .array(
        z
          .object({
            changeId: z.string().trim().min(1).max(160),
            action: z.enum(['accept', 'reject']),
          })
          .strict()
      )
      .max(200),
  })
  .strict();

import { FIELD_CATEGORIES } from '../../../../shared/constants.js';

const APPLICATION_HEADING_REGEX =
  /\b(?:apply|application|job\s*application|submit\s*(?:your\s*)?application|candidate\s*details|apply\s*for\s*this)\b/i;

const NON_APPLICATION_FORM_REGEX =
  /\b(?:sign\s*in|log\s*in|login|register|create\s*account|newsletter|subscribe|search|filter|comment|cookie|checkout|payment|billing)\b/i;

const APPLICATION_CATEGORIES = new Set([
  FIELD_CATEGORIES.PERSONAL,
  FIELD_CATEGORIES.CONTACT,
  FIELD_CATEGORIES.LOCATION,
  FIELD_CATEGORIES.RESUME_UPLOAD,
  FIELD_CATEGORIES.COVER_LETTER,
  FIELD_CATEGORIES.EDUCATION,
  FIELD_CATEGORIES.EXPERIENCE,
  FIELD_CATEGORIES.INTERNSHIP,
  FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS,
  FIELD_CATEGORIES.SKILLS,
  FIELD_CATEGORIES.PROJECTS,
  FIELD_CATEGORIES.CERTIFICATIONS,
]);

/**
 * Evaluates whether detected fields and headings represent a genuine job application form.
 * Returns { isApplicationPage, confidence, reasons }.
 */
export function scoreApplicationForm({ fields, headings = [], url = '' }) {
  if (!Array.isArray(fields) || fields.length === 0) {
    return {
      isApplicationPage: false,
      confidence: 0,
      reasons: ['No visible editable form fields were found.'],
    };
  }

  let score = 0;
  const reasons = [];

  const categories = new Set(fields.map((f) => f.category));
  const matchedAppCategories = [...categories].filter((c) => APPLICATION_CATEGORIES.has(c));

  if (categories.has(FIELD_CATEGORIES.RESUME_UPLOAD)) {
    score += 0.35;
    reasons.push('Includes a resume/CV upload field.');
  }

  if (categories.has(FIELD_CATEGORIES.COVER_LETTER)) {
    score += 0.2;
    reasons.push('Includes a cover letter field.');
  }

  if (categories.has(FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS)) {
    score += 0.2;
    reasons.push('Includes employment eligibility or screening questions.');
  }

  if (categories.has(FIELD_CATEGORIES.PERSONAL) && categories.has(FIELD_CATEGORIES.CONTACT)) {
    score += 0.25;
    reasons.push('Contains both personal and contact fields.');
  } else if (categories.has(FIELD_CATEGORIES.CONTACT) || categories.has(FIELD_CATEGORIES.PERSONAL)) {
    score += 0.1;
  }

  if (
    categories.has(FIELD_CATEGORIES.EDUCATION) ||
    categories.has(FIELD_CATEGORIES.EXPERIENCE) ||
    categories.has(FIELD_CATEGORIES.INTERNSHIP)
  ) {
    score += 0.18;
    reasons.push('Includes education, experience, or internship fields.');
  }

  if (categories.has(FIELD_CATEGORIES.LOCATION)) {
    score += 0.08;
  }

  const combinedHeadings = headings.join(' ');
  if (APPLICATION_HEADING_REGEX.test(combinedHeadings)) {
    score += 0.18;
    reasons.push('Form heading references a job application.');
  }

  if (/\/(?:apply|application|careers?|jobs?)\b/i.test(String(url || ''))) {
    score += 0.1;
    reasons.push('URL path suggests a job or application page.');
  }

  // Penalize tiny non-application forms (search bars, logins, newsletter signups).
  if (
    fields.length <= 2 &&
    !categories.has(FIELD_CATEGORIES.RESUME_UPLOAD) &&
    !categories.has(FIELD_CATEGORIES.COVER_LETTER)
  ) {
    score -= 0.3;
  }

  if (
    NON_APPLICATION_FORM_REGEX.test(combinedHeadings) &&
    !categories.has(FIELD_CATEGORIES.RESUME_UPLOAD) &&
    !categories.has(FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS)
  ) {
    score -= 0.4;
    reasons.push('Heading resembles a login, search, newsletter, or billing form.');
  }

  if (matchedAppCategories.length >= 4 && fields.length >= 4) {
    score += 0.1;
  }

  const confidence = Math.round(Math.max(0, Math.min(0.99, score)) * 100) / 100;
  const isApplicationPage = confidence >= 0.45 && fields.length >= 2;

  if (!isApplicationPage && reasons.length === 0) {
    reasons.push('Form does not contain enough job application indicators.');
  }

  return {
    isApplicationPage,
    confidence,
    reasons,
  };
}

import { DEFAULT_RESUME_SECTION_ORDER } from '../models/OptimizedResume.js';

const PAGE_WIDTH = 612; // US Letter width in pt
const PAGE_HEIGHT = 792; // US Letter height in pt
const MARGIN_X = 50;
const MARGIN_TOP = 50;
const MARGIN_BOTTOM = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;

const SECTION_TITLES = {
  summary: 'PROFESSIONAL SUMMARY',
  skills: 'SKILLS',
  experience: 'WORK EXPERIENCE',
  internships: 'INTERNSHIPS',
  projects: 'PROJECTS',
  education: 'EDUCATION',
  certifications: 'CERTIFICATIONS',
  achievements: 'ACHIEVEMENTS',
  languages: 'LANGUAGES',
};

/**
 * Normalizes Unicode punctuation to clean PDF WinAnsi/ASCII equivalents so ATS
 * parsers and standard Helvetica Type 1 fonts render every character crisply.
 */
export function normalizePdfText(value) {
  return String(value || '')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/[\u2022\u2023\u25E6\u2043\u2219]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\n]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
}

function escapePdfLiteral(text) {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function estimateTextWidth(text, fontSize, isBold = false) {
  // Average glyph width approximation for Helvetica / Helvetica-Bold (in em units).
  const avgFactor = isBold ? 0.56 : 0.51;
  return text.length * fontSize * avgFactor;
}

function wrapTextToLines(text, maxWidth, fontSize, isBold = false) {
  const cleaned = normalizePdfText(text);
  if (!cleaned) return [];

  const paragraphs = cleaned.split('\n');
  const lines = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (estimateTextWidth(candidate, fontSize, isBold) <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

const FORBIDDEN_FILENAME_TOKENS = new Set([
  'autofy',
  'ai',
  'optimized',
  'optimised',
  'tailored',
  'customized',
  'customised',
  'generated',
  'fillo',
]);

function toCleanFileSegment(raw, maxLen = 40) {
  return normalizePdfText(raw || '')
    .replace(/[^a-zA-Z0-9\s_-]/g, ' ')
    .split(/[\s_-]+/)
    .filter((token) => token && !FORBIDDEN_FILENAME_TOKENS.has(token.toLowerCase()))
    .join('_')
    .slice(0, maxLen)
    .replace(/^_+|_+$/g, '');
}

/**
 * Generates a natural, employer-facing PDF filename with NO AI, optimization,
 * tailoring, or Autofy branding labels (e.g. `Uday_Sahu_Frontend_Developer.pdf`).
 */
export function buildProfessionalDocumentFileName({
  fullName = '',
  jobTitle = '',
  kind = 'resume',
} = {}) {
  const cleanName = toCleanFileSegment(fullName, 36);
  const cleanRole = toCleanFileSegment(jobTitle, 36);

  if (kind === 'cover_letter') {
    const parts = [cleanName, 'Cover_Letter', cleanRole].filter(Boolean);
    const stem = parts.join('_').slice(0, 80).replace(/^_+|_+$/g, '');
    return `${stem || 'Cover_Letter'}.pdf`;
  }

  const parts = [cleanName, cleanRole || 'Resume'].filter(Boolean);
  const stem = parts.join('_').slice(0, 80).replace(/^_+|_+$/g, '');
  return `${stem || 'Resume'}.pdf`;
}

function sanitizePdfFileName(title, fallback = 'Resume') {
  const cleaned = toCleanFileSegment(String(title || '').replace(/\.pdf$/i, ''), 80);
  return `${cleaned || fallback}.pdf`;
}

/**
 * Generates a standards-compliant, single-column, selectable-text, ATS-friendly
 * PDF 1.4 document with zero external dependencies and no AI/branding labels.
 */
export function generateOptimizedResumePdf({
  resumeContent = {},
  title = 'Resume',
  fileName = '',
} = {}) {
  const pages = [];
  let currentOps = [];
  let y = PAGE_HEIGHT - MARGIN_TOP;

  const commitPage = () => {
    if (currentOps.length > 0) {
      pages.push(currentOps.join('\n'));
      currentOps = [];
    }
    y = PAGE_HEIGHT - MARGIN_TOP;
  };

  const ensureSpace = (neededHeight) => {
    if (y - neededHeight < MARGIN_BOTTOM) {
      commitPage();
    }
  };

  const drawTextLine = (text, { x = MARGIN_X, size = 10, bold = false, gray = 0.08 } = {}) => {
    const safe = escapePdfLiteral(normalizePdfText(text));
    if (!safe) return;
    const fontKey = bold ? 'F2' : 'F1';
    currentOps.push(
      `BT /${fontKey} ${size} Tf ${gray.toFixed(2)} g 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${safe}) Tj ET`
    );
  };

  const drawWrapped = (
    text,
    { x = MARGIN_X, maxWidth = CONTENT_WIDTH, size = 9.5, lineHeight = 13, bold = false, gray = 0.1 } = {}
  ) => {
    const lines = wrapTextToLines(text, maxWidth, size, bold);
    for (const line of lines) {
      ensureSpace(lineHeight);
      drawTextLine(line, { x, size, bold, gray });
      y -= lineHeight;
    }
  };

  const drawRule = ({ thickness = 0.6, gray = 0.62 } = {}) => {
    currentOps.push(
      `q ${gray.toFixed(2)} G ${thickness.toFixed(2)} w ${MARGIN_X.toFixed(2)} ${y.toFixed(2)} m ${(PAGE_WIDTH - MARGIN_X).toFixed(2)} ${y.toFixed(2)} l S Q`
    );
  };

  const drawSectionHeader = (label) => {
    ensureSpace(34);
    y -= 9;
    drawTextLine(label, { size: 10, bold: true, gray: 0.05 });
    y -= 4;
    drawRule({ thickness: 0.7, gray: 0.45 });
    y -= 12;
  };

  const drawBullet = (text) => {
    const lines = wrapTextToLines(text, CONTENT_WIDTH - 14, 9.2, false);
    lines.forEach((line, idx) => {
      ensureSpace(12.5);
      if (idx === 0) {
        drawTextLine('-', { x: MARGIN_X + 2, size: 9.2, bold: true, gray: 0.2 });
      }
      drawTextLine(line, { x: MARGIN_X + 12, size: 9.2, bold: false, gray: 0.12 });
      y -= 12.2;
    });
  };

  const drawRoleHeader = (primary, dates) => {
    ensureSpace(16);
    const rightText = normalizePdfText(dates || '');
    drawTextLine(primary, { size: 9.8, bold: true, gray: 0.05 });
    if (rightText) {
      const rightWidth = estimateTextWidth(rightText, 8.8, false);
      drawTextLine(rightText, {
        x: Math.max(MARGIN_X + 260, PAGE_WIDTH - MARGIN_X - rightWidth),
        size: 8.8,
        bold: false,
        gray: 0.35,
      });
    }
    y -= 12.5;
  };

  // --- Header (Contact) ---
  const contact = resumeContent.contact || {};
  const links = contact.links || {};
  const fullName = normalizePdfText(contact.fullName || 'Candidate Resume');
  drawTextLine(fullName, { size: 17, bold: true, gray: 0.05 });
  y -= 15;

  const contactParts = [contact.email, contact.phone, contact.location].filter(Boolean);
  if (contactParts.length > 0) {
    drawWrapped(contactParts.join('  |  '), { size: 9, lineHeight: 12, gray: 0.28 });
  }
  const linkParts = [links.linkedin, links.github, links.portfolio, links.otherWebsite].filter(Boolean);
  if (linkParts.length > 0) {
    drawWrapped(linkParts.join('  |  '), { size: 8.5, lineHeight: 11.5, gray: 0.3 });
  }
  y -= 4;
  drawRule({ thickness: 1, gray: 0.25 });
  y -= 8;

  // --- Ordered Sections ---
  const seenSections = new Set();
  const ordered = [
    ...(Array.isArray(resumeContent.sectionOrder) ? resumeContent.sectionOrder : []),
    ...DEFAULT_RESUME_SECTION_ORDER,
  ].filter((key) => {
    if (!SECTION_TITLES[key] || seenSections.has(key)) return false;
    seenSections.add(key);
    return true;
  });

  for (const section of ordered) {
    if (section === 'summary' && resumeContent.summary) {
      drawSectionHeader(SECTION_TITLES.summary);
      drawWrapped(resumeContent.summary, { size: 9.3, lineHeight: 12.8, gray: 0.12 });
    } else if (section === 'skills' && Array.isArray(resumeContent.skills) && resumeContent.skills.length > 0) {
      drawSectionHeader(SECTION_TITLES.skills);
      drawWrapped(resumeContent.skills.join('  |  '), { size: 9.2, lineHeight: 12.8, gray: 0.12 });
    } else if (
      (section === 'experience' || section === 'internships') &&
      Array.isArray(resumeContent[section]) &&
      resumeContent[section].length > 0
    ) {
      drawSectionHeader(SECTION_TITLES[section]);
      for (const entry of resumeContent[section]) {
        const heading = [entry.jobTitle, entry.company].filter(Boolean).join(' - ') || 'Role';
        const dates = [entry.startDate, entry.endDate].filter(Boolean).join(' - ');
        drawRoleHeader(heading, dates);
        if (entry.location) {
          drawWrapped(entry.location, { size: 8.6, lineHeight: 11.2, gray: 0.35 });
        }
        for (const bullet of entry.bullets || []) {
          drawBullet(bullet);
        }
        y -= 4;
      }
    } else if (section === 'projects' && Array.isArray(resumeContent.projects) && resumeContent.projects.length > 0) {
      drawSectionHeader(SECTION_TITLES.projects);
      for (const proj of resumeContent.projects) {
        drawRoleHeader(proj.name || 'Project', '');
        if (proj.technologies?.length > 0) {
          drawWrapped(`Technologies: ${proj.technologies.join(', ')}`, {
            size: 8.6,
            lineHeight: 11.2,
            gray: 0.32,
          });
        }
        if (proj.description) {
          drawBullet(proj.description);
        }
        if (proj.url) {
          drawWrapped(proj.url, { size: 8.4, lineHeight: 11, gray: 0.35 });
        }
        y -= 4;
      }
    } else if (section === 'education' && Array.isArray(resumeContent.education) && resumeContent.education.length > 0) {
      drawSectionHeader(SECTION_TITLES.education);
      for (const ed of resumeContent.education) {
        const titleLine = [ed.degree, ed.field].filter(Boolean).join(' in ') || ed.institution || 'Education';
        const years = [ed.startYear, ed.endYear].filter(Boolean).join(' - ');
        drawRoleHeader(titleLine, years);
        const sub = [ed.institution, ed.grade ? `Grade: ${ed.grade}` : ''].filter(Boolean).join('  |  ');
        if (sub) {
          drawWrapped(sub, { size: 9, lineHeight: 11.8, gray: 0.25 });
        }
        y -= 3;
      }
    } else if (
      section === 'certifications' &&
      Array.isArray(resumeContent.certifications) &&
      resumeContent.certifications.length > 0
    ) {
      drawSectionHeader(SECTION_TITLES.certifications);
      for (const cert of resumeContent.certifications) {
        const text = [cert.name, cert.issuer, cert.date].filter(Boolean).join(' - ');
        drawBullet(text);
      }
    } else if (
      section === 'achievements' &&
      Array.isArray(resumeContent.achievements) &&
      resumeContent.achievements.length > 0
    ) {
      drawSectionHeader(SECTION_TITLES.achievements);
      for (const ach of resumeContent.achievements) {
        const text = [ach.title, ach.description, ach.date].filter(Boolean).join(' - ');
        drawBullet(text);
      }
    } else if (
      section === 'languages' &&
      Array.isArray(resumeContent.languages) &&
      resumeContent.languages.length > 0
    ) {
      drawSectionHeader(SECTION_TITLES.languages);
      const line = resumeContent.languages
        .map((l) => (l.proficiency ? `${l.name} (${l.proficiency})` : l.name))
        .filter(Boolean)
        .join('  |  ');
      drawWrapped(line, { size: 9.2, lineHeight: 12.6, gray: 0.12 });
    }
  }

  commitPage();
  if (pages.length === 0) {
    pages.push('BT /F1 10 Tf 50 720 Td (Resume) Tj ET');
  }

  const resolvedFileName = fileName
    ? sanitizePdfFileName(fileName, 'Resume')
    : sanitizePdfFileName(title, 'Resume');
  return assemblePdfDocument(pages, resolvedFileName);
}

function assemblePdfDocument(pages, fileName) {
  const objects = [];
  const addObject = (body) => {
    objects.push(body);
    return objects.length; // 1-based object number
  };

  const catalogObj = addObject(''); // placeholder 1
  const pagesObj = addObject(''); // placeholder 2
  const fontRegularObj = addObject(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  );
  const fontBoldObj = addObject(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
  );

  const pageObjNums = [];
  for (const streamContent of pages) {
    const streamBytes = Buffer.from(streamContent, 'latin1');
    const contentObj = addObject(
      `<< /Length ${streamBytes.length} >>\nstream\n${streamContent}\nendstream`
    );
    const pageObj = addObject(
      `<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 ${fontRegularObj} 0 R /F2 ${fontBoldObj} 0 R >> >> /Contents ${contentObj} 0 R >>`
    );
    pageObjNums.push(pageObj);
  }

  objects[catalogObj - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objects[pagesObj - 1] = `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>`;

  const chunks = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
  let byteOffset = chunks[0].length;
  const xrefOffsets = [0];

  for (let i = 0; i < objects.length; i += 1) {
    xrefOffsets.push(byteOffset);
    const objBuffer = Buffer.from(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`, 'latin1');
    chunks.push(objBuffer);
    byteOffset += objBuffer.length;
  }

  const xrefStart = byteOffset;
  const xrefLines = [
    'xref',
    `0 ${objects.length + 1}`,
    '0000000000 65535 f ',
    ...xrefOffsets.slice(1).map((off) => `${String(off).padStart(10, '0')} 00000 n `),
    'trailer',
    `<< /Size ${objects.length + 1} /Root ${catalogObj} 0 R >>`,
    'startxref',
    String(xrefStart),
    '%%EOF\n',
  ];
  chunks.push(Buffer.from(xrefLines.join('\n'), 'latin1'));

  return {
    buffer: Buffer.concat(chunks),
    fileName,
    mimeType: 'application/pdf',
    pageCount: pages.length,
  };
}

/**
 * Generates a clean, ATS-friendly, selectable-text PDF 1.4 cover letter
 * using standard Helvetica / Helvetica-Bold Type 1 fonts (zero external dependencies).
 */
export function generateCoverLetterPdf({
  letterContent = {},
  title = 'Cover Letter',
  fileName = '',
} = {}) {
  const pages = [];
  let currentOps = [];
  let y = PAGE_HEIGHT - MARGIN_TOP;

  const commitPage = () => {
    if (currentOps.length > 0) {
      pages.push(currentOps.join('\n'));
      currentOps = [];
    }
    y = PAGE_HEIGHT - MARGIN_TOP;
  };

  const ensureSpace = (neededHeight) => {
    if (y - neededHeight < MARGIN_BOTTOM) {
      commitPage();
    }
  };

  const drawTextLine = (text, { x = MARGIN_X, size = 10.5, bold = false, gray = 0.08 } = {}) => {
    const safe = escapePdfLiteral(normalizePdfText(text));
    if (!safe) return;
    const fontKey = bold ? 'F2' : 'F1';
    currentOps.push(
      `BT /${fontKey} ${size} Tf ${gray.toFixed(2)} g 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${safe}) Tj ET`
    );
  };

  const drawWrapped = (
    text,
    { size = 10.2, lineHeight = 14.5, bold = false, gray = 0.1 } = {}
  ) => {
    const lines = wrapTextToLines(text, CONTENT_WIDTH, size, bold);
    for (const line of lines) {
      ensureSpace(lineHeight);
      drawTextLine(line, { size, bold, gray });
      y -= lineHeight;
    }
  };

  // Sender Header
  const contact = letterContent.contact || {};
  const links = contact.links || {};
  if (contact.fullName) {
    drawTextLine(contact.fullName, { size: 16, bold: true, gray: 0.05 });
    y -= 15;
  }

  const contactLine = [contact.email, contact.phone, contact.location].filter(Boolean).join('  |  ');
  if (contactLine) {
    drawWrapped(contactLine, { size: 9, lineHeight: 12, gray: 0.28 });
  }
  const linkLine = [links.linkedin, links.github, links.portfolio].filter(Boolean).join('  |  ');
  if (linkLine) {
    drawWrapped(linkLine, { size: 8.6, lineHeight: 11.5, gray: 0.32 });
  }

  y -= 5;
  currentOps.push(
    `q 0.30 G 0.90 w ${MARGIN_X.toFixed(2)} ${y.toFixed(2)} m ${(PAGE_WIDTH - MARGIN_X).toFixed(2)} ${y.toFixed(2)} l S Q`
  );
  y -= 24;

  // Date & Recipient
  if (letterContent.dateLine) {
    drawWrapped(letterContent.dateLine, { size: 9.8, lineHeight: 13.5, gray: 0.25 });
    y -= 10;
  }
  if (letterContent.recipientLine) {
    drawWrapped(letterContent.recipientLine, { size: 10, lineHeight: 13.5, bold: true, gray: 0.1 });
    y -= 10;
  }
  if (letterContent.subject) {
    drawWrapped(`Re: ${letterContent.subject}`, { size: 10, lineHeight: 13.5, bold: true, gray: 0.12 });
    y -= 14;
  }

  // Salutation
  drawWrapped(letterContent.salutation || 'Dear Hiring Team,', {
    size: 10.2,
    lineHeight: 14.5,
    gray: 0.08,
  });
  y -= 8;

  // Body paragraphs
  for (const para of letterContent.paragraphs || []) {
    drawWrapped(para, { size: 10.2, lineHeight: 14.8, gray: 0.12 });
    y -= 10;
  }

  // Sign-off & Signature
  ensureSpace(44);
  y -= 4;
  drawWrapped(letterContent.signOff || 'Sincerely,', { size: 10.2, lineHeight: 14.5, gray: 0.1 });
  y -= 14;
  if (letterContent.signatureName || contact.fullName) {
    drawWrapped(letterContent.signatureName || contact.fullName, {
      size: 10.5,
      lineHeight: 14.5,
      bold: true,
      gray: 0.06,
    });
  }

  commitPage();
  if (pages.length === 0) {
    pages.push('BT /F1 10 Tf 50 720 Td (Cover Letter) Tj ET');
  }

  const resolvedFileName = fileName
    ? sanitizePdfFileName(fileName, 'Cover_Letter')
    : sanitizePdfFileName(title || 'Cover_Letter', 'Cover_Letter');
  return assemblePdfDocument(pages, resolvedFileName);
}

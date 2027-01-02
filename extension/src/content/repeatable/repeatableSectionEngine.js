/**
 * Dynamic Repeatable Section Automation Engine.
 *
 * Extends Autofy's existing Fill Application workflow to handle multi-entry
 * sections (Education, Experience/Internships, Projects, Certifications) across
 * ATS platforms without hardcoding fragile site-only selectors.
 *
 * Supports two real-world DOM patterns observed on career portals:
 * 1. `editor_commit` (e.g., Workable / Apna Careers):
 *    One inline editor card opens at a time with an `Update` / `Save` button.
 *    Clicking `Update` / `Save` commits it into a read-only summary card and
 *    re-enables the section's `+ Add` button for the next record.
 * 2. `multi_row` (e.g., Greenhouse / Lever / Workday / Custom HTML forms):
 *    Clicking `+ Add` / `Add another` appends another visible input group
 *    alongside existing rows without requiring a commit button.
 *
 * Safety invariants:
 * - Never clicks Submit, Apply, Next, Continue, Delete, Remove, Clear, Cancel, Import, or Upload.
 * - Never clicks `+ Add` repeatedly without confirming a new DOM row/editor actually appeared.
 * - Never duplicates an entry already present in saved summary cards or open editors.
 * - Never overwrites an already-populated entry belonging to a different record.
 * - Never invents missing dates, companies, degrees, or other personal information.
 * - Reuses existing `applyValueToElement` and `verifyFilledElement`.
 * - Reports honest statuses when a section has no Add button, times out, or fails verification.
 */

import { applyValueToElement } from '../autofill/fieldFiller.js';
import { verifyFilledElement } from '../autofill/fillVerifier.js';
import { FILL_OUTCOME } from '../autofill/autofillConstants.js';
import { resolveFieldLabel } from '../engine/labelResolver.js';
import { getNormalizedInputType, isSensitiveField } from '../engine/sensitivityFilter.js';

const SECTION_DEFINITIONS = Object.freeze([
  {
    kind: 'education',
    label: 'Education',
    headingRegex: /^(?:education|academic(?:\s+background|\s+history)?|qualifications?)\b/i,
    attrRegex: /\beducation|academic\b/i,
    excludeRegex: /\b(?:preference|question|summary\s+only)\b/i,
  },
  {
    kind: 'experience',
    label: 'Experience',
    headingRegex: /^(?:work\s+)?(?:experience|employment(?:\s+history)?|work\s+history|internships?)\b/i,
    attrRegex: /\b(?:work)?experience|employment|career[-_]?history\b/i,
    excludeRegex: /\byears?\s*of\s*experience\b|\brelevant\s+experience\b|\bexperience\s+summary\b/i,
  },
  {
    kind: 'projects',
    label: 'Projects',
    headingRegex: /^(?:key\s+|personal\s+|academic\s+)?projects?\b/i,
    attrRegex: /\bprojects?\b/i,
    excludeRegex: /\bfavorite\s+project\b|\bdescribe\s+a?\s*project\b/i,
  },
  {
    kind: 'certifications',
    label: 'Certifications',
    headingRegex: /^(?:certifications?|licenses?\s*(?:and|&)\s*certifications?|certificates?)\b/i,
    attrRegex: /\bcertificat(?:e|ion|ions)\b/i,
    excludeRegex: /\bcertify\b|\bdeclaration\b/i,
  },
  {
    kind: 'languages',
    label: 'Languages',
    headingRegex: /^(?:languages?|spoken\s+languages?|language\s+skills?|languages?\s+known)\b/i,
    attrRegex: /\blanguages?\b/i,
    excludeRegex: /\bprogramming\s+languages?\b|\blanguage\s*selector\b/i,
  },
]);

const FORBIDDEN_BUTTON_REGEX =
  /\b(?:submit|apply|next|continue|delete|remove|trash|clear|cancel|import|upload|download|parse|autofill|close|back|previous|search|filter|reset|discard|sign|log)\b/i;

const ADD_BUTTON_REGEX =
  /^(?:\+\s*)?(?:add(?:\s+(?:another|new|more|entry|row|item|education|experience|work\s+experience|employment|internships?|projects?|certifications?|licenses?|languages?))?|\+)$/i;

const COMMIT_BUTTON_REGEX = /^(?:update|save|save\s+entry|save\s+changes|done)$/i;

const MONTH_MAP = {
  jan: '01', january: '01',
  feb: '02', february: '02',
  mar: '03', march: '03',
  apr: '04', april: '04',
  may: '05',
  jun: '06', june: '06',
  jul: '07', july: '07',
  aug: '08', august: '08',
  sep: '09', sept: '09', september: '09',
  oct: '10', october: '10',
  nov: '11', november: '11',
  dec: '12', december: '12',
};

const EDITABLE_SELECTOR = 'input, textarea, select';

function normalizeText(value = '') {
  return String(value || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getButtonLabel(btn) {
  if (!btn) return '';
  return String(btn.getAttribute?.('aria-label') || btn.textContent || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isElementDisplayed(el, win) {
  if (!el) return false;
  if (el.hidden || el.getAttribute?.('aria-hidden') === 'true') return false;
  if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return false;
  if (win && typeof win.getComputedStyle === 'function') {
    try {
      const cs = win.getComputedStyle(el);
      if (cs?.display === 'none' || cs?.visibility === 'hidden') return false;
    } catch {
      // Ignore stub failures.
    }
  }
  return true;
}

function isButtonDisabled(btn) {
  if (!btn) return true;
  if (btn.disabled || btn.hasAttribute?.('disabled')) return true;
  if (btn.getAttribute?.('aria-disabled') === 'true') return true;
  return false;
}

function normalizeYearMonth(rawDate = '') {
  const cleaned = String(rawDate || '').trim();
  if (!cleaned) return '';
  const isoYm = cleaned.match(/^(\d{4})[-/](0?[1-9]|1[0-2])/);
  if (isoYm) return `${isoYm[1]}-${isoYm[2].padStart(2, '0')}`;
  const slashMy = cleaned.match(/^(0?[1-9]|1[0-2])[-/](\d{4})$/);
  if (slashMy) return `${slashMy[2]}-${slashMy[1].padStart(2, '0')}`;
  const textMy = cleaned.match(/\b([a-z]{3,9})\.?\s+(\d{4})\b/i);
  if (textMy && MONTH_MAP[textMy[1].toLowerCase()]) {
    return `${textMy[2]}-${MONTH_MAP[textMy[1].toLowerCase()]}`;
  }
  const yearOnly = cleaned.match(/\b((?:19|20)\d{2})\b/);
  return yearOnly ? yearOnly[1] : normalizeText(cleaned);
}

/**
 * Safely collects profile records for a repeatable section without inventing data.
 * Combines `experience` and `internships` (deduplicated by company + jobTitle + normalized startDate).
 */
export function getProfileRecordsForSection(profile, sectionKind) {
  if (!profile || typeof profile !== 'object') return [];

  if (sectionKind === 'education') {
    const seenEdu = new Set();
    const outEdu = [];
    for (const e of Array.isArray(profile.education) ? profile.education : []) {
      if (!e || (!e.institution && !e.degree && !e.field)) continue;
      const key = `${normalizeText(e.institution)}|${normalizeText(e.degree)}|${normalizeYearMonth(e.startYear)}`;
      if (seenEdu.has(key)) continue;
      seenEdu.add(key);
      outEdu.push({
        recordIndex: outEdu.length,
        institution: String(e.institution || '').trim(),
        degree: String(e.degree || '').trim(),
        field: String(e.field || '').trim(),
        startYear: String(e.startYear || '').trim(),
        endYear: String(e.endYear || '').trim(),
        grade: String(e.grade || '').trim(),
      });
    }
    return outEdu;
  }

  if (sectionKind === 'experience') {
    const raw = [
      ...(Array.isArray(profile.experience) ? profile.experience : []),
      ...(Array.isArray(profile.internships) ? profile.internships : []),
    ];
    const seen = new Set();
    const out = [];
    for (const e of raw) {
      if (!e || (!e.company && !e.jobTitle)) continue;
      const key = `${normalizeText(e.company)}|${normalizeText(e.jobTitle)}|${normalizeYearMonth(e.startDate)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const responsibilities = Array.isArray(e.responsibilities)
        ? e.responsibilities.map((r) => String(r || '').trim()).filter(Boolean)
        : [];
      out.push({
        recordIndex: out.length,
        company: String(e.company || '').trim(),
        jobTitle: String(e.jobTitle || '').trim(),
        location: String(e.location || '').trim(),
        startDate: String(e.startDate || '').trim(),
        endDate: String(e.endDate || '').trim(),
        current: Boolean(e.current),
        summary: String(e.summary || e.description || responsibilities.join('\n') || '').trim(),
        industry: String(e.industry || '').trim(),
      });
    }
    return out;
  }

  if (sectionKind === 'projects') {
    return (Array.isArray(profile.projects) ? profile.projects : [])
      .filter((p) => p && (p.name || p.description))
      .map((p, idx) => ({
        recordIndex: idx,
        name: String(p.name || '').trim(),
        description: String(p.description || '').trim(),
        technologies: Array.isArray(p.technologies)
          ? p.technologies.map((t) => String(t || '').trim()).filter(Boolean).join(', ')
          : String(p.technologies || '').trim(),
        projectUrl: String(p.projectUrl || '').trim(),
        githubUrl: String(p.githubUrl || '').trim(),
      }));
  }

  if (sectionKind === 'certifications') {
    return (Array.isArray(profile.certifications) ? profile.certifications : [])
      .filter((c) => c && c.name)
      .map((c, idx) => ({
        recordIndex: idx,
        name: String(c.name || '').trim(),
        issuer: String(c.issuer || '').trim(),
        date: String(c.date || '').trim(),
        credentialUrl: String(c.credentialUrl || '').trim(),
      }));
  }

  if (sectionKind === 'languages') {
    const rawLangs = Array.isArray(profile.languages) ? profile.languages : [];
    const seenLang = new Set();
    const outLangs = [];
    for (const entry of rawLangs) {
      const name = typeof entry === 'string'
        ? entry.trim()
        : String(entry?.language || entry?.name || '').trim();
      if (!name) continue;
      const key = normalizeText(name);
      if (seenLang.has(key)) continue;
      seenLang.add(key);
      const proficiency =
        typeof entry === 'object' && entry
          ? String(entry.proficiency || entry.fluency || entry.overall || entry.level || '').trim()
          : '';
      outLangs.push({
        recordIndex: outLangs.length,
        language: name,
        proficiency,
        reading: typeof entry === 'object' && entry ? String(entry.reading || proficiency).trim() : '',
        writing: typeof entry === 'object' && entry ? String(entry.writing || proficiency).trim() : '',
        speaking: typeof entry === 'object' && entry ? String(entry.speaking || proficiency).trim() : '',
      });
    }
    return outLangs;
  }

  return [];
}

/**
 * Formats a factual date string ONLY when the required parts genuinely exist.
 * Supports YYYY-MM-DD (type="date"), MM/DD/YYYY, MM/YYYY, type="month", and year-only.
 * Never fabricates a missing month or day.
 */
export function formatDateForInput(rawDate, el, label = '') {
  const cleaned = String(rawDate || '').trim();
  if (!cleaned || /^present$/i.test(cleaned) || /^current$/i.test(cleaned)) return '';

  let year = '';
  let month = '';
  let day = '';

  const isoYm = cleaned.match(/^(\d{4})[-/](0?[1-9]|1[0-2])(?:[-/](0?[1-9]|[12]\d|3[01]))?$/);
  const slashMy = cleaned.match(/^(0?[1-9]|1[0-2])[-/](\d{4})$/);
  const textMy = cleaned.match(/\b([a-z]{3,9})\.?\s+(\d{4})\b/i);
  const yearOnly = cleaned.match(/\b((?:19|20)\d{2})\b/);

  if (isoYm) {
    year = isoYm[1];
    month = isoYm[2].padStart(2, '0');
    day = isoYm[3] ? isoYm[3].padStart(2, '0') : '';
  } else if (slashMy) {
    month = slashMy[1].padStart(2, '0');
    year = slashMy[2];
  } else if (textMy && MONTH_MAP[textMy[1].toLowerCase()]) {
    month = MONTH_MAP[textMy[1].toLowerCase()];
    year = textMy[2];
  } else if (yearOnly) {
    year = yearOnly[1];
  }

  if (!year) return '';

  const inputType = getNormalizedInputType(el);
  const placeholder = String(el?.getAttribute?.('placeholder') || '').trim();
  const isMonthDayYearFormat = /mm\s*[/\-]\s*dd\s*[/\-]\s*yyyy/i.test(placeholder);
  const isMonthYearFormat = /mm\s*[/\-]\s*yyyy/i.test(placeholder);
  const isYearOnlyField =
    /\b(?:year|graduation\s*year|passing\s*year|start\s*year|end\s*year)\b/i.test(label) &&
    !/mm\s*[/\-]\s*yyyy/i.test(placeholder) &&
    inputType !== 'month';

  if (inputType === 'date') {
    return month && day ? `${year}-${month}-${day}` : '';
  }
  if (inputType === 'month') {
    return month ? `${year}-${month}` : '';
  }
  if (isMonthDayYearFormat) {
    return month && day ? `${month}/${day}/${year}` : '';
  }
  if (isMonthYearFormat) {
    return month ? `${month}/${year}` : '';
  }
  if (isYearOnlyField || !month) {
    return year;
  }
  return `${month}/${year}`;
}

function getRecordIdentityTokens(record, sectionKind) {
  if (sectionKind === 'education') {
    return [record.institution, record.degree].map(normalizeText).filter((t) => t.length >= 3);
  }
  if (sectionKind === 'experience') {
    return [record.company, record.jobTitle].map(normalizeText).filter((t) => t.length >= 3);
  }
  if (sectionKind === 'projects') {
    return [record.name].map(normalizeText).filter((t) => t.length >= 3);
  }
  if (sectionKind === 'certifications') {
    return [record.name, record.issuer].map(normalizeText).filter((t) => t.length >= 3);
  }
  if (sectionKind === 'languages') {
    return [record.language].map(normalizeText).filter((t) => t.length >= 2);
  }
  return [];
}

function getPrimaryRecordValue(record, sectionKind) {
  if (sectionKind === 'education') return record.institution || record.degree || record.field || '';
  if (sectionKind === 'experience') return record.jobTitle || record.company || '';
  if (sectionKind === 'projects') return record.name || '';
  if (sectionKind === 'certifications') return record.name || '';
  if (sectionKind === 'languages') return record.language || '';
  return '';
}

function textMatchesRecord(rawText, record, sectionKind) {
  const hay = normalizeText(rawText);
  if (!hay) return false;
  if (sectionKind === 'education') {
    const school = normalizeText(record.institution);
    const degree = normalizeText(record.degree);
    if (school.length >= 3 && degree.length >= 2) {
      return hay.includes(school) && hay.includes(degree);
    }
    if (school.length >= 3) return hay.includes(school);
    return degree.length >= 2 && hay.includes(degree);
  }
  if (sectionKind === 'experience') {
    const company = normalizeText(record.company);
    const title = normalizeText(record.jobTitle);
    // Require BOTH company AND jobTitle when both exist so two roles at the same
    // company (e.g. Intern vs Software Engineer) are never falsely treated as duplicates.
    if (company.length >= 3 && title.length >= 3) {
      return hay.includes(company) && hay.includes(title);
    }
    if (company.length >= 3) return hay.includes(company);
    return title.length >= 3 && hay.includes(title);
  }
  const tokens = getRecordIdentityTokens(record, sectionKind);
  if (tokens.length === 0) return false;
  return tokens.every((tok) => hay.includes(tok));
}

/**
 * Returns true if `el` lives inside a genuinely repeatable section (one that has
 * an `+ Add` button, an `Update`/`Save` commit button, or >= 2 entry rows/cards).
 * Standalone single-entry Education/University fields remain untouched by Pass 1 deferral.
 */
export function isElementInsideRepeatableSection(el, sections = []) {
  if (!el || !Array.isArray(sections) || sections.length === 0) return false;
  for (const sec of sections) {
    if (!sec?.container) continue;
    const isRealRepeatable =
      Boolean(sec.addButton) ||
      sec.mode === 'editor_commit' ||
      sec.openEditors.length + sec.savedCards.length >= 2;
    if (!isRealRepeatable) continue;
    let cur = el;
    let depth = 0;
    while (cur && depth < 14) {
      if (cur === sec.container) return true;
      cur = cur.parentElement;
      depth += 1;
    }
  }
  return false;
}

function getVisibleControlsInContainer(container, win) {
  if (!container?.querySelectorAll) return [];
  const raw = Array.from(container.querySelectorAll(EDITABLE_SELECTOR));
  return raw.filter((el) => {
    const type = getNormalizedInputType(el);
    if (type === 'hidden' || type === 'password' || type === 'file') return false;
    if (el.disabled || el.readOnly) return false;
    return isElementDisplayed(el, win);
  });
}

function findCommitButton(container, win) {
  if (!container?.querySelectorAll) return null;
  const buttons = Array.from(container.querySelectorAll('button, input[type="button"]'));
  for (const btn of buttons) {
    if (!isElementDisplayed(btn, win)) continue;
    const text = getButtonLabel(btn);
    if (!text || FORBIDDEN_BUTTON_REGEX.test(text)) continue;
    const btnType = String(btn.getAttribute?.('type') || '').toLowerCase();
    // Never click a form's main submit button (type=submit without explicit Update/Save entry context).
    if (btnType === 'submit' && !/^(?:update|save)$/i.test(text)) continue;
    if (COMMIT_BUTTON_REGEX.test(text)) {
      return btn;
    }
  }
  return null;
}

function findAddButtonInSection(sectionEl, sectionKind, win) {
  if (!sectionEl?.querySelectorAll) return null;
  const buttons = Array.from(sectionEl.querySelectorAll('button, [role="button"]'));
  for (const btn of buttons) {
    if (!isElementDisplayed(btn, win)) continue;
    const text = getButtonLabel(btn);
    if (!text || FORBIDDEN_BUTTON_REGEX.test(text)) continue;
    const autoId = String(btn.getAttribute?.('data-automation-id') || '').toLowerCase();
    if (
      ADD_BUTTON_REGEX.test(text) ||
      (autoId === 'add-button' || autoId === 'add')
    ) {
      return btn;
    }
    if (sectionKind && new RegExp(`^(?:\\+\\s*)?add\\s+(?:another\\s+)?${sectionKind}`, 'i').test(text)) {
      return btn;
    }
  }
  return null;
}

/**
 * Splits a section's DOM into:
 * - `openEditors`: editable entry cards/rows inside the section (with optional Update/Save button)
 * - `savedCards`: read-only committed summary cards (no editable text inputs)
 */
export function inspectSectionEntries(sectionEl, win) {
  const openEditors = [];
  const savedCards = [];
  if (!sectionEl) return { openEditors, savedCards };

  const candidateSelectors = [
    '[data-repeatable-editor]',
    '[data-repeatable-entry]',
    '[data-entry]',
    '[data-testid*="entry"]',
    'fieldset',
    'article',
    'li',
    '.entry',
    '.repeatable-entry',
    '.editor-card',
    '.saved-entry',
    'div',
  ];

  // Collect explicit row/entry wrappers first; fall back to direct child blocks containing inputs or text.
  const allControls = getVisibleControlsInContainer(sectionEl, win);
  const assignedControls = new WeakSet();

  const explicitContainers = sectionEl.querySelectorAll
    ? Array.from(
        sectionEl.querySelectorAll(
          '[data-repeatable-editor], [data-repeatable-entry], [data-entry], [data-saved-entry], [data-automation-id*="panel"], fieldset, article, li, .editor-card, .saved-entry, .repeatable-entry'
        )
      )
    : [];

  // Deduplicate nested containers by picking the tightest wrapper that holds a distinct entry.
  const seenNodes = new WeakSet();
  for (const node of explicitContainers) {
    if (!node || node === sectionEl || seenNodes.has(node) || !isElementDisplayed(node, win)) {
      continue;
    }
    // Skip nested wrappers whose parent explicit wrapper already represents the entry.
    let parent = node.parentElement;
    let insideOther = false;
    while (parent && parent !== sectionEl) {
      if (seenNodes.has(parent)) {
        insideOther = true;
        break;
      }
      parent = parent.parentElement;
    }
    if (insideOther) continue;

    const controls = getVisibleControlsInContainer(node, win);
    if (controls.length > 0) {
      seenNodes.add(node);
      controls.forEach((c) => assignedControls.add(c));
      openEditors.push({
        container: node,
        controls,
        commitButton: findCommitButton(node, win),
      });
    } else {
      const text = String(node.textContent || '').replace(/\s+/g, ' ').trim();
      const hasEditOrDelete = Boolean(
        node.querySelector?.('button[aria-label*="edit" i], button[aria-label*="delete" i], button[aria-label*="remove" i], [data-action="edit"], [data-action="delete"]') ||
          node.hasAttribute?.('data-saved-entry') ||
          node.classList?.contains?.('saved-entry')
      );
      if (text.length >= 4 && (hasEditOrDelete || node.tagName?.toLowerCase() === 'article' || node.tagName?.toLowerCase() === 'li' || node.hasAttribute?.('data-entry'))) {
        seenNodes.add(node);
        savedCards.push({ container: node, text });
      }
    }
  }

  // Fallback for sections whose single editor card is a plain <div> without semantic attributes.
  const unassigned = allControls.filter((c) => !assignedControls.has(c));
  if (unassigned.length > 0) {
    // Find nearest common wrapper inside sectionEl containing unassigned controls + optional Update/Save button.
    const wrapperCounts = new Map();
    for (const ctrl of unassigned) {
      let cur = ctrl.parentElement;
      while (cur && cur !== sectionEl) {
        wrapperCounts.set(cur, (wrapperCounts.get(cur) || 0) + 1);
        cur = cur.parentElement;
      }
    }
    let bestEditor = sectionEl;
    for (const [node, count] of wrapperCounts.entries()) {
      if (count === unassigned.length) {
        bestEditor = node;
        break;
      }
    }
    openEditors.push({
      container: bestEditor,
      controls: unassigned,
      commitButton: findCommitButton(bestEditor, win) || findCommitButton(sectionEl, win),
    });
  }

  // Check plain <div> saved-card children when none used explicit tags.
  if (savedCards.length === 0 && sectionEl.children) {
    for (const child of Array.from(sectionEl.children)) {
      if (!isElementDisplayed(child, win)) continue;
      if (getVisibleControlsInContainer(child, win).length > 0) continue;
      if (child.querySelector?.('h1,h2,h3,h4,h5,[role="heading"]')) continue;
      const text = String(child.textContent || '').replace(/\s+/g, ' ').trim();
      const hasActionBtns = Boolean(
        child.querySelector?.('button[aria-label*="edit" i], button[aria-label*="delete" i], [data-action="edit"]')
      );
      if (hasActionBtns && text.length >= 4) {
        savedCards.push({ container: child, text });
      }
    }
  }

  // Keep candidateSelectors referenced only conceptually — silence unused lint concern via check.
  void candidateSelectors;
  return { openEditors, savedCards };
}

/**
 * Discovers repeatable form sections cleanly by semantic headings & attributes.
 */
export function discoverRepeatableSections(doc = globalThis.document, win = globalThis.window) {
  if (!doc?.querySelectorAll) return [];
  const discovered = [];
  const usedContainers = new WeakSet();

  const headingNodes = Array.from(
    doc.querySelectorAll('h1, h2, h3, h4, h5, legend, [role="heading"]')
  );

  for (const heading of headingNodes) {
    if (!isElementDisplayed(heading, win)) continue;
    const rawHeading = String(heading.textContent || '')
      .replace(/\(optional\)/gi, '')
      .replace(/\s*\*+\s*$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!rawHeading || rawHeading.length > 60) continue;

    const matchedDef = SECTION_DEFINITIONS.find(
      (def) => def.headingRegex.test(rawHeading) && !def.excludeRegex.test(rawHeading)
    );
    if (!matchedDef) continue;

    // Walk up up to 6 levels to find the smallest section wrapper containing the heading + entries/Add button.
    let container = heading.parentElement;
    let bestContainer = null;
    for (let depth = 0; depth < 6 && container; depth += 1) {
      const tag = String(container.tagName || '').toLowerCase();
      if (tag === 'body' || tag === 'html' || tag === 'main') break;

      // Stop if wrapper swallows multiple distinct repeatable sections (e.g., Workable "Profile" wrapping both Education & Experience!).
      const childHeadings = Array.from(
        container.querySelectorAll?.('h1, h2, h3, h4, h5, legend, [role="heading"]') || []
      ).filter((h) => {
        const t = String(h.textContent || '').replace(/\(optional\)/gi, '').trim();
        return SECTION_DEFINITIONS.some((d) => d.headingRegex.test(t) && !d.excludeRegex.test(t));
      });
      if (childHeadings.length > 1) {
        break;
      }

      const addBtn = findAddButtonInSection(container, matchedDef.kind, win);
      const { openEditors, savedCards } = inspectSectionEntries(container, win);
      if (addBtn || openEditors.length > 0 || savedCards.length > 0) {
        bestContainer = container;
        if (addBtn) break;
      }
      container = container.parentElement;
    }

    if (!bestContainer || usedContainers.has(bestContainer)) continue;
    usedContainers.add(bestContainer);

    const addButton = findAddButtonInSection(bestContainer, matchedDef.kind, win);
    const { openEditors, savedCards } = inspectSectionEntries(bestContainer, win);
    const hasCommitEditor = openEditors.some((ed) => Boolean(ed.commitButton));
    const mode = hasCommitEditor || savedCards.length > 0 ? 'editor_commit' : 'multi_row';

    discovered.push({
      kind: matchedDef.kind,
      label: matchedDef.label,
      container: bestContainer,
      addButton,
      openEditors,
      savedCards,
      mode,
    });
  }

  return discovered;
}

function getEditorCurrentValues(editor) {
  let nonEmptyCount = 0;
  const combined = [];
  for (const el of editor.controls || []) {
    const type = getNormalizedInputType(el);
    if (type === 'checkbox' || type === 'radio') continue;
    const val = typeof el.value === 'string' ? el.value.trim() : '';
    if (val) {
      nonEmptyCount += 1;
      combined.push(val);
    }
  }
  return { nonEmptyCount, text: combined.join(' ') };
}

/**
 * Maps a single entry editor's controls semantically to one profile record.
 * Never maps by positional index!
 */
export function mapEditorControlsToRecord(controls, record, sectionKind, doc) {
  const mappings = [];

  for (const el of controls) {
    const { label } = resolveFieldLabel(el, doc);
    if (isSensitiveField(el, label)) continue;

    const inputType = getNormalizedInputType(el);
    const probe = [
      label,
      el.getAttribute?.('name') || '',
      el.getAttribute?.('id') || '',
      el.getAttribute?.('placeholder') || '',
      el.getAttribute?.('data-automation-id') || '',
    ]
      .join(' ')
      .replace(/[_-]+/g, ' ')
      .toLowerCase();

    let value = '';
    let fieldKey = '';

    if (sectionKind === 'education') {
      if (/\b(?:school|university|college|institution|institute)\b/.test(probe) && !/\b(?:url|website|email|phone)\b/.test(probe)) {
        fieldKey = 'institution';
        value = record.institution;
      } else if (/\b(?:field\s*of\s*study|major|branch|discipline|specialization|stream|course|department)\b/.test(probe)) {
        fieldKey = 'field';
        value = record.field;
      } else if (/\b(?:degree|qualification)\b/.test(probe)) {
        fieldKey = 'degree';
        value = record.degree;
      } else if (/\b(?:gpa|cgpa|grade|percentage)\b/.test(probe)) {
        fieldKey = 'grade';
        value = record.grade;
      } else if (/\b(?:start\s*date|start\s*year|from\s*date|admission\s*year|joining\s*year|work\s*start|edu\s*start)\b/.test(probe) || /^\s*from\b/.test(String(label || '').toLowerCase()) || /\bfrom\b/.test(String(label || '').toLowerCase()) && /mm|yyyy|year|date/i.test(probe)) {
        fieldKey = 'startYear';
        value = formatDateForInput(record.startYear, el, label);
      } else if (/\b(?:end\s*date|end\s*year|graduation|passing\s*year|completion|to\s*date|work\s*end|edu\s*end)\b/.test(probe) || /^\s*to\b/.test(String(label || '').toLowerCase()) || /\bto\b/.test(String(label || '').toLowerCase()) && /mm|yyyy|year|date/i.test(probe)) {
        fieldKey = 'endYear';
        value = formatDateForInput(record.endYear, el, label);
      }
    } else if (sectionKind === 'experience') {
      if (inputType === 'checkbox' && /\b(?:currently\s*work|current\s*role|i\s+work\s+here|present)\b/.test(probe)) {
        fieldKey = 'current';
        value = record.current ? 'true' : 'false';
      } else if (/\b(?:job\s*title|position|role|designation)\b/.test(probe) || /\btitle\b/.test(probe)) {
        fieldKey = 'jobTitle';
        value = record.jobTitle;
      } else if (/\b(?:company|employer|organi[sz]ation)\b/.test(probe)) {
        fieldKey = 'company';
        value = record.company;
      } else if (/\b(?:location|city)\b/.test(probe)) {
        fieldKey = 'location';
        value = record.location;
      } else if (/\b(?:summary|description|responsibilit|highlights?|details?)\b/.test(probe) || inputType === 'textarea') {
        fieldKey = 'summary';
        value = record.summary;
      } else if (/\b(?:industry|sector)\b/.test(probe)) {
        fieldKey = 'industry';
        value = record.industry; // empty unless genuinely present — never invent!
      } else if (/\b(?:start\s*date|from\s*date|start\s*year|work\s*start|workstart\d*)\b/.test(probe) || /^\s*from\b/.test(String(label || '').toLowerCase()) || /\bfrom\b/.test(String(label || '').toLowerCase()) && /mm|yyyy|year|date/i.test(probe)) {
        fieldKey = 'startDate';
        value = formatDateForInput(record.startDate, el, label);
      } else if (/\b(?:end\s*date|to\s*date|end\s*year|work\s*end|workend\d*)\b/.test(probe) || /^\s*to\b/.test(String(label || '').toLowerCase()) || /\bto\b/.test(String(label || '').toLowerCase()) && /mm|yyyy|year|date/i.test(probe)) {
        fieldKey = 'endDate';
        value = record.current ? '' : formatDateForInput(record.endDate, el, label);
      }
    } else if (sectionKind === 'projects') {
      if (/\b(?:project\s*name|title|name)\b/.test(probe) && !/\b(?:url|link|github)\b/.test(probe)) {
        fieldKey = 'name';
        value = record.name;
      } else if (/\b(?:description|summary|details?)\b/.test(probe) || inputType === 'textarea') {
        fieldKey = 'description';
        value = record.description;
      } else if (/\b(?:tech|stack|skills?|tools?)\b/.test(probe)) {
        fieldKey = 'technologies';
        value = record.technologies;
      } else if (/\b(?:github|repo)\b/.test(probe)) {
        fieldKey = 'githubUrl';
        value = record.githubUrl;
      } else if (/\b(?:url|link|demo|website)\b/.test(probe)) {
        fieldKey = 'projectUrl';
        value = record.projectUrl;
      }
    } else if (sectionKind === 'certifications') {
      if (/\b(?:name|title|certification|certificate)\b/.test(probe) && !/\b(?:issuer|org|url|link)\b/.test(probe)) {
        fieldKey = 'name';
        value = record.name;
      } else if (/\b(?:issuer|organi[sz]ation|provider|authority|issued\s*by)\b/.test(probe)) {
        fieldKey = 'issuer';
        value = record.issuer;
      } else if (/\b(?:date|year|issued)\b/.test(probe)) {
        fieldKey = 'date';
        value = formatDateForInput(record.date, el, label);
      } else if (/\b(?:url|link|credential)\b/.test(probe)) {
        fieldKey = 'credentialUrl';
        value = record.credentialUrl;
      }
    } else if (sectionKind === 'languages') {
      if (/\bread(?:ing)?\b/.test(probe)) {
        fieldKey = 'reading';
        value = record.reading || record.proficiency;
      } else if (/\bwrit(?:e|ing)\b/.test(probe)) {
        fieldKey = 'writing';
        value = record.writing || record.proficiency;
      } else if (/\bspeak(?:ing)?\b|\boral\b/.test(probe)) {
        fieldKey = 'speaking';
        value = record.speaking || record.proficiency;
      } else if (/\b(?:proficiency|fluency|overall|level)\b/.test(probe)) {
        fieldKey = 'proficiency';
        value = record.proficiency;
      } else if (/\blanguage\b/.test(probe)) {
        fieldKey = 'language';
        value = record.language;
      }
    }

    if (fieldKey && String(value || '').trim() !== '') {
      mappings.push({ el, fieldKey, label, value: String(value).trim(), inputType });
    }
  }

  return mappings;
}

/**
 * Waits safely for a DOM condition inside a section container using MutationObserver
 * + bounded polling (handles React/async rendering cleanly).
 */
export function waitForSectionCondition(
  sectionEl,
  predicate,
  {
    timeoutMs = 2500,
    pollMs = 45,
    shouldStop = null,
    MutationObserverImpl = globalThis.MutationObserver,
  } = {}
) {
  return new Promise((resolve) => {
    let settled = false;
    let observer = null;
    let pollTimer = null;
    let timeoutTimer = null;

    const finish = (ok, reason = '') => {
      if (settled) return;
      settled = true;
      if (observer) {
        try {
          observer.disconnect();
        } catch {
          // Ignore.
        }
      }
      if (pollTimer !== null) clearInterval(pollTimer);
      if (timeoutTimer !== null) clearTimeout(timeoutTimer);
      resolve({ ok, reason });
    };

    const check = () => {
      if (typeof shouldStop === 'function' && shouldStop()) {
        finish(false, 'stopped');
        return;
      }
      try {
        if (predicate()) {
          finish(true, '');
        }
      } catch {
        // Keep waiting until timeout.
      }
    };

    check();
    if (settled) return;

    if (typeof MutationObserverImpl === 'function' && sectionEl) {
      try {
        observer = new MutationObserverImpl(check);
        observer.observe(sectionEl, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['disabled', 'aria-disabled', 'style', 'hidden', 'class'],
        });
      } catch {
        observer = null;
      }
    }

    pollTimer = setInterval(check, pollMs);
    timeoutTimer = setTimeout(() => finish(false, 'timeout'), timeoutMs);
  });
}

/**
 * Safely fills and verifies all fields inside one entry editor for one profile record.
 */
async function fillAndVerifyEntry(
  editor,
  record,
  sectionKind,
  { doc, EventImpl, settleMs, confirmDelayMs, waitFn, shouldStop, onFieldVerified }
) {
  const mappings = mapEditorControlsToRecord(editor.controls, record, sectionKind, doc);
  const results = [];
  let filledCount = 0;
  let failedCount = 0;
  let skippedCount = 0;
  let requiredFailed = 0;
  let requiredEmpty = 0;

  const mappedEls = new Set(mappings.map((m) => m.el));
  for (const ctrl of editor.controls || []) {
    const isReq = Boolean(
      ctrl?.required || ctrl?.hasAttribute?.('required') || ctrl?.getAttribute?.('aria-required') === 'true'
    );
    if (!isReq) continue;
    const type = getNormalizedInputType(ctrl);
    if (type === 'checkbox' || type === 'radio') continue;
    const curVal = typeof ctrl.value === 'string' ? ctrl.value.trim() : '';
    if (!curVal && !mappedEls.has(ctrl)) {
      requiredEmpty += 1;
    }
  }

  for (const m of mappings) {
    if (typeof shouldStop === 'function' && shouldStop()) {
      return {
        stoppedEarly: true,
        filledCount,
        failedCount,
        skippedCount,
        requiredFailed,
        requiredEmpty,
        results,
      };
    }

    const isReq = Boolean(
      m.el?.required || m.el?.hasAttribute?.('required') || m.el?.getAttribute?.('aria-required') === 'true'
    );

    // Do not overwrite an existing non-matching value inside an editor.
    if (m.inputType !== 'checkbox' && m.inputType !== 'radio') {
      const existing = typeof m.el.value === 'string' ? m.el.value.trim() : '';
      if (existing) {
        if (existing.toLowerCase() === m.value.toLowerCase()) {
          skippedCount += 1;
          results.push({
            label: m.label,
            fieldKey: m.fieldKey,
            outcome: FILL_OUTCOME.ALREADY_POPULATED,
            verified: true,
          });
        } else {
          skippedCount += 1;
          if (isReq) requiredFailed += 1;
          results.push({
            label: m.label,
            fieldKey: m.fieldKey,
            outcome: FILL_OUTCOME.SKIPPED,
            verified: false,
            reason: 'Existing value preserved.',
          });
        }
        continue;
      }
    } else if (m.inputType === 'checkbox' && m.value === 'false' && !m.el.checked) {
      skippedCount += 1;
      continue;
    }

    const attempt = applyValueToElement(m.el, m.value, {
      label: m.label,
      EventImpl,
    });
    if (!attempt.applied) {
      failedCount += 1;
      if (isReq) requiredFailed += 1;
      results.push({
        label: m.label,
        fieldKey: m.fieldKey,
        outcome: FILL_OUTCOME.FAILED_VERIFICATION,
        verified: false,
        reason: attempt.reason || 'Could not apply value.',
      });
      continue;
    }

    const check = await verifyFilledElement(m.el, attempt.expectedValue, {
      isBoolean: Boolean(attempt.isBoolean),
      settleMs,
      confirmDelayMs,
      shouldStop,
      waitFn,
    });

    if (check.verified) {
      filledCount += 1;
      if (typeof onFieldVerified === 'function') {
        try {
          onFieldVerified(m.el, { label: m.label, sectionKind });
        } catch {
          // Ignore highlight errors.
        }
      }
      results.push({
        label: m.label,
        fieldKey: m.fieldKey,
        outcome: FILL_OUTCOME.FILLED,
        verified: true,
      });
    } else {
      failedCount += 1;
      if (isReq) requiredFailed += 1;
      results.push({
        label: m.label,
        fieldKey: m.fieldKey,
        outcome: FILL_OUTCOME.FAILED_VERIFICATION,
        verified: false,
        reason: check.reason || 'Value did not persist.',
      });
    }
  }

  return {
    stoppedEarly: false,
    filledCount,
    failedCount,
    skippedCount,
    requiredFailed,
    requiredEmpty,
    results,
  };
}

/**
 * Orchestrates dynamic repeatable section automation across all detected
 * multi-entry sections matching the authenticated user's real profile data.
 */
export async function executeRepeatableSections({
  doc = globalThis.document,
  win = globalThis.window,
  profile = null,
  EventImpl = globalThis.Event,
  MutationObserverImpl = globalThis.MutationObserver,
  settleMs = 20,
  confirmDelayMs = 120,
  addTimeoutMs = 2600,
  commitTimeoutMs = 2600,
  waitFn,
  shouldStop = null,
  onProgress = null,
  onFieldVerified = null,
} = {}) {
  const sections = discoverRepeatableSections(doc, win);
  const sectionReports = [];
  const summary = {
    sectionsProcessed: 0,
    entriesAdded: 0,
    entriesFilled: 0,
    entriesSkippedExisting: 0,
    entriesFailed: 0,
    fieldsFilled: 0,
    fieldsFailed: 0,
    stoppedEarly: false,
  };

  const emit = (payload) => {
    if (typeof onProgress === 'function') {
      try {
        onProgress(payload);
      } catch {
        // Never interrupt filling on UI callback error.
      }
    }
  };

  for (const section of sections) {
    if (typeof shouldStop === 'function' && shouldStop()) {
      summary.stoppedEarly = true;
      break;
    }

    const records = getProfileRecordsForSection(profile, section.kind);
    if (records.length === 0) continue;

    summary.sectionsProcessed += 1;
    const report = {
      kind: section.kind,
      label: section.label,
      mode: section.mode,
      profileCount: records.length,
      existingCount: section.savedCards.length + section.openEditors.filter((e) => getEditorCurrentValues(e).nonEmptyCount > 0).length,
      entriesAdded: 0,
      entriesFilled: 0,
      entriesSkippedExisting: 0,
      entriesFailed: 0,
      status: 'completed',
      reason: '',
      entries: [],
    };

    // Track already-used editor containers so we never overwrite or double-fill the same row.
    const usedEditors = new WeakSet();

    for (let i = 0; i < records.length; i += 1) {
      if (typeof shouldStop === 'function' && shouldStop()) {
        summary.stoppedEarly = true;
        report.status = 'stopped';
        report.reason = 'Stopped by user.';
        break;
      }

      const record = records[i];
      const primaryName = getPrimaryRecordValue(record, section.kind);

      emit({
        stage: 'repeatable',
        sectionLabel: section.label,
        sectionKind: section.kind,
        entryIndex: i + 1,
        entryTotal: records.length,
        currentLabel: `Adding ${section.label} ${i + 1} of ${records.length}${primaryName ? ` · ${primaryName}` : ''}`,
      });

        // Re-discover the live section container if a framework re-render replaced it.
        const activeSection =
          section.container?.isConnected === false
            ? discoverRepeatableSections(doc, win).find((s) => s.kind === section.kind) || section
            : section;
        const currentState = inspectSectionEntries(activeSection.container, win);

      // 1. Duplicate check against saved summary cards AND populated open editors.
      const existsInSaved = currentState.savedCards.some((card) =>
        textMatchesRecord(card.text, record, section.kind)
      );
      const matchingOpenEditor = currentState.openEditors.find((ed) => {
        const vals = getEditorCurrentValues(ed);
        return vals.nonEmptyCount > 0 && textMatchesRecord(vals.text, record, section.kind);
      });

      if (existsInSaved) {
        report.entriesSkippedExisting += 1;
        summary.entriesSkippedExisting += 1;
        report.entries.push({
          index: i,
          label: primaryName,
          status: 'already_exists',
          reason: 'Entry already saved in the form.',
        });
        continue;
      }

      if (matchingOpenEditor) {
        // Fill any still-empty fields belonging to this exact record without overwriting existing values.
        const topUp = await fillAndVerifyEntry(matchingOpenEditor, record, section.kind, {
          doc,
          EventImpl,
          settleMs,
          confirmDelayMs,
          waitFn,
          shouldStop,
          onFieldVerified,
        });
        summary.fieldsFilled += topUp.filledCount;
        summary.fieldsFailed += topUp.failedCount;

        // If this open editor is in Workable-style `editor_commit` mode and holds a matching record,
        // commit it via Update/Save when more records remain (or when Add is blocked until committed).
        const openCommitBtn =
          matchingOpenEditor.commitButton ||
          (section.mode === 'editor_commit'
            ? findCommitButton(matchingOpenEditor.container, win)
            : null);
        const addNodeNow = findAddButtonInSection(section.container, section.kind, win);
        const needsCommitForNext =
          Boolean(openCommitBtn) &&
          !isButtonDisabled(openCommitBtn) &&
          (i < records.length - 1 || Boolean(addNodeNow && isButtonDisabled(addNodeNow)));

        if (needsCommitForNext) {
          const prevSavedCount = inspectSectionEntries(section.container, win).savedCards.length;
          try {
            openCommitBtn.click();
          } catch {
            report.entriesFailed += 1;
            summary.entriesFailed += 1;
            report.status = 'partial';
            report.reason = `Could not commit open ${section.label} entry "${primaryName}".`;
            break;
          }
          const commitWait = await waitForSectionCondition(
            section.container,
            () => {
              const next = inspectSectionEntries(section.container, win);
              const savedGrew = next.savedCards.length > prevSavedCount;
              const addNode = findAddButtonInSection(section.container, section.kind, win);
              return savedGrew || (next.openEditors.length === 0 && Boolean(addNode && !isButtonDisabled(addNode)));
            },
            { timeoutMs: commitTimeoutMs, shouldStop, MutationObserverImpl }
          );
          if (!commitWait.ok) {
            report.entriesFailed += 1;
            summary.entriesFailed += 1;
            report.status = 'partial';
            report.reason = `Open ${section.label} entry "${primaryName}" did not save after clicking Update/Save.`;
            break;
          }
          if (topUp.filledCount > 0) {
            report.entriesFilled += 1;
            summary.entriesFilled += 1;
          } else {
            report.entriesSkippedExisting += 1;
            summary.entriesSkippedExisting += 1;
          }
          report.entries.push({
            index: i,
            label: primaryName,
            status: 'verified',
            committedExistingEditor: true,
            fieldsFilled: topUp.filledCount,
          });
          continue;
        }

        usedEditors.add(matchingOpenEditor.container);
        report.entriesSkippedExisting += 1;
        summary.entriesSkippedExisting += 1;
        report.entries.push({
          index: i,
          label: primaryName,
          status: 'already_exists',
          reason: 'Entry already present in the form.',
          fieldsFilled: topUp.filledCount,
        });
        continue;
      }

      // 2. Find an available empty, unused open editor.
      let targetEditor = currentState.openEditors.find((ed) => {
        if (usedEditors.has(ed.container)) return false;
        return getEditorCurrentValues(ed).nonEmptyCount === 0;
      });

      // 3. If no empty editor exists, try clicking `+ Add` ONCE safely.
      let clickedAdd = false;
      if (!targetEditor) {
        const addBtn = findAddButtonInSection(activeSection.container, section.kind, win);
        if (!addBtn) {
          // If an open editor holds unrelated user text, preserve it and stop honestly.
          const hasPopulatedEditor = currentState.openEditors.some(
            (ed) => getEditorCurrentValues(ed).nonEmptyCount > 0
          );
          report.entriesFailed += 1;
          summary.entriesFailed += 1;
          report.status = 'partial';
          report.reason = hasPopulatedEditor
            ? `Existing ${section.label} row has user data and no Add button was found.`
            : `No "+ Add" button found for ${section.label}.`;
          report.entries.push({
            index: i,
            label: primaryName,
            status: 'manual_required',
            reason: report.reason,
          });
          break;
        }

        if (isButtonDisabled(addBtn)) {
          report.entriesFailed += 1;
          summary.entriesFailed += 1;
          report.status = 'partial';
          report.reason = `Add button for ${section.label} is disabled (commit or close open row first).`;
          report.entries.push({
            index: i,
            label: primaryName,
            status: 'add_disabled',
            reason: report.reason,
          });
          break;
        }

        const prevEditorCount = currentState.openEditors.length;
        const prevEditorNodes = new Set(currentState.openEditors.map((e) => e.container));
        clickedAdd = true;

        try {
          addBtn.click();
        } catch {
          report.entriesFailed += 1;
          summary.entriesFailed += 1;
          report.status = 'partial';
          report.reason = `Could not click Add for ${section.label}.`;
          report.entries.push({
            index: i,
            label: primaryName,
            status: 'failed_to_add',
            reason: report.reason,
          });
          break;
        }

        const waitRes = await waitForSectionCondition(
          activeSection.container,
          () => {
            const next = inspectSectionEntries(activeSection.container, win);
            if (next.openEditors.length > prevEditorCount) return true;
            return next.openEditors.some(
              (ed) =>
                !prevEditorNodes.has(ed.container) &&
                getEditorCurrentValues(ed).nonEmptyCount === 0
            );
          },
          { timeoutMs: addTimeoutMs, shouldStop, MutationObserverImpl }
        );

        if (!waitRes.ok) {
          if (waitRes.reason === 'stopped') {
            summary.stoppedEarly = true;
            report.status = 'stopped';
            break;
          }
          report.entriesFailed += 1;
          summary.entriesFailed += 1;
          report.status = 'partial';
          report.reason = `New ${section.label} row did not appear after clicking Add.`;
          report.entries.push({
            index: i,
            label: primaryName,
            status: 'failed_to_add',
            reason: report.reason,
          });
          break; // Never spam-click Add!
        }

        const refreshed = inspectSectionEntries(activeSection.container, win);
        targetEditor =
          refreshed.openEditors.find(
            (ed) => !prevEditorNodes.has(ed.container) && getEditorCurrentValues(ed).nonEmptyCount === 0
          ) ||
          refreshed.openEditors.find(
            (ed) => !usedEditors.has(ed.container) && getEditorCurrentValues(ed).nonEmptyCount === 0
          ) ||
          null;

        if (!targetEditor) {
          report.entriesFailed += 1;
          summary.entriesFailed += 1;
          report.status = 'partial';
          report.reason = `Could not locate the newly added ${section.label} row.`;
          report.entries.push({
            index: i,
            label: primaryName,
            status: 'failed_to_add',
            reason: report.reason,
          });
          break;
        }
      }

      // 4. Fill and verify all semantically matched fields in this editor.
      const fillOutcome = await fillAndVerifyEntry(targetEditor, record, section.kind, {
        doc,
        EventImpl,
        settleMs,
        confirmDelayMs,
        waitFn,
        shouldStop,
        onFieldVerified,
      });

      summary.fieldsFilled += fillOutcome.filledCount;
      summary.fieldsFailed += fillOutcome.failedCount;

      if (fillOutcome.stoppedEarly) {
        summary.stoppedEarly = true;
        report.status = 'stopped';
        report.entries.push({
          index: i,
          label: primaryName,
          status: 'stopped',
          fieldsFilled: fillOutcome.filledCount,
        });
        break;
      }

      if (fillOutcome.filledCount === 0 || fillOutcome.requiredFailed > 0 || fillOutcome.requiredEmpty > 0) {
        report.entriesFailed += 1;
        summary.entriesFailed += 1;
        report.status = 'partial';
        const reason =
          fillOutcome.requiredFailed > 0
            ? 'One or more required fields in this entry failed verification.'
            : fillOutcome.requiredEmpty > 0
              ? 'One or more required fields in this entry had no matching profile data.'
              : 'No matching empty fields were verified in this row.';
        report.entries.push({
          index: i,
          recordIndex: record.recordIndex ?? i,
          label: primaryName,
          status: 'incomplete',
          reason,
          fieldsFilled: fillOutcome.filledCount,
          fieldsFailed: fillOutcome.failedCount,
        });
        usedEditors.add(targetEditor.container);
        continue;
      }

      // 5. Commit inline editor (`Update` / `Save`) in `editor_commit` mode (Workable/Apna style).
      const commitBtn = targetEditor.commitButton || (section.mode === 'editor_commit' ? findCommitButton(targetEditor.container, win) : null);
      if (commitBtn && !isButtonDisabled(commitBtn)) {
        const prevSavedCount = inspectSectionEntries(section.container, win).savedCards.length;
        try {
          commitBtn.click();
        } catch {
          report.entriesFailed += 1;
          summary.entriesFailed += 1;
          report.status = 'partial';
          report.entries.push({
            index: i,
            label: primaryName,
            status: 'commit_failed',
            reason: 'Could not click Update/Save to commit this entry.',
          });
          break;
        }

        const commitWait = await waitForSectionCondition(
          section.container,
          () => {
            const next = inspectSectionEntries(section.container, win);
            const savedGrew = next.savedCards.length > prevSavedCount;
            const savedHasRecord = next.savedCards.some((card) =>
              textMatchesRecord(card.text, record, section.kind)
            );
            const editorClosed = next.openEditors.length === 0;
            const addNode = findAddButtonInSection(section.container, section.kind, win);
            const addReenabled = Boolean(addNode && !isButtonDisabled(addNode));
            return savedGrew || (savedHasRecord && (editorClosed || addReenabled));
          },
          { timeoutMs: commitTimeoutMs, shouldStop, MutationObserverImpl }
        );

        if (!commitWait.ok) {
          report.entriesFailed += 1;
          summary.entriesFailed += 1;
          report.status = 'partial';
          report.reason = `${section.label} entry "${primaryName}" was filled, but Update/Save did not confirm saving.`;
          report.entries.push({
            index: i,
            label: primaryName,
            status: 'commit_unverified',
            reason: report.reason,
            fieldsFilled: fillOutcome.filledCount,
          });
          break;
        }
      } else {
        usedEditors.add(targetEditor.container);
      }

      if (clickedAdd) {
        report.entriesAdded += 1;
        summary.entriesAdded += 1;
      }
      report.entriesFilled += 1;
      summary.entriesFilled += 1;
      report.entries.push({
        index: i,
        label: primaryName,
        status: 'verified',
        addedRow: clickedAdd,
        fieldsFilled: fillOutcome.filledCount,
        fieldsFailed: fillOutcome.failedCount,
      });
    }

    if (report.status === 'completed' && report.entriesFailed > 0) {
      report.status = 'partial';
    }
    sectionReports.push(report);
  }

  return {
    ok: true,
    summary,
    sections: sectionReports,
  };
}

function collectVerifiedSkills(profile, jdText = '', maxSkills = 15) {
  if (!profile || typeof profile !== 'object') return [];
  const raw = [];
  const s = profile.skills;
  if (Array.isArray(s)) {
    raw.push(...s);
  } else if (s && typeof s === 'object') {
    for (const val of Object.values(s)) {
      if (Array.isArray(val)) raw.push(...val);
    }
  }
  const seen = new Set();
  const deduped = [];
  for (const item of raw) {
    const clean = String(item || '').trim();
    const key = clean.toLowerCase();
    if (!clean || clean.length < 2 || seen.has(key)) continue;
    seen.add(key);
    deduped.push(clean);
  }
  if (!jdText) return deduped.slice(0, maxSkills);
  const jdLower = String(jdText || '').toLowerCase();
  return deduped
    .map((skill, idx) => ({
      skill,
      idx,
      hit: jdLower.includes(skill.toLowerCase()) ? 0 : 1,
    }))
    .sort((a, b) => a.hit - b.hit || a.idx - b.idx)
    .map((e) => e.skill)
    .slice(0, maxSkills);
}

/**
 * Discovers Skills autocomplete / tag-chip inputs (e.g. Workday "Type to Add Skills")
 * and adds verified profile skills (JD-matched first), verifying each chip actually appears.
 */
export async function executeSkillsAutocomplete({
  doc = globalThis.document,
  win = globalThis.window,
  profile = null,
  jdText = '',
  maxSkills = 15,
  EventImpl = globalThis.Event,
  waitFn = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  shouldStop = null,
  onFieldVerified = null,
} = {}) {
  const skills = collectVerifiedSkills(profile, jdText, maxSkills);
  if (skills.length === 0 || !doc?.querySelectorAll) {
    return { ok: true, found: false, added: [], skippedExisting: [], failed: [] };
  }

  const inputs = Array.from(
    doc.querySelectorAll('input[placeholder*="skill" i], input[aria-label*="skill" i], [data-automation-id="skillsSection"] input, [data-automation-id="searchBox"]')
  ).filter((el) => {
    if (!isElementDisplayed(el, win) || el.disabled || el.readOnly) return false;
    const type = getNormalizedInputType(el);
    if (type !== 'text' && type !== 'search') return false;
    const probe = `${el.getAttribute?.('placeholder') || ''} ${el.getAttribute?.('aria-label') || ''} ${el.closest?.('[data-automation-id*="skill" i]') ? 'skill' : ''}`;
    return /\bskills?\b/i.test(probe);
  });

  if (inputs.length === 0) {
    return { ok: true, found: false, added: [], skippedExisting: [], failed: [] };
  }

  const input = inputs[0];
  const container =
    input.closest?.('[data-automation-id="skillsSection"], [data-automation-id="multiSelectContainer"], fieldset, section') ||
    input.parentElement?.parentElement ||
    input.parentElement;

  const readChipTexts = () => {
    if (!container?.querySelectorAll) return new Set();
    const nodes = container.querySelectorAll(
      '[data-automation-id="selectedItem"], [data-chip], [data-skill-chip], .chip, .tag, [role="listitem"]'
    );
    const set = new Set();
    for (const n of nodes) {
      const txt = normalizeText(n.textContent || n.getAttribute?.('aria-label') || '');
      if (txt) set.add(txt);
    }
    return set;
  };

  const added = [];
  const skippedExisting = [];
  const failed = [];

  for (const skill of skills) {
    if (typeof shouldStop === 'function' && shouldStop()) break;
    const normSkill = normalizeText(skill);
    const existingBefore = readChipTexts();
    if (existingBefore.has(normSkill)) {
      skippedExisting.push(skill);
      continue;
    }

    // Type skill using React-safe setter + input event
    applyValueToElement(input, skill, { label: 'Skills', EventImpl });
    await waitFn(120);

    // Prefer clicking a matching autocomplete option if rendered
    const optionNodes = Array.from(
      doc.querySelectorAll('[role="option"], [data-automation-id="promptOption"]')
    ).filter((n) => isElementDisplayed(n, win));
    const exactOption = optionNodes.find((n) => normalizeText(n.textContent || '') === normSkill);
    if (exactOption) {
      exactOption.click?.();
      await waitFn(100);
    } else if (typeof globalThis.KeyboardEvent === 'function') {
      input.dispatchEvent?.(new globalThis.KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
      input.dispatchEvent?.(new globalThis.KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true }));
      await waitFn(100);
    }

    const existingAfter = readChipTexts();
    if (existingAfter.has(normSkill) || Array.from(existingAfter).some((t) => t.includes(normSkill))) {
      added.push(skill);
      if (typeof onFieldVerified === 'function') {
        try {
          onFieldVerified(input, { label: `Skill: ${skill}`, sectionKind: 'skills' });
        } catch {
          // Ignore highlight errors.
        }
      }
    } else {
      failed.push(skill);
    }

    // Clear input cleanly if the autocomplete did not reset it automatically
    if (typeof input.value === 'string' && input.value.trim()) {
      applyValueToElement(input, '', { label: 'Skills', EventImpl });
    }
  }

  return { ok: true, found: true, added, skippedExisting, failed };
}

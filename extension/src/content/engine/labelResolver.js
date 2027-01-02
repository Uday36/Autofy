function cleanText(raw, maxLength = 160) {
  return String(raw || '')
    .replace(/[\x00-\x1f\x7f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*[*✱]+\s*$/g, '')
    .trim()
    .slice(0, maxLength);
}

function escapeCssIdentifier(id) {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(id);
  }
  return String(id).replace(/([^\w-])/g, '\\$1');
}

function getLabelTextFromElement(node) {
  if (!node) return '';
  // If a wrapping <label> contains a dedicated Lever/ATS label child (.application-label)
  // or nested <select>/<button>/status nodes, prefer the clean label heading text rather
  // than concatenating option lists or hidden "Analyzing resume... / Loading" status strings.
  const nestedHeader = node.querySelector?.(
    ':scope > .application-label, :scope > .label, :scope > span.text, :scope > div.text'
  );
  if (nestedHeader?.textContent) {
    const cleanNested = cleanText(nestedHeader.textContent);
    if (cleanNested) return cleanNested;
  }

  // Strip trailing <select>/status child text when wrapping a control directly in <label>.
  if (node.childNodes && node.childNodes.length > 0 && node.querySelector?.('select, input, textarea')) {
    const parts = [];
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) {
        const t = String(child.textContent || '').trim();
        if (t) parts.push(t);
      } else if (child.nodeType === 1) {
        const tag = String(child.tagName || '').toLowerCase();
        const cls = String(child.className || '').toLowerCase();
        if (
          tag === 'select' ||
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'option' ||
          /\b(?:dropdown|menu|popup|error|loading|status|spinner|results|resume-upload|analyze)\b/.test(cls)
        ) {
          continue;
        }
        const t = String(child.textContent || '').trim();
        if (t && t.length <= 120) parts.push(t);
      }
    }
    const combined = cleanText(parts.join(' '));
    if (combined) return combined;
  }

  return cleanText(node.textContent || node.innerText || '');
}

function findAssociatedLabelFor(el, rootDoc) {
  const id = el.getAttribute?.('id') || el.id || '';
  if (!id || !rootDoc?.querySelector) {
    return '';
  }

  try {
    const label = rootDoc.querySelector(`label[for="${escapeCssIdentifier(id)}"]`);
    return getLabelTextFromElement(label);
  } catch {
    return '';
  }
}

function findWrappingLabel(el) {
  let current = el.parentElement;
  let depth = 0;
  while (current && depth < 4) {
    if (String(current.tagName || '').toLowerCase() === 'label') {
      return getLabelTextFromElement(current);
    }
    current = current.parentElement;
    depth += 1;
  }
  return '';
}

function findAriaLabelledBy(el, rootDoc) {
  const idsRaw = el.getAttribute?.('aria-labelledby') || '';
  if (!idsRaw.trim() || !rootDoc?.getElementById) {
    return '';
  }

  const parts = [];
  for (const id of idsRaw.trim().split(/\s+/)) {
    const target = rootDoc.getElementById(id);
    const text = getLabelTextFromElement(target);
    if (text) parts.push(text);
  }
  return cleanText(parts.join(' '));
}

function findAriaDescribedBy(el, rootDoc) {
  const idsRaw = el.getAttribute?.('aria-describedby') || '';
  if (!idsRaw.trim() || !rootDoc?.getElementById) {
    return '';
  }

  const parts = [];
  for (const id of idsRaw.trim().split(/\s+/)) {
    const target = rootDoc.getElementById(id);
    const text = getLabelTextFromElement(target);
    if (text) parts.push(text);
  }
  return cleanText(parts.join(' '), 200);
}

const GENERIC_PLACEHOLDER_REGEX =
  /^(?:type\s+(?:your\s+)?(?:response|answer|here)|your\s+answer|enter\s+(?:your\s+)?(?:answer|response|text|value)|write\s+(?:your\s+)?(?:response|answer|here)|answer\s+here|please\s+enter\s+(?:here|text))$/i;

const NEARBY_STOP_TAGS = new Set(['form', 'main', 'body', 'html', 'fieldset', 'section']);

const LABEL_CONTAINER_TAGS = new Set(['label', 'span', 'div', 'p', 'strong', 'legend', 'td', 'th', 'h2', 'h3', 'h4']);

const TINY_HELPER_TEXT_RE = /^[*✱:\s\-–—•]+$/;

function isFormControlNode(node) {
  const tag = String(node?.tagName || '').toLowerCase();
  if (tag === 'select' || tag === 'textarea') return true;
  if (tag === 'input') {
    const type = String(node.getAttribute?.('type') || node.type || 'text').toLowerCase();
    return type !== 'hidden';
  }
  return false;
}

/**
 * Returns true if `node` itself is or contains a visible form control.
 * Prevents off-by-one label shifts where `previousElementSibling` points to
 * the previous field's row wrapper (common in Zoho Recruit & stacked ATS forms).
 */
function containsFormControl(node) {
  if (!node) return false;
  if (isFormControlNode(node)) return true;
  if (typeof node.querySelector === 'function') {
    try {
      if (node.querySelector('input:not([type="hidden"]), select, textarea')) {
        return true;
      }
    } catch {
      try {
        if (node.querySelector('input, select, textarea')) return true;
      } catch {
        return false;
      }
    }
  }
  return false;
}

function hasMultipleFormControls(node) {
  if (!node) return false;
  let count = 0;
  const kids = node.children;
  if (kids && kids.length > 0) {
    const stack = Array.from(kids);
    let visited = 0;
    while (stack.length > 0 && visited < 64) {
      const cur = stack.pop();
      visited += 1;
      if (isFormControlNode(cur)) {
        count += 1;
        if (count >= 2) return true;
        continue;
      }
      if (cur?.children && cur.children.length > 0) {
        for (let i = 0; i < cur.children.length && stack.length < 64; i += 1) {
          stack.push(cur.children[i]);
        }
      }
    }
    return count >= 2;
  }
  if (typeof node.querySelectorAll === 'function') {
    try {
      return node.querySelectorAll('input:not([type="hidden"]), select, textarea').length >= 2;
    } catch {
      return false;
    }
  }
  return false;
}

function extractStandaloneSiblingLabel(sib, maxLen = 120) {
  if (!sib || containsFormControl(sib)) return '';
  const tag = String(sib.tagName || '').toLowerCase();
  if (!LABEL_CONTAINER_TAGS.has(tag)) return '';
  const nestedLabel = tag !== 'label' ? sib.querySelector?.('label') : null;
  const text = getLabelTextFromElement(nestedLabel || sib);
  if (!text || text.length > maxLen || GENERIC_PLACEHOLDER_REGEX.test(text) || TINY_HELPER_TEXT_RE.test(text)) {
    return '';
  }
  return text;
}

function findNearbyText(el) {
  // Check immediate previous sibling (skipping at most 2 tiny punctuation/asterisk nodes,
  // and NEVER crossing into a previous form control or another field's wrapper row).
  let prev = el.previousElementSibling;
  let hops = 0;
  while (prev && hops < 2) {
    if (containsFormControl(prev)) break;
    const rawSiblingText = cleanText(prev.textContent || '', 120);
    if (rawSiblingText && TINY_HELPER_TEXT_RE.test(rawSiblingText)) {
      prev = prev.previousElementSibling;
      hops += 1;
      continue;
    }
    const text = extractStandaloneSiblingLabel(prev, 120);
    if (text) return text;
    break;
  }

  // Walk up to 3 compact wrapper levels (handles Lever .application-question > .text + .field > textarea,
  // Zoho Recruit <div>/<table> rows, and WordPress/CF7 wrappers without crossing form/fieldset/row boundaries).
  let current = el.parentElement;
  let depth = 0;
  while (current && depth < 3) {
    const curTag = String(current.tagName || '').toLowerCase();
    if (depth > 0 && NEARBY_STOP_TAGS.has(curTag)) break;

    const multipleControlsInCurrent = hasMultipleFormControls(current);

    const legend = current.querySelector?.(':scope > legend');
    if (legend && (curTag === 'fieldset' || !multipleControlsInCurrent)) {
      const text = getLabelTextFromElement(legend);
      if (text) return text;
    }

    // Only read `:scope > label` when this wrapper owns at most 1 control;
    // otherwise stacked containers with [label1, input1, label2, input2] would
    // falsely assign label1 to input2, input3, ...
    if (!multipleControlsInCurrent) {
      const directLabel = current.querySelector?.(':scope > label');
      if (directLabel) {
        const text = getLabelTextFromElement(directLabel);
        if (text && text.length <= 120 && !GENERIC_PLACEHOLDER_REGEX.test(text)) return text;
      }
    }

    // Never grab a previous sibling wrapper that contains another field's input
    // (fixes off-by-one shift across stacked rows & <tr><td>Label</td><td><input></td></tr>).
    const parentPrev = current.previousElementSibling;
    if (parentPrev && !containsFormControl(parentPrev)) {
      const text = extractStandaloneSiblingLabel(parentPrev, 160);
      if (text) return text;
    }

    // Stop walking past a single-row table cell boundary after checking its sibling cell.
    if (curTag === 'tr') break;

    current = current.parentElement;
    depth += 1;
  }

  return '';
}

/**
 * Resolves the best human-readable label and optional aria-describedby description
 * for a form field, recording the method used.
 */
export function resolveFieldLabel(el, rootDoc) {
  const description = findAriaDescribedBy(el, rootDoc);
  const withDesc = (label, method, labelConfidence) => ({
    label,
    method,
    labelConfidence,
    ...(description ? { description } : {}),
  });

  const associated = findAssociatedLabelFor(el, rootDoc);
  if (associated) {
    return withDesc(associated, 'label[for]', 0.98);
  }

  const wrapping = findWrappingLabel(el);
  if (wrapping) {
    return withDesc(wrapping, 'wrapping_label', 0.94);
  }

  const ariaLabel = cleanText(el.getAttribute?.('aria-label') || '');
  if (ariaLabel) {
    return withDesc(ariaLabel, 'aria-label', 0.9);
  }

  const ariaLabelledBy = findAriaLabelledBy(el, rootDoc);
  if (ariaLabelledBy) {
    return withDesc(ariaLabelledBy, 'aria-labelledby', 0.9);
  }

  const placeholder = cleanText(el.getAttribute?.('placeholder') || '');
  const isGenericPlaceholder = Boolean(placeholder && GENERIC_PLACEHOLDER_REGEX.test(placeholder));
  if (placeholder && !isGenericPlaceholder) {
    return withDesc(placeholder, 'placeholder', 0.72);
  }

  const nearby = findNearbyText(el);
  if (nearby) {
    return withDesc(nearby, 'nearby_text', 0.65);
  }

  if (placeholder) {
    return withDesc(placeholder, 'placeholder', 0.4);
  }

  const titleAttr = cleanText(el.getAttribute?.('title') || '');
  if (titleAttr) {
    return withDesc(titleAttr, 'title', 0.55);
  }

  const fallbackName = cleanText(el.getAttribute?.('name') || el.getAttribute?.('id') || '')
    .replace(/[_-]+/g, ' ');
  if (fallbackName) {
    return withDesc(fallbackName, 'name_or_id', 0.4);
  }

  return withDesc('Unlabeled field', 'none', 0.1);
}

export function cleanSafeText(raw, maxLength = 200) {
  return cleanText(raw, maxLength);
}

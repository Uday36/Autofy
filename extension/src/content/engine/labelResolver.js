function cleanText(raw, maxLength = 160) {
  return String(raw || '')
    .replace(/[\x00-\x1f\x7f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*\*+\s*$/g, '')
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

function findNearbyText(el) {
  // Check immediate previous sibling (common in React/Tailwind form rows).
  const prev = el.previousElementSibling;
  if (prev) {
    const tag = String(prev.tagName || '').toLowerCase();
    if (['label', 'span', 'div', 'p', 'strong', 'legend'].includes(tag)) {
      const nestedLabel = tag !== 'label' ? prev.querySelector?.('label') : null;
      const text = getLabelTextFromElement(nestedLabel || prev);
      if (text && text.length <= 100) {
        return text;
      }
    }
  }

  // Check parent's preceding sibling, direct label child, or fieldset legend.
  const parent = el.parentElement;
  if (parent) {
    const legend = parent.querySelector?.(':scope > legend');
    if (legend) {
      const text = getLabelTextFromElement(legend);
      if (text) return text;
    }

    const directLabel = parent.querySelector?.(':scope > label');
    if (directLabel) {
      const text = getLabelTextFromElement(directLabel);
      if (text && text.length <= 100) return text;
    }

    const parentPrev = parent.previousElementSibling;
    if (parentPrev) {
      const tag = String(parentPrev.tagName || '').toLowerCase();
      if (['label', 'span', 'div', 'p', 'h3', 'h4', 'legend'].includes(tag)) {
        const nestedLabel = tag !== 'label' ? parentPrev.querySelector?.('label') : null;
        const text = getLabelTextFromElement(nestedLabel || parentPrev);
        if (text && text.length <= 100) {
          return text;
        }
      }
    }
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
  if (placeholder) {
    return withDesc(placeholder, 'placeholder', 0.72);
  }

  const nearby = findNearbyText(el);
  if (nearby) {
    return withDesc(nearby, 'nearby_text', 0.6);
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

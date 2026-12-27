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

function findNearbyText(el) {
  // Check immediate previous sibling (common in React/Tailwind form rows).
  const prev = el.previousElementSibling;
  if (prev) {
    const tag = String(prev.tagName || '').toLowerCase();
    if (['label', 'span', 'div', 'p', 'strong', 'legend'].includes(tag)) {
      const text = getLabelTextFromElement(prev);
      if (text && text.length <= 100) {
        return text;
      }
    }
  }

  // Check parent's preceding sibling or fieldset legend (for radio/checkbox groups).
  const parent = el.parentElement;
  if (parent) {
    const legend = parent.querySelector?.(':scope > legend');
    if (legend) {
      const text = getLabelTextFromElement(legend);
      if (text) return text;
    }

    const parentPrev = parent.previousElementSibling;
    if (parentPrev) {
      const tag = String(parentPrev.tagName || '').toLowerCase();
      if (['label', 'span', 'div', 'p', 'h3', 'h4', 'legend'].includes(tag)) {
        const text = getLabelTextFromElement(parentPrev);
        if (text && text.length <= 100) {
          return text;
        }
      }
    }
  }

  return '';
}

/**
 * Resolves the best human-readable label for a form field, recording the method used.
 */
export function resolveFieldLabel(el, rootDoc) {
  const associated = findAssociatedLabelFor(el, rootDoc);
  if (associated) {
    return { label: associated, method: 'label[for]', labelConfidence: 0.98 };
  }

  const wrapping = findWrappingLabel(el);
  if (wrapping) {
    return { label: wrapping, method: 'wrapping_label', labelConfidence: 0.94 };
  }

  const ariaLabel = cleanText(el.getAttribute?.('aria-label') || '');
  if (ariaLabel) {
    return { label: ariaLabel, method: 'aria-label', labelConfidence: 0.9 };
  }

  const ariaLabelledBy = findAriaLabelledBy(el, rootDoc);
  if (ariaLabelledBy) {
    return { label: ariaLabelledBy, method: 'aria-labelledby', labelConfidence: 0.9 };
  }

  const placeholder = cleanText(el.getAttribute?.('placeholder') || '');
  if (placeholder) {
    return { label: placeholder, method: 'placeholder', labelConfidence: 0.72 };
  }

  const nearby = findNearbyText(el);
  if (nearby) {
    return { label: nearby, method: 'nearby_text', labelConfidence: 0.6 };
  }

  const titleAttr = cleanText(el.getAttribute?.('title') || '');
  if (titleAttr) {
    return { label: titleAttr, method: 'title', labelConfidence: 0.55 };
  }

  const fallbackName = cleanText(el.getAttribute?.('name') || el.getAttribute?.('id') || '')
    .replace(/[_-]+/g, ' ');
  if (fallbackName) {
    return { label: fallbackName, method: 'name_or_id', labelConfidence: 0.4 };
  }

  return { label: 'Unlabeled field', method: 'none', labelConfidence: 0.1 };
}

export function cleanSafeText(raw, maxLength = 200) {
  return cleanText(raw, maxLength);
}

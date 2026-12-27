const RELEVANT_TAG_NAMES = new Set(['form', 'input', 'textarea', 'select', 'fieldset', 'label']);
const STEP_ATTRIBUTE_NAMES = new Set(['aria-current', 'aria-valuenow', 'aria-valuemax', 'data-step']);

function nodeContainsRelevantElement(node) {
  if (!node || node.nodeType !== 1) return false;
  const tag = String(node.tagName || '').toLowerCase();
  if (RELEVANT_TAG_NAMES.has(tag)) return true;
  if (typeof node.querySelector === 'function') {
    return Boolean(node.querySelector('form, input, textarea, select'));
  }
  return false;
}

function isRelevantMutation(mutation) {
  if (mutation.type === 'attributes') {
    // Ignore outline style updates applied transiently by Autofy's "Find" highlight.
    if (
      mutation.attributeName === 'style' &&
      mutation.target?.getAttribute?.('data-autofy-highlight') === '1'
    ) {
      return false;
    }
    if (STEP_ATTRIBUTE_NAMES.has(mutation.attributeName)) {
      return true;
    }
    return RELEVANT_TAG_NAMES.has(String(mutation.target?.tagName || '').toLowerCase());
  }

  if (mutation.type === 'childList') {
    for (const node of mutation.addedNodes || []) {
      if (nodeContainsRelevantElement(node)) return true;
    }
    for (const node of mutation.removedNodes || []) {
      if (nodeContainsRelevantElement(node)) return true;
    }
  }

  return false;
}

/**
 * Debounced MutationObserver controller for dynamic forms.
 * Watches only relevant DOM mutations, prevents infinite loops, and cleans up safely.
 */
export function createFormObserver({
  onDetect,
  MutationObserverImpl = globalThis.MutationObserver,
  debounceMs = 250,
  setTimeoutFn = setTimeout,
  clearTimeoutFn = clearTimeout,
} = {}) {
  let observer = null;
  let timer = null;
  let active = false;
  let targetRoot = null;
  let isRunningCallback = false;

  const scheduleScan = () => {
    if (!active || isRunningCallback) return;
    if (timer !== null) {
      clearTimeoutFn(timer);
    }
    timer = setTimeoutFn(() => {
      timer = null;
      if (!active || isRunningCallback) return;
      isRunningCallback = true;
      try {
        onDetect();
      } finally {
        isRunningCallback = false;
      }
    }, debounceMs);
  };

  return {
    isActive() {
      return active;
    },

    start(root) {
      if (!root || typeof MutationObserverImpl !== 'function') {
        return false;
      }

      if (active && targetRoot === root) {
        return true;
      }

      this.stop();
      targetRoot = root;
      active = true;

      observer = new MutationObserverImpl((mutations) => {
        if (!active || isRunningCallback) return;
        for (const mutation of mutations || []) {
          if (isRelevantMutation(mutation)) {
            scheduleScan();
            break;
          }
        }
      });

      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: [
          'type',
          'name',
          'id',
          'aria-label',
          'aria-current',
          'aria-valuenow',
          'aria-valuemax',
          'data-step',
          'required',
          'disabled',
          'hidden',
          'style',
        ],
      });

      return true;
    },

    stop() {
      active = false;
      if (timer !== null) {
        clearTimeoutFn(timer);
        timer = null;
      }
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      targetRoot = null;
    },
  };
}

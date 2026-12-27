import { scanDocumentForms } from '../engine/scanner.js';

/**
 * LinkedIn Easy Apply recognition wrapper.
 * Delegates to the unified scanner and autofill engine (which supports modal
 * dialogs, native inputs, selects, ARIA radio groups, and step detection).
 * Live ATS-specific verification on LinkedIn Easy Apply has not yet been performed.
 */
export const linkedinAdapter = Object.freeze({
  id: 'linkedin',
  name: 'LinkedIn Easy Apply (Generic engine)',
  tested: false,
  genericVerified: false,
  adapterVerified: false,
  matches(url = '') {
    return /(?:^|\.)linkedin\.com$/i.test(extractHost(url));
  },
  atsHints: Object.freeze({
    modalContainer: true,
    multiStep: true,
    note: 'LinkedIn Easy Apply opens inside a multi-step modal dialog. Review each step before clicking Next, Review, or Submit.',
  }),
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'linkedin-generic' });
  },
});

function extractHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

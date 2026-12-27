import { scanDocumentForms } from '../engine/scanner.js';

/**
 * Ashby recognition wrapper (delegates to generic engine).
 * Live ATS-specific testing has not yet been performed.
 */
export const ashbyAdapter = Object.freeze({
  id: 'ashby',
  name: 'Ashby (Generic engine)',
  tested: false,
  genericVerified: false,
  adapterVerified: false,
  atsHints: Object.freeze({
    customComboboxes: true,
    note: 'Ashby frequently uses dynamic React inputs and custom toggle/radio buttons; review custom controls manually.',
  }),
  matches(url = '') {
    return /(?:^|\.)ashbyhq\.com$/i.test(extractHost(url));
  },
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'ashby-generic' });
  },
});

function extractHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

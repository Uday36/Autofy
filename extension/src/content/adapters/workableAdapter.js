import { scanDocumentForms } from '../engine/scanner.js';

/**
 * Workable / Apna Careers recognition wrapper.
 * Generic autofill engine has been manually verified on Apna/Workable forms;
 * no dedicated ATS-specific DOM overrides are implemented.
 */
export const workableAdapter = Object.freeze({
  id: 'workable',
  name: 'Workable / Apna (Generic engine verified)',
  tested: false,
  genericVerified: true,
  adapterVerified: false,
  matches(url = '') {
    return /(?:^|\.)workable\.com$|^careers\.apna\.co$/i.test(extractHost(url));
  },
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'workable-generic' });
  },
});

function extractHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

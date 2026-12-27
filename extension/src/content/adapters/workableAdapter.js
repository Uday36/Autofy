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
    return /(?:^|\.)workable\.com$|^(?:careers|jobs)\.apna\.co$/i.test(extractHost(url));
  },
  atsHints: Object.freeze({
    phoneCountryDialog: true,
    note: 'Workable/Apna often use a separate country dial-code dialog next to phone inputs.',
  }),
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

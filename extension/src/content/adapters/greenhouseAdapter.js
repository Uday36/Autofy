import { scanDocumentForms } from '../engine/scanner.js';

/**
 * Greenhouse recognition wrapper.
 * Generic autofill engine has been manually verified on Greenhouse forms;
 * no dedicated ATS-specific DOM overrides are implemented.
 */
export const greenhouseAdapter = Object.freeze({
  id: 'greenhouse',
  name: 'Greenhouse (Generic engine verified)',
  tested: false,
  genericVerified: true,
  adapterVerified: false,
  matches(url = '') {
    return /(?:^|\.)greenhouse\.io$/i.test(extractHost(url));
  },
  atsHints: Object.freeze({
    adjacentCountryCombobox: true,
    note: 'Greenhouse often pairs phone numbers with an adjacent Country combobox.',
  }),
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'greenhouse-generic' });
  },
});

function extractHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

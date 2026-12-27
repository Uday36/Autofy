import { scanDocumentForms } from '../engine/scanner.js';

/**
 * Lever recognition wrapper.
 * Generic autofill engine has been manually verified on Lever forms;
 * no dedicated ATS-specific DOM overrides are implemented.
 */
export const leverAdapter = Object.freeze({
  id: 'lever',
  name: 'Lever (Generic engine verified)',
  tested: false,
  genericVerified: true,
  adapterVerified: false,
  matches(url = '') {
    return /(?:^|\.)lever\.co$/i.test(extractHost(url));
  },
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'lever-generic' });
  },
});

function extractHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

import { scanDocumentForms } from '../engine/scanner.js';

/**
 * Workday recognition wrapper.
 * Generic autofill engine has been manually verified on Workday forms;
 * no dedicated ATS-specific DOM overrides are implemented.
 */
export const workdayAdapter = Object.freeze({
  id: 'workday',
  name: 'Workday (Generic engine verified)',
  tested: false,
  genericVerified: true,
  adapterVerified: false,
  matches(url = '') {
    return /(?:^|\.)myworkdayjobs\.com$/i.test(extractHost(url));
  },
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'workday-generic' });
  },
});

function extractHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

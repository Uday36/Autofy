import { scanDocumentForms } from '../engine/scanner.js';

/**
 * SmartRecruiters recognition wrapper (delegates to generic engine).
 * Live ATS-specific testing has not yet been performed.
 */
export const smartRecruitersAdapter = Object.freeze({
  id: 'smartrecruiters',
  name: 'SmartRecruiters (Generic engine)',
  tested: false,
  genericVerified: false,
  adapterVerified: false,
  atsHints: Object.freeze({
    multiStep: true,
    note: 'SmartRecruiters uses multi-step SPA forms and custom dropdowns; verify each step before clicking Next.',
  }),
  matches(url = '') {
    return /(?:^|\.)smartrecruiters\.com$/i.test(extractHost(url));
  },
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'smartrecruiters-generic' });
  },
});

function extractHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

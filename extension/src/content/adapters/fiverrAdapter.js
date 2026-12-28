import { scanDocumentForms } from '../engine/scanner.js';

function extractHost(url = '') {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

/**
 * Fiverr recognition wrapper.
 * Honestly marked unsupported: Fiverr is a freelance marketplace, not a standard
 * job application form ATS. Autofy hands off manually rather than pretending support.
 */
export const fiverrAdapter = Object.freeze({
  id: 'fiverr',
  name: 'Fiverr (Unsupported — manual handoff)',
  tested: false,
  genericVerified: false,
  adapterVerified: false,
  supportTier: 'unsupported',
  matches(url = '') {
    return /(?:^|\.)fiverr\.com$/i.test(extractHost(url));
  },
  atsHints: Object.freeze({
    unsupported: true,
    note: 'Fiverr uses freelance gig proposals instead of standard job application forms. Complete manually.',
  }),
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'fiverr-unsupported' });
  },
});

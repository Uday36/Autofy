import { scanDocumentForms } from '../engine/scanner.js';

function extractHost(url = '') {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

/**
 * Naukri.com recognition wrapper.
 * Partial support: login/OTP prompts and custom apply drawers may require manual completion.
 */
export const naukriAdapter = Object.freeze({
  id: 'naukri',
  name: 'Naukri.com (Partial — login/OTP pauses manually)',
  tested: false,
  genericVerified: false,
  adapterVerified: false,
  supportTier: 'partial',
  matches(url = '') {
    return /(?:^|\.)naukri\.com$/i.test(extractHost(url));
  },
  atsHints: Object.freeze({
    multiStep: true,
    loginRequired: true,
    note: 'Naukri requires sign-in and sometimes chatbot-style screening questions.',
  }),
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'naukri-generic' });
  },
});

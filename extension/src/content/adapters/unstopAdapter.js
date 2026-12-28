import { scanDocumentForms } from '../engine/scanner.js';

function extractHost(url = '') {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

/**
 * Unstop recognition wrapper.
 * Partial support: login and multi-step registration modals use the shared generic engine.
 */
export const unstopAdapter = Object.freeze({
  id: 'unstop',
  name: 'Unstop (Partial — login/modal flow)',
  tested: false,
  genericVerified: false,
  adapterVerified: false,
  supportTier: 'partial',
  matches(url = '') {
    return /(?:^|\.)unstop\.com$/i.test(extractHost(url));
  },
  atsHints: Object.freeze({
    multiStep: true,
    loginRequired: true,
    note: 'Unstop requires account sign-in before displaying the application form.',
  }),
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'unstop-generic' });
  },
});

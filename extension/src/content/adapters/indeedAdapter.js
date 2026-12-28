import { scanDocumentForms } from '../engine/scanner.js';

function extractHost(url = '') {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

/**
 * Indeed recognition wrapper.
 * Partial support: login walls and bot protection often interrupt automation.
 * Autofy pauses cleanly for user verification/login and never bypasses security checks.
 */
export const indeedAdapter = Object.freeze({
  id: 'indeed',
  name: 'Indeed (Partial — login/anti-bot pauses manually)',
  tested: false,
  genericVerified: false,
  adapterVerified: false,
  supportTier: 'partial',
  matches(url = '') {
    return /(?:^|\.)indeed\.(?:com|co\.in|co\.uk|ca|com\.au)$/i.test(extractHost(url));
  },
  atsHints: Object.freeze({
    multiStep: true,
    loginRequired: true,
    antiBotRisk: true,
    note: 'Indeed may require login or human verification; Autofy pauses cleanly and resumes once verified.',
  }),
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'indeed-generic' });
  },
});

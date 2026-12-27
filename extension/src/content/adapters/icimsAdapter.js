import { scanDocumentForms } from '../engine/scanner.js';

/**
 * iCIMS recognition wrapper (delegates to generic engine).
 * Live ATS-specific testing has not yet been performed.
 */
export const icimsAdapter = Object.freeze({
  id: 'icims',
  name: 'iCIMS (Generic engine)',
  tested: false,
  genericVerified: false,
  adapterVerified: false,
  atsHints: Object.freeze({
    multiStep: true,
    iframeNote: true,
    note: 'iCIMS often embeds application forms inside cross-origin iframes or multi-step pages; open the frame directly if scanning sees no fields.',
  }),
  matches(url = '') {
    return /(?:^|\.)icims\.com$/i.test(extractHost(url));
  },
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'icims-generic' });
  },
});

function extractHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

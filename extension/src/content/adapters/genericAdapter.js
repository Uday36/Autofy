import { scanDocumentForms } from '../engine/scanner.js';

export const genericAdapter = Object.freeze({
  id: 'generic',
  name: 'Generic Application Form',
  tested: true,
  genericVerified: true,
  adapterVerified: false,
  matches() {
    return true;
  },
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'generic' });
  },
});

import { isGoogleFormsUrl } from '../engine/googleFormsHelper.js';
import { scanDocumentForms } from '../engine/scanner.js';

/**
 * Google Forms adapter.
 * Reuses the unified scanner (which now supports Google Forms text, paragraph,
 * radio groups, checkbox groups, and listbox dropdowns with stable entry IDs).
 */
export const googleFormsAdapter = Object.freeze({
  id: 'google-forms',
  name: 'Google Forms',
  tested: false,
  genericVerified: false,
  adapterVerified: false,
  matches(url = '') {
    return isGoogleFormsUrl(url);
  },
  atsHints: Object.freeze({
    customAriaControls: true,
    note: 'Google Forms uses data-params entry IDs and ARIA radiogroup/checkbox/listbox controls.',
  }),
  scan(context) {
    return scanDocumentForms({ ...context, adapterId: 'google-forms' });
  },
});

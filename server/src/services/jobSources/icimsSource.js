/**
 * Honest iCIMS connector descriptor.
 * iCIMS does not offer a uniform unauthenticated global JSON API across employers;
 * each tenant (`careers-<company>.icims.com`) renders inside custom frames/sessions.
 * Tracked cleanly as NEEDS_CONFIGURATION / RESTRICTED with zero fake scraping.
 */
export const icimsSource = {
  id: 'icims',
  name: 'iCIMS ATS',
  category: 'ats',
  isOfficialAts: true,
  integrationStatus: 'requires_configuration',
  note: 'Employer-specific iCIMS portals have no uniform public JSON API; open directly in Chrome to use Autofy Fill.',
  async fetch() {
    return { jobs: [], totalAvailable: 0, completeSnapshot: false };
  },
};

import { ashbyAdapter } from './ashbyAdapter.js';
import { fiverrAdapter } from './fiverrAdapter.js';
import { genericAdapter } from './genericAdapter.js';
import { googleFormsAdapter } from './googleFormsAdapter.js';
import { greenhouseAdapter } from './greenhouseAdapter.js';
import { icimsAdapter } from './icimsAdapter.js';
import { indeedAdapter } from './indeedAdapter.js';
import { leverAdapter } from './leverAdapter.js';
import { linkedinAdapter } from './linkedinAdapter.js';
import { naukriAdapter } from './naukriAdapter.js';
import { smartRecruitersAdapter } from './smartRecruitersAdapter.js';
import { unstopAdapter } from './unstopAdapter.js';
import { workableAdapter } from './workableAdapter.js';
import { workdayAdapter } from './workdayAdapter.js';

const ADAPTERS = [
  googleFormsAdapter,
  workableAdapter,
  greenhouseAdapter,
  leverAdapter,
  workdayAdapter,
  ashbyAdapter,
  icimsAdapter,
  smartRecruitersAdapter,
  linkedinAdapter,
  indeedAdapter,
  naukriAdapter,
  unstopAdapter,
  fiverrAdapter,
  genericAdapter,
];

export function selectAdapterForUrl(url = '') {
  for (const adapter of ADAPTERS) {
    if (adapter.matches(url)) {
      return adapter;
    }
  }
  return genericAdapter;
}

/**
 * Returns an honest, single-source-of-truth compatibility list for UI & tests.
 */
export function getPlatformCompatibilityMatrix() {
  return ADAPTERS.map((adapter) => ({
    id: adapter.id,
    name: adapter.name,
    supportTier:
      adapter.supportTier ||
      (adapter.genericVerified ? 'supported_generic' : 'partial'),
    genericVerified: Boolean(adapter.genericVerified),
    adapterVerified: Boolean(adapter.adapterVerified),
    note: adapter.atsHints?.note || '',
  }));
}

import { ashbyAdapter } from './ashbyAdapter.js';
import { genericAdapter } from './genericAdapter.js';
import { googleFormsAdapter } from './googleFormsAdapter.js';
import { greenhouseAdapter } from './greenhouseAdapter.js';
import { icimsAdapter } from './icimsAdapter.js';
import { leverAdapter } from './leverAdapter.js';
import { linkedinAdapter } from './linkedinAdapter.js';
import { smartRecruitersAdapter } from './smartRecruitersAdapter.js';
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

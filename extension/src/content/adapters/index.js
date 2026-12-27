import { genericAdapter } from './genericAdapter.js';
import { greenhouseAdapter } from './greenhouseAdapter.js';
import { leverAdapter } from './leverAdapter.js';
import { workableAdapter } from './workableAdapter.js';
import { workdayAdapter } from './workdayAdapter.js';

const ADAPTERS = [
  workableAdapter,
  greenhouseAdapter,
  leverAdapter,
  workdayAdapter,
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

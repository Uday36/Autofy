import { adzunaIndiaSource } from './adzunaSource.js';
import { amazonSource } from './amazonSource.js';
import { arbeitnowSource } from './arbeitnowSource.js';
import { ashbySource } from './ashbySource.js';
import { greenhouseSource } from './greenhouseSource.js';
import { himalayasSource } from './himalayasSource.js';
import { ibmSource } from './ibmSource.js';
import { icimsSource } from './icimsSource.js';
import { jobicySource } from './jobicySource.js';
import { leverSource } from './leverSource.js';
import { oracleSource } from './oracleSource.js';
import { remoteOkSource } from './remoteOkSource.js';
import { remotiveSource } from './remotiveSource.js';
import { smartRecruitersSource } from './smartRecruitersSource.js';
import { theMuseSource } from './theMuseSource.js';
import { weWorkRemotelySource } from './weWorkRemotelySource.js';
import { workableSource } from './workableSource.js';
import { workdaySource } from './workdaySource.js';
import { workingNomadsSource } from './workingNomadsSource.js';

export const SOURCE_ADAPTERS = Object.freeze([
  amazonSource,
  ibmSource,
  oracleSource,
  workdaySource,
  greenhouseSource,
  ashbySource,
  leverSource,
  smartRecruitersSource,
  workableSource,
  icimsSource,
  himalayasSource,
  remoteOkSource,
  workingNomadsSource,
  weWorkRemotelySource,
  adzunaIndiaSource,
  remotiveSource,
  arbeitnowSource,
  jobicySource,
  theMuseSource,
]);

export function getSourceAdapterById(sourceId = '') {
  const target = String(sourceId || '').trim().toLowerCase();
  if (!target) return null;
  return SOURCE_ADAPTERS.find((a) => a.id === target) || null;
}

/**
 * Honest source coverage registry documenting exact live verification status and
 * exact external dependencies for credential-gated, rate-limited, or closed portals.
 */
export const SOURCE_REGISTRY = Object.freeze([
  ...SOURCE_ADAPTERS.map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    isOfficialAts: s.isOfficialAts,
    status: s.integrationStatus,
    note: s.note,
  })),
  {
    id: 'microsoft',
    name: 'Microsoft Careers',
    category: 'company_portal',
    isOfficialAts: true,
    status: 'temporarily_unavailable',
    note: 'Official PCSX endpoint returned HTTP 429 rate-limit during live probe. Not permanently unsupported — open directly in Chrome to autofill.',
  },
  {
    id: 'workday_rate_limited',
    name: 'NVIDIA / Adobe / Intel / Cisco / Mastercard / Accenture / Dell / PayPal (Workday)',
    category: 'ats',
    isOfficialAts: true,
    status: 'temporarily_unavailable',
    note: 'Workday CXS endpoints returned HTTP 429 to unauthenticated server requests during live probe. Isolated without bypassing rate limits.',
  },
  {
    id: 'unstop',
    name: 'Unstop',
    category: 'portal',
    isOfficialAts: false,
    status: 'blocked',
    note: 'Live probe returned HTTP 403 (WAF/Cloudflare blocked for unauthenticated API calls). Open roles directly in Chrome to use Autofy Fill.',
  },
  {
    id: 'internshala',
    name: 'Internshala',
    category: 'portal',
    isOfficialAts: false,
    status: 'partner_required',
    note: 'No public unauthenticated API; requires authorized partner access or member login.',
  },
  {
    id: 'naukri',
    name: 'Naukri.com',
    category: 'portal',
    isOfficialAts: false,
    status: 'partner_required',
    note: 'No public unauthenticated API; requires InfoEdge partner approval or member sign-in.',
  },
  {
    id: 'indeed',
    name: 'Indeed',
    category: 'portal',
    isOfficialAts: false,
    status: 'partner_required',
    note: 'Legacy Publisher XML API deprecated; requires approved Indeed Partner Program access.',
  },
  {
    id: 'apna',
    name: 'Apna',
    category: 'portal',
    isOfficialAts: false,
    status: 'partner_required',
    note: 'No public unauthenticated job feed API.',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn Jobs',
    category: 'portal',
    isOfficialAts: false,
    status: 'partner_required',
    note: 'Closed member-only API; requires LinkedIn Talent Solutions partner approval.',
  },
  {
    id: 'fiverr',
    name: 'Fiverr',
    category: 'marketplace',
    isOfficialAts: false,
    status: 'unsupported',
    note: 'Freelance gig marketplace rather than a job application board.',
  },
  {
    id: 'other_enterprise',
    name: 'Google / Deloitte / TCS / Infosys / Wipro / Capgemini',
    category: 'company_portal',
    isOfficialAts: true,
    status: 'unsupported',
    note: 'Proprietary career portals without open unauthenticated JSON search feeds (Deloitte 404, Infosys/Wipro timeout, TCS fetch error).',
  },
]);

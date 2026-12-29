import net from 'node:net';
import { Company } from '../../models/Company.js';
import { sanitizeHttpUrl, stripHtml } from '../jobSources/sourceHelpers.js';
import { normalizeCompanyId } from './jobNormalizer.js';

const FETCH_TIMEOUT_MS = 8000;

const ATS_DETECTORS = [
  {
    provider: 'greenhouse',
    patterns: [
      /boards\.greenhouse\.io\/(?:embed\/job_board\?for=)?([a-z0-9_-]{2,80})/i,
      /job-boards\.greenhouse\.io\/([a-z0-9_-]{2,80})/i,
      /boards-api\.greenhouse\.io\/v1\/boards\/([a-z0-9_-]{2,80})/i,
    ],
  },
  {
    provider: 'lever',
    patterns: [
      /jobs\.lever\.co\/([a-z0-9_-]{2,80})/i,
      /api\.lever\.co\/v0\/postings\/([a-z0-9_-]{2,80})/i,
    ],
  },
  {
    provider: 'ashby',
    patterns: [
      /jobs\.ashbyhq\.com\/([a-z0-9_-]{2,80})/i,
      /api\.ashbyhq\.com\/posting-api\/job-board\/([a-z0-9_-]{2,80})/i,
    ],
  },
  {
    provider: 'workable',
    patterns: [
      /apply\.workable\.com\/(?:api\/v1\/widget\/accounts\/)?([a-z0-9_-]{2,80})/i,
    ],
  },
  {
    provider: 'smartrecruiters',
    patterns: [
      /jobs\.smartrecruiters\.com\/([a-z0-9_-]{2,80})/i,
      /careers\.smartrecruiters\.com\/([a-z0-9_-]{2,80})/i,
      /api\.smartrecruiters\.com\/v1\/companies\/([a-z0-9_-]{2,80})/i,
    ],
  },
  {
    provider: 'workday',
    patterns: [
      /([a-z0-9-]+)\.wd\d+\.myworkdayjobs\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?([a-zA-Z0-9_-]+)/i,
    ],
  },
  {
    provider: 'icims',
    patterns: [
      /careers-([a-z0-9-]+)\.icims\.com/i,
      /([a-z0-9-]+)\.icims\.com\/jobs/i,
    ],
  },
];

const NON_BOARD_SLUGS = new Set([
  'embed', 'jobs', 'careers', 'api', 'v1', 'v0', 'en-us', 'search', 'login', 'apply',
]);

/**
 * Blocks SSRF targeting localhost, loopback, link-local, or private RFC1918 networks.
 */
export function isSafePublicUrl(rawUrl = '') {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '0.0.0.0' ||
      host === '::1'
    ) {
      return false;
    }
    const ipVersion = net.isIP(host);
    if (ipVersion === 4) {
      const parts = host.split('.').map(Number);
      if (
        parts[0] === 10 ||
        parts[0] === 127 ||
        (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
        (parts[0] === 192 && parts[1] === 168) ||
        (parts[0] === 169 && parts[1] === 254)
      ) {
        return false;
      }
    }
    if (ipVersion === 6 && (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80'))) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Detects supported ATS provider & board identifier directly from a URL or HTML text.
 */
export function detectAtsFromText(text = '') {
  const probe = String(text || '');
  for (const detector of ATS_DETECTORS) {
    for (const pattern of detector.patterns) {
      const match = pattern.exec(probe);
      if (!match) continue;
      if (detector.provider === 'workday') {
        const tenant = match[1]?.toLowerCase() || '';
        const site = match[2] || '';
        const hostMatch = /([a-z0-9-]+\.wd\d+\.myworkdayjobs\.com)/i.exec(match[0]);
        if (tenant && site) {
          return {
            atsProvider: 'workday',
            atsBoardId: `${tenant}:${site}`,
            atsHost: hostMatch ? hostMatch[1].toLowerCase() : '',
            atsSite: site,
          };
        }
        continue;
      }
      const slug = String(match[1] || '').trim();
      if (slug && !NON_BOARD_SLUGS.has(slug.toLowerCase())) {
        return {
          atsProvider: detector.provider,
          atsBoardId: slug,
          atsHost: '',
          atsSite: '',
        };
      }
    }
  }
  return {
    atsProvider: 'unknown',
    atsBoardId: '',
    atsHost: '',
    atsSite: '',
  };
}

/**
 * Inspects a company career URL (safely, read-only, SSRF-protected) and registers
 * or updates the company in the shared MongoDB `Company` registry.
 */
export async function discoverAndRegisterCompany(
  { name = '', careerPageUrl = '', websiteUrl = '', country = 'GLOBAL', industry = '' } = {},
  { CompanyModel = Company, fetchImpl = globalThis.fetch } = {}
) {
  const cleanCareerUrl = sanitizeHttpUrl(careerPageUrl || websiteUrl);
  if (!cleanCareerUrl || !isSafePublicUrl(cleanCareerUrl)) {
    return {
      ok: false,
      error: 'Provide a valid public http(s) company career page URL.',
    };
  }

  let domain = '';
  try {
    domain = new URL(cleanCareerUrl).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    domain = '';
  }

  const companyName = String(name || domain.split('.')[0] || 'Company').trim().slice(0, 180);
  const companyId = normalizeCompanyId(companyName || domain);
  let detected = detectAtsFromText(cleanCareerUrl);
  let registrationStatus = detected.atsProvider !== 'unknown' ? 'VERIFIED' : 'PENDING';
  let lastError = '';

  if (detected.atsProvider === 'unknown' && typeof fetchImpl === 'function') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetchImpl(cleanCareerUrl, {
        method: 'GET',
        headers: {
          Accept: 'text/html,application/xhtml+xml',
          'User-Agent': 'AutofyJobDiscovery/1.0',
        },
        signal: controller.signal,
      });
      if (!res.ok) {
        registrationStatus = 'INACCESSIBLE';
        lastError = `HTTP ${res.status}`;
      } else {
        const html = (await res.text()).slice(0, 120000);
        detected = detectAtsFromText(html);
        if (detected.atsProvider !== 'unknown') {
          registrationStatus = 'VERIFIED';
        } else {
          const text = stripHtml(html).toLowerCase();
          registrationStatus = /open\s+positions|current\s+openings|view\s+jobs|careers/.test(text)
            ? 'UNSUPPORTED'
            : 'INACCESSIBLE';
          lastError = 'No supported public ATS board detected on career page.';
        }
      }
    } catch (error) {
      registrationStatus = 'INACCESSIBLE';
      lastError = error?.name === 'AbortError' ? 'Request timed out' : 'Career page unreachable';
    } finally {
      clearTimeout(timer);
    }
  }

  if (detected.atsProvider === 'icims') {
    registrationStatus = 'UNSUPPORTED';
    lastError = 'iCIMS requires employer-specific configuration; no uniform public JSON API.';
  }

  const doc = await CompanyModel.findOneAndUpdate(
    { companyId },
    {
      $set: {
        name: companyName,
        normalizedName: companyName.toLowerCase(),
        domain,
        websiteUrl: sanitizeHttpUrl(websiteUrl) || (domain ? `https://${domain}` : ''),
        careerPageUrl: cleanCareerUrl,
        atsProvider: detected.atsProvider,
        atsBoardId: detected.atsBoardId,
        atsHost: detected.atsHost,
        atsSite: detected.atsSite,
        country: String(country || 'GLOBAL').slice(0, 80),
        industry: String(industry || '').slice(0, 120),
        registrationStatus,
        lastVerifiedAt: new Date(),
        lastError,
        enabled: detected.atsProvider !== 'unknown' && detected.atsProvider !== 'icims',
      },
    },
    { upsert: true, returnDocument: 'after' }
  ).lean();

  return {
    ok: true,
    company: doc,
    detected,
    registrationStatus,
  };
}

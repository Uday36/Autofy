/**
 * Lightweight, deterministic website classifier shared across Home, Fill Application,
 * Auto Apply, and the MV3 background service worker.
 *
 * Strictly zero network calls and zero DOM injection — runs purely on URL metadata.
 */

const SITE_RULES = Object.freeze([
  { id: 'gmail', name: 'Gmail', category: 'email', pattern: /^mail\.google\.com$/i, isJobSite: false, isEmailSite: true, skipFormScan: true },
  { id: 'linkedin', name: 'LinkedIn', category: 'job_portal', pattern: /(?:^|\.)linkedin\.com$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'naukri', name: 'Naukri', category: 'job_portal', pattern: /(?:^|\.)naukri\.com$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'unstop', name: 'Unstop', category: 'job_portal', pattern: /(?:^|\.)unstop\.com$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'internshala', name: 'Internshala', category: 'job_portal', pattern: /(?:^|\.)internshala\.com$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'indeed', name: 'Indeed', category: 'job_portal', pattern: /(?:^|\.)indeed\.(?:com|co\.in|co\.uk|ca)$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'apna', name: 'Apna', category: 'job_portal', pattern: /(?:^|\.)apna\.co$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'greenhouse', name: 'Greenhouse', category: 'ats', pattern: /(?:^|\.)greenhouse\.io$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'lever', name: 'Lever', category: 'ats', pattern: /(?:^|\.)lever\.co$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'workday', name: 'Workday', category: 'ats', pattern: /(?:myworkdayjobs|workday)\.com$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'ashby', name: 'Ashby', category: 'ats', pattern: /(?:^|\.)ashbyhq\.com$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'smartrecruiters', name: 'SmartRecruiters', category: 'ats', pattern: /(?:^|\.)smartrecruiters\.com$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'workable', name: 'Workable', category: 'ats', pattern: /(?:^|\.)workable\.com$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
  { id: 'icims', name: 'iCIMS', category: 'ats', pattern: /(?:^|\.)icims\.com$/i, isJobSite: true, isEmailSite: false, skipFormScan: false },
]);

export function classifyWebsite(rawUrl = '') {
  const clean = String(rawUrl || '').trim();
  if (!clean) {
    return {
      id: 'unknown',
      name: '',
      hostname: '',
      category: 'unknown',
      isJobSite: false,
      isEmailSite: false,
      skipFormScan: false,
    };
  }

  let parsed;
  try {
    parsed = new URL(clean);
  } catch {
    return {
      id: 'unknown',
      name: '',
      hostname: '',
      category: 'unknown',
      isJobSite: false,
      isEmailSite: false,
      skipFormScan: false,
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      id: 'browser_page',
      name: 'Browser page',
      hostname: '',
      category: 'browser_page',
      isJobSite: false,
      isEmailSite: false,
      skipFormScan: true,
    };
  }

  const hostname = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  if (hostname === 'docs.google.com' && /\/forms\//i.test(parsed.pathname)) {
    return {
      id: 'google_forms',
      name: 'Google Forms',
      hostname,
      category: 'form',
      isJobSite: true,
      isEmailSite: false,
      skipFormScan: false,
    };
  }

  for (const rule of SITE_RULES) {
    if (rule.pattern.test(hostname)) {
      return {
        id: rule.id,
        name: rule.name,
        hostname,
        category: rule.category,
        isJobSite: rule.isJobSite,
        isEmailSite: rule.isEmailSite,
        skipFormScan: rule.skipFormScan,
      };
    }
  }

  return {
    id: 'web',
    name: hostname,
    hostname,
    category: 'web',
    isJobSite: false,
    isEmailSite: false,
    skipFormScan: false,
  };
}

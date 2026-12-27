import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import { classifyPageKind, extractJobDetailsFromDocument } from '../src/content/job/jobExtractor.js';
import { getActivePageContext } from '../src/services/pageContext.js';
import {
  classifyTabAccessError,
  hasSiteAccessPermission,
  isRestrictedBrowserUrl,
  requestSiteAccessPermission,
  revokeSiteAccessPermission,
} from '../src/services/permissions.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

describe('Core Automation Fix — MV3 optional_host_permissions & accurate tab detection', () => {
  it('declares optional_host_permissions without adding mandatory <all_urls>', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(extensionRoot, 'public/manifest.json'), 'utf8')
    );
    assert.deepEqual(manifest.optional_host_permissions, ['https://*/*', 'http://*/*']);
    assert.equal(
      (manifest.host_permissions || []).some((p) => p.includes('<all_urls>') || p === '*://*/*'),
      false
    );
  });

  it('distinguishes permission_required from no_tab and restricted Chrome pages', async () => {
    const hiddenUrlChrome = {
      tabs: { query: async () => [{ id: 7, title: 'Careers at Acme' }] },
      permissions: { contains: async () => false },
    };
    const permCtx = await getActivePageContext({ chromeApi: hiddenUrlChrome });
    assert.equal(permCtx.pageType, 'permission_required');
    assert.equal(permCtx.code, 'PERMISSION_REQUIRED');
    assert.equal(permCtx.tabId, 7);
    assert.doesNotMatch(permCtx.reason, /Open a website tab/i);

    const noTabChrome = {
      tabs: { query: async () => [] },
      permissions: { contains: async () => true },
    };
    const noTabCtx = await getActivePageContext({ chromeApi: noTabChrome });
    assert.equal(noTabCtx.pageType, 'no_tab');
    assert.equal(noTabCtx.code, 'NO_TAB');

    const restrictedChrome = {
      tabs: { query: async () => [{ id: 9, url: 'chrome://extensions' }] },
      permissions: { contains: async () => true },
    };
    const restrictedCtx = await getActivePageContext({ chromeApi: restrictedChrome });
    assert.equal(restrictedCtx.pageType, 'browser_page');
    assert.equal(restrictedCtx.code, 'RESTRICTED_PAGE');

    const webChrome = {
      tabs: { query: async () => [{ id: 12, url: 'https://boards.greenhouse.io/acme/jobs/1' }] },
      permissions: { contains: async () => true },
    };
    const webCtx = await getActivePageContext({ chromeApi: webChrome });
    assert.equal(webCtx.pageType, 'web');
    assert.equal(webCtx.domain, 'boards.greenhouse.io');
    assert.equal(webCtx.hasSiteAccess, true);
  });

  it('handles restricted URLs, optional permission requests/revokes, and typed scripting errors', async () => {
    assert.equal(isRestrictedBrowserUrl('chrome://settings'), true);
    assert.equal(isRestrictedBrowserUrl('https://chromewebstore.google.com/detail/xyz'), true);
    assert.equal(isRestrictedBrowserUrl('https://chrome.google.com/webstore/detail/xyz'), true);
    assert.equal(isRestrictedBrowserUrl('https://jobs.lever.co/acme/1'), false);

    let granted = false;
    const permChrome = {
      permissions: {
        contains: async () => granted,
        request: async () => {
          granted = true;
          return true;
        },
        remove: async () => {
          granted = false;
          return true;
        },
      },
    };
    assert.equal(await hasSiteAccessPermission({ chromeApi: permChrome }), false);
    assert.equal((await requestSiteAccessPermission({ chromeApi: permChrome })).granted, true);
    assert.equal(await hasSiteAccessPermission({ chromeApi: permChrome }), true);
    assert.equal((await revokeSiteAccessPermission({ chromeApi: permChrome })).removed, true);
    assert.equal(await hasSiteAccessPermission({ chromeApi: permChrome }), false);

    assert.equal(
      classifyTabAccessError('Cannot access contents of the page. Extension manifest must request permission').code,
      'PERMISSION_REQUIRED'
    );
    assert.equal(
      classifyTabAccessError('The extensions gallery cannot be scripted.').code,
      'RESTRICTED_PAGE'
    );
    assert.equal(classifyTabAccessError('Receiving end does not exist.').code, 'PAGE_LOADING');
  });
});

describe('Core Automation Fix — Third-party false positives & pageKind classification', () => {
  it('blocks Employer Address, Company City, Reference Experience, and third-party contact fields', () => {
    const profile = {
      personal: {
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        phone: '+15551234567',
        location: 'Austin, TX, USA',
      },
      education: [{ institution: 'UT Austin', degree: 'B.S.' }],
      experience: [{ company: 'Acme', title: 'SWE', highlights: ['Built APIs'] }],
      skills: { technical: ['Node.js', 'React'] },
    };

    const plan = buildAutofillPlan({
      profile,
      fields: [
        { id: 'id:ea', label: 'Employer Address', type: 'text' },
        { id: 'id:cc', label: 'Company City', type: 'text' },
        { id: 'id:sc', label: 'University Country', type: 'text' },
        { id: 'id:re', label: 'Reference Experience', type: 'textarea' },
        { id: 'id:es', label: 'Employer Skills', type: 'text' },
        { id: 'id:ua', label: 'Current Address', type: 'text' },
      ],
    });
    const byId = Object.fromEntries(plan.map((p) => [p.fieldId, p]));
    for (const id of ['id:ea', 'id:cc', 'id:sc', 'id:re', 'id:es']) {
      assert.notEqual(byId[id].status, MATCH_STATUS.READY, `False positive on ${id}`);
      assert.equal(byId[id].proposedValue, '');
    }
    assert.equal(byId['id:ua'].status, MATCH_STATUS.READY);
    assert.equal(byId['id:ua'].proposedValue, 'Austin, TX, USA');
  });

  it('classifies login, application_form, job_detail, career_page, and extracts OG/sameAs metadata', () => {
    const loginDoc = {
      title: 'Sign in - Careers',
      querySelectorAll: () => [{ getAttribute: () => 'password', type: 'password' }],
    };
    assert.equal(classifyPageKind({ doc: loginDoc, url: 'https://acme.com/login' }), 'login_page');

    const jdLong = 'We are building reliable cloud-native Node.js APIs and React frontends for enterprise customers across distributed regions. '.repeat(2);
    const jobDoc = {
      title: 'Senior Engineer',
      querySelectorAll(sel) {
        if (sel === 'script[type="application/ld+json"]') {
          return [
            {
              textContent: JSON.stringify({
                '@type': 'JobPosting',
                title: 'Senior Engineer',
                hiringOrganization: { name: 'Acme', sameAs: 'https://acme.com' },
                description: `<p>${jdLong}</p>`,
              }),
            },
          ];
        }
        return [];
      },
      querySelector: () => null,
    };
    const extracted = extractJobDetailsFromDocument({ doc: jobDoc, url: 'https://acme.com/jobs/42' });
    assert.equal(extracted.companyName, 'Acme');
    assert.equal(extracted.companyWebsite, 'https://acme.com/');
    assert.equal(extracted.pageKind, 'job_detail');

    const ogDoc = {
      title: 'Engineer',
      querySelectorAll: () => [],
      querySelector(sel) {
        if (sel === 'meta[property="og:title"]') return { getAttribute: () => 'Staff Engineer' };
        if (sel === 'meta[property="og:site_name"]') return { getAttribute: () => 'Beta Corp' };
        return null;
      },
    };
    const ogRes = extractJobDetailsFromDocument({ doc: ogDoc, url: 'https://beta.com/careers/openings' });
    assert.equal(ogRes.jobTitle, 'Staff Engineer');
    assert.equal(ogRes.companyName, 'Beta Corp');
    assert.equal(ogRes.pageKind, 'career_page');
  });
});

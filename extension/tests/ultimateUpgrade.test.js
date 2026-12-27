import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { extractJobDetailsFromDocument } from '../src/content/job/jobExtractor.js';
import { findExistingApplication } from '../src/services/applicationHistory.js';

describe('Duplicate application detection & ATS JD extraction', () => {
  it('detects previously visited applications by sanitized URL or exact company + role', () => {
    const history = [
      {
        id: 'app_1',
        url: 'https://boards.greenhouse.io/acme/jobs/101',
        companyName: 'Acme Corp',
        jobTitle: 'Backend Engineer',
        date: '2026-12-20T10:00:00.000Z',
        filledCount: 6,
      },
    ];

    assert.equal(
      findExistingApplication(history, { url: 'https://boards.greenhouse.io/acme/jobs/101?gh_src=abc' })?.id,
      'app_1'
    );
    assert.equal(
      findExistingApplication(history, {
        url: 'https://jobs.lever.co/acme/other',
        companyName: 'acme corp',
        jobTitle: 'Backend Engineer',
      })?.id,
      'app_1'
    );
    assert.equal(
      findExistingApplication(history, {
        url: 'https://jobs.lever.co/beta/202',
        companyName: 'Beta',
        jobTitle: 'Frontend Engineer',
      }),
      null
    );
  });

  it('extracts Workday/ATS JD containers and decodes numeric HTML entities in JSON-LD', () => {
    const jdText =
      'We are looking for a strong JavaScript engineer with experience building reliable REST APIs, Node.js backends, MongoDB schemas, and accessible React applications for our platform team.';
    const doc = {
      querySelectorAll(sel) {
        if (sel === 'script[type="application/ld+json"]') {
          return [
            {
              textContent: JSON.stringify({
                '@type': 'JobPosting',
                title: 'Software Engineer',
                hiringOrganization: { name: 'Acme' },
                description: `<p>You&#x27;ll build Acme&#8217;s platform &#38; APIs. ${jdText}</p>`,
              }),
            },
          ];
        }
        return [];
      },
      querySelector() {
        return null;
      },
    };

    const res = extractJobDetailsFromDocument({
      doc,
      url: 'https://acme.myworkdayjobs.com/careers/job/1?utm_source=linkedin',
    });
    assert.equal(res.ok, true);
    assert.equal(res.sourceUrl, 'https://acme.myworkdayjobs.com/careers/job/1');
    assert.equal(res.companyName, 'Acme');
    assert.match(res.jobDescription, /You'll build Acme’s platform & APIs\./);

    // Workable / Workday DOM fallback selector check.
    const wdDoc = {
      querySelectorAll(sel) {
        if (sel === '[data-automation-id="jobPostingDescription"]') {
          return [{ hidden: false, style: {}, getAttribute: () => null, innerText: jdText }];
        }
        return [];
      },
      querySelector(sel) {
        if (sel === 'h1') return { hidden: false, style: {}, getAttribute: () => null, textContent: 'Platform Engineer' };
        return null;
      },
    };
    const wdRes = extractJobDetailsFromDocument({ doc: wdDoc, url: 'https://acme.myworkdayjobs.com/job/2' });
    assert.equal(wdRes.extractionSource, '[data-automation-id="jobPostingDescription"]');
    assert.equal(wdRes.jobTitle, 'Platform Engineer');
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { extractJobDetailsFromDocument } from '../src/content/job/jobExtractor.js';

describe('Phase 9 content script job description extractor', () => {
  it('extracts structured JobPosting JSON-LD metadata and strips HTML safely', () => {
    const doc = {
      querySelectorAll(selector) {
        if (selector === 'script[type="application/ld+json"]') {
          return [
            {
              textContent: JSON.stringify({
                '@type': 'JobPosting',
                title: 'Senior Node.js Engineer',
                hiringOrganization: { name: 'Acme Labs' },
                employmentType: 'FULL_TIME',
                jobLocation: {
                  address: {
                    addressLocality: 'Bengaluru',
                    addressCountry: 'IN',
                  },
                },
                description:
                  '<p>Build APIs using <b>Node.js</b> and MongoDB.</p><script>alert(1)</script><ul><li>2+ years experience with Express and REST APIs across distributed services.</li></ul>',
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
      url: 'https://jobs.acme.com/role/42?token=secret',
    });
    assert.equal(res.ok, true);
    assert.equal(res.jobTitle, 'Senior Node.js Engineer');
    assert.equal(res.companyName, 'Acme Labs');
    assert.equal(res.location, 'Bengaluru, IN');
    assert.equal(res.employmentType, 'FULL TIME');
    assert.equal(res.sourceUrl, 'https://jobs.acme.com/role/42');
    assert.equal(res.extractionSource, 'json_ld');
    assert.equal(res.jobDescription.includes('<script>'), false);
    assert.equal(res.jobDescription.includes('alert(1)'), false);
    assert.match(res.jobDescription, /Node\.js/);
  });

  it('falls back to visible DOM description container and h1 when JSON-LD is missing', () => {
    const longText =
      'We are hiring a Software Engineer to build web services using JavaScript, React, Node.js, and MongoDB. You will collaborate with product teams and write automated tests.';
    const doc = {
      querySelectorAll(selector) {
        if (selector === '#job-description') {
          return [{ innerText: longText, hidden: false, style: {} }];
        }
        return [];
      },
      querySelector(selector) {
        if (selector === 'h1') {
          return { textContent: 'Software Engineer', hidden: false, style: {} };
        }
        return null;
      },
    };

    const res = extractJobDetailsFromDocument({
      doc,
      url: 'https://careers.example.org/jobs/99',
    });
    assert.equal(res.ok, true);
    assert.equal(res.jobTitle, 'Software Engineer');
    assert.equal(res.companyName, '');
    assert.equal(res.extractionSource, '#job-description');
    assert.match(res.jobDescription, /MongoDB/);
  });

  it('handles missing or malformed documents cleanly', () => {
    const res = extractJobDetailsFromDocument({ doc: null });
    assert.equal(res.ok, false);
  });
});

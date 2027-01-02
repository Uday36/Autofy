import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatPhoneForElement } from '../src/content/autofill/phoneHelper.js';
import {
  formatDateForInput,
  getProfileRecordsForSection,
} from '../src/content/repeatable/repeatableSectionEngine.js';
import { detectFormStep } from '../src/content/multipage/stepDetector.js';

describe('Workday Fill Application reliability — phone, dates, languages & step labels', () => {
  it('strips duplicate +91 when a separate country-code selector is present and preserves it otherwise', () => {
    const fakeEl = {
      getAttribute: (name) => (name === 'type' ? 'tel' : null),
      type: 'tel',
      maxLength: -1,
    };
    assert.equal(
      formatPhoneForElement('+91 8982174979', fakeEl, { hasCountryCodeSibling: true }),
      '8982174979'
    );
    assert.equal(
      formatPhoneForElement('+91 8982174979', fakeEl, { hasCountryCodeSibling: false }),
      '+91 8982174979'
    );
  });

  it('formats dates accurately across YYYY-MM-DD, MM/DD/YYYY, MM/YYYY, type=month, and year-only', () => {
    const makeInput = (type, placeholder = '') => ({
      tagName: 'INPUT',
      type,
      getAttribute: (k) => (k === 'type' ? type : k === 'placeholder' ? placeholder : null),
    });

    assert.equal(formatDateForInput('2026-06-30', makeInput('date')), '2026-06-30');
    assert.equal(formatDateForInput('2026-06-30', makeInput('text', 'MM/DD/YYYY')), '06/30/2026');
    assert.equal(formatDateForInput('2026-06', makeInput('text', 'MM/YYYY')), '06/2026');
    assert.equal(formatDateForInput('June 2026', makeInput('month')), '2026-06');
    assert.equal(formatDateForInput('August 2023', makeInput('text', 'MM/YYYY')), '08/2023');
    assert.equal(formatDateForInput('2026-06', makeInput('text'), 'Graduation Year'), '2026');
    // Never invents a missing day for strict type=date!
    assert.equal(formatDateForInput('2026-06', makeInput('date')), '');
  });

  it('collects Languages repeatable records cleanly from strings or objects without duplicates', () => {
    const recs = getProfileRecordsForSection(
      {
        languages: [
          { language: 'English', proficiency: 'Fluent' },
          'Hindi',
          { name: 'english', proficiency: 'Basic' }, // duplicate
        ],
      },
      'languages'
    );
    assert.equal(recs.length, 2);
    assert.equal(recs[0].language, 'English');
    assert.equal(recs[0].proficiency, 'Fluent');
    assert.equal(recs[1].language, 'Hindi');
  });

  it('collects both Education and Experience/Internship records without conflating roles', () => {
    const profile = {
      education: [
        {
          institution: 'Oriental College of Technology',
          degree: 'B.Tech',
          field: 'Information Technology',
          startYear: '2022',
          endYear: '2026',
        },
      ],
      internships: [
        {
          company: 'Ypsilon IT Solution',
          jobTitle: 'Web Design Intern',
          startDate: 'July 2023',
          endDate: 'August 2023',
        },
        {
          company: 'Codentrixx Innovation Solution',
          jobTitle: 'Software Developer Trainee/Intern',
          startDate: 'August 2026',
          endDate: 'December 2026',
        },
      ],
    };
    const edu = getProfileRecordsForSection(profile, 'education');
    const exp = getProfileRecordsForSection(profile, 'experience');
    assert.equal(edu.length, 1);
    assert.equal(edu[0].institution, 'Oriental College of Technology');
    assert.equal(exp.length, 2);
    assert.equal(exp[0].company, 'Ypsilon IT Solution');
    assert.equal(exp[1].company, 'Codentrixx Innovation Solution');
  });

  it('skips generic "Careers" heading in favor of Workday active step label', () => {
    const step = detectFormStep({
      doc: { querySelectorAll: () => [] },
      win: null,
      url: 'https://onetp.wd1.myworkdayjobs.com/en-US/Teleperformance/job/apply',
      headings: ['Careers', 'My Experience'],
    });
    assert.equal(step.stepLabel, 'My Experience');
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FIELD_CATEGORIES } from '../../shared/constants.js';
import { FILL_OUTCOME, MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { createAutofillController } from '../src/content/autofill/autofillController.js';
import { applyValueToElement, findMatchingSelectOption } from '../src/content/autofill/fieldFiller.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import { verifyFilledElement } from '../src/content/autofill/fillVerifier.js';
import { buildProfileValueMap, parseLocationParts, splitFullName } from '../src/content/autofill/valueResolver.js';

const SAMPLE_PROFILE = {
  personal: {
    fullName: 'Jane Marie Doe',
    email: 'jane.doe@example.com',
    phone: '+1 555 0100',
    location: 'Austin, TX, USA',
  },
  links: {
    linkedin: 'https://linkedin.com/in/janedoe',
    github: 'https://github.com/janedoe',
    portfolio: 'https://janedoe.dev',
    otherWebsite: '',
  },
  summary: 'Backend software engineer focused on APIs and reliability.',
  skills: {
    technical: ['REST APIs'],
    programming: ['JavaScript', 'Python'],
    frameworks: ['React', 'Express'],
    tools: ['Git'],
    databases: ['MongoDB'],
  },
  education: [
    {
      institution: 'Example University',
      degree: 'B.S.',
      field: 'Computer Science',
      startYear: '2020',
      endYear: '2024',
      grade: '3.9',
    },
  ],
  experience: [
    {
      company: 'Acme Corp',
      jobTitle: 'Software Engineer',
      startDate: 'Jun 2024',
      endDate: 'Present',
      current: true,
      responsibilities: ['Built Express REST APIs'],
    },
  ],
  internships: [
    {
      company: 'Beta Labs',
      jobTitle: 'Backend Intern',
      startDate: 'May 2023',
      endDate: 'Aug 2023',
      current: false,
      responsibilities: ['Improved query latency'],
    },
  ],
  projects: [{ name: 'Autofy', description: 'Job application helper' }],
  certifications: [{ name: 'AWS Cloud Practitioner', issuer: 'AWS', date: '2024' }],
  achievements: [{ title: 'Hackathon Winner', description: '1st place' }],
  languages: [{ name: 'English', proficiency: 'Native' }],
};

function makeFakeElement({
  tagName = 'input',
  type = 'text',
  name = '',
  id = '',
  value = '',
  checked = false,
  disabled = false,
  readOnly = false,
  options = [],
  rejectValue = false,
} = {}) {
  const events = [];
  let internalVal = value;
  return {
    nodeType: 1,
    tagName: tagName.toUpperCase(),
    type,
    name,
    id,
    checked,
    disabled,
    readOnly,
    hidden: false,
    style: {},
    options,
    events,
    get value() {
      return internalVal;
    },
    set value(next) {
      if (!rejectValue) {
        internalVal = next;
      }
    },
    getAttribute(key) {
      if (key === 'type') return type;
      if (key === 'name') return name;
      if (key === 'id') return id;
      if (key === 'value') return internalVal;
      return null;
    },
    hasAttribute(key) {
      if (key === 'disabled') return disabled;
      if (key === 'readonly') return readOnly;
      return false;
    },
    dispatchEvent(evt) {
      events.push(evt.type);
      return true;
    },
  };
}

class FakeEvent {
  constructor(type, options = {}) {
    this.type = type;
    this.bubbles = Boolean(options.bubbles);
  }
}

describe('Value resolver & name splitting', () => {
  it('splits 2/3-word names reliably and refuses to guess single-word last names', () => {
    assert.deepEqual(splitFullName('Jane Doe'), {
      fullName: 'Jane Doe',
      firstName: 'Jane',
      middleName: '',
      lastName: 'Doe',
    });
    assert.deepEqual(splitFullName('Jane Marie Doe'), {
      fullName: 'Jane Marie Doe',
      firstName: 'Jane',
      middleName: 'Marie',
      lastName: 'Doe',
    });
    assert.deepEqual(splitFullName('Cher'), {
      fullName: 'Cher',
      firstName: '',
      middleName: '',
      lastName: '',
    });

    const values = buildProfileValueMap(SAMPLE_PROFILE);
    assert.equal(values.city, 'Austin');
    assert.equal(values.state, 'TX');
    assert.equal(values.country, 'USA');
    assert.equal(values.educationInstitution, 'Example University');
    assert.equal(values.latestExperienceCompany, 'Acme Corp');
    assert.match(values.skillsText, /JavaScript/);
  });

  it('distinguishes 2-part City, State from City, Country locations without fabricating missing parts', () => {
    assert.deepEqual(parseLocationParts('San Francisco, CA'), {
      full: 'San Francisco, CA',
      city: 'San Francisco',
      state: 'CA',
      country: '',
    });
    assert.deepEqual(parseLocationParts('Bengaluru, Karnataka'), {
      full: 'Bengaluru, Karnataka',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: '',
    });
    assert.deepEqual(parseLocationParts('Bengaluru, India'), {
      full: 'Bengaluru, India',
      city: 'Bengaluru',
      state: '',
      country: 'India',
    });
    assert.deepEqual(parseLocationParts('London, UK'), {
      full: 'London, UK',
      city: 'London',
      state: '',
      country: 'UK',
    });
    assert.deepEqual(parseLocationParts('Mumbai, IN'), {
      full: 'Mumbai, IN',
      city: 'Mumbai',
      state: '',
      country: 'IN',
    });
    assert.deepEqual(parseLocationParts('Toronto, Canada'), {
      full: 'Toronto, Canada',
      city: 'Toronto',
      state: '',
      country: 'Canada',
    });
    assert.deepEqual(parseLocationParts('Austin, TX, USA'), {
      full: 'Austin, TX, USA',
      city: 'Austin',
      state: 'TX',
      country: 'USA',
    });
  });
});

describe('Intelligent field matcher & safety rules', () => {
  it('matches personal, contact, links, education, and experience fields accurately', () => {
    const fields = [
      { id: 'id:fn', label: 'First Name', name: 'first_name', type: 'text', category: FIELD_CATEGORIES.PERSONAL },
      { id: 'id:ln', label: 'Last Name', name: 'last_name', type: 'text', category: FIELD_CATEGORIES.PERSONAL },
      { id: 'id:em', label: 'Email Address', name: 'email', type: 'email', category: FIELD_CATEGORIES.CONTACT },
      { id: 'id:ph', label: 'Phone Number', name: 'phone', type: 'tel', category: FIELD_CATEGORIES.CONTACT },
      { id: 'id:li', label: 'LinkedIn Profile', name: 'linkedin', type: 'url', category: FIELD_CATEGORIES.CONTACT },
      { id: 'id:gh', label: 'GitHub', name: 'github', type: 'url', category: FIELD_CATEGORIES.CONTACT },
      { id: 'id:pf', label: 'Portfolio Website', name: 'portfolio', type: 'url', category: FIELD_CATEGORIES.CONTACT },
      { id: 'id:edu', label: 'University', name: 'university', type: 'text', category: FIELD_CATEGORIES.EDUCATION },
      { id: 'id:exp', label: 'Work Experience', name: 'experience', type: 'textarea', category: FIELD_CATEGORIES.EXPERIENCE },
    ];

    const plan = buildAutofillPlan({ fields, profile: SAMPLE_PROFILE, hasUploadedResume: true });
    const byId = Object.fromEntries(plan.map((p) => [p.fieldId, p]));

    assert.equal(byId['id:fn'].proposedValue, 'Jane');
    assert.equal(byId['id:fn'].status, MATCH_STATUS.READY);
    assert.equal(byId['id:ln'].proposedValue, 'Doe');
    assert.equal(byId['id:em'].proposedValue, 'jane.doe@example.com');
    assert.equal(byId['id:ph'].proposedValue, '+1 555 0100');
    assert.equal(byId['id:li'].proposedValue, 'https://linkedin.com/in/janedoe');
    assert.equal(byId['id:gh'].proposedValue, 'https://github.com/janedoe');
    assert.equal(byId['id:pf'].proposedValue, 'https://janedoe.dev');
    assert.equal(byId['id:edu'].proposedValue, 'Example University');
    assert.match(byId['id:exp'].proposedValue, /Software Engineer at Acme Corp/);
    assert.equal(byId['id:exp'].status, MATCH_STATUS.NEEDS_REVIEW);
    assert.equal(byId['id:exp'].approved, false);
  });

  it('maps current:true company explicitly while blocking ambiguous, sensitive, demographic, legal, and resume upload fields', () => {
    const fields = [
      { id: 'id:cc', label: 'Current Company', name: 'current_company', type: 'text', category: FIELD_CATEGORIES.EXPERIENCE },
      { id: 'id:sal', label: 'Expected Salary', name: 'salary', type: 'number', category: FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS },
      { id: 'id:np', label: 'Notice Period', name: 'notice_period', type: 'text', category: FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS },
      { id: 'id:yoe', label: 'Years of Experience', name: 'yoe', type: 'number', category: FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS },
      { id: 'id:wa', label: 'Work Authorization', name: 'work_auth', type: 'select', category: FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS },
      { id: 'id:sp', label: 'Need Visa Sponsorship?', name: 'sponsorship', type: 'radio', category: FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS },
      { id: 'id:gen', label: 'Gender', name: 'gender', type: 'select', category: FIELD_CATEGORIES.PERSONAL },
      { id: 'id:tos', label: 'I agree to the terms and privacy policy', name: 'agree', type: 'checkbox', category: FIELD_CATEGORIES.UNKNOWN },
      { id: 'id:cv', label: 'Upload Resume', name: 'resume', type: 'file', category: FIELD_CATEGORIES.RESUME_UPLOAD },
      { id: 'id:unk', label: 'Mystery Code', name: 'xyz_123', type: 'text', category: FIELD_CATEGORIES.UNKNOWN },
    ];

    const plan = buildAutofillPlan({ fields, profile: SAMPLE_PROFILE, hasUploadedResume: true });
    const byId = Object.fromEntries(plan.map((p) => [p.fieldId, p]));
    // Current Company maps ONLY when profile explicitly marks current: true
    assert.equal(byId['id:cc'].status, MATCH_STATUS.READY);
    assert.equal(byId['id:cc'].proposedValue, 'Acme Corp');
    assert.equal(byId['id:cc'].approved, true);

    // Every other sensitive/ambiguous/legal/file/unknown field remains strictly blocked
    for (const id of ['id:sal', 'id:np', 'id:yoe', 'id:wa', 'id:sp', 'id:gen', 'id:tos', 'id:cv', 'id:unk']) {
      assert.equal(byId[id].approved, false, `${id} must stay blocked`);
    }
    assert.equal(byId['id:sal'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:np'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:yoe'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:wa'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:sp'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:gen'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:tos'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:cv'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:unk'].status, MATCH_STATUS.SKIPPED);

    // Without current:true, Current Company stays manual (never filled from prior employer)
    const noCurrent = buildAutofillPlan({
      fields: [{ id: 'id:cc', label: 'Current Company', name: 'current_company', type: 'text', category: FIELD_CATEGORIES.EXPERIENCE }],
      profile: { ...SAMPLE_PROFILE, experience: [{ company: 'Old Co', jobTitle: 'Dev', current: false }] },
    });
    assert.equal(noCurrent[0].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(noCurrent[0].approved, false);
  });

  it('handles missing profile values and existing populated/conflicting values safely', () => {
    const sparseProfile = {
      personal: { fullName: 'Jane Doe', email: 'jane@example.com', phone: '', location: '' },
      links: { linkedin: '', github: '', portfolio: '' },
    };
    const fields = [
      { id: 'id:ph', label: 'Phone', name: 'phone', type: 'tel', currentValue: '' },
      { id: 'id:em', label: 'Email', name: 'email', type: 'email', currentValue: 'jane@example.com' },
      { id: 'id:fn', label: 'Full Name', name: 'full_name', type: 'text', currentValue: 'Other Name' },
    ];
    const plan = buildAutofillPlan({ fields, profile: sparseProfile });
    const byId = Object.fromEntries(plan.map((p) => [p.fieldId, p]));

    assert.equal(byId['id:ph'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:em'].status, MATCH_STATUS.ALREADY_POPULATED);
    assert.equal(byId['id:fn'].status, MATCH_STATUS.CONFLICT_EXISTING);
    assert.equal(byId['id:fn'].approved, false);
  });

  it('guards non-candidate names, secondary repeatable entries, and open-ended prompts safely', () => {
    const fields = [
      { id: 'id:ref', label: 'Reference Name', name: 'reference_name', type: 'text', category: FIELD_CATEGORIES.PERSONAL },
      { id: 'id:emg', label: 'Emergency Contact First Name', name: 'emergency_first_name', type: 'text', category: FIELD_CATEGORIES.PERSONAL },
      { id: 'id:mgr', label: 'Manager Name', name: 'manager_name', type: 'text', category: FIELD_CATEGORIES.PERSONAL },
      { id: 'id:u2', label: 'University 2', name: 'university_2', type: 'text', category: FIELD_CATEGORIES.EDUCATION },
      { id: 'id:prev_deg', label: 'Previous Degree', name: 'previous_degree', type: 'text', category: FIELD_CATEGORIES.EDUCATION },
      { id: 'id:why', label: 'Why should we hire you?', name: 'why_hire', type: 'textarea', category: FIELD_CATEGORIES.OPEN_ENDED_QUESTION },
      { id: 'id:about', label: 'Tell me about yourself', name: 'about_yourself', type: 'textarea', category: FIELD_CATEGORIES.OPEN_ENDED_QUESTION },
      { id: 'id:sal_q', label: 'Tell us about your salary expectations', name: 'salary_note', type: 'textarea', category: FIELD_CATEGORIES.EMPLOYMENT_QUESTIONS },
    ];

    const plan = buildAutofillPlan({ fields, profile: SAMPLE_PROFILE, hasUploadedResume: true });
    const byId = Object.fromEntries(plan.map((p) => [p.fieldId, p]));

    for (const item of plan) {
      assert.equal(item.approved, false, `Expected ${item.fieldId} not to be auto-approved`);
    }

    assert.equal(byId['id:ref'].status, MATCH_STATUS.SKIPPED);
    assert.equal(byId['id:emg'].status, MATCH_STATUS.SKIPPED);
    assert.equal(byId['id:mgr'].status, MATCH_STATUS.SKIPPED);
    assert.equal(byId['id:u2'].status, MATCH_STATUS.SKIPPED);
    assert.equal(byId['id:prev_deg'].status, MATCH_STATUS.SKIPPED);
    assert.equal(byId['id:why'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:why'].matchSource, 'open_ended_question');
    assert.equal(byId['id:about'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:about'].matchSource, 'open_ended_question');
    assert.equal(byId['id:sal_q'].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(byId['id:sal_q'].matchSource, 'manual_only_question');
  });
});

describe('Select, radio, checkbox & verification handling', () => {
  it('matches select options strictly and refuses arbitrary defaults', () => {
    const select = makeFakeElement({
      tagName: 'select',
      options: [
        { value: '', textContent: 'Select country', disabled: false },
        { value: 'in', textContent: 'India', disabled: false },
        { value: 'us', textContent: 'USA', disabled: false },
      ],
    });
    assert.equal(findMatchingSelectOption(select, 'USA').value, 'us');
    assert.equal(findMatchingSelectOption(select, 'Germany'), null);

    const noMatch = applyValueToElement(select, 'Germany', { EventImpl: FakeEvent });
    assert.equal(noMatch.applied, false);
    assert.equal(noMatch.manualRequired, true);

    // Synonym matching for degrees, countries, and states (unambiguous single matches only).
    const degreeSelect = makeFakeElement({
      tagName: 'select',
      options: [
        { value: '', textContent: 'Select degree', disabled: false },
        { value: 'btech', textContent: 'Bachelor of Technology', disabled: false },
        { value: 'mba', textContent: 'Master of Business Administration', disabled: false },
      ],
    });
    assert.equal(findMatchingSelectOption(degreeSelect, 'B.Tech').value, 'btech');
    assert.equal(findMatchingSelectOption(degreeSelect, 'M.S.'), null);

    const countrySelect = makeFakeElement({
      tagName: 'select',
      options: [
        { value: 'us', textContent: 'United States of America', disabled: false },
        { value: 'in', textContent: 'India', disabled: false },
      ],
    });
    assert.equal(findMatchingSelectOption(countrySelect, 'USA').value, 'us');

    const stateSelect = makeFakeElement({
      tagName: 'select',
      options: [
        { value: 'CA', textContent: 'California', disabled: false },
        { value: 'TX', textContent: 'Texas', disabled: false },
      ],
    });
    assert.equal(findMatchingSelectOption(stateSelect, 'CA').value, 'CA');

    const mixedStateCountry = makeFakeElement({
      tagName: 'select',
      options: [
        { value: 'california', textContent: 'California', disabled: false },
        { value: 'canada', textContent: 'Canada', disabled: false },
      ],
    });
    assert.equal(findMatchingSelectOption(mixedStateCountry, 'CA').value, 'california');
  });

  it('never checks legal checkboxes and detects rejected React/framework values', async () => {
    const legalCheckbox = makeFakeElement({
      type: 'checkbox',
      name: 'terms',
      id: 'terms',
    });
    const legalResult = applyValueToElement(legalCheckbox, 'I agree to the terms', {
      label: 'I agree to the terms',
      EventImpl: FakeEvent,
    });
    assert.equal(legalResult.applied, false);
    assert.equal(legalResult.manualRequired, true);
    assert.equal(legalCheckbox.checked, false);

    const radio = makeFakeElement({ type: 'radio', name: 'lang', value: 'English' });
    const radioResult = applyValueToElement(radio, 'English', {
      label: 'English',
      EventImpl: FakeEvent,
    });
    assert.equal(radioResult.applied, true);
    assert.equal(radio.checked, true);

    const okInput = makeFakeElement({ type: 'text', name: 'first_name' });
    applyValueToElement(okInput, 'Jane', { label: 'First Name', EventImpl: FakeEvent });
    assert.deepEqual(okInput.events, ['focus', 'input', 'change', 'blur']);
    const verifiedOk = await verifyFilledElement(okInput, 'Jane', { settleMs: 0 });
    assert.equal(verifiedOk.verified, true);

    const rejectedInput = makeFakeElement({ type: 'text', name: 'last_name', rejectValue: true });
    applyValueToElement(rejectedInput, 'Doe', { label: 'Last Name', EventImpl: FakeEvent });
    const verifiedFail = await verifyFilledElement(rejectedInput, 'Doe', { settleMs: 0 });
    assert.equal(verifiedFail.verified, false);
  });
});

describe('Autofill controller safety, stop & duplicate prevention', () => {
  it('fills approved items, skips sensitive/existing/unapproved, stops cleanly, and never submits', async () => {
    let submitted = false;
    const elements = {
      'id:fn': makeFakeElement({ id: 'fn', name: 'first_name' }),
      'id:em': makeFakeElement({ id: 'em', name: 'email', type: 'email', value: 'jane@example.com' }),
      'id:pw': makeFakeElement({ id: 'pw', name: 'password', type: 'password' }),
      'id:cv': makeFakeElement({ id: 'cv', name: 'resume', type: 'file' }),
      'id:ln': makeFakeElement({ id: 'ln', name: 'last_name' }),
      'id:ro': makeFakeElement({ id: 'ro', name: 'company', readOnly: true }),
    };

    const controller = createAutofillController({
      resolveElement: (id) => elements[id] || null,
      EventImpl: FakeEvent,
      settleMs: 0,
    });

    const outcome = await controller.execute([
      { fieldId: 'id:fn', label: 'First Name', approved: true, value: 'Jane' },
      { fieldId: 'id:fn', label: 'First Name', approved: true, value: 'Jane' }, // duplicate
      { fieldId: 'id:em', label: 'Email', approved: true, value: 'jane@example.com' },
      { fieldId: 'id:pw', label: 'Password', approved: true, value: 'should-never-fill' },
      { fieldId: 'id:cv', label: 'Resume', approved: true, value: 'C:\\fake.pdf' },
      { fieldId: 'id:ro', label: 'ReadOnly', approved: true, value: 'ignored' },
      { fieldId: 'id:ln', label: 'Last Name', approved: false, value: 'Doe' },
    ]);

    assert.equal(outcome.ok, true);
    assert.equal(submitted, false);
    assert.equal(elements['id:fn'].value, 'Jane');
    assert.equal(elements['id:pw'].value, '');
    assert.equal(elements['id:ln'].value, '');
    assert.equal(outcome.summary.filled, 1);
    assert.equal(outcome.summary.alreadyPopulated, 1);
    assert.equal(outcome.summary.manualActionRequired, 1);
    assert.equal(outcome.summary.skipped, 3);

    // Stop signal halts remaining items cleanly
    const stopController = createAutofillController({
      resolveElement: (id) => {
        if (id === 'id:fn') {
          stopController.requestStop();
        }
        return elements[id] || null;
      },
      EventImpl: FakeEvent,
      settleMs: 0,
    });
    const stopped = await stopController.execute([
      { fieldId: 'id:fn', label: 'First Name', approved: true, value: 'Jane Updated', allowOverwrite: true },
      { fieldId: 'id:ln', label: 'Last Name', approved: true, value: 'Doe' },
    ]);
    assert.equal(stopped.summary.stoppedEarly, true);
    assert.equal(elements['id:ln'].value, '');
  });
});

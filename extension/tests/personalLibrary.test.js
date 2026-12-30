import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import {
  formatDateForField,
  formatPhoneVariant,
  matchOptionForLibraryAnswer,
  matchVerifiedSkillsForCheckboxGroup,
  resolveFieldFromPersonalLibrary,
} from '../src/content/autofill/personalLibraryResolver.js';

const SNAPSHOT = {
  questions: [
    { id: 'q_phone', questionText: 'What is your phone number?', category: 'personal', active: true },
    { id: 'q_dob', questionText: 'Date of birth?', category: 'personal', active: true },
    { id: 'q_grad_date', questionText: 'Graduation date?', category: 'education', active: true },
    { id: 'q_deg', questionText: 'Highest qualification?', category: 'education', active: true },
    { id: 'q_spec', questionText: 'Specialization?', category: 'education', active: true },
    { id: 'q_about', questionText: 'Tell me about yourself.', category: 'summary', active: true },
  ],
  answers: [
    { id: 'a_ph1', key: 'phone_canonical', answerText: '+91 8982174979', category: 'personal', answerType: 'phone', priority: 10, approved: true, active: true },
    { id: 'a_ph2', key: 'phone_national', answerText: '8982174979', category: 'personal', answerType: 'phone', priority: 9, approved: true, active: true },
    { id: 'a_dob', key: 'dob_full', answerText: '20 July 2004', category: 'personal', answerType: 'date', priority: 10, approved: true, active: true },
    { id: 'a_grad', key: 'grad_date_full', answerText: '30 June 2026', category: 'education', answerType: 'date', priority: 10, approved: true, active: true },
    { id: 'a_deg', key: 'degree_full', answerText: 'Bachelor of Technology', category: 'education', answerType: 'education', context: 'degree_full', priority: 10, approved: true, active: true },
    { id: 'a_spec', key: 'specialization', answerText: 'Information Technology', category: 'education', answerType: 'education', context: 'specialization_only', priority: 10, approved: true, active: true },
    { id: 'a_port', key: 'portfolio_url', answerText: 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/', category: 'links', answerType: 'url', context: 'personal_portfolio', priority: 10, approved: true, active: true },
    { id: 'a_settle', key: 'project_settleup_url', answerText: 'https://settle-up-opal-psi.vercel.app/', category: 'links', answerType: 'url', context: 'settleup_url', priority: 10, approved: true, active: true },
    { id: 'a_reffto', key: 'project_reffto_url', answerText: 'https://reffto.in/', category: 'links', answerType: 'url', context: 'reffto_url', priority: 10, approved: true, active: true },
    { id: 'a_iraya', key: 'project_iraya_url', answerText: 'https://frontend-coral-ten-15.vercel.app/', category: 'links', answerType: 'url', context: 'iraya_url', priority: 10, approved: true, active: true },
    { id: 'a_skills', key: 'skills_fullstack', answerText: 'Java, React.js, Node.js, MongoDB, JavaScript', category: 'skills', answerType: 'skills', priority: 10, approved: true, active: true },
    { id: 'a_short', key: 'about_short', answerText: 'I am a 2026 B.Tech IT graduate building React and Node.js apps.', category: 'summary', answerType: 'short', priority: 8, approved: true, active: true },
    { id: 'a_detailed', key: 'about_detailed', answerText: 'I am a 2026 B.Tech graduate in Information Technology from Oriental College of Technology, Bhopal. I have built SettleUp, IRAYA, Reffto, and Vexaro.', category: 'summary', answerType: 'detailed', priority: 10, approved: true, active: true },
    { id: 'a_pending', key: 'codentrixx_pending_review', answerText: 'Unapproved claim', category: 'employment', answerType: 'text', priority: 1, approved: false, active: true },
  ],
  links: [
    { questionId: 'q_phone', answerId: 'a_ph1', priority: 10 },
    { questionId: 'q_phone', answerId: 'a_ph2', priority: 9 },
    { questionId: 'q_dob', answerId: 'a_dob', priority: 10 },
    { questionId: 'q_grad_date', answerId: 'a_grad', priority: 10 },
    { questionId: 'q_deg', answerId: 'a_deg', priority: 10 },
    { questionId: 'q_spec', answerId: 'a_spec', priority: 10 },
    { questionId: 'q_about', answerId: 'a_short', priority: 8 },
    { questionId: 'q_about', answerId: 'a_detailed', priority: 10 },
  ],
};

describe('Shared Personal Answer Library Resolver — Formatting, URLs & Option Matching', () => {
  it('routes confirmed Portfolio, SettleUp, Reffto, and IRAYA URLs accurately without inventing Vexaro', () => {
    const port = resolveFieldFromPersonalLibrary({
      field: { label: 'Portfolio URL', type: 'url' },
      librarySnapshot: SNAPSHOT,
    });
    assert.equal(port?.value, 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/');

    const su = resolveFieldFromPersonalLibrary({
      field: { label: 'SettleUp demo link', type: 'url' },
      librarySnapshot: SNAPSHOT,
    });
    assert.equal(su?.value, 'https://settle-up-opal-psi.vercel.app/');

    const rf = resolveFieldFromPersonalLibrary({
      field: { label: 'Reffto project URL', type: 'url' },
      librarySnapshot: SNAPSHOT,
    });
    assert.equal(rf?.value, 'https://reffto.in/');

    const ir = resolveFieldFromPersonalLibrary({
      field: { label: 'IRAYA project link', type: 'url' },
      librarySnapshot: SNAPSHOT,
    });
    assert.equal(ir?.value, 'https://frontend-coral-ten-15.vercel.app/');

    // General project link selects project matching JD context
    const ctxHit = resolveFieldFromPersonalLibrary({
      field: { label: 'Project URL', type: 'url' },
      librarySnapshot: SNAPSHOT,
      jobContext: { jobTitle: 'Full Stack Developer', jobDescription: 'Building an e-commerce platform' },
    });
    assert.equal(ctxHit?.value, 'https://frontend-coral-ten-15.vercel.app/');
  });

  it('formats phone numbers without doubling +91 and formats dates per field constraints', () => {
    const variants = [
      { answerText: '+91 8982174979' },
      { answerText: '8982174979' },
      { answerText: '+918982174979' },
    ];
    assert.equal(formatPhoneVariant(variants, { type: 'tel', hasCountryCodeSibling: true }), '8982174979');
    assert.equal(formatPhoneVariant(variants, { type: 'tel', maxLength: 10 }), '8982174979');
    assert.equal(formatPhoneVariant(variants, { type: 'tel' }), '+91 8982174979');

    assert.equal(formatDateForField('20 July 2004', { type: 'date' }), '2004-07-20');
    assert.equal(formatDateForField('20 July 2004', { label: 'DOB', placeholder: 'DD/MM/YYYY' }), '20/07/2004');
    assert.equal(formatDateForField('20 July 2004', { label: 'DOB', placeholder: 'MM/DD/YYYY' }), '07/20/2004');
    assert.equal(formatDateForField('30 June 2026', { label: 'Graduation year' }), '2026');
    assert.equal(formatDateForField('30 June 2026', { label: 'Graduation month' }), 'June');
    assert.equal(formatDateForField('30 June 2026', { type: 'date', label: 'Graduation date' }), '2026-06-30');
  });

  it('keeps degree separate from specialization, matches dropdown options, and ticks only verified checkbox skills', () => {
    assert.equal(
      matchOptionForLibraryAnswer('Bachelor of Technology', {
        type: 'select',
        options: ['High School', 'Diploma', "Bachelor's Degree", "Master's Degree"],
      }),
      "Bachelor's Degree"
    );

    const spec = resolveFieldFromPersonalLibrary({
      field: { label: 'Specialization', type: 'text' },
      librarySnapshot: SNAPSHOT,
    });
    assert.equal(spec?.value, 'Information Technology');

    const deg = resolveFieldFromPersonalLibrary({
      field: {
        label: 'Highest qualification?',
        type: 'select',
        options: ['High School', 'Diploma', "Bachelor's Degree", 'PhD'],
      },
      librarySnapshot: SNAPSHOT,
    });
    assert.equal(deg?.value, "Bachelor's Degree");

    const skillsPicked = matchVerifiedSkillsForCheckboxGroup(
      [{ answerText: 'Java, React.js, Node.js, MongoDB' }],
      { type: 'checkbox-group', options: ['Java', 'React', 'Python', 'Node.js', 'Rust', 'MongoDB'] }
    );
    assert.equal(skillsPicked, 'Java, React, Node.js, MongoDB');
  });

  it('picks short vs detailed summary variants and falls back cleanly when library is null', () => {
    const shortPick = resolveFieldFromPersonalLibrary({
      field: { label: 'Tell me about yourself.', type: 'text', maxLength: 180 },
      librarySnapshot: SNAPSHOT,
    });
    assert.match(shortPick?.value || '', /2026 B\.Tech IT graduate/);

    const detailedPick = resolveFieldFromPersonalLibrary({
      field: { label: 'Tell me about yourself.', type: 'textarea' },
      librarySnapshot: SNAPSHOT,
    });
    assert.match(detailedPick?.value || '', /SettleUp, IRAYA, Reffto, and Vexaro/);

    // buildAutofillPlan uses Personal Answer Library when provided and falls back cleanly when null
    const withLib = buildAutofillPlan({
      fields: [{ id: 'id:port', name: 'portfolio', type: 'url', label: 'Portfolio URL', category: 'personal', currentValue: '' }],
      profile: {},
      personalLibrary: SNAPSHOT,
    });
    assert.equal(withLib[0].status, MATCH_STATUS.READY);
    assert.equal(withLib[0].matchSource, 'personal_library');
    assert.equal(withLib[0].proposedValue, 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/');

    const withoutLib = buildAutofillPlan({
      fields: [{ id: 'id:email', name: 'email', type: 'email', label: 'Email', category: 'contact', currentValue: '' }],
      profile: { personal: { email: 'fallback@example.com' } },
      personalLibrary: null,
    });
    assert.equal(withoutLib[0].status, MATCH_STATUS.READY);
    assert.equal(withoutLib[0].proposedValue, 'fallback@example.com');
  });
});

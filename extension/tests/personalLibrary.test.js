import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { buildAutofillPlan, prioritizeSkillsForJobDescription } from '../src/content/autofill/fieldMatcher.js';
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

describe('Personal Answer Library Resolver — Regression Fixes (Audit Findings)', () => {
  const EXTENDED_SNAPSHOT = {
    questions: [
      { id: 'q_name', questionText: 'What is your full name?', category: 'personal', active: true },
      { id: 'q_email', questionText: 'What is your email?', category: 'personal', active: true },
      { id: 'q_phone', questionText: 'What is your phone number?', category: 'personal', active: true },
      { id: 'q_phone_short', questionText: 'Phone number?', category: 'personal', active: true },
      { id: 'q_based', questionText: 'Where are you based?', category: 'personal', active: true },
      { id: 'q_city_state', questionText: 'City and state?', category: 'personal', active: true },
      { id: 'q_cur_addr', questionText: 'Current address?', category: 'personal', active: true },
      { id: 'q_full_addr', questionText: 'Full address?', category: 'personal', active: true },
      { id: 'q_grad_date', questionText: 'What is your graduation date?', category: 'education', active: true },
      { id: 'q_grad_month', questionText: 'Graduation month?', category: 'education', active: true },
      { id: 'q_grad_year', questionText: 'Graduation year?', category: 'education', active: true },
      { id: 'q_deg', questionText: 'What is your degree?', category: 'education', active: true },
      { id: 'q_emp', questionText: 'Current employment status?', category: 'employment', active: true },
      { id: 'q_multi', questionText: 'Describe your stack?', category: 'skills', active: true },
    ],
    answers: [
      { id: 'a_name', key: 'full_name', answerText: 'Uday Sahu', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
      { id: 'a_email', key: 'email', answerText: 'usahu4996@gmail.com', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
      { id: 'a_ph_note', key: 'phone_note', answerText: 'Available between 10am and 6pm', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
      { id: 'a_ph_intl', key: 'phone_canonical', answerText: '+91 8982174979', category: 'personal', answerType: 'phone', priority: 9, approved: true, active: true },
      { id: 'a_ph_nat', key: 'phone_national', answerText: '8982174979', category: 'personal', answerType: 'phone', priority: 8, approved: true, active: true },
      { id: 'a_loc_full', key: 'location_full', answerText: '123 Sample Street, MP Nagar, Bhopal, Madhya Pradesh 462011', category: 'personal', answerType: 'text', context: 'full_address', priority: 10, approved: true, active: true },
      { id: 'a_loc_cs', key: 'location_city_state', answerText: 'Bhopal, Madhya Pradesh', category: 'personal', answerType: 'text', context: 'city_state', priority: 9, approved: true, active: true },
      { id: 'a_grad_full', key: 'grad_date_full', answerText: '30 June 2026', category: 'education', answerType: 'date', priority: 10, approved: true, active: true },
      { id: 'a_grad_month', key: 'grad_month', answerText: 'June', category: 'education', answerType: 'date', priority: 10, approved: true, active: true },
      { id: 'a_grad_year', key: 'grad_year', answerText: '2026', category: 'education', answerType: 'date', priority: 10, approved: true, active: true },
      { id: 'a_deg_full', key: 'degree_full', answerText: 'Bachelor of Technology', category: 'education', answerType: 'education', context: 'degree_full', priority: 10, approved: true, active: true },
      { id: 'a_deg_short', key: 'degree_short', answerText: 'B.Tech', category: 'education', answerType: 'education', context: 'degree_short', priority: 9, approved: true, active: true },
      { id: 'a_emp_pending', key: 'codentrixx_pending_review', answerText: 'Working at Codentrixx', category: 'employment', answerType: 'text', priority: 10, approved: false, active: false },
      { id: 'a_stack_low', key: 'stack_low', answerText: 'Low priority text', category: 'skills', answerType: 'short', priority: 2, approved: true, active: true },
      { id: 'a_stack_high', key: 'stack_high', answerText: 'React, Node.js, MongoDB', category: 'skills', answerType: 'short', priority: 9, approved: true, active: true },
    ],
    links: [
      { questionId: 'q_name', answerId: 'a_name', priority: 10 },
      { questionId: 'q_email', answerId: 'a_email', priority: 10 },
      // Deliberately put non-phone high-priority answer FIRST to test sorting before firstAns!
      { questionId: 'q_phone', answerId: 'a_ph_note', priority: 10 },
      { questionId: 'q_phone', answerId: 'a_ph_intl', priority: 9 },
      { questionId: 'q_phone', answerId: 'a_ph_nat', priority: 8 },
      { questionId: 'q_phone_short', answerId: 'a_ph_intl', priority: 10 },
      { questionId: 'q_phone_short', answerId: 'a_ph_nat', priority: 9 },
      { questionId: 'q_based', answerId: 'a_loc_full', priority: 10 },
      { questionId: 'q_based', answerId: 'a_loc_cs', priority: 9 },
      { questionId: 'q_city_state', answerId: 'a_loc_full', priority: 10 },
      { questionId: 'q_city_state', answerId: 'a_loc_cs', priority: 9 },
      { questionId: 'q_cur_addr', answerId: 'a_loc_full', priority: 10 },
      { questionId: 'q_cur_addr', answerId: 'a_loc_cs', priority: 9 },
      { questionId: 'q_full_addr', answerId: 'a_loc_full', priority: 10 },
      { questionId: 'q_full_addr', answerId: 'a_loc_cs', priority: 9 },
      { questionId: 'q_grad_date', answerId: 'a_grad_full', priority: 10 },
      { questionId: 'q_grad_month', answerId: 'a_grad_month', priority: 10 },
      { questionId: 'q_grad_year', answerId: 'a_grad_year', priority: 10 },
      { questionId: 'q_deg', answerId: 'a_deg_full', priority: 10 },
      { questionId: 'q_deg', answerId: 'a_deg_short', priority: 9 },
      { questionId: 'q_emp', answerId: 'a_emp_pending', priority: 10 },
      // Deliberately list low-priority link FIRST to assert sorting occurs before selection
      { questionId: 'q_multi', answerId: 'a_stack_low', priority: 2 },
      { questionId: 'q_multi', answerId: 'a_stack_high', priority: 9 },
    ],
  };

  it('matches short labels to longer saved questions and rejects unrelated lookalikes', () => {
    const pos = [
      { id: 'f1', label: 'Phone number', type: 'tel', name: 'phone', category: 'contact', currentValue: '' },
      { id: 'f2', label: 'Full Name', type: 'text', name: 'name', category: 'personal', currentValue: '' },
      { id: 'f3', label: 'Email', type: 'email', name: 'email', category: 'contact', currentValue: '' },
      { id: 'f4', label: 'Graduation date', type: 'date', name: 'grad_date', category: 'education', currentValue: '' },
    ];
    const plan = buildAutofillPlan({ fields: pos, profile: {}, personalLibrary: EXTENDED_SNAPSHOT });
    assert.equal(plan[0].matchSource, 'personal_library');
    assert.equal(plan[0].proposedValue, '+91 8982174979');
    assert.equal(plan[1].matchSource, 'personal_library');
    assert.equal(plan[1].proposedValue, 'Uday Sahu');
    assert.equal(plan[2].matchSource, 'personal_library');
    assert.equal(plan[2].proposedValue, 'usahu4996@gmail.com');
    assert.equal(plan[3].matchSource, 'personal_library');
    assert.equal(plan[3].proposedValue, '2026-06-30');

    // Negative cases: MUST NOT falsely match primary candidate answers
    const negLabels = [
      'Company phone number',
      'Emergency phone number',
      'Manager name',
      'Start date',
      'Expected salary',
      'Favorite book',
    ];
    for (const label of negLabels) {
      const hit = resolveFieldFromPersonalLibrary({
        field: { label, type: 'text' },
        librarySnapshot: EXTENDED_SNAPSHOT,
      });
      assert.equal(hit, null, `Expected "${label}" NOT to match any saved library question`);
    }
  });

  it('sorts candidate answers by role/type/priority BEFORE choosing firstAns', () => {
    const stack = resolveFieldFromPersonalLibrary({
      field: { label: 'Describe your stack?', type: 'text' },
      librarySnapshot: EXTENDED_SNAPSHOT,
    });
    assert.equal(stack?.value, 'React, Node.js, MongoDB');

    const phone = resolveFieldFromPersonalLibrary({
      field: { label: 'What is your phone number?', type: 'tel' },
      librarySnapshot: EXTENDED_SNAPSHOT,
    });
    assert.equal(phone?.value, '+91 8982174979');
  });

  it('matches date/month/year/degree dropdown options including Jun <-> June and B.Tech <-> Bachelor of Technology', () => {
    assert.equal(
      matchOptionForLibraryAnswer('June', { type: 'select', options: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'] }),
      'Jun'
    );
    assert.equal(
      matchOptionForLibraryAnswer('Jun', { type: 'select', options: ['May', 'June', 'July'] }),
      'June'
    );
    assert.equal(
      matchOptionForLibraryAnswer('B.Tech', { type: 'select', options: ['Bachelor of Technology', 'Master of Technology'] }),
      'Bachelor of Technology'
    );
    assert.equal(
      matchOptionForLibraryAnswer('Bachelor of Technology', { type: 'select', options: ['BCA', 'B.Tech', 'M.Tech'] }),
      'B.Tech'
    );

    const monthPlan = buildAutofillPlan({
      fields: [{
        id: 'id:gm', label: 'Graduation month', type: 'select', name: 'grad_month', category: 'education', currentValue: '',
        options: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
      }],
      profile: {},
      personalLibrary: EXTENDED_SNAPSHOT,
    });
    assert.equal(monthPlan[0].proposedValue, 'Jun');
    assert.equal(monthPlan[0].matchSource, 'personal_library');

    const yearPlan = buildAutofillPlan({
      fields: [{
        id: 'id:gy', label: 'Graduation year', type: 'select', name: 'grad_year', category: 'education', currentValue: '',
        options: ['2024', '2025', '2026', '2027'],
      }],
      profile: {},
      personalLibrary: EXTENDED_SNAPSHOT,
    });
    assert.equal(yearPlan[0].proposedValue, '2026');

    // Unavailable date dropdown option MUST return null (never bypass matchOptionForLibraryAnswer)
    const missingOpt = resolveFieldFromPersonalLibrary({
      field: { label: 'Graduation month', type: 'select', options: ['January', 'February', 'March'] },
      librarySnapshot: EXTENDED_SNAPSHOT,
    });
    assert.equal(missingOpt, null);

    const degPlan = buildAutofillPlan({
      fields: [{
        id: 'id:deg', label: 'What is your degree?', type: 'select', name: 'degree', category: 'education', currentValue: '',
        options: ['BCA', 'B.Tech', 'M.Tech'],
      }],
      profile: {},
      personalLibrary: EXTENDED_SNAPSHOT,
    });
    assert.equal(degPlan[0].proposedValue, 'B.Tech');
  });

  it('enforces maxLength=10 for phone in BOTH Personal Answer Library and Resume Profile fallback', () => {
    const libPlan = buildAutofillPlan({
      fields: [
        { id: 'id:p10', label: 'Phone number', type: 'tel', name: 'phone', maxLength: 10, category: 'contact', currentValue: '' },
        { id: 'id:pcc', label: 'Phone number', type: 'tel', name: 'phone2', hasCountryCodeSibling: true, category: 'contact', currentValue: '' },
        { id: 'id:pfull', label: 'Phone number', type: 'tel', name: 'phone3', category: 'contact', currentValue: '' },
      ],
      profile: {},
      personalLibrary: EXTENDED_SNAPSHOT,
    });
    assert.equal(libPlan[0].proposedValue, '8982174979');
    assert.equal(libPlan[1].proposedValue, '8982174979');
    assert.equal(libPlan[2].proposedValue, '+91 8982174979');

    // Profile fallback when personalLibrary is null MUST still respect maxLength=10
    const profPlan = buildAutofillPlan({
      fields: [
        { id: 'id:pf10', label: 'Phone number', type: 'tel', name: 'phone', maxLength: 10, category: 'contact', currentValue: '' },
        { id: 'id:pf5', label: 'Phone number', type: 'tel', name: 'phone_tiny', maxLength: 5, category: 'contact', currentValue: '' },
        { id: 'id:pffull', label: 'Phone number', type: 'tel', name: 'phone_full', category: 'contact', currentValue: '' },
      ],
      profile: { personal: { phone: '+91 8982174979' } },
      personalLibrary: null,
    });
    assert.equal(profPlan[0].status, MATCH_STATUS.READY);
    assert.equal(profPlan[0].proposedValue, '8982174979');
    assert.equal(profPlan[1].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(profPlan[1].proposedValue, '');
    assert.equal(profPlan[2].proposedValue, '+91 8982174979');
  });

  it('selects location_city_state for based/city-state prompts and location_full only for explicit address prompts', () => {
    const plan = buildAutofillPlan({
      fields: [
        { id: 'id:b1', label: 'Where are you based?', type: 'text', name: 'based', category: 'personal', currentValue: '' },
        { id: 'id:b2', label: 'City and state?', type: 'text', name: 'city_state', category: 'personal', currentValue: '' },
        { id: 'id:a1', label: 'Current address?', type: 'text', name: 'current_address', category: 'personal', currentValue: '' },
        { id: 'id:a2', label: 'Full address?', type: 'text', name: 'full_address', category: 'personal', currentValue: '' },
      ],
      profile: {},
      personalLibrary: EXTENDED_SNAPSHOT,
    });
    assert.equal(plan[0].proposedValue, 'Bhopal, Madhya Pradesh');
    assert.equal(plan[1].proposedValue, 'Bhopal, Madhya Pradesh');
    assert.equal(plan[2].proposedValue, '123 Sample Street, MP Nagar, Bhopal, Madhya Pradesh 462011');
    assert.equal(plan[3].proposedValue, '123 Sample Street, MP Nagar, Bhopal, Madhya Pradesh 462011');
  });

  it('excludes unapproved/inactive answers, blocks DOB/Gender manual-only policy, and passes explicit userId in background loaders', async () => {
    const empPlan = buildAutofillPlan({
      fields: [
        { id: 'id:emp', label: 'Current employment status?', type: 'text', name: 'emp_status', category: 'personal', currentValue: '' },
        { id: 'id:dob', label: 'Date of birth', type: 'date', name: 'dob', category: 'personal', currentValue: '' },
        { id: 'id:gen', label: 'Gender', type: 'text', name: 'gender', category: 'personal', currentValue: '' },
      ],
      profile: {},
      personalLibrary: EXTENDED_SNAPSHOT,
    });
    assert.equal(empPlan[0].proposedValue, '');
    assert.equal(empPlan[1].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(empPlan[2].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);

    // Verify fillSessionManager passes explicit { userId } to loadPersonalLibrarySafe
    const { runBackgroundFillCycle } = await import('../src/services/fillSessionManager.js');
    const seenUserIds = [];
    const memoryStorage = new Map();
    const mockChrome = {
      storage: {
        local: {
          get: async (keys) => {
            const out = {};
            const list = Array.isArray(keys) ? keys : [keys];
            for (const k of list) {
              if (memoryStorage.has(k)) out[k] = memoryStorage.get(k);
            }
            return out;
          },
          set: async (obj) => {
            for (const [k, v] of Object.entries(obj)) memoryStorage.set(k, v);
          },
          remove: async (k) => { memoryStorage.delete(k); },
        },
      },
    };
    await runBackgroundFillCycle(
      { tabId: 42, userId: 'user_alice', url: 'https://jobs.example.com/apply' },
      {
        chromeApi: mockChrome,
        prepareFormScanOnTab: async () => ({
          ok: true,
          result: {
            ok: true,
            url: 'https://jobs.example.com/apply',
            fields: [{ id: 'id:name', label: 'Full Name', type: 'text', name: 'name', category: 'personal', currentValue: '' }],
            stepInfo: { stepFingerprint: 'fp1' },
          },
        }),
        executeAutofillOnTab: async () => ({ ok: true, summary: { filled: 1, failed: 0, skipped: 0 } }),
        executeRepeatableSectionsOnTab: async () => ({ ok: true, filled: 0 }),
        fetchProfile: async () => ({ ok: true, data: { profile: {} } }),
        fetchCurrentResume: async () => ({ ok: true, data: { resume: null } }),
        fetchAnswerMemories: async () => ({ ok: true, data: { items: [] } }),
        getLocalSavedAnswers: async () => [],
        loadPersonalLibrarySafe: async (opts) => {
          seenUserIds.push(opts?.userId);
          return EXTENDED_SNAPSHOT;
        },
      }
    );
    assert.deepEqual(seenUserIds, ['user_alice']);
  });

  it('matches Male<->Man, Yes<->Yes I agree, No<->No thanks, skips disabled options, and restricts Gender to approved library answers only', () => {
    // Exact/safe synonym matches
    assert.equal(matchOptionForLibraryAnswer('Male', { type: 'select', options: ['Woman', 'Man'] }), 'Man');
    assert.equal(matchOptionForLibraryAnswer('Female', { type: 'select', options: ['Man', 'Woman'] }), 'Woman');
    assert.equal(matchOptionForLibraryAnswer('Yes', { type: 'radio-group', options: ['Yesterday', 'Yes, I agree', 'No'] }), 'Yes, I agree');
    assert.equal(matchOptionForLibraryAnswer('No', { type: 'radio-group', options: ['None', 'Not sure', 'No, thanks'] }), 'No, thanks');
    // Disabled options MUST be skipped
    assert.equal(
      matchOptionForLibraryAnswer('Bhopal', {
        type: 'select',
        options: [{ label: 'Bhopal', value: 'Bhopal', disabled: true }, { label: 'Delhi', value: 'Delhi' }],
      }),
      ''
    );

    const genderSnap = {
      questions: [
        { id: 'q_g', questionText: 'Gender?', category: 'personal', active: true },
        { id: 'q_d', questionText: 'Date of birth?', category: 'personal', active: true },
        { id: 'q_t', questionText: 'I agree to the Terms and Conditions', category: 'legal', active: true },
      ],
      answers: [
        { id: 'a_g', key: 'gender_male', answerText: 'Male', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
        { id: 'a_d', key: 'dob', answerText: '20 July 2004', category: 'personal', answerType: 'date', priority: 10, approved: true, active: true },
        { id: 'a_t', key: 'terms', answerText: 'Yes', category: 'legal', answerType: 'text', priority: 10, approved: true, active: true },
      ],
      links: [
        { questionId: 'q_g', answerId: 'a_g', priority: 10 },
        { questionId: 'q_d', answerId: 'a_d', priority: 10 },
        { questionId: 'q_t', answerId: 'a_t', priority: 10 },
      ],
    };

    const plan = buildAutofillPlan({
      fields: [
        { id: 'id:g', label: 'Gender', type: 'select', name: 'gender', options: ['Woman', 'Man'], category: 'personal', currentValue: '' },
        { id: 'id:d', label: 'Date of birth', type: 'date', name: 'dob', category: 'personal', currentValue: '' },
        { id: 'id:t', label: 'I agree to the Terms and Conditions', type: 'checkbox', name: 'terms', category: 'personal', currentValue: '' },
      ],
      profile: { personal: { gender: 'Female' } },
      personalLibrary: genderSnap,
    });
    assert.equal(plan[0].status, MATCH_STATUS.READY);
    assert.equal(plan[0].matchSource, 'personal_library');
    assert.equal(plan[0].proposedValue, 'Man');
    // DOB now fills ONLY when an approved, active Personal Answer Library answer exists
    assert.equal(plan[1].status, MATCH_STATUS.READY);
    assert.equal(plan[1].matchSource, 'personal_library');
    assert.equal(plan[1].proposedValue, '2004-07-20');
    assert.equal(plan[2].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);

    // Without approved library answer, Gender AND DOB MUST stay manual-only
    const noLibPlan = buildAutofillPlan({
      fields: [
        { id: 'id:g', label: 'Gender', type: 'select', name: 'gender', options: ['Woman', 'Man'], category: 'personal', currentValue: '' },
        { id: 'id:d', label: 'Date of birth', type: 'date', name: 'dob', category: 'personal', currentValue: '' },
      ],
      profile: { personal: { gender: 'Male', dob: '2004-07-20' } },
      personalLibrary: null,
    });
    assert.equal(noLibPlan[0].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(noLibPlan[1].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
  });

  it('fills approved library answers for salary, notice period, relocation, and work auth while hard-blocking regulated demographics and gov IDs', () => {
    const prefSnap = {
      questions: [
        { id: 'q_sal', questionText: 'Expected salary?', category: 'employment', active: true },
        { id: 'q_np', questionText: 'Notice period?', category: 'employment', active: true },
        { id: 'q_rel', questionText: 'Are you willing to relocate?', category: 'employment', active: true },
        { id: 'q_wa', questionText: 'Work authorization?', category: 'employment', active: true },
        { id: 'q_ssn', questionText: 'SSN?', category: 'personal', active: true },
        { id: 'q_race', questionText: 'Race?', category: 'demographic', active: true },
        { id: 'q_dis', questionText: 'Disability status?', category: 'demographic', active: true },
      ],
      answers: [
        { id: 'a_sal', key: 'sal', answerText: '8 LPA', category: 'employment', answerType: 'text', priority: 10, approved: true, active: true },
        { id: 'a_np', key: 'np', answerText: 'Immediate', category: 'employment', answerType: 'text', priority: 10, approved: true, active: true },
        { id: 'a_rel', key: 'rel', answerText: 'Yes', category: 'employment', answerType: 'text', priority: 10, approved: true, active: true },
        { id: 'a_wa', key: 'wa', answerText: 'Authorized to work in India', category: 'employment', answerType: 'text', priority: 10, approved: true, active: true },
        { id: 'a_ssn', key: 'ssn', answerText: '123-45-6789', category: 'personal', answerType: 'text', priority: 10, approved: true, active: true },
        { id: 'a_race', key: 'race', answerText: 'Asian', category: 'demographic', answerType: 'text', priority: 10, approved: true, active: true },
        { id: 'a_dis', key: 'dis', answerText: 'No', category: 'demographic', answerType: 'text', priority: 10, approved: true, active: true },
      ],
      links: [
        { questionId: 'q_sal', answerId: 'a_sal', priority: 10 },
        { questionId: 'q_np', answerId: 'a_np', priority: 10 },
        { questionId: 'q_rel', answerId: 'a_rel', priority: 10 },
        { questionId: 'q_wa', answerId: 'a_wa', priority: 10 },
        { questionId: 'q_ssn', answerId: 'a_ssn', priority: 10 },
        { questionId: 'q_race', answerId: 'a_race', priority: 10 },
        { questionId: 'q_dis', answerId: 'a_dis', priority: 10 },
      ],
    };

    const plan = buildAutofillPlan({
      fields: [
        { id: 'id:sal', label: 'Expected salary', type: 'text', name: 'salary', category: 'employment_questions', currentValue: '' },
        { id: 'id:np', label: 'Notice period', type: 'text', name: 'notice_period', category: 'employment_questions', currentValue: '' },
        { id: 'id:rel', label: 'Are you willing to relocate?', type: 'radio-group', name: 'relocate', options: ['Yes', 'No'], category: 'employment_questions', currentValue: '' },
        { id: 'id:wa', label: 'Work authorization', type: 'text', name: 'work_auth', category: 'employment_questions', currentValue: '' },
        { id: 'id:ssn', label: 'SSN', type: 'text', name: 'ssn', category: 'personal', currentValue: '' },
        { id: 'id:race', label: 'Race', type: 'text', name: 'race', category: 'personal', currentValue: '' },
        { id: 'id:dis', label: 'Disability status', type: 'text', name: 'disability', category: 'personal', currentValue: '' },
      ],
      profile: {},
      personalLibrary: prefSnap,
    });
    assert.equal(plan[0].proposedValue, '8 LPA');
    assert.equal(plan[1].proposedValue, 'Immediate');
    assert.equal(plan[2].proposedValue, 'Yes');
    assert.equal(plan[3].proposedValue, 'Authorized to work in India');
    assert.equal(plan[4].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(plan[5].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(plan[6].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
  });

  it('fills approved Nationality & Passport Status while hard-blocking Passport Number & Expiry Date', () => {
    const snap = {
      questions: [
        { id: 'q_nat', questionText: 'Nationality', category: 'personal', active: true },
        { id: 'q_ps', questionText: 'Passport status', category: 'personal', active: true },
        { id: 'q_pn', questionText: 'Passport number', category: 'personal', active: true },
        { id: 'q_pe', questionText: 'Passport expiry date', category: 'personal', active: true },
        { id: 'q_cd', questionText: 'Current designation', category: 'employment', active: true },
        { id: 'q_wta', questionText: 'Willing to work abroad', category: 'common', active: true },
      ],
      answers: [
        { id: 'a_nat', key: 'nationality', answerText: 'Indian', answerType: 'select', priority: 10, approved: true, active: true },
        { id: 'a_ps', key: 'passport_status', answerText: 'No', answerType: 'select', priority: 10, approved: true, active: true },
        { id: 'a_pn', key: 'passport_no', answerText: 'FAKE1234', answerType: 'text', priority: 10, approved: true, active: true },
        { id: 'a_pe', key: 'passport_exp', answerText: '2030-01-01', answerType: 'date', priority: 10, approved: true, active: true },
        { id: 'a_cd', key: 'employment_status_current', answerText: 'Currently seeking new opportunities.', answerType: 'text', priority: 10, approved: true, active: true },
        { id: 'a_wta', key: 'willing_to_work_abroad', answerText: 'Yes', answerType: 'select', priority: 10, approved: true, active: true },
      ],
      links: [
        { questionId: 'q_nat', answerId: 'a_nat', priority: 10 },
        { questionId: 'q_ps', answerId: 'a_ps', priority: 10 },
        { questionId: 'q_pn', answerId: 'a_pn', priority: 10 },
        { questionId: 'q_pe', answerId: 'a_pe', priority: 10 },
        { questionId: 'q_cd', answerId: 'a_cd', priority: 10 },
        { questionId: 'q_wta', answerId: 'a_wta', priority: 10 },
      ],
    };

    const plan = buildAutofillPlan({
      fields: [
        { id: 'id:nat', label: 'Nationality', type: 'text', name: 'nationality', currentValue: '' },
        { id: 'id:ps', label: 'Passport Status', type: 'select', name: 'passportStatus', options: [{ label: 'Yes', value: 'Yes' }, { label: 'No', value: 'No' }], currentValue: '' },
        { id: 'id:pn', label: 'Passport Number', type: 'text', name: 'passportNumber', currentValue: '' },
        { id: 'id:pe', label: 'Passport Expiry Date', type: 'text', name: 'passportExpiry', currentValue: '' },
        { id: 'id:cd', label: 'Current Designation', type: 'text', name: 'currentDesignation', currentValue: '' },
        { id: 'id:wta', label: 'Willing to Work Abroad', type: 'select', name: 'abroad', options: [{ label: 'Yes', value: 'Yes' }, { label: 'No', value: 'No' }], currentValue: '' },
      ],
      profile: {},
      personalLibrary: snap,
    });
    assert.equal(plan[0].proposedValue, 'Indian');
    assert.equal(plan[0].matchSource, 'personal_library');
    assert.equal(plan[1].proposedValue, 'No');
    assert.equal(plan[1].matchSource, 'personal_library');
    assert.equal(plan[2].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(plan[3].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(plan[4].proposedValue, 'Currently seeking new opportunities.');
    assert.equal(plan[5].proposedValue, 'Yes');
  });

  it('prioritizes verified JD-matching skills first without inventing unverified skills', () => {
    const out = prioritizeSkillsForJobDescription({
      verifiedSkills: ['Java', 'HTML', 'CSS', 'JavaScript', 'React.js', 'Node.js', 'MongoDB', 'Git'],
      jobDescription: 'We need React, Node.js, MongoDB, Kubernetes, and Rust experience with Git.',
    });
    const parts = out.split(', ');
    assert.deepEqual(parts.slice(0, 4), ['React.js', 'Node.js', 'MongoDB', 'Git']);
    assert.equal(out.includes('Kubernetes'), false);
    assert.equal(out.includes('Rust'), false);
  });

  it('uses Personal Answer Library as Priority 1 ahead of Resume Profile', () => {
    const lib = {
      questions: [{ id: 'q_ug', questionText: 'UG', category: 'education', active: true }],
      answers: [{ id: 'a_ug', key: 'degree_full', answerText: 'Bachelor of Technology', answerType: 'education', priority: 10, approved: true, active: true }],
      links: [{ questionId: 'q_ug', answerId: 'a_ug', priority: 10 }],
    };
    const plan = buildAutofillPlan({
      fields: [{ id: 'id:ug', label: 'UG', type: 'text', name: 'ug', currentValue: '' }],
      profile: { education: [{ degree: 'B.Tech' }] },
      personalLibrary: lib,
    });
    assert.equal(plan[0].proposedValue, 'Bachelor of Technology');
    assert.equal(plan[0].matchSource, 'personal_library');
  });
});

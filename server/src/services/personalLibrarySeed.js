/**
 * Personal Answer Library comprehensive verified dataset for the owner account
 * (usahu4996@gmail.com).
 *
 * STRICT PRIVACY, FORMATTING & TRUTHFULNESS RULES:
 * - Seeded ONLY for the verified owner account (usahu4996@gmail.com).
 * - Never distributed to other user accounts.
 * - Every question is short, natural, and free of unnecessary punctuation
 *   (no ?, ., :, ;, -, quotes, or decorative symbols).
 * - Every question variation becomes its own independent Question-Answer record
 *   when viewed or edited in the two-field Personal Answer Library UI.
 * - Includes the 4 confirmed live URLs verbatim (Portfolio, SettleUp, IRAYA, Reffto).
 * - Vexaro Project URL is explicitly Unavailable — never invented.
 * - Codentrixx Innovation Solutions Pvt. Ltd. is PREVIOUS employment (August 2026 to
 *   December 2026), NEVER current employment.
 * - Current employment status / current designation: "Currently seeking new opportunities".
 * - Passport Status is confirmed as "No" — passport number and expiry date are NEVER invented.
 * - Current salary, expected salary, marital status, religion, disability, medical info,
 *   and total years of professional experience are NEVER invented.
 */

export const INITIAL_DATASET_OWNER_EMAIL = 'usahu4996@gmail.com';
export const SEED_DATASET_VERSION = '2027-01-02-v2';

export const CONFIRMED_LIVE_URLS = Object.freeze({
  portfolio: 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/',
  reffto: 'https://reffto.in/',
  settleUp: 'https://settle-up-opal-psi.vercel.app/',
  iraya: 'https://frontend-coral-ten-15.vercel.app/',
});

/**
 * Raw verified groups mapped into independent Question -> Answer records by the
 * idempotent owner-only seed loader.
 */
export const INITIAL_LIBRARY_ENTRIES = Object.freeze([
  // =========================================================================
  // 1. PERSONAL IDENTITY
  // =========================================================================
  {
    category: 'personal',
    questions: [
      'What is your full name',
      'Full name',
      'Your name',
      'What is your name',
      'Enter your full name',
      'Candidate name',
      'Applicant name',
      'Legal name',
      'Name as per resume',
      'Complete name',
    ],
    answers: [
      { key: 'full_name', answerText: 'Uday Sahu', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'First name',
      'What is your first name',
      'Enter your first name',
      'Given name',
      'Forename',
      'Candidate first name',
      'Applicant first name',
    ],
    answers: [
      { key: 'first_name', answerText: 'Uday', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Last name',
      'What is your last name',
      'Enter your last name',
      'Surname',
      'Family name',
      'Candidate last name',
      'Applicant last name',
    ],
    answers: [
      { key: 'last_name', answerText: 'Sahu', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Gender',
      'What is your gender',
      'Select your gender',
      'Are you male or female',
      'Choose your gender',
      'Candidate gender',
    ],
    answers: [
      { key: 'gender', answerText: 'Male', answerType: 'select', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Date of birth',
      'What is your date of birth',
      'Enter your date of birth',
      'DOB',
      'Birth date',
      'Birthday',
      'When were you born',
    ],
    answers: [
      { key: 'dob_full', answerText: '20 July 2004', answerType: 'date', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Nationality',
      'What is your nationality',
      'Select nationality',
      'Country of nationality',
      'What is your citizenship',
      'Citizenship',
    ],
    answers: [
      { key: 'nationality', answerText: 'Indian', answerType: 'select', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Languages known',
      'Which languages do you speak',
      'What languages do you know',
      'What languages can you communicate in',
      'Spoken languages',
      'Languages',
    ],
    answers: [
      { key: 'languages', answerText: 'English, Hindi', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'What are your interests',
      'Interests',
      'Hobbies and interests',
      'What are your professional interests',
      'Areas of interest',
    ],
    answers: [
      { key: 'interests', answerText: 'Web Design, Problem Solving, Full Stack Development', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },

  // =========================================================================
  // 2. CONTACT INFORMATION
  // =========================================================================
  {
    category: 'personal',
    questions: [
      'Email',
      'What is your email',
      'Email address',
      'Enter your email address',
      'Contact email',
      'Email ID',
      'Primary email',
      'Candidate email',
    ],
    answers: [
      { key: 'email', answerText: 'usahu4996@gmail.com', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Phone',
      'Phone number',
      'What is your phone number',
      'Mobile',
      'Mobile number',
      'What is your mobile number',
      'Contact number',
      'Enter your mobile number',
      'Enter your phone number',
      'Telephone number',
      'WhatsApp number',
      'Primary phone number',
    ],
    answers: [
      { key: 'phone_canonical', answerText: '+91 8982174979', answerType: 'phone', priority: 10, context: 'canonical_intl' },
      { key: 'phone_national', answerText: '8982174979', answerType: 'phone', priority: 9, context: 'national_10_digit' },
    ],
  },

  // =========================================================================
  // 3. ADDRESS AND LOCATION
  // =========================================================================
  {
    category: 'personal',
    questions: [
      'Current location',
      'What is your current location',
      'Current address',
      'Residential address',
      'Full address',
      'Permanent address',
      'Street address',
      'Home address',
      'Mailing address',
      'Address',
      'Where do you currently live',
    ],
    answers: [
      {
        key: 'location_full',
        answerText: 'Indrapuri, C-Sector, Bhopal, Madhya Pradesh',
        answerType: 'text',
        priority: 10,
        context: 'full_address',
      },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Where are you based',
      'Where are you located',
      'City and state',
      'Current city and state',
      'Location',
    ],
    answers: [
      {
        key: 'location_city_state',
        answerText: 'Bhopal, Madhya Pradesh',
        answerType: 'text',
        priority: 10,
        context: 'city_state',
      },
    ],
  },
  {
    category: 'personal',
    questions: [
      'City',
      'Current city',
      'What city do you live in',
      'Select your city',
      'Hometown',
    ],
    answers: [
      { key: 'city', answerText: 'Bhopal', answerType: 'text', priority: 10, context: 'city_only' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'State',
      'Current state',
      'Province',
      'State or province',
      'Select your state',
    ],
    answers: [
      { key: 'state', answerText: 'Madhya Pradesh', answerType: 'text', priority: 10, context: 'state_only' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Country',
      'What is your country',
      'Country of residence',
      'Select your country',
      'Which country do you live in',
    ],
    answers: [
      { key: 'country', answerText: 'India', answerType: 'select', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Postal code',
      'Zip code',
      'PIN code',
      'Pincode',
      'What is your postal code',
      'Area code',
    ],
    answers: [
      { key: 'postal_code', answerText: '462022', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Preferred location',
      'What is your preferred location',
      'Preferred work location',
      'Preferred job location',
      'Desired location',
      'Where do you prefer to work',
    ],
    answers: [
      { key: 'preferred_location', answerText: 'Bhopal, Madhya Pradesh, India', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },

  // =========================================================================
  // 4. PROFILE AND PORTFOLIO LINKS
  // =========================================================================
  {
    category: 'links',
    questions: [
      'LinkedIn',
      'LinkedIn URL',
      'LinkedIn profile',
      'LinkedIn profile link',
      'What is your LinkedIn profile',
      'Enter your LinkedIn URL',
    ],
    answers: [
      { key: 'linkedin_url', answerText: 'https://linkedin.com/in/udaysahuu', answerType: 'url', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'links',
    questions: [
      'GitHub',
      'GitHub URL',
      'GitHub profile',
      'GitHub link',
      'What is your GitHub profile',
      'Code repository URL',
    ],
    answers: [
      { key: 'github_url', answerText: 'https://github.com/Uday36', answerType: 'url', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'links',
    questions: [
      'Portfolio',
      'Portfolio URL',
      'Portfolio link',
      'Personal website',
      'Personal portfolio website',
      'Website URL',
      'What is your portfolio link',
    ],
    answers: [
      {
        key: 'portfolio_url',
        answerText: CONFIRMED_LIVE_URLS.portfolio,
        answerType: 'url',
        priority: 10,
        context: 'personal_portfolio',
      },
    ],
  },

  // =========================================================================
  // 5. AVAILABILITY, NOTICE PERIOD, RELOCATION AND WORK PREFERENCES
  // =========================================================================
  {
    category: 'common',
    questions: [
      'Willing to relocate',
      'Are you willing to relocate',
      'Can you relocate for this role',
      'Are you open to relocation',
      'Open to relocation',
      'Comfort with relocation',
    ],
    answers: [
      { key: 'willing_to_relocate', answerText: 'Yes', answerType: 'select', priority: 10, context: 'relocation' },
    ],
  },
  {
    category: 'common',
    questions: [
      'Willing to work abroad',
      'Are you willing to work abroad',
      'Open to international relocation',
      'Are you open to working abroad',
      'Can you work internationally',
      'International work preference',
    ],
    answers: [
      { key: 'willing_to_work_abroad', answerText: 'Yes', answerType: 'select', priority: 10, context: 'work_abroad' },
    ],
  },
  {
    category: 'common',
    questions: [
      'Availability',
      'When can you start',
      'When are you available to join',
      'Joining availability',
      'Available to start',
      'Start date availability',
      'How soon can you join',
    ],
    answers: [
      { key: 'availability', answerText: 'Immediate', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'common',
    questions: [
      'Notice period',
      'What is your notice period',
      'How long is your notice period',
      'Official notice period',
      'Notice period in days',
      'Serving notice period',
    ],
    answers: [
      { key: 'notice_period', answerText: '0 days', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Passport status',
      'Do you have a passport',
      'Do you hold a valid passport',
      'Valid passport available',
      'Passport availability',
    ],
    answers: [
      { key: 'passport_status', answerText: 'No', answerType: 'select', priority: 10, context: 'canonical' },
    ],
  },

  // =========================================================================
  // 6. EDUCATION — UNDERGRADUATE DEGREE & SCHOOLING
  // =========================================================================
  {
    category: 'education',
    questions: [
      'UG',
      'UG qualification',
      'What is your undergraduate qualification',
      'Undergraduate qualification',
      'Undergraduate degree',
      'Highest qualification',
      'Highest education',
      'What degree have you completed',
      'What is your degree',
      'Select your degree',
      'Graduation degree',
      'Degree',
      'Course',
      'Qualification',
      'Graduation course',
      'Education qualification',
    ],
    answers: [
      { key: 'degree_full', answerText: 'Bachelor of Technology', answerType: 'education', priority: 10, context: 'degree_full' },
    ],
  },
  {
    category: 'education',
    questions: [
      'Short degree',
      'Degree abbreviation',
      'Degree short form',
    ],
    answers: [
      { key: 'degree_short', answerText: 'B.Tech', answerType: 'education', priority: 10, context: 'degree_short' },
    ],
  },
  {
    category: 'education',
    questions: [
      'Education level',
      'Highest education level',
      'Level of education',
    ],
    answers: [
      { key: 'edu_level_bachelors', answerText: "Bachelor's Degree", answerType: 'select', priority: 10, context: 'dropdown_standard' },
    ],
  },
  {
    category: 'education',
    questions: [
      'Specialization',
      'What is your specialization',
      'Major',
      'What is your major',
      'Branch',
      'Engineering branch',
      'Stream',
      'Field of study',
      'What is your field of study',
      'Discipline',
      'Academic specialization',
      'UG specialization',
    ],
    answers: [
      { key: 'specialization', answerText: 'Information Technology', answerType: 'education', priority: 10, context: 'specialization_only' },
    ],
  },
  {
    category: 'education',
    questions: [
      'College',
      'College name',
      'What is your college name',
      'Institution',
      'Institution name',
      'Educational institution',
      'Where did you study',
      'Graduation college',
      'Engineering college',
    ],
    answers: [
      {
        key: 'college_name',
        answerText: 'Oriental College of Technology',
        answerType: 'education',
        priority: 10,
        context: 'college',
      },
    ],
  },
  {
    category: 'education',
    questions: [
      'College location',
      'Where is your college located',
      'College city and state',
    ],
    answers: [
      {
        key: 'college_location',
        answerText: 'Bhopal, Madhya Pradesh',
        answerType: 'education',
        priority: 10,
        context: 'college_location',
      },
    ],
  },
  {
    category: 'education',
    questions: [
      'University',
      'University name',
      'What is your university name',
      'Which university did you graduate from',
      'Affiliated university',
      'Board or university for graduation',
    ],
    answers: [
      {
        key: 'university_name',
        answerText: 'Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV)',
        answerType: 'education',
        priority: 10,
        context: 'university',
      },
    ],
  },
  {
    category: 'education',
    questions: [
      'Graduation year',
      'What is your graduation year',
      'Passing year',
      'Year of passing',
      'Year of graduation',
      'Completion year',
      'Expected graduation year',
      'UG passing year',
      'Batch',
    ],
    answers: [
      { key: 'grad_year', answerText: '2026', answerType: 'date', priority: 10, context: 'year_only' },
    ],
  },
  {
    category: 'education',
    questions: [
      'Graduation month',
      'Month of graduation',
      'Completion month',
    ],
    answers: [
      { key: 'grad_month', answerText: 'June', answerType: 'date', priority: 10, context: 'month_only' },
    ],
  },
  {
    category: 'education',
    questions: [
      'Graduation date',
      'What is your graduation date',
      'Graduation completion date',
      'Degree completion date',
      'Completion date',
      'Date of graduation',
    ],
    answers: [
      { key: 'grad_date_full', answerText: '30 June 2026', answerType: 'date', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'education',
    questions: [
      'CGPA',
      'What is your CGPA',
      'GPA',
      'What is your GPA',
      'Graduation CGPA',
      'Degree CGPA',
      'College CGPA',
      'Cumulative GPA',
      'Academic score',
    ],
    answers: [
      { key: 'cgpa', answerText: '6.14', answerType: 'education', priority: 10, context: 'cgpa' },
    ],
  },
  {
    category: 'education',
    questions: [
      'Class XII percentage',
      'Class 12 percentage',
      '12th percentage',
      'Higher secondary percentage',
      'HSC percentage',
      'Intermediate percentage',
    ],
    answers: [
      { key: 'class_12_pct', answerText: '68.89%', answerType: 'education', priority: 10, context: 'class_12_pct' },
    ],
  },
  {
    category: 'education',
    questions: [
      'Class XII school',
      'Class 12 school',
      '12th school name',
      'Higher secondary school',
      'HSC school',
    ],
    answers: [
      { key: 'class_12_school', answerText: 'Bright Career Convent H.S. School', answerType: 'education', priority: 10, context: 'class_12_school' },
    ],
  },
  {
    category: 'education',
    questions: [
      'Class XII passing year',
      'Class 12 passing year',
      '12th passing year',
      'HSC passing year',
    ],
    answers: [
      { key: 'class_12_year', answerText: '2022', answerType: 'date', priority: 10, context: 'class_12_year' },
    ],
  },
  {
    category: 'education',
    questions: [
      'Class X percentage',
      'Class 10 percentage',
      '10th percentage',
      'High school percentage',
      'SSC percentage',
      'Matriculation percentage',
    ],
    answers: [
      { key: 'class_10_pct', answerText: '81.75%', answerType: 'education', priority: 10, context: 'class_10_pct' },
    ],
  },
  {
    category: 'education',
    questions: [
      'Class X school',
      'Class 10 school',
      '10th school name',
      'High school name',
      'SSC school',
    ],
    answers: [
      { key: 'class_10_school', answerText: 'Bright Career Convent H.S. School', answerType: 'education', priority: 10, context: 'class_10_school' },
    ],
  },
  {
    category: 'education',
    questions: [
      'Class X passing year',
      'Class 10 passing year',
      '10th passing year',
      'SSC passing year',
    ],
    answers: [
      { key: 'class_10_year', answerText: '2020', answerType: 'date', priority: 10, context: 'class_10_year' },
    ],
  },

  // =========================================================================
  // 7. CURRENT EMPLOYMENT STATUS & PREVIOUS EMPLOYMENT (TRUTHFUL)
  // =========================================================================
  {
    category: 'employment',
    questions: [
      'Current employment status',
      'What is your current employment status',
      'Are you currently employed',
      'Current designation',
      'What is your current designation',
      'Present designation',
      'Current job title',
      'Current role',
      'Employment status',
    ],
    answers: [
      {
        key: 'employment_status_current',
        answerText: 'Currently seeking new opportunities.',
        answerType: 'text',
        priority: 10,
        context: 'current_status',
      },
    ],
  },
  {
    category: 'employment',
    questions: [
      'Previous company',
      'Previous employer',
      'Last company',
      'Most recent employer',
      'Last employer',
      'Former company',
      'Where did you work previously',
      'Codentrixx company name',
    ],
    answers: [
      {
        key: 'codentrixx_company',
        answerText: 'Codentrixx Innovation Solutions Pvt. Ltd.',
        answerType: 'text',
        priority: 10,
        context: 'previous_company',
      },
    ],
  },
  {
    category: 'employment',
    questions: [
      'Previous designation',
      'Previous job title',
      'Last designation',
      'Most recent designation',
      'Former role',
      'Role at Codentrixx',
      'Designation at Codentrixx',
    ],
    answers: [
      {
        key: 'codentrixx_designation',
        answerText: 'Software Developer',
        answerType: 'text',
        priority: 10,
        context: 'previous_designation',
      },
    ],
  },
  {
    category: 'employment',
    questions: [
      'Employment type at Codentrixx',
      'Previous employment type',
      'Type of engagement at Codentrixx',
    ],
    answers: [
      {
        key: 'codentrixx_type',
        answerText: 'Software Developer Trainee/Intern',
        answerType: 'text',
        priority: 10,
        context: 'employment_type',
      },
    ],
  },
  {
    category: 'employment',
    questions: [
      'Codentrixx start date',
      'When did you join Codentrixx',
      'Previous employment start date',
    ],
    answers: [
      {
        key: 'codentrixx_start',
        answerText: 'August 2026',
        answerType: 'date',
        priority: 10,
        context: 'start_date',
      },
    ],
  },
  {
    category: 'employment',
    questions: [
      'Codentrixx end date',
      'When did you leave Codentrixx',
      'Previous employment end date',
      'Last working month',
    ],
    answers: [
      {
        key: 'codentrixx_end',
        answerText: 'December 2026',
        answerType: 'date',
        priority: 10,
        context: 'end_date',
      },
    ],
  },
  {
    category: 'employment',
    questions: [
      'Describe your previous experience',
      'Previous work experience',
      'What did you do at Codentrixx',
      'Responsibilities at Codentrixx',
      'Work responsibilities',
      'Describe your development experience',
    ],
    answers: [
      {
        key: 'codentrixx_responsibilities',
        answerText:
          'Worked previously at Codentrixx Innovation Solutions Pvt. Ltd. as a Software Developer Trainee/Intern from August 2026 to December 2026. Contributed to the company in-house web platform and client applications through frontend development using React.js and JavaScript, collaborated with the team to identify and resolve UI and functional bugs, developed modular components, integrated REST APIs, and worked with Git and Agile workflows.',
        answerType: 'detailed',
        priority: 10,
        context: 'previous_responsibilities',
      },
    ],
  },

  // =========================================================================
  // 8. INTERNSHIP — YPSILON IT SOLUTION PVT. LTD.
  // =========================================================================
  {
    category: 'internship',
    questions: [
      'Have you completed an internship',
      'Describe your internship',
      'Internship experience',
      'Tell me about your internship',
      'Ypsilon internship details',
    ],
    answers: [
      {
        key: 'ypsilon_internship_detailed',
        answerText:
          'Completed a Web Design Internship at Ypsilon IT Solution Pvt. Ltd. from July 2023 to August 2023. Built responsive web pages using HTML5, CSS3 and JavaScript and assisted with SQL queries and backend database connectivity.',
        answerType: 'detailed',
        priority: 10,
        context: 'internship_detailed',
      },
    ],
  },
  {
    category: 'internship',
    questions: [
      'Internship company',
      'Where did you intern',
      'Which company did you intern with',
      'First internship company',
    ],
    answers: [
      {
        key: 'ypsilon_company',
        answerText: 'Ypsilon IT Solution Pvt. Ltd.',
        answerType: 'text',
        priority: 10,
        context: 'internship_company',
      },
    ],
  },
  {
    category: 'internship',
    questions: [
      'Internship role',
      'What was your internship role',
      'Internship designation',
      'Role at Ypsilon',
    ],
    answers: [
      {
        key: 'ypsilon_role',
        answerText: 'Web Design Intern',
        answerType: 'text',
        priority: 10,
        context: 'internship_role',
      },
    ],
  },
  {
    category: 'internship',
    questions: [
      'Internship start date',
      'When did your Ypsilon internship start',
    ],
    answers: [
      { key: 'ypsilon_start', answerText: 'July 2023', answerType: 'date', priority: 10, context: 'start_date' },
    ],
  },
  {
    category: 'internship',
    questions: [
      'Internship end date',
      'When did your Ypsilon internship end',
    ],
    answers: [
      { key: 'ypsilon_end', answerText: 'August 2023', answerType: 'date', priority: 10, context: 'end_date' },
    ],
  },
  {
    category: 'internship',
    questions: [
      'What technologies did you use during your internship',
      'Internship technologies',
      'Ypsilon technologies',
    ],
    answers: [
      { key: 'ypsilon_tech', answerText: 'HTML5, CSS3, JavaScript, SQL', answerType: 'skills', priority: 10, context: 'internship_technologies' },
    ],
  },
  {
    category: 'internship',
    questions: [
      'What did you learn from your internship',
      'Internship learnings',
      'Key takeaway from internship',
    ],
    answers: [
      {
        key: 'ypsilon_learnings',
        answerText:
          'I learned how to build responsive web pages using HTML5, CSS3 and JavaScript, work with SQL queries for backend database connectivity, collaborate in a team environment, develop modular UI components, integrate REST APIs, and debug UI and functional issues using Git and Agile workflows.',
        answerType: 'medium',
        priority: 10,
        context: 'learnings',
      },
    ],
  },

  // =========================================================================
  // 9. PROJECTS — SETTLEUP, IRAYA, REFFTO, VEXARO
  // =========================================================================
  {
    category: 'projects',
    questions: [
      'List your projects',
      'Explain your project experience',
      'Describe your projects',
      'What projects have you built',
      'Academic and personal projects',
      'Key projects',
    ],
    answers: [
      {
        key: 'projects_overview',
        answerText:
          'SettleUp (full-stack expense-sharing and group settlement platform), IRAYA (full-stack fashion e-commerce platform using React, Node.js, Express.js, MongoDB, REST APIs and JWT), Reffto (robotics and innovation educational website), and Vexaro (courier and logistics website with shipping services, pricing plans and Razorpay payment links).',
        answerType: 'project',
        priority: 10,
        context: 'all_projects',
      },
    ],
  },
  // --- SettleUp ---
  {
    category: 'projects',
    questions: [
      'SettleUp project name',
      'Expense sharing project name',
    ],
    answers: [
      { key: 'settleup_name', answerText: 'SettleUp', answerType: 'text', priority: 10, context: 'settleup_name' },
    ],
  },
  {
    category: 'projects',
    questions: [
      'Describe SettleUp',
      'SettleUp project description',
      'SettleUp overview',
      'What is SettleUp',
      'Explain your expense settlement platform',
      'Have you developed a group expense application',
      'What is your expense sharing project',
      'Describe a project involving financial calculations',
      'Describe a challenging project',
      'Tell me about your most challenging project',
      'Which project are you most proud of',
    ],
    answers: [
      {
        key: 'project_settleup_detailed',
        answerText:
          'SettleUp is a full-stack expense-sharing and group settlement platform. Its features include authentication, group management, expense tracking, multiple splitting methods, automatic balance calculations and a responsive dashboard.',
        answerType: 'detailed',
        priority: 10,
        context: 'settleup_detailed',
      },
    ],
  },
  {
    category: 'projects',
    questions: [
      'SettleUp main features',
      'What features did you implement in SettleUp',
      'SettleUp objective',
      'SettleUp problem solving',
      'SettleUp technical challenges',
      'SettleUp contribution',
    ],
    answers: [
      {
        key: 'settleup_features',
        answerText:
          'The objective of SettleUp is to simplify group expense tracking and settlements. I implemented authentication, group management, expense tracking, multiple splitting methods, automatic balance calculations and a responsive dashboard so users can accurately see group balances.',
        answerType: 'medium',
        priority: 10,
        context: 'settleup_features',
      },
    ],
  },
  {
    category: 'links',
    questions: [
      'SettleUp URL',
      'SettleUp project link',
      'SettleUp demo URL',
      'Expense sharing project URL',
      'Live link for SettleUp',
    ],
    answers: [
      {
        key: 'project_settleup_url',
        answerText: CONFIRMED_LIVE_URLS.settleUp,
        answerType: 'url',
        priority: 10,
        context: 'settleup_url',
      },
    ],
  },
  // --- IRAYA ---
  {
    category: 'projects',
    questions: [
      'IRAYA project name',
      'E commerce project name',
    ],
    answers: [
      { key: 'iraya_name', answerText: 'IRAYA', answerType: 'text', priority: 10, context: 'iraya_name' },
    ],
  },
  {
    category: 'projects',
    questions: [
      'Describe IRAYA',
      'Explain IRAYA',
      'IRAYA project description',
      'IRAYA overview',
      'Describe your e commerce project',
      'Have you built an online shopping platform',
      'Explain a full stack project',
      'Describe a project involving authentication',
      'Describe a project involving database integration',
      'Have you developed an admin dashboard',
    ],
    answers: [
      {
        key: 'project_iraya_detailed',
        answerText:
          'IRAYA is a full-stack fashion e-commerce platform with authentication, product browsing, category and collection management, cart, order management and an admin dashboard. Built using React, Node.js, Express.js, MongoDB, JavaScript, REST APIs and JWT Authentication.',
        answerType: 'detailed',
        priority: 10,
        context: 'iraya_detailed',
      },
    ],
  },
  {
    category: 'projects',
    questions: [
      'What technologies did you use in IRAYA',
      'IRAYA technologies',
      'IRAYA tech stack',
      'IRAYA frontend technologies',
      'IRAYA backend technologies',
      'IRAYA database',
      'IRAYA authentication',
      'IRAYA API integration',
    ],
    answers: [
      {
        key: 'iraya_tech',
        answerText: 'React, Node.js, Express.js, MongoDB, JavaScript, REST APIs, JWT Authentication',
        answerType: 'skills',
        priority: 10,
        context: 'iraya_tech',
      },
    ],
  },
  {
    category: 'projects',
    questions: [
      'IRAYA main features',
      'What features did your e commerce application include',
      'IRAYA objective',
      'IRAYA architecture',
      'IRAYA contribution',
    ],
    answers: [
      {
        key: 'iraya_features',
        answerText:
          'IRAYA separates a responsive React storefront and admin dashboard from a Node.js and Express.js REST API backed by MongoDB with JWT authentication. It supports authentication, product browsing, category and collection management, shopping cart and order management.',
        answerType: 'medium',
        priority: 10,
        context: 'iraya_features',
      },
    ],
  },
  {
    category: 'links',
    questions: [
      'IRAYA URL',
      'IRAYA project link',
      'IRAYA demo URL',
      'E commerce project URL',
      'Live link for IRAYA',
    ],
    answers: [
      {
        key: 'project_iraya_url',
        answerText: CONFIRMED_LIVE_URLS.iraya,
        answerType: 'url',
        priority: 10,
        context: 'iraya_url',
      },
    ],
  },
  // --- Reffto ---
  {
    category: 'projects',
    questions: [
      'Reffto project name',
      'Robotics website name',
    ],
    answers: [
      { key: 'reffto_name', answerText: 'Reffto', answerType: 'text', priority: 10, context: 'reffto_name' },
    ],
  },
  {
    category: 'projects',
    questions: [
      'Describe Reffto',
      'Reffto project description',
      'Reffto overview',
      'Have you built an educational website',
      'Explain your robotics learning platform',
      'What did you develop for Reffto Robotics',
      'Describe a frontend project',
      'Have you worked on responsive React websites',
    ],
    answers: [
      {
        key: 'project_reffto_detailed',
        answerText:
          'Reffto is a robotics and innovation educational website showcasing robotics labs, educational programs, technology solutions, projects and practical learning experiences.',
        answerType: 'detailed',
        priority: 10,
        context: 'reffto_detailed',
      },
    ],
  },
  {
    category: 'projects',
    questions: [
      'Reffto main features',
      'Reffto objective',
      'Reffto contribution',
    ],
    answers: [
      {
        key: 'reffto_features',
        answerText:
          'Reffto showcases robotics labs, educational programs, technology solutions, projects and practical learning experiences in a clear responsive layout.',
        answerType: 'medium',
        priority: 10,
        context: 'reffto_features',
      },
    ],
  },
  {
    category: 'links',
    questions: [
      'Reffto URL',
      'Reffto project link',
      'Reffto demo URL',
      'Robotics website URL',
      'Live link for Reffto',
    ],
    answers: [
      {
        key: 'project_reffto_url',
        answerText: CONFIRMED_LIVE_URLS.reffto,
        answerType: 'url',
        priority: 10,
        context: 'reffto_url',
      },
    ],
  },
  // --- Vexaro ---
  {
    category: 'projects',
    questions: [
      'Vexaro project name',
      'Logistics website name',
    ],
    answers: [
      { key: 'vexaro_name', answerText: 'Vexaro', answerType: 'text', priority: 10, context: 'vexaro_name' },
    ],
  },
  {
    category: 'projects',
    questions: [
      'Describe Vexaro',
      'Vexaro project description',
      'Vexaro overview',
      'Have you worked on a logistics website',
      'Explain your courier and logistics project',
      'Have you implemented payment links',
      'What pricing plans did you develop',
    ],
    answers: [
      {
        key: 'project_vexaro_detailed',
        answerText:
          'Vexaro is a courier and logistics website featuring shipping services, pricing plans, responsive pages and Razorpay payment links.',
        answerType: 'detailed',
        priority: 10,
        context: 'vexaro_detailed',
      },
    ],
  },
  {
    category: 'projects',
    questions: [
      'Vexaro main features',
      'Vexaro objective',
      'Vexaro contribution',
    ],
    answers: [
      {
        key: 'vexaro_features',
        answerText:
          'Vexaro presents shipping services and pricing plans across responsive pages with Razorpay payment links for online payments.',
        answerType: 'medium',
        priority: 10,
        context: 'vexaro_features',
      },
    ],
  },
  {
    category: 'links',
    questions: [
      'Vexaro URL',
      'Vexaro project link',
      'Vexaro demo URL',
      'Logistics website URL',
    ],
    answers: [
      {
        key: 'project_vexaro_url_unavailable',
        answerText: 'Unavailable',
        answerType: 'text',
        priority: 1,
        context: 'unavailable',
        approved: false,
        active: false,
      },
    ],
  },

  // =========================================================================
  // 10. TECHNICAL SKILLS, TECHNOLOGIES & CORE CONCEPTS
  // =========================================================================
  {
    category: 'skills',
    questions: [
      'Key skills',
      'Core technical skills',
      'Skills',
      'Technical skills',
      'Skill set',
      'Primary skills',
      'Full stack technologies',
      'Tech stack',
      'Technologies',
      'What are your technical skills',
    ],
    answers: [
      {
        key: 'skills_fullstack',
        answerText:
          'Java, HTML, CSS, JavaScript, TypeScript, SQL, Spring Boot, React.js, Angular, Next.js, React Native, Node.js, Express.js, Tailwind CSS, MongoDB, MySQL, RESTful API Development, JWT Authentication, RBAC, Responsive Web Design, WebRTC, Socket.IO, Git, GitHub, Postman',
        answerType: 'skills',
        priority: 10,
        context: 'full_stack',
      },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Programming languages',
      'Which programming languages do you know',
      'Coding languages',
      'Languages you code in',
    ],
    answers: [
      { key: 'skills_languages', answerText: 'Java, HTML, CSS, JavaScript, TypeScript, SQL', answerType: 'skills', priority: 10, context: 'languages' },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Frameworks and libraries',
      'Web frameworks',
      'Which frameworks do you know',
    ],
    answers: [
      { key: 'skills_frameworks', answerText: 'Spring Boot, React.js, Angular, Next.js, React Native, Node.js, Express.js, Tailwind CSS', answerType: 'skills', priority: 10, context: 'frameworks' },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Frontend technologies',
      'Frontend skills',
      'UI technologies',
      'Client side technologies',
    ],
    answers: [
      { key: 'skills_frontend', answerText: 'React.js, Angular, Next.js, React Native, HTML, CSS, JavaScript, TypeScript, Tailwind CSS', answerType: 'skills', priority: 10, context: 'frontend' },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Backend technologies',
      'Backend skills',
      'Server side technologies',
    ],
    answers: [
      { key: 'skills_backend', answerText: 'Node.js, Express.js, Spring Boot, RESTful API Development, JWT Authentication, RBAC', answerType: 'skills', priority: 10, context: 'backend' },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Databases',
      'Database skills',
      'Which databases do you know',
      'Database technologies',
    ],
    answers: [
      { key: 'skills_databases', answerText: 'MongoDB, MySQL, SQL', answerType: 'skills', priority: 10, context: 'databases' },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Development tools',
      'Tools used',
      'Developer tools',
      'Software tools',
    ],
    answers: [
      { key: 'skills_tools', answerText: 'Git, GitHub, Postman, Cursor, VS Code, Figma, Vercel, Razorpay, Cloudinary', answerType: 'skills', priority: 10, context: 'tools' },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Core concepts',
      'Technical concepts',
      'Computer science concepts',
      'Software engineering concepts',
    ],
    answers: [
      {
        key: 'skills_concepts',
        answerText:
          'Reusable Components, CRUD Operations, RESTful API Development, API Testing, JWT Authentication, RBAC, Responsive Web Design, WebRTC, Socket.IO, Agile Workflows, Data Structures and Algorithms',
        answerType: 'skills',
        priority: 10,
        context: 'core_concepts',
      },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Do you know React',
      'Do you have experience with React',
      'Describe your experience with React',
      'React experience',
    ],
    answers: [
      {
        key: 'skill_react_exp',
        answerText:
          'Yes. I have used React.js to build modular and reusable UI components, integrate REST APIs, and develop responsive web applications including IRAYA and my previous work at Codentrixx Innovation Solutions Pvt. Ltd.',
        answerType: 'medium',
        priority: 10,
        context: 'react',
      },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Do you know JavaScript',
      'JavaScript technologies',
      'JavaScript experience',
    ],
    answers: [
      {
        key: 'skill_js_exp',
        answerText: 'JavaScript, TypeScript, React.js, Next.js, Node.js, Express.js, React Native, Socket.IO',
        answerType: 'skills',
        priority: 10,
        context: 'javascript',
      },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Do you know Java',
      'Java experience',
    ],
    answers: [
      {
        key: 'skill_java_exp',
        answerText:
          'Yes. Java is part of my verified programming skills and I completed a Java Programming certification from Sheryians Coding School in 2023. I also work with Spring Boot concepts.',
        answerType: 'short',
        priority: 10,
        context: 'java',
      },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Describe your experience working with APIs',
      'REST API experience',
      'API development experience',
      'Do you know REST APIs',
    ],
    answers: [
      {
        key: 'skill_api_exp',
        answerText:
          'Yes. I have built and integrated RESTful APIs using Node.js, Express.js and React.js, performed CRUD operations and API testing with Postman, and worked with JWT Authentication and RBAC.',
        answerType: 'medium',
        priority: 10,
        context: 'apis',
      },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Describe your backend development experience',
      'Backend development experience',
      'Do you know Node.js',
    ],
    answers: [
      {
        key: 'skill_backend_exp',
        answerText:
          'I have worked with Node.js, Express.js, MongoDB and MySQL to build backend APIs, authentication using JWT, CRUD operations and database integration in full-stack projects like IRAYA and SettleUp.',
        answerType: 'medium',
        priority: 10,
        context: 'backend_exp',
      },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Do you know Git',
      'Version control tools',
      'Do you know Git and GitHub',
    ],
    answers: [
      {
        key: 'skill_git_exp',
        answerText: 'Yes. I use Git and GitHub for version control and team collaboration within Agile workflows.',
        answerType: 'short',
        priority: 10,
        context: 'git',
      },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Do you know MongoDB',
      'Do you know MySQL',
      'Do you know SQL',
    ],
    answers: [
      {
        key: 'skill_db_exp',
        answerText: 'Yes. I have worked with MongoDB, MySQL and SQL queries including database integration during projects and my Ypsilon IT Solution internship.',
        answerType: 'short',
        priority: 10,
        context: 'database',
      },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Do you know JWT authentication',
      'Authentication experience',
      'Do you know RBAC',
    ],
    answers: [
      {
        key: 'skill_auth_exp',
        answerText: 'Yes. I have implemented JWT Authentication and worked with RBAC concepts in full-stack applications including IRAYA.',
        answerType: 'short',
        priority: 10,
        context: 'auth',
      },
    ],
  },
  {
    category: 'skills',
    questions: [
      'Do you know Tailwind CSS',
      'Do you know responsive web design',
      'Do you know HTML and CSS',
    ],
    answers: [
      {
        key: 'skill_ui_exp',
        answerText: 'Yes. I build responsive user interfaces using HTML, CSS, Tailwind CSS and React.js.',
        answerType: 'short',
        priority: 10,
        context: 'ui',
      },
    ],
  },

  // =========================================================================
  // 11. CERTIFICATIONS & ACHIEVEMENTS
  // =========================================================================
  {
    category: 'certifications',
    questions: [
      'Certifications',
      'What certifications have you completed',
      'List your certifications',
      'Courses and certifications',
      'Training and certifications',
    ],
    answers: [
      {
        key: 'certifications_all',
        answerText:
          'Full-Stack Development, Sheryians Coding School (2024); Java Programming, Sheryians Coding School (2023); Web Designing Tools, Ypsilon IT Solution Pvt. Ltd. (2023)',
        answerType: 'text',
        priority: 10,
        context: 'all_certifications',
      },
    ],
  },
  {
    category: 'certifications',
    questions: [
      'Do you have a full stack certification',
      'Full stack development certification',
    ],
    answers: [
      {
        key: 'cert_fullstack',
        answerText: 'Full-Stack Development, Sheryians Coding School, 2024',
        answerType: 'text',
        priority: 10,
        context: 'fullstack_cert',
      },
    ],
  },
  {
    category: 'certifications',
    questions: [
      'Have you completed Java training',
      'Java certification',
    ],
    answers: [
      {
        key: 'cert_java',
        answerText: 'Java Programming, Sheryians Coding School, 2023',
        answerType: 'text',
        priority: 10,
        context: 'java_cert',
      },
    ],
  },
  {
    category: 'certifications',
    questions: [
      'Do you have web designing certification',
      'Web designing tools certification',
    ],
    answers: [
      {
        key: 'cert_web_design',
        answerText: 'Web Designing Tools, Ypsilon IT Solution Pvt. Ltd., 2023',
        answerType: 'text',
        priority: 10,
        context: 'web_design_cert',
      },
    ],
  },
  {
    category: 'achievements',
    questions: [
      'Achievements',
      'List your achievements',
      'What is your biggest achievement',
      'Academic achievements',
      'JEE Main percentile',
      'What was your JEE percentile',
    ],
    answers: [
      {
        key: 'jee_achievement',
        answerText: 'Scored 84.95 percentile in JEE Main.',
        answerType: 'text',
        priority: 10,
        context: 'jee_main',
      },
    ],
  },

  // =========================================================================
  // 12. HR & INTERVIEW QUESTION LIBRARY
  // =========================================================================
  {
    category: 'summary',
    questions: [
      'Tell me about yourself',
      'Tell us about yourself',
      'Introduce yourself',
      'Brief introduction',
      'About yourself',
      'Short bio',
      'Professional summary',
      'Summary',
      'Profile summary',
      'Give a brief summary about yourself',
    ],
    answers: [
      {
        key: 'about_short',
        answerText:
          'I am a 2026 B.Tech graduate in Information Technology from Oriental College of Technology, Bhopal, with practical experience in full-stack web development using React.js, JavaScript, Node.js, Express.js and MongoDB.',
        answerType: 'short',
        priority: 9,
        context: 'short',
      },
      {
        key: 'about_detailed',
        answerText:
          'I am Uday Sahu, a 2026 B.Tech graduate in Information Technology from Oriental College of Technology, Bhopal (RGPV). I have practical experience in frontend and full-stack web development using React.js, JavaScript, Node.js, Express.js, MongoDB and SQL. My projects include SettleUp, an expense-sharing and group settlement platform; IRAYA, a fashion e-commerce platform; Reffto, a robotics and innovation educational website; and Vexaro, a courier and logistics website. Previously, I contributed to frontend development and bug resolution at Codentrixx Innovation Solutions Pvt. Ltd. and completed a Web Design Internship at Ypsilon IT Solution Pvt. Ltd.',
        answerType: 'detailed',
        priority: 10,
        context: 'detailed',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'Why should we hire you',
      'Why should we select you',
      'Why are you a good fit for this role',
      'What makes you suitable for this position',
      'Why are you suitable for this role',
    ],
    answers: [
      {
        key: 'why_hire_me',
        answerText:
          'I bring practical full-stack and frontend development experience with React.js, JavaScript, Node.js, Express.js, MongoDB and SQL, supported by real projects like SettleUp and IRAYA and prior development experience at Codentrixx Innovation Solutions Pvt. Ltd. I focus on reusable components, clean responsive design, REST API integration and collaborative problem solving, and I am eager to contribute right away.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'What are your strengths',
      'Strengths',
      'What are your key strengths',
      'What are your technical strengths',
    ],
    answers: [
      {
        key: 'strengths',
        answerText:
          'My strengths include problem solving, building responsive user interfaces, developing reusable React components, integrating REST APIs, learning new technologies quickly, and collaborating with teams to identify and resolve technical issues.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'What are your weaknesses',
      'Weaknesses',
      'What is your weakness',
      'Areas of improvement',
    ],
    answers: [
      {
        key: 'weaknesses',
        answerText:
          'I sometimes spend extra time refining UI details and edge cases before moving on to the next task. I am actively improving this by breaking work into clear priorities and iterating within Agile timelines.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'What motivates you',
      'What drives you',
      'What keeps you motivated at work',
    ],
    answers: [
      {
        key: 'motivation',
        answerText:
          'I am motivated by solving practical problems through software, seeing users interact smoothly with clean responsive interfaces, and continuously improving my technical skills by building real-world applications.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'What are your career goals',
      'Career goals',
      'Where do you see yourself in five years',
      'Long term career goal',
      'What are your expectations from this role',
    ],
    answers: [
      {
        key: 'career_goals',
        answerText:
          'My goal is to grow as a full-stack software developer by contributing to practical software products, strengthening my backend and frontend engineering depth, and taking on increasing technical responsibility over time.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'How do you solve problems',
      'Describe your problem solving approach',
      'Problem solving skills',
    ],
    answers: [
      {
        key: 'problem_solving',
        answerText:
          'I first reproduce and clearly understand the problem, break it down into smaller testable parts, verify assumptions with logs or tools like Postman, implement a clean minimal fix, and test edge cases across responsive layouts.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'How do you handle pressure',
      'How do you manage tight deadlines',
      'Working under pressure',
    ],
    answers: [
      {
        key: 'handle_pressure',
        answerText:
          'I stay organized by prioritizing the highest-impact tasks first, breaking work into manageable steps, communicating progress clearly with the team, and focusing steadily on resolving blockers.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'How do you work in a team',
      'Are you comfortable working in a team',
      'Teamwork experience',
      'Describe your teamwork approach',
    ],
    answers: [
      {
        key: 'teamwork',
        answerText:
          'Yes. I collaborate openly using Git and Agile workflows, communicate clearly about UI and functional bugs, keep components modular so teammates can reuse them easily, and welcome constructive code reviews.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'Why are you looking for a job',
      'Why are you looking for a new opportunity',
      'Why did you leave your previous company',
      'Reason for job change',
    ],
    answers: [
      {
        key: 'reason_looking',
        answerText:
          'My previous engagement at Codentrixx Innovation Solutions Pvt. Ltd. concluded in December 2026, and I am currently seeking a new full-time opportunity where I can contribute my React.js, JavaScript, Node.js and full-stack development skills and keep growing.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'How do you learn new technologies',
      'Are you comfortable learning new technologies',
      'Learning approach',
    ],
    answers: [
      {
        key: 'learning_new_tech',
        answerText:
          'I learn new technologies best by reading documentation, practicing fundamentals through focused exercises, and building small real-world projects or features to apply the concepts directly.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'How do you approach debugging',
      'Debugging process',
      'How do you fix bugs',
    ],
    answers: [
      {
        key: 'debugging',
        answerText:
          'I reproduce the bug consistently, inspect browser developer tools, logs and API responses in Postman to isolate whether the issue is frontend, API or database related, apply a targeted fix, and verify the behavior across affected flows.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: [
      'How do you handle feedback',
      'Response to constructive criticism',
      'How do you take code review feedback',
    ],
    answers: [
      {
        key: 'feedback',
        answerText:
          'I view feedback as a direct way to improve code quality and engineering judgment. I listen carefully, ask clarifying questions when needed, apply the suggested improvements, and carry those lessons into future tasks.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
]);

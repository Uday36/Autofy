/**
 * Personal Answer Library initial dataset for the owner account (usahu4996@gmail.com).
 *
 * STRICT PRIVACY & TRUTHFULNESS RULES:
 * - Seeded ONLY when explicitly invoked by the authenticated owner account.
 * - Never distributed to other user accounts.
 * - Includes the 4 confirmed live URLs verbatim (Personal Portfolio, Reffto, SettleUp, IRAYA).
 * - Leaves Vexaro Project URL blank/unavailable (editable in UI — never invented).
 * - Keeps Codentrixx employment unapproved / pending manual confirmation due to inconsistency.
 */

export const INITIAL_DATASET_OWNER_EMAIL = 'usahu4996@gmail.com';

export const CONFIRMED_LIVE_URLS = Object.freeze({
  portfolio: 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/',
  reffto: 'https://reffto.in/',
  settleUp: 'https://settle-up-opal-psi.vercel.app/',
  iraya: 'https://frontend-coral-ten-15.vercel.app/',
});

/**
 * Each entry defines reusable answer record(s) linked to equivalent question variations.
 * Answers sharing identical text/context remain ONE reusable record linked to many questions.
 */
export const INITIAL_LIBRARY_ENTRIES = Object.freeze([
  // --- A. PERSONAL INFORMATION ---
  {
    category: 'personal',
    questions: [
      'What is your full name?',
      'What is your name?',
      'Candidate name?',
      'Name as per resume?',
    ],
    answers: [
      { key: 'full_name', answerText: 'Uday Sahu', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'What is your email?',
      'Email address?',
      'Contact email?',
    ],
    answers: [
      { key: 'email', answerText: 'usahu4996@gmail.com', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'What is your phone number?',
      'Mobile number?',
      'Contact number?',
      'Phone?',
    ],
    answers: [
      { key: 'phone_canonical', answerText: '+91 8982174979', answerType: 'phone', priority: 10, context: 'canonical_intl' },
      { key: 'phone_national', answerText: '8982174979', answerType: 'phone', priority: 9, context: 'national_10_digit' },
      { key: 'phone_compact_plus', answerText: '+918982174979', answerType: 'phone', priority: 8, context: 'compact_plus' },
      { key: 'phone_compact_digits', answerText: '918982174979', answerType: 'phone', priority: 7, context: 'compact_digits' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Current location?',
      'Where are you based?',
      'City and state?',
      'Current address?',
      'Location?',
    ],
    answers: [
      {
        key: 'location_full',
        answerText: 'Indrapuri, C-Sector, Bhopal, Madhya Pradesh, India',
        answerType: 'text',
        priority: 10,
        context: 'full_address',
      },
      {
        key: 'location_city_state',
        answerText: 'Bhopal, Madhya Pradesh',
        answerType: 'text',
        priority: 9,
        context: 'city_state',
      },
    ],
  },
  {
    category: 'links',
    questions: ['LinkedIn URL?', 'LinkedIn profile?'],
    answers: [
      { key: 'linkedin_url', answerText: 'https://linkedin.com/in/udaysahuu', answerType: 'url', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'links',
    questions: ['GitHub URL?', 'GitHub profile?'],
    answers: [
      { key: 'github_url', answerText: 'https://github.com/Uday36', answerType: 'url', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'links',
    questions: [
      'Portfolio URL?',
      'Personal portfolio website?',
      'Portfolio link?',
      'Website URL?',
    ],
    answers: [
      {
        key: 'portfolio_url',
        answerText: CONFIRMED_LIVE_URLS.portfolio,
        answerType: 'url',
        priority: 10,
        context: 'personal_portfolio',
        approved: true,
        notes: 'Confirmed live personal portfolio URL.',
      },
    ],
  },
  {
    category: 'personal',
    questions: ['Gender?', 'Select gender?', 'Are you male or female?'],
    answers: [
      { key: 'gender', answerText: 'Male', answerType: 'select', priority: 10, context: 'canonical' },
    ],
  },
  {
    category: 'personal',
    questions: ['Date of birth?', 'DOB?', 'Birth date?'],
    answers: [
      { key: 'dob_full', answerText: '20 July 2004', answerType: 'date', priority: 10, context: 'canonical' },
      { key: 'dob_dmy_slash', answerText: '20/07/2004', answerType: 'date', priority: 9, context: 'DD/MM/YYYY' },
      { key: 'dob_dmy_dash', answerText: '20-07-2004', answerType: 'date', priority: 8, context: 'DD-MM-YYYY' },
      { key: 'dob_iso', answerText: '2004-07-20', answerType: 'date', priority: 9, context: 'YYYY-MM-DD' },
      { key: 'dob_mdy_slash', answerText: '07/20/2004', answerType: 'date', priority: 7, context: 'MM/DD/YYYY' },
    ],
  },
  {
    category: 'personal',
    questions: [
      'Which languages do you speak?',
      'Languages known?',
      'What languages can you communicate in?',
    ],
    answers: [
      { key: 'languages', answerText: 'English, Hindi', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },

  // --- B. EDUCATION ---
  {
    category: 'education',
    questions: [
      'Highest qualification?',
      'What is your degree?',
      'Select your degree.',
      'Qualification?',
      'Graduation course?',
    ],
    answers: [
      { key: 'degree_full', answerText: 'Bachelor of Technology', answerType: 'education', priority: 10, context: 'degree_full' },
      { key: 'degree_short', answerText: 'B.Tech', answerType: 'education', priority: 9, context: 'degree_short' },
    ],
  },
  {
    category: 'education',
    questions: ['Education level?'],
    answers: [
      { key: 'edu_level_bachelors', answerText: "Bachelor's Degree", answerType: 'select', priority: 10, context: 'dropdown_standard' },
      { key: 'edu_level_undergrad', answerText: 'Undergraduate', answerType: 'select', priority: 8, context: 'dropdown_alt' },
    ],
  },
  {
    category: 'education',
    questions: ['Major?', 'Specialization?', 'Field of study?', 'Branch?'],
    answers: [
      { key: 'specialization', answerText: 'Information Technology', answerType: 'education', priority: 10, context: 'specialization_only' },
    ],
  },
  {
    category: 'education',
    questions: ['College?', 'University?', 'Institution name?'],
    answers: [
      {
        key: 'college_name',
        answerText: 'Oriental College of Technology, Bhopal, Madhya Pradesh',
        answerType: 'education',
        priority: 10,
        context: 'college',
      },
    ],
  },
  {
    category: 'education',
    questions: ['Graduation year?', 'Passing year?'],
    answers: [
      { key: 'grad_year', answerText: '2026', answerType: 'date', priority: 10, context: 'year_only' },
    ],
  },
  {
    category: 'education',
    questions: ['Graduation month?'],
    answers: [
      { key: 'grad_month', answerText: 'June', answerType: 'date', priority: 10, context: 'month_only' },
    ],
  },
  {
    category: 'education',
    questions: ['Graduation date?', 'Completion date?'],
    answers: [
      { key: 'grad_date_full', answerText: '30 June 2026', answerType: 'date', priority: 10, context: 'canonical' },
      { key: 'grad_date_dmy', answerText: '30/06/2026', answerType: 'date', priority: 9, context: 'DD/MM/YYYY' },
      { key: 'grad_date_iso', answerText: '2026-06-30', answerType: 'date', priority: 9, context: 'YYYY-MM-DD' },
    ],
  },
  {
    category: 'education',
    questions: ['Are you currently studying?', 'Have you graduated?'],
    answers: [
      {
        key: 'graduation_status_note',
        answerText: 'B.Tech in Information Technology completion date is 30 June 2026.',
        answerType: 'text',
        priority: 8,
        context: 'status_reference',
      },
    ],
  },
  {
    category: 'education',
    questions: ['Class 12 percentage?', 'Higher Secondary percentage?'],
    answers: [
      {
        key: 'class_12',
        answerText: '68.89%',
        answerType: 'education',
        priority: 10,
        context: 'class_12_2022',
        notes: 'Bright Career Convent H.S. School, Prithvipur, Tikamgarh (completed 2022).',
      },
    ],
  },
  {
    category: 'education',
    questions: ['Class 10 percentage?', 'High School percentage?'],
    answers: [
      {
        key: 'class_10',
        answerText: '81.75%',
        answerType: 'education',
        priority: 10,
        context: 'class_10_2020',
        notes: 'Bright Career Convent H.S. School, Prithvipur, Tikamgarh (completed 2020).',
      },
    ],
  },

  // --- C. INTERNSHIP — YPSILON IT SOLUTION (separate from full-time employment) ---
  {
    category: 'internship',
    questions: [
      'Have you completed an internship?',
      'What was your internship role?',
      'Where did you intern?',
      'Which company did you intern with?',
      'Describe your internship.',
      'What technologies did you use during your internship?',
      'What did you learn during your internship?',
    ],
    answers: [
      {
        key: 'ypsilon_internship_short',
        answerText:
          'Completed a Web Design Internship at Ypsilon IT Solution Pvt. Ltd., building responsive web pages using HTML5, CSS3 and JavaScript and assisting with SQL queries and backend database connectivity.',
        answerType: 'short',
        priority: 9,
        context: 'internship_summary',
      },
      {
        key: 'ypsilon_internship_detailed',
        answerText:
          'Worked as a Web Design Intern at Ypsilon IT Solution Pvt. Ltd. from July 2023 to August 2023. Built responsive web pages using HTML5, CSS3 and JavaScript for different screen sizes. Also assisted with database tasks by writing and testing SQL queries to support reliable backend connectivity and data handling.',
        answerType: 'detailed',
        priority: 10,
        context: 'internship_detailed',
      },
      {
        key: 'ypsilon_company',
        answerText: 'Ypsilon IT Solution Pvt. Ltd.',
        answerType: 'text',
        priority: 8,
        context: 'internship_company',
      },
      {
        key: 'ypsilon_role',
        answerText: 'Web Design Intern',
        answerType: 'text',
        priority: 8,
        context: 'internship_role',
      },
      {
        key: 'ypsilon_tech',
        answerText: 'HTML5, CSS3, JavaScript, SQL',
        answerType: 'skills',
        priority: 8,
        context: 'internship_technologies',
      },
    ],
  },

  // --- D. CODENTRIXX EMPLOYMENT (UNAPPROVED — pending manual confirmation) ---
  {
    category: 'employment',
    questions: ['Current employment status?', 'Codentrixx employment status?'],
    answers: [
      {
        key: 'codentrixx_pending_review',
        answerText:
          'Software Developer — Codentrixx Innovation Solutions Pvt. Ltd. (Resume lists August 2026 to Present; earlier note indicates terminated). Confirm status manually before approving.',
        answerType: 'text',
        priority: 1,
        context: 'pending_confirmation',
        approved: false,
        active: false,
        notes: 'Inconsistent source information — do NOT autofill until explicitly confirmed and approved by user.',
      },
    ],
  },

  // --- E. PROJECTS (4 independent project records + confirmed URLs) ---
  {
    category: 'projects',
    questions: [
      'Describe your SettleUp project.',
      'What is your expense-sharing project?',
      'Have you developed a group expense application?',
      'Explain your expense settlement platform.',
      'What features did you implement in SettleUp?',
      'Have you worked on expense splitting?',
      'Describe a project involving financial calculations.',
      'Describe a challenging project.',
    ],
    answers: [
      {
        key: 'project_settleup_short',
        answerText:
          'Developed a full-stack expense-sharing platform to split bills among group members, track balances and simplify settlements.',
        answerType: 'short',
        priority: 9,
        context: 'settleup_short',
      },
      {
        key: 'project_settleup_detailed',
        answerText:
          'Developed a full-stack expense-sharing web application featuring user authentication, group management, expense tracking, multiple splitting methods and automatic balance calculations. Built a responsive dashboard showing who owes, who is owed and pending settlements.',
        answerType: 'detailed',
        priority: 10,
        context: 'settleup_detailed',
      },
    ],
  },
  {
    category: 'links',
    questions: [
      'SettleUp project link?',
      'SettleUp demo URL?',
      'Expense sharing project URL?',
    ],
    answers: [
      {
        key: 'project_settleup_url',
        answerText: CONFIRMED_LIVE_URLS.settleUp,
        answerType: 'url',
        priority: 10,
        context: 'settleup_url',
        approved: true,
        notes: 'Confirmed live SettleUp demo URL.',
      },
    ],
  },
  {
    category: 'projects',
    questions: [
      'Describe your e-commerce project.',
      'Explain IRAYA.',
      'Have you built an online shopping platform?',
      'What features did your e-commerce application include?',
      'What technologies did you use in IRAYA?',
      'Have you developed an admin dashboard?',
      'Explain a full-stack project.',
      'Describe a project involving authentication.',
      'Describe a project involving database integration.',
    ],
    answers: [
      {
        key: 'project_iraya_short',
        answerText:
          'Developed a full-stack fashion e-commerce platform with authentication, product browsing, shopping cart and order management.',
        answerType: 'short',
        priority: 9,
        context: 'iraya_short',
      },
      {
        key: 'project_iraya_detailed',
        answerText:
          'Developed a full-stack fashion e-commerce platform with user authentication, product browsing, category and collection management, shopping cart and order management. Built a responsive storefront and admin dashboard to manage products, categories and collections, backed by MongoDB. Technologies: React.js, Node.js, Express.js, MongoDB, JavaScript, RESTful APIs and JWT Authentication.',
        answerType: 'detailed',
        priority: 10,
        context: 'iraya_detailed',
      },
    ],
  },
  {
    category: 'links',
    questions: [
      'IRAYA project link?',
      'IRAYA demo URL?',
      'E-commerce project URL?',
    ],
    answers: [
      {
        key: 'project_iraya_url',
        answerText: CONFIRMED_LIVE_URLS.iraya,
        answerType: 'url',
        priority: 10,
        context: 'iraya_url',
        approved: true,
        notes: 'Confirmed live IRAYA demo URL.',
      },
    ],
  },
  {
    category: 'projects',
    questions: [
      'Describe your Reffto project.',
      'Have you built an educational website?',
      'Explain your robotics learning platform.',
      'What did you develop for Reffto Robotics?',
      'Have you worked on responsive React websites?',
      'Describe a frontend project.',
    ],
    answers: [
      {
        key: 'project_reffto_short',
        answerText:
          'Developed a responsive educational website showcasing robotics labs, educational programs and technology solutions.',
        answerType: 'short',
        priority: 9,
        context: 'reffto_short',
      },
      {
        key: 'project_reffto_detailed',
        answerText:
          'Developed a responsive educational website for Reffto Robotics showcasing institutional robotics lab setups, educational programs, technology solutions, projects and practical student learning experiences. Built reusable React components, responsive layouts, interactive sections, animations and navigation for desktop and mobile.',
        answerType: 'detailed',
        priority: 10,
        context: 'reffto_detailed',
      },
    ],
  },
  {
    category: 'links',
    questions: [
      'Reffto project link?',
      'Reffto demo URL?',
      'Robotics website URL?',
    ],
    answers: [
      {
        key: 'project_reffto_url',
        answerText: CONFIRMED_LIVE_URLS.reffto,
        answerType: 'url',
        priority: 10,
        context: 'reffto_url',
        approved: true,
        notes: 'Confirmed live Reffto URL.',
      },
    ],
  },
  {
    category: 'projects',
    questions: [
      'Describe your Vexaro project.',
      'Have you worked on a logistics website?',
      'Explain your courier and logistics project.',
      'Have you implemented payment redirection?',
      'What pricing plans did you develop?',
    ],
    answers: [
      {
        key: 'project_vexaro_short',
        answerText:
          'Contributed to a modern courier and logistics website showcasing shipping services, pricing plans and business delivery solutions.',
        answerType: 'short',
        priority: 9,
        context: 'vexaro_short',
      },
      {
        key: 'project_vexaro_detailed',
        answerText:
          'Contributed to a modern courier and logistics website with responsive pages and structured pricing sections. Developed Gold, Platinum and Partial Custom pricing plans with integrated Razorpay payment links for online payments.',
        answerType: 'detailed',
        priority: 10,
        context: 'vexaro_detailed',
      },
    ],
  },
  {
    category: 'links',
    description: 'URL not yet provided — add and link your live Vexaro URL when available.',
    questions: [
      'Vexaro project link?',
      'Vexaro demo URL?',
      'Logistics website URL?',
    ],
    answers: [],
  },
  {
    category: 'projects',
    questions: ['List your projects.', 'Which project are you most proud of?'],
    answers: [
      {
        key: 'projects_overview',
        answerText:
          'SettleUp (full-stack expense-sharing & group settlement platform), IRAYA (full-stack fashion e-commerce platform with React, Node.js, Express & MongoDB), Reffto (responsive robotics & innovation learning platform), and Vexaro (courier & logistics platform with Razorpay pricing plans).',
        answerType: 'project',
        priority: 10,
        context: 'all_projects',
      },
    ],
  },

  // --- F. TECHNICAL SKILLS ---
  {
    category: 'skills',
    questions: ['Programming languages?', 'Which programming languages do you know?'],
    answers: [
      { key: 'skills_languages', answerText: 'Java, HTML, CSS, JavaScript, TypeScript, SQL', answerType: 'skills', priority: 10, context: 'languages' },
    ],
  },
  {
    category: 'skills',
    questions: ['Frontend technologies?', 'Frontend skills?'],
    answers: [
      { key: 'skills_frontend', answerText: 'React.js, Angular, Next.js, React Native, HTML, CSS, JavaScript, TypeScript, Tailwind CSS', answerType: 'skills', priority: 10, context: 'frontend' },
    ],
  },
  {
    category: 'skills',
    questions: ['Backend technologies?', 'Backend skills?'],
    answers: [
      { key: 'skills_backend', answerText: 'Node.js, Express.js, Spring Boot, RESTful API Development, JWT Authentication, RBAC', answerType: 'skills', priority: 10, context: 'backend' },
    ],
  },
  {
    category: 'skills',
    questions: ['JavaScript technologies?'],
    answers: [
      { key: 'skills_js', answerText: 'JavaScript, TypeScript, React.js, Next.js, Node.js, Express.js, React Native, Socket.IO', answerType: 'skills', priority: 10, context: 'javascript' },
    ],
  },
  {
    category: 'skills',
    questions: ['Databases?', 'Database skills?'],
    answers: [
      { key: 'skills_databases', answerText: 'MongoDB, MySQL, SQL', answerType: 'skills', priority: 10, context: 'databases' },
    ],
  },
  {
    category: 'skills',
    questions: ['Development tools?', 'Tools used?'],
    answers: [
      { key: 'skills_tools', answerText: 'Git, GitHub, Postman, Cursor, VS Code, Figma, Vercel, Razorpay, Cloudinary', answerType: 'skills', priority: 10, context: 'tools' },
    ],
  },
  {
    category: 'skills',
    questions: ['Core technical skills?', 'Full-stack technologies?', 'Technical background?', 'Describe your technical background.'],
    answers: [
      {
        key: 'skills_fullstack',
        answerText:
          'Java, HTML, CSS, JavaScript, TypeScript, SQL, Spring Boot, React.js, Angular, Next.js, React Native, Node.js, Express.js, Tailwind CSS, MongoDB, MySQL, RESTful API Development, JWT Authentication, RBAC, Responsive Web Design, WebRTC, Socket.IO, Git, GitHub, Postman.',
        answerType: 'skills',
        priority: 10,
        context: 'full_stack',
      },
    ],
  },
  {
    category: 'skills',
    questions: ['API development?', 'Authentication?', 'Responsive design?', 'Real-time communication?'],
    answers: [
      {
        key: 'skills_concepts',
        answerText:
          'Reusable Components, CRUD Operations, RESTful API Development, API Testing, JWT Authentication, RBAC, Responsive Web Design, WebRTC, Socket.IO, Agile Workflows, Data Structures and Algorithms.',
        answerType: 'skills',
        priority: 10,
        context: 'core_concepts',
      },
    ],
  },

  // --- G. CERTIFICATIONS & ACHIEVEMENTS ---
  {
    category: 'certifications',
    questions: [
      'What certifications have you completed?',
      'Do you have a full-stack certification?',
      'Have you completed Java training?',
      'Do you have web designing certification?',
    ],
    answers: [
      {
        key: 'certifications_all',
        answerText:
          'Full-Stack Development — Sheryians Coding School (2024); Java Programming — Sheryians Coding School (2023); Web Designing Tools — Ypsilon IT Solution Pvt. Ltd. (2023).',
        answerType: 'text',
        priority: 10,
        context: 'all_certifications',
      },
    ],
  },
  {
    category: 'achievements',
    questions: ['What was your JEE percentile?', 'List your achievements.'],
    answers: [
      {
        key: 'jee_achievement',
        answerText: 'JEE Main percentile: 84.95.',
        answerType: 'text',
        priority: 10,
        context: 'jee_main',
      },
    ],
  },

  // --- H. ACTIVITIES & INTERESTS ---
  {
    category: 'activities',
    questions: ['Hackathon experience?', 'Describe your extracurricular activities.'],
    answers: [
      {
        key: 'hackathon_summary',
        answerText:
          'Collaborated with a team on responsive web applications using HTML, CSS, JavaScript and React.js for real-world consumer needs. Recognized among the top teams for clean UI/UX implementation, reusable component architecture and teamwork.',
        answerType: 'medium',
        priority: 10,
        context: 'hackathon',
      },
    ],
  },
  {
    category: 'activities',
    questions: ['What are your interests?', 'Hobbies and interests?'],
    answers: [
      { key: 'interests', answerText: 'Web Design, Problem Solving and Full-Stack Development.', answerType: 'text', priority: 10, context: 'canonical' },
    ],
  },

  // --- I. PROFESSIONAL SUMMARY & COMMON APPLICATION QUESTIONS ---
  {
    category: 'summary',
    questions: ['Tell me about yourself.', 'Tell us about yourself.', 'Introduce yourself.'],
    answers: [
      {
        key: 'about_short',
        answerText:
          'I am a 2026 B.Tech graduate in Information Technology with hands-on experience in full-stack web development using React.js, JavaScript, Node.js, Express.js and MongoDB.',
        answerType: 'short',
        priority: 8,
        context: 'short',
      },
      {
        key: 'about_medium',
        answerText:
          'I am a B.Tech graduate in Information Technology from Oriental College of Technology, Bhopal. I have practical experience developing responsive web applications, integrating REST APIs and working with databases. My projects include expense-sharing, e-commerce, educational and business websites. I am interested in frontend, backend and full-stack development.',
        answerType: 'medium',
        priority: 9,
        context: 'medium',
      },
      {
        key: 'about_detailed',
        answerText:
          'I am a 2026 B.Tech graduate in Information Technology from Oriental College of Technology, Bhopal. I have worked on full-stack and frontend development projects using React.js, JavaScript, Node.js, Express.js and MongoDB. My projects include SettleUp, an expense-sharing and settlement platform; IRAYA, a fashion e-commerce platform; Reffto, a robotics learning website; and Vexaro, a courier and logistics website. I enjoy problem-solving, building responsive applications and developing practical software solutions.',
        answerType: 'detailed',
        priority: 10,
        context: 'detailed',
      },
    ],
  },
  {
    category: 'common',
    questions: ['Why should we hire you?'],
    answers: [
      {
        key: 'why_hire_me',
        answerText:
          'I have a foundation in full-stack development and practical experience building web applications using modern technologies. I understand frontend development, API integration, database operations and responsive design. I am eager to learn, solve problems and contribute to the team\'s development goals.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: ['What are your strengths?'],
    answers: [
      {
        key: 'strengths',
        answerText:
          'My strengths include problem-solving, building responsive user interfaces, developing reusable components, learning new technologies and collaborating with teams to resolve technical issues.',
        answerType: 'medium',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: ['What are your career goals?'],
    answers: [
      {
        key: 'career_goals',
        answerText:
          'My goal is to grow as a software developer by building practical applications, strengthening my full-stack development skills and contributing to real-world software projects.',
        answerType: 'short',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: ['Are you comfortable working in a team?'],
    answers: [
      {
        key: 'teamwork',
        answerText:
          'Yes. I have collaborated with teams on web development projects and hackathon activities, including building responsive applications and resolving technical issues.',
        answerType: 'boolean',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
  {
    category: 'common',
    questions: ['Are you comfortable learning new technologies?'],
    answers: [
      {
        key: 'learning_new_tech',
        answerText:
          'Yes. I am comfortable learning new technologies and applying them to practical development tasks. I continuously work on improving my programming and application development skills.',
        answerType: 'boolean',
        priority: 10,
        context: 'canonical',
      },
    ],
  },
]);

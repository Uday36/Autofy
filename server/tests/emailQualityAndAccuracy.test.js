import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { describe, it } from 'node:test';
import { DATA_ORIGINS, RESUME_MIME_TYPES } from '../../shared/constants.js';
import {
  cleanPlainTextEmail,
  normalizePhoneNumber,
  normalizeProfileUrl,
  verifyGeneratedEmailQuality,
} from '../../shared/contactFormat.js';
import {
  buildAuthoritativeEmailSnapshot,
  buildJobToCandidateAlignment,
  classifyEmailIntentAndRole,
  generateApplicationEmail,
} from '../src/services/applicationEmailService.js';
import {
  refreshResumeDerivedProfile,
  uploadOrReplaceResume,
} from '../src/services/resumeService.js';
import { parseResumeText } from '../src/services/resumeParserService.js';

function withConnectedDb(fn) {
  return async () => {
    const prev = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      await fn();
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', { value: prev, configurable: true });
    }
  };
}

describe('Auto Email Quality, Contact Normalization & Resume Authority', () => {
  it('normalizes phone numbers (duplicate +91, missing spaces, truncated warnings) and cleans URLs/plain text', () => {
    assert.deepEqual(normalizePhoneNumber('+91 +91 8982174979'), { formatted: '+91 8982174979', warning: '' });
    assert.deepEqual(normalizePhoneNumber('91918982174979'), { formatted: '+91 8982174979', warning: '' });
    assert.deepEqual(normalizePhoneNumber('00918982174979'), { formatted: '+91 8982174979', warning: '' });
    assert.deepEqual(normalizePhoneNumber('8982174979'), { formatted: '+91 8982174979', warning: '' });
    assert.deepEqual(normalizePhoneNumber('+91\u00a08982174979'), { formatted: '+91 8982174979', warning: '' });

    const truncated = normalizePhoneNumber('+91 8982174');
    assert.match(truncated.warning, /missing digits/i);

    assert.equal(
      normalizeProfileUrl('https://https://portfolio-two-mu-thdvrbhxbc.vercel.app/?utm_source=chatgpt.com'),
      'https://portfolio-two-mu-thdvrbhxbc.vercel.app/'
    );
    assert.equal(
      normalizeProfileUrl('https://linkedin.com/in/udaysahuu?utm_source=chatgpt.com.'),
      'https://linkedin.com/in/udaysahuu'
    );

    const cleaned = cleanPlainTextEmail({
      subject: 'Subject: **Application for Backend Developer**  ',
      body: [
        'Subject: Application for Backend Developer',
        'Dear Hiring Team ,',
        '',
        '',
        'I built **SettleUp**\u00a0and can be reached at +91 +91 8982174979.',
        'Portfolio: https://portfolio-two-mu-thdvrbhxbc.vercel.app/?utm_source=chatgpt.com',
        'Portfolio: https://portfolio-two-mu-thdvrbhxbc.vercel.app/',
      ].join('\n'),
    });
    assert.equal(cleaned.subject, 'Application for Backend Developer');
    assert.doesNotMatch(cleaned.body, /\*\*|\u00a0|utm_source|\+91 \+91|Subject:/);
    assert.match(cleaned.body, /\+91 8982174979/);
    assert.equal(
      (cleaned.body.match(/portfolio-two-mu-thdvrbhxbc\.vercel\.app/g) || []).length,
      1
    );
  });

  it('makes latest uploaded resume authoritative over stale old-resume projects/skills and resolves ended employment', () => {
    const profileDoc = {
      personal: { fullName: 'Uday Sahu', email: 'usahu4996@gmail.com', phone: '+91 +91 8982174979' },
      links: {
        portfolio: 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/?utm_source=chatgpt.com',
        linkedin: 'https://linkedin.com/in/udaysahuu',
        github: 'https://github.com/Uday36',
      },
      skills: {
        technical: ['Java', 'Spring Boot', 'Node.js', 'Express.js', 'MongoDB', 'MySQL', 'Cloudinary'],
      },
      projects: [
        { name: 'Laundry Booking Platform', description: 'Built with MongoDB collections and Cloudinary.', source: DATA_ORIGINS.USER_CONFIRMED },
        { name: 'Vexaro', description: 'Courier and logistics website.', source: DATA_ORIGINS.MANUAL },
      ],
      internships: [
        {
          company: 'Codentrixx Innovation Solution Pvt. Ltd.',
          jobTitle: 'Software Developer Trainee/Intern',
          startDate: 'August 2026',
          endDate: '',
          current: true,
          source: DATA_ORIGINS.USER_CONFIRMED,
        },
      ],
      fieldOrigins: { 'personal.phone': DATA_ORIGINS.RESUME },
    };

    const resumeDoc = {
      uploadedAt: new Date('2026-12-30T10:00:00Z'),
      rawText: 'Uday Sahu\nJava, Spring Boot, Node.js, Express.js, MongoDB, MySQL, React\nSoftware Developer Trainee/Intern at Codentrixx Innovation Solution Pvt. Ltd. (August 2026 - December 2026)\nSettleUp — expense-sharing and settlement platform\nIRAYA — fashion e-commerce platform\nReffto — robotics and innovation educational website',
      parsedData: {
        fullName: 'Uday Sahu',
        email: 'usahu4996@gmail.com',
        phone: '8982174979',
        skills: ['Java', 'Spring Boot', 'Node.js', 'Express.js', 'MongoDB', 'MySQL', 'React'],
        experience: ['Software Developer Trainee/Intern at Codentrixx Innovation Solution Pvt. Ltd. (August 2026 - December 2026)'],
        projects: [
          'SettleUp — expense-sharing and settlement platform',
          'IRAYA — fashion e-commerce platform',
          'Reffto — robotics and innovation educational website',
        ],
      },
    };

    const { snapshot, excludedStaleProjects } = buildAuthoritativeEmailSnapshot({
      profileDoc,
      resumeDoc,
      nowDate: new Date('2026-12-31T00:00:00Z'),
    });

    // Phone & URL normalized
    assert.equal(snapshot.phone, '+91 8982174979');
    assert.equal(snapshot.links.portfolio, 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/');

    // Old synced project dropped, manual project & latest resume projects preserved!
    assert.ok(excludedStaleProjects.includes('Laundry Booking Platform'));
    const projNames = snapshot.projects.map((p) => p.name);
    assert.ok(!projNames.includes('Laundry Booking Platform'));
    assert.ok(projNames.includes('Vexaro'));
    assert.ok(projNames.includes('SettleUp'));
    assert.ok(projNames.includes('IRAYA'));
    assert.ok(projNames.includes('Reffto'));

    // Stale technology absent from latest resume excluded
    assert.ok(!snapshot.skills.includes('Cloudinary'));
    assert.ok(snapshot.skills.includes('Spring Boot'));

    // Conflicting `current: true` overridden by latest resume's December 2026 end date!
    const cod = snapshot.experience.find((e) => /codentrixx/i.test(e.company));
    assert.equal(cod.current, false);
    assert.equal(cod.status, 'previous');
    assert.equal(cod.endDate, 'December 2026');
  });

  it('classifies role-specific intents and ranks Backend vs Frontend skills properly without inventing vacancies', () => {
    const backend = classifyEmailIntentAndRole({ jobTitle: 'Backend Developer', jobDescription: 'Build Java and Spring Boot APIs with MySQL.' });
    assert.equal(backend.roleFocus, 'backend');
    assert.equal(backend.intent, 'job_application');
    assert.equal(backend.pretendVacancyExists, true);

    const frontend = classifyEmailIntentAndRole({ jobTitle: 'Frontend Developer', jobDescription: 'React and TypeScript UI development.' });
    assert.equal(frontend.roleFocus, 'frontend');

    const javaRole = classifyEmailIntentAndRole({ jobTitle: 'Java Developer', jobDescription: 'Core Java, Spring Boot, SQL.' });
    assert.equal(javaRole.roleFocus, 'java');

    const placement = classifyEmailIntentAndRole({ jobDescription: 'Checking about placement update for 2026 graduates at your company.' });
    assert.equal(placement.intent, 'placement_enquiry');
    assert.equal(placement.pretendVacancyExists, false);

    const referral = classifyEmailIntentAndRole({ jobDescription: 'Could you please consider a referral for a software role?' });
    assert.equal(referral.intent, 'referral_request');

    const followUp = classifyEmailIntentAndRole({ jobDescription: 'Quick follow-up regarding my application submitted last week.' });
    assert.equal(followUp.intent, 'recruiter_follow_up');

    const alignedBackend = buildJobToCandidateAlignment({
      jobTitle: 'Backend Developer',
      jobDescription: 'Seeking a developer with Java, Spring Boot, Node.js, MongoDB, and React experience.',
      snapshot: { skills: ['HTML', 'CSS', 'React', 'Java', 'Spring Boot', 'Node.js', 'MongoDB'] },
      roleFocus: 'backend',
    });
    assert.equal(alignedBackend.matchedEvidence.matchedSkills[0], 'Java');
    assert.ok(alignedBackend.matchedEvidence.matchedSkills.slice(0, 4).includes('Spring Boot'));
  });

  it('triggers one targeted regeneration when draft contains AI clichés, stale projects, or current-employment errors', withConnectedDb(async () => {
    let calls = 0;
    const seenCorrections = [];
    const res = await generateApplicationEmail(
      {
        userId: '507f1f77bcf86cd799439011',
        recipientEmail: 'hr@nvidia.example',
        jobTitle: 'Backend Developer',
        companyName: 'NVIDIA',
        jobDescription: 'Backend Developer working on Java, Spring Boot, Node.js, and MongoDB APIs.',
      },
      {
        ProfileModel: {
          findOne: () => ({
            lean: async () => ({
              personal: { fullName: 'Uday Sahu', email: 'usahu4996@gmail.com', phone: '+91 8982174979' },
              skills: { technical: ['Java', 'Spring Boot', 'Node.js', 'MongoDB', 'Cloudinary'] },
              projects: [
                { name: 'Laundry Booking Platform', description: 'Old project', source: DATA_ORIGINS.USER_CONFIRMED },
              ],
              internships: [
                {
                  company: 'Codentrixx Innovation Solution Pvt. Ltd.',
                  jobTitle: 'Software Developer Trainee/Intern',
                  startDate: 'August 2026',
                  endDate: 'December 2026',
                  current: false,
                },
              ],
            }),
          }),
        },
        ResumeModel: {
          findOne: () => ({
            select() { return this; },
            lean: async () => ({
              storedFileKey: 'gridfs:u1/latest.pdf',
              originalFileName: 'Uday_Latest.pdf',
              mimeType: RESUME_MIME_TYPES.PDF,
              uploadedAt: new Date('2026-12-30T10:00:00Z'),
              rawText: 'Java, Spring Boot, Node.js, MongoDB. SettleUp expense sharing platform. Codentrixx August 2026 - December 2026.',
              parsedData: {
                fullName: 'Uday Sahu',
                phone: '+91 8982174979',
                skills: ['Java', 'Spring Boot', 'Node.js', 'MongoDB'],
                projects: ['SettleUp — expense-sharing and settlement platform'],
                experience: ['Software Developer Trainee/Intern at Codentrixx Innovation Solution Pvt. Ltd. (August 2026 - December 2026)'],
              },
            }),
          }),
        },
        aiRunner: async ({ correctionIssues = [] }) => {
          calls += 1;
          seenCorrections.push(correctionIssues);
          if (calls === 1) {
            return {
              subject: 'Application for Backend Developer',
              body: 'Dear Hiring Team,\n\nI am reaching out regarding the placement update and opportunities at NVIDIA. I am currently working at Codentrixx Innovation Solution Pvt. Ltd. and built the Laundry Booking Platform.\n\nI look forward to the possibility of discussing how my technical background aligns with your team.\n\nRegards,\nUday Sahu',
            };
          }
          return {
            subject: 'Application for Backend Developer Position',
            body: 'Dear Hiring Team,\n\nI am interested in applying for the Backend Developer position. I have experience with Java, Spring Boot, Node.js and MongoDB.\n\nPreviously, I worked as a Software Developer Trainee/Intern at Codentrixx Innovation Solution Pvt. Ltd. from August 2026 to December 2026, and built SettleUp, an expense-sharing and settlement platform.\n\nI have attached my resume for your reference. Thank you for your time.\n\nRegards,\nUday Sahu',
          };
        },
      }
    );

    assert.equal(calls, 2);
    assert.equal(res.meta.revised, true);
    assert.ok(seenCorrections[1].some((m) => /Laundry Booking Platform/i.test(m)));
    assert.ok(seenCorrections[1].some((m) => /Codentrixx/i.test(m)));
    assert.ok(seenCorrections[1].some((m) => /i am reaching out regarding/i.test(m)));
    assert.doesNotMatch(res.body, /Laundry Booking|currently working|reaching out regarding/i);
    assert.match(res.body, /SettleUp/);
    assert.ok(res.resume.version);
  }));

  it('guards uploadOrReplaceResume against empty parses and refreshes resume-derived skills in refreshResumeDerivedProfile', withConnectedDb(async () => {
    await assert.rejects(
      () =>
        uploadOrReplaceResume(
          {
            userId: '507f1f77bcf86cd799439011',
            file: {
              originalname: 'broken.pdf',
              mimetype: RESUME_MIME_TYPES.PDF,
              buffer: Buffer.from('%PDF-1.4\n%empty\n'),
            },
          },
          {
            ResumeModel: {
              findOne: () => ({
                select: async () => ({
                  storedFileKey: 'existing.pdf',
                  parsedData: { fullName: 'Uday Sahu', skills: ['Java'], projects: ['SettleUp'] },
                }),
              }),
            },
            extractText: async () => 'unreadable gibberish',
            parseText: () => ({ parsedData: { fullName: '', skills: [], projects: [], experience: [], education: [] }, missingFields: [] }),
            saveFile: async () => { throw new Error('must not save'); },
          }
        ),
      (err) => err?.code === 'RESUME_PARSE_EMPTY' && err?.statusCode === 422
    );

    const profileDoc = {
      personal: {},
      links: {},
      summary: '',
      skills: { technical: ['Cloudinary', 'MongoDB'], programming: ['Java'] },
      fieldOrigins: { 'skills.technical': DATA_ORIGINS.RESUME },
      saved: false,
      async save() { this.saved = true; },
    };
    const refreshed = await refreshResumeDerivedProfile(
      {
        userId: '507f1f77bcf86cd799439011',
        parsedData: { skills: ['Java', 'Spring Boot', 'Node.js', 'MongoDB'] },
      },
      { ProfileModel: { findOne: async () => profileDoc } }
    );
    assert.equal(refreshed.updated, true);
    assert.deepEqual(profileDoc.skills.technical, ['Java', 'Spring Boot', 'Node.js', 'MongoDB']);
    assert.deepEqual(profileDoc.skills.programming, ['Java']);
    assert.equal(profileDoc.saved, true);
  }));

  it('detects stale AI phrasing, invented vacancies, and skill dumps cleanly in verifyGeneratedEmailQuality', () => {
    const check = verifyGeneratedEmailQuality({
      subject: 'Opportunity',
      body: 'I am applying for the open Senior Engineer position. I know Java, Spring, Node, Express, React, Angular, MongoDB, MySQL, Redis, Docker.',
      intent: 'general_enquiry',
      pretendVacancyExists: false,
    });
    assert.equal(check.critical, true);
    assert.ok(check.issues.some((i) => /vacancy/i.test(i)));
    assert.ok(check.issues.some((i) => /too many skills/i.test(i)));
  });

  it('parses spaced-letter PDF headings without corrupting normal text and populates all sections', () => {
    const raw = [
      'Uday Sahu',
      'usahu4996@gmail.com | +91 8982174979',
      'https://linkedin.com/in/udaysahuu | https://github.com/Uday36 | https://portfolio-two-mu-thdvrbhxbc.vercel.app/',
      'S U M M A R Y',
      'B.Tech Information Technology graduate building Java and React web applications.',
      'E X P E R I E N C E',
      'Software Developer Trainee/Intern | Codentrixx Innovation Solution Pvt. Ltd. Aug 2026 – Dec 2026',
      '• Built reusable React components and REST APIs.',
      'P R O J E C T S',
      'SettleUp — expense-sharing and group settlement platform.',
      'IRAYA — fashion e-commerce platform.',
      'E D U C A T I O N',
      'Oriental College of Technology, Bhopal — B.Tech in Information Technology (2022–2026)',
      'T E C H N I C A L S K I L L S',
      'Languages: Java, JavaScript, SQL.',
      'Databases/Tools: MongoDB, MySQL, Git, Vercel.',
      'A C T I V I T I E S',
      'Participated in college coding club.',
      'C E R T I F I C A T I O N S & A C H I E V E M E N T S',
      'Java Programming — Sheryians Coding School (2023)',
      'I N T E R E S T S',
      'Web development, reading.',
    ].join('\n');

    const { parsedData } = parseResumeText(raw);
    assert.match(parsedData.summary, /Java and React web applications/);
    assert.equal(parsedData.links.portfolio, 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/');
    assert.equal(parsedData.links.linkedin, 'https://linkedin.com/in/udaysahuu');
    assert.equal(parsedData.links.github, 'https://github.com/Uday36');
    assert.ok(parsedData.experience.some((e) => /Codentrixx/i.test(e)));
    assert.ok(parsedData.projects.some((p) => /SettleUp/i.test(p)));
    assert.ok(parsedData.projects.some((p) => /IRAYA/i.test(p)));
    assert.ok(parsedData.education.some((e) => /Oriental College/i.test(e)));
    assert.ok(parsedData.skills.includes('Java'));
    assert.ok(parsedData.skills.includes('SQL'));
    assert.ok(parsedData.skills.includes('Vercel'));
    assert.ok(!parsedData.skills.some((s) => /\.$/.test(s)));
    // _ignored boundaries must NOT bleed Activities into skills or Interests into certifications
    assert.ok(!parsedData.skills.some((s) => /coding club/i.test(s)));
    assert.ok(parsedData.certifications.some((c) => /Java Programming/i.test(c)));
    assert.ok(!parsedData.certifications.some((c) => /reading/i.test(c)));
    // Normal spaced text inside a sentence must remain untouched
    assert.match(parsedData.summary, /B\.Tech Information Technology graduate/);
  });

  it('rejects stale profile summary & weak first-word project fragments, honors underscore fieldOrigins, and overrides blank-company Codentrixx current status', () => {
    const profileDoc = {
      personal: { fullName: 'Uday Sahu', email: 'usahu4996@gmail.com', phone: '91918982174979' },
      links: { portfolio: 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/?utm_source=chatgpt.com' },
      summary: 'Working as a Software Developer at Codentrixx Innovation Solutions. Built a Laundry Booking Platform.',
      skills: { technical: ['Java', 'MongoDB'] },
      projects: [
        { name: 'Building separate customer and laundry', source: DATA_ORIGINS.USER_CONFIRMED },
        { name: 'Designing MongoDB collections for users, shops, services, bookings, and payments.', source: DATA_ORIGINS.USER_CONFIRMED },
        { name: 'Laundry Booking Platform | React.js, Node.js', source: DATA_ORIGINS.USER_CONFIRMED },
        { name: 'SettleUp', description: 'Expense sharing platform', source: DATA_ORIGINS.USER_CONFIRMED },
        { name: 'Vexaro', description: 'Courier and logistics website', source: DATA_ORIGINS.MANUAL },
      ],
      experience: [
        {
          company: '',
          jobTitle: 'Software Developer',
          startDate: '',
          endDate: '',
          current: true,
          responsibilities: ['Worked at Codentrixx Innovation Solutions on web apps.'],
          source: DATA_ORIGINS.USER_CONFIRMED,
        },
      ],
      fieldOrigins: {
        personal__phone: DATA_ORIGINS.RESUME,
        links__portfolio: DATA_ORIGINS.MANUAL,
        summary: DATA_ORIGINS.USER_CONFIRMED,
      },
    };

    const resumeDoc = {
      uploadedAt: new Date('2026-12-31T00:00:00Z'),
      rawText: 'Building reusable components. Designing APIs. SettleUp expense sharing platform. Software Developer Trainee/Intern | Codentrixx Innovation Solution Pvt. Ltd. Aug 2026 - Dec 2026',
      parsedData: {
        fullName: 'Uday Sahu',
        phone: '+91 8982174979',
        summary: '',
        skills: ['Java', 'MongoDB', 'React'],
        projects: ['SettleUp — expense-sharing and settlement platform'],
        experience: ['Software Developer Trainee/Intern | Codentrixx Innovation Solution Pvt. Ltd. Aug 2026 - Dec 2026'],
      },
    };

    const { snapshot, excludedStaleProjects } = buildAuthoritativeEmailSnapshot({
      profileDoc,
      resumeDoc,
      nowDate: new Date('2026-12-31T12:00:00Z'),
    });

    // Stale user_confirmed summary rejected (never falls back to Laundry Booking / Working as...)
    assert.equal(snapshot.summary, '');
    assert.ok(excludedStaleProjects.includes('Laundry Booking Platform'));

    // Broken sentence fragments rejected despite "building"/"designing" appearing in rawText
    const names = snapshot.projects.map((p) => p.name);
    assert.ok(!names.some((n) => /Building separate|Designing MongoDB|Laundry Booking/i.test(n)));
    assert.ok(names.includes('SettleUp'));
    assert.ok(names.includes('Vexaro')); // manual entry preserved!

    // Underscore-encoded fieldOrigins handled properly
    assert.equal(snapshot.phone, '+91 8982174979');
    assert.equal(snapshot.links.portfolio, 'https://portfolio-two-mu-thdvrbhxbc.vercel.app/');

    // Blank-company Codentrixx entry overridden to previous using explicit resume end date
    assert.equal(snapshot.experience[0].current, false);
    assert.equal(snapshot.experience[0].status, 'previous');
    assert.equal(snapshot.experience[0].endDate, 'Dec 2026');
  });

  it('preserves explicit manual summary even when a newer resume has an empty summary', () => {
    const { snapshot } = buildAuthoritativeEmailSnapshot({
      profileDoc: {
        summary: 'Backend developer focused on Java and REST APIs.',
        fieldOrigins: { summary: DATA_ORIGINS.MANUAL },
      },
      resumeDoc: {
        rawText: 'Java, SQL, Spring Boot',
        parsedData: { fullName: 'Uday Sahu', summary: '', skills: ['Java', 'SQL'] },
      },
    });
    assert.equal(snapshot.summary, 'Backend developer focused on Java and REST APIs.');
  });
});

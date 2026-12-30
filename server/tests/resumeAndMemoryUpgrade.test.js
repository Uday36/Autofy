import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { describe, it } from 'node:test';
import { ANSWER_SOURCES, DATA_ORIGINS } from '../../shared/constants.js';
import { toPublicResume } from '../src/models/Resume.js';
import { createAnswerMemory } from '../src/services/applicationAnswerService.js';
import { mapResumeToProfileDraft } from '../src/services/profileSyncService.js';
import {
  isInternshipEntry,
  parseEducationEntry,
  parseExperienceEntry,
} from '../src/services/resumeParserService.js';
import { refreshResumeDerivedProfile } from '../src/services/resumeService.js';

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

describe('Resume Parsing Accuracy — Education, Employment, Internships & Separation', () => {
  it('parses education degree, field, institution, dates, and CGPA without inventing missing values', () => {
    const edu = parseEducationEntry('B.Tech in Computer Science | IIT Indore | 2022 - 2026 | CGPA: 8.7/10');
    assert.equal(edu.degree, 'B.Tech');
    assert.equal(edu.field, 'Computer Science');
    assert.equal(edu.institution, 'IIT Indore');
    assert.equal(edu.startYear, '2022');
    assert.equal(edu.endYear, '2026');
    assert.equal(edu.grade, '8.7/10');

    const sparse = parseEducationEntry('Delhi Public School');
    assert.equal(sparse.institution, 'Delhi Public School');
    assert.equal(sparse.degree, '');
    assert.equal(sparse.grade, '');
  });

  it('distinguishes internships from full-time jobs and extracts company, title, and dates conservatively', () => {
    assert.equal(isInternshipEntry('Software Engineer Intern at FinStack (May 2024 - Aug 2024)'), true);
    assert.equal(isInternshipEntry('Software Engineer | Acme Corp | Jan 2023 - Present'), false);

    const intern = parseExperienceEntry('Backend Developer Intern | FinStack | May 2024 - Aug 2024');
    assert.equal(intern.isInternship, true);
    assert.equal(intern.employmentType, 'Internship');
    assert.equal(intern.jobTitle, 'Backend Developer Intern');
    assert.equal(intern.company, 'FinStack');
    assert.equal(intern.startDate, 'May 2024');
    assert.equal(intern.endDate, 'Aug 2024');
    assert.equal(intern.current, false);

    const fullTime = parseExperienceEntry('Software Engineer at Acme Corp (Jan 2023 - Present)');
    assert.equal(fullTime.isInternship, false);
    assert.equal(fullTime.jobTitle, 'Software Engineer');
    assert.equal(fullTime.company, 'Acme Corp');
    assert.equal(fullTime.startDate, 'Jan 2023');
    assert.equal(fullTime.endDate, '');
    assert.equal(fullTime.current, true);

    // mapResumeToProfileDraft must NEVER put internships inside full-time experience[]
    const draft = mapResumeToProfileDraft({
      experience: [
        'Backend Developer Intern | FinStack | May 2024 - Aug 2024',
        'Software Engineer at Acme Corp (Jan 2023 - Present)',
      ],
      projects: ['Autofy — Chrome extension autofill tool'],
    });
    assert.equal(draft.internships.length, 1);
    assert.equal(draft.experience.length, 1);
    assert.equal(draft.internships[0].company, 'FinStack');
    assert.equal(draft.experience[0].company, 'Acme Corp');
    assert.equal(draft.projects.length, 1);
  });
});

describe('Resume Re-Upload Sync & Versioning (Preserves Manual Data & Answer Memory)', () => {
  it('computes deterministic resumeVersion from sha256 and refreshes ONLY resume-derived profile fields', async () => {
    const pub1 = toPublicResume({ _id: 'r1', sha256: 'abcdef1234567890', originalFileName: 'v1.pdf', parsedData: {} });
    const pub2 = toPublicResume({ _id: 'r1', sha256: '9999991234567890', originalFileName: 'v2.pdf', parsedData: {} });
    assert.equal(pub1.resumeVersion, 'rv_abcdef123456');
    assert.notEqual(pub1.resumeVersion, pub2.resumeVersion);

    let saved = false;
    const profileDoc = {
      personal: { fullName: 'Old Resume Name', email: 'manual@example.com', phone: '', location: '' },
      links: { linkedin: '', github: '', portfolio: '' },
      summary: 'Old summary',
      fieldOrigins: {
        'personal.fullName': DATA_ORIGINS.RESUME,
        'personal.email': DATA_ORIGINS.MANUAL,
        summary: DATA_ORIGINS.USER_CONFIRMED,
      },
      education: [
        { institution: 'Old Resume College', source: DATA_ORIGINS.RESUME },
        { institution: 'Manual Cert Institute', source: DATA_ORIGINS.MANUAL },
      ],
      experience: [],
      internships: [],
      projects: [],
      certifications: [],
      achievements: [],
      languages: [],
      save: async () => { saved = true; },
    };

    const FakeProfileModel = {
      findOne: async () => profileDoc,
    };

    await withConnectedDb(async () => {
      const res = await refreshResumeDerivedProfile(
        {
          userId: 'u1',
          parsedData: {
            fullName: 'New Resume Name',
            email: 'newresume@example.com',
            summary: 'New summary',
            education: ['B.Tech in CS | New University | 2022 - 2026'],
          },
        },
        { ProfileModel: FakeProfileModel }
      );
      assert.equal(res.ok, true);
      assert.equal(res.updated, true);
      assert.equal(saved, true);
      // Resume-derived fullName & education updated!
      assert.equal(profileDoc.personal.fullName, 'New Resume Name');
      assert.equal(profileDoc.education.length, 2);
      assert.ok(profileDoc.education.some((e) => e.institution === 'Manual Cert Institute'));
      assert.ok(profileDoc.education.some((e) => e.institution === 'New University'));
      assert.ok(!profileDoc.education.some((e) => e.institution === 'Old Resume College'));
      // Manual & user_confirmed fields strictly preserved!
      assert.equal(profileDoc.personal.email, 'manual@example.com');
      assert.equal(profileDoc.summary, 'Old summary');
    })();
  });
});

describe('Answer Memory — Duplicate Prevention & In-Place Update', () => {
  it('updates an existing matching Answer Memory record instead of inserting conflicting duplicates', async () => {
    const records = [];
    const FakeMemoryModel = {
      find: () => ({
        sort() { return this; },
        limit() { return Promise.resolve(records); },
      }),
      create: async (data) => {
        const doc = {
          _id: `mem_${records.length + 1}`,
          ...data,
          async save() {
            this.updatedAt = new Date();
          },
        };
        records.push(doc);
        return doc;
      },
    };

    await withConnectedDb(async () => {
      const first = await createAnswerMemory(
        {
          userId: 'u1',
          questionText: 'What are your greatest strengths?',
          answerText: 'Debugging distributed systems.',
          source: ANSWER_SOURCES.USER_CUSTOM,
        },
        { MemoryModel: FakeMemoryModel }
      );
      assert.equal(records.length, 1);
      assert.equal(first.answerText, 'Debugging distributed systems.');

      const second = await createAnswerMemory(
        {
          userId: 'u1',
          questionText: 'What are your greatest strengths?',
          answerText: 'Debugging distributed APIs and clear technical writing.',
          source: ANSWER_SOURCES.USER_CUSTOM,
        },
        { MemoryModel: FakeMemoryModel }
      );
      assert.equal(records.length, 1, 'Expected in-place update without duplicate record');
      assert.equal(second.answerText, 'Debugging distributed APIs and clear technical writing.');
      assert.equal(second.verificationStatus, 'edited');
    })();
  });
});

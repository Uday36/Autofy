import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { attachAndVerifyFileOnInput, isTargetFileSlotSafe } from '../src/content/autofill/fileUploader.js';
import {
  __resetJobDocumentStoreForTests,
  buildCleanDocumentFileName,
  completeJobApplicationContext,
  createJobContextId,
  getJobDocumentBinding,
  resolveActiveResumeForContext,
  saveJobDocumentBinding,
  verifyDocumentForContext,
} from '../src/services/jobDocumentStore.js';
import {
  findDocumentFields,
  formatCoverLetterText,
  runContextCoverLetterAutomation,
  runContextResumeUpload,
} from '../src/popup/utils/documentAutomation.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extRoot = path.resolve(currentDir, '..');

function makeStorageArea() {
  const store = new Map();
  return {
    async get(key) {
      return store.has(key) ? { [key]: store.get(key) } : {};
    },
    async set(obj) {
      for (const [k, v] of Object.entries(obj)) store.set(k, v);
    },
    async remove(key) {
      store.delete(key);
    },
  };
}

describe('Global navigation, Home=Fill Application & Auto Apply discovery relocation', () => {
  it('renders a single permanent BottomNav with ONLY Auto Email and Auto Apply on all authenticated screens', () => {
    const navSrc = fs.readFileSync(path.resolve(extRoot, 'src/popup/components/layout/BottomNav.jsx'), 'utf8');
    const appSrc = fs.readFileSync(path.resolve(extRoot, 'src/popup/App.jsx'), 'utf8');

    assert.match(navSrc, /grid-cols-2/);
    assert.match(navSrc, /Auto Email/);
    assert.match(navSrc, /Auto Apply/);
    const renderedNav = navSrc.slice(navSrc.indexOf('return ('));
    assert.doesNotMatch(renderedNav, /Fill Application|Docs|Profile|Settings/);

    // Rendered outside <main> for every signed-in screen.
    const mainCloseIdx = appSrc.indexOf('</main>');
    const bottomNavIdx = appSrc.indexOf('<BottomNav');
    assert.ok(mainCloseIdx > 0 && bottomNavIdx > mainCloseIdx);
    assert.match(appSrc, /\{isSignedIn && \(\s*<BottomNav/);
  });

  it('keeps Home strictly focused on Fill Application (Tailor to Fill | Fill Application) with zero job listings', () => {
    const homeSrc = fs.readFileSync(path.resolve(extRoot, 'src/popup/components/home/HomeScreen.jsx'), 'utf8');
    const applySrc = fs.readFileSync(path.resolve(extRoot, 'src/popup/components/apply/AutoApplyScreen.jsx'), 'utf8');

    assert.match(homeSrc, /Tailor to Fill/);
    assert.match(homeSrc, /Fill Application/);
    assert.doesNotMatch(homeSrc, /discoverJobs|TopMatchCard|CompactJobCard|Closing soon|For you/);

    assert.match(applySrc, /discoverJobs/);
    assert.match(applySrc, /TopMatchCard/);
    assert.match(applySrc, /CompactJobCard/);
    assert.match(applySrc, /Closing soon/);
    assert.match(applySrc, /Saved/);
    assert.match(applySrc, /AgentProgressCard/);
  });
});

describe('Professional filenames & multi-job document isolation', () => {
  beforeEach(() => {
    __resetJobDocumentStoreForTests();
  });

  it('generates clean employer-facing PDF filenames with zero AI, tailoring, or Autofy labels', () => {
    assert.equal(
      buildCleanDocumentFileName({
        fullName: 'Uday Sahu',
        jobTitle: 'Frontend Developer',
        kind: 'resume',
      }),
      'Uday_Sahu_Frontend_Developer.pdf'
    );
    assert.equal(
      buildCleanDocumentFileName({
        fullName: 'Uday Sahu',
        jobTitle: 'Java Developer',
        kind: 'resume',
      }),
      'Uday_Sahu_Java_Developer.pdf'
    );
    assert.equal(
      buildCleanDocumentFileName({
        fullName: 'Uday Sahu',
        jobTitle: 'Frontend Developer',
        kind: 'cover_letter',
      }),
      'Uday_Sahu_Cover_Letter_Frontend_Developer.pdf'
    );
    assert.doesNotMatch(
      buildCleanDocumentFileName({
        fullName: 'Autofy AI Uday Sahu',
        jobTitle: 'Optimized Tailored Customized Backend Developer',
        kind: 'resume',
      }),
      /autofy|ai|optimized|tailored|customized|generated/i
    );
  });

  it('isolates Job A, Job B, and Job C documents strictly and restores original resume on completion', async () => {
    const storageArea = makeStorageArea();
    const originalResume = { id: 'orig_1', originalFileName: 'Uday_Sahu_Resume.pdf' };

    const jobAId = createJobContextId({
      url: 'https://company-a.com/jobs/101',
      companyName: 'Company A',
      jobTitle: 'Frontend Developer',
    });
    const jobBId = createJobContextId({
      url: 'https://company-b.com/jobs/202',
      companyName: 'Company B',
      jobTitle: 'Java Developer',
    });
    const jobCId = createJobContextId({
      url: 'https://company-c.com/jobs/303',
      companyName: 'Company C',
      jobTitle: 'Full Stack Developer',
    });

    await saveJobDocumentBinding(
      'user_1',
      {
        jobContextId: jobAId,
        companyName: 'Company A',
        jobTitle: 'Frontend Developer',
        originalResumeId: 'orig_1',
        originalResumeFileName: 'Uday_Sahu_Resume.pdf',
        useJobSpecificResume: true,
        jobSpecificResumeId: 'opt_A',
        jobSpecificResumeFileName: 'Uday_Sahu_Frontend_Developer.pdf',
        coverLetterId: 'cl_A',
        coverLetterText: 'Dear Company A,',
        coverLetterFileName: 'Uday_Sahu_Cover_Letter_Frontend_Developer.pdf',
      },
      { storageArea }
    );

    await saveJobDocumentBinding(
      'user_1',
      {
        jobContextId: jobBId,
        companyName: 'Company B',
        jobTitle: 'Java Developer',
        originalResumeId: 'orig_1',
        originalResumeFileName: 'Uday_Sahu_Resume.pdf',
        useJobSpecificResume: true,
        jobSpecificResumeId: 'opt_B',
        jobSpecificResumeFileName: 'Uday_Sahu_Java_Developer.pdf',
        coverLetterId: 'cl_B',
        coverLetterText: 'Dear Company B,',
        coverLetterFileName: 'Uday_Sahu_Cover_Letter_Java_Developer.pdf',
      },
      { storageArea }
    );

    // Job A gets Resume A; Job B gets Resume B; Job C (normal) gets Original Resume.
    const resA = await resolveActiveResumeForContext('user_1', jobAId, originalResume, { storageArea });
    const resB = await resolveActiveResumeForContext('user_1', jobBId, originalResume, { storageArea });
    const resC = await resolveActiveResumeForContext('user_1', jobCId, originalResume, { storageArea });

    assert.equal(resA.fileName, 'Uday_Sahu_Frontend_Developer.pdf');
    assert.equal(resA.optimizedResumeId, 'opt_A');
    assert.equal(resB.fileName, 'Uday_Sahu_Java_Developer.pdf');
    assert.equal(resB.optimizedResumeId, 'opt_B');
    assert.equal(resC.mode, 'original');
    assert.equal(resC.fileName, 'Uday_Sahu_Resume.pdf');

    // Cross-job & cross-user upload verification MUST fail closed!
    assert.equal(
      (await verifyDocumentForContext('user_1', { jobContextId: jobBId, optimizedResumeId: 'opt_A' }, { storageArea })).ok,
      false
    );
    assert.equal(
      (await verifyDocumentForContext('user_2', { jobContextId: jobAId, optimizedResumeId: 'opt_A' }, { storageArea })).ok,
      false
    );
    assert.equal(
      (await verifyDocumentForContext('user_1', { jobContextId: jobAId, optimizedResumeId: 'opt_A' }, { storageArea })).ok,
      true
    );

    // Completing Job A clears Job A's active temporary association, restores original as default,
    // and leaves Job B's association untouched!
    await completeJobApplicationContext('user_1', jobAId, { storageArea });
    const afterCompleteA = await resolveActiveResumeForContext('user_1', jobAId, originalResume, { storageArea });
    const afterCompleteB = await resolveActiveResumeForContext('user_1', jobBId, originalResume, { storageArea });
    const bindingA = await getJobDocumentBinding('user_1', jobAId, { storageArea });

    assert.equal(afterCompleteA.mode, 'original');
    assert.equal(afterCompleteA.fileName, 'Uday_Sahu_Resume.pdf');
    assert.equal(bindingA.status, 'completed');
    assert.equal(bindingA.coverLetterText, '');
    assert.equal(afterCompleteB.mode, 'job_specific');
    assert.equal(afterCompleteB.fileName, 'Uday_Sahu_Java_Developer.pdf');
  });
});

describe('Verified file upload & automatic cover letter generation', () => {
  it('blocks uploading resume into cover letter or transcript slots and verifies DataTransfer uploads', () => {
    const makeInput = (name, labelText, accept = '.pdf') => {
      const el = {
        tagName: 'INPUT',
        type: 'file',
        name,
        id: name,
        accept,
        files: [],
        getAttribute(attr) {
          if (attr === 'aria-label') return labelText;
          if (attr === 'name') return name;
          if (attr === 'id') return name;
          return null;
        },
        dispatchEvent() {},
      };
      return el;
    };

    const resumeEl = makeInput('resume_file', 'Upload Resume (PDF)');
    const coverEl = makeInput('cover_letter', 'Cover Letter (optional)');
    const transcriptEl = makeInput('transcript', 'Academic Transcript');

    assert.equal(isTargetFileSlotSafe(resumeEl, 'resume').ok, true);
    assert.equal(isTargetFileSlotSafe(coverEl, 'resume').ok, false);
    assert.equal(isTargetFileSlotSafe(transcriptEl, 'resume').ok, false);
    assert.equal(isTargetFileSlotSafe(coverEl, 'cover_letter').ok, true);
    assert.equal(isTargetFileSlotSafe(resumeEl, 'cover_letter').ok, false);

    class FakeDataTransfer {
      constructor() {
        this._items = [];
        this.items = { add: (f) => this._items.push(f) };
      }
      get files() {
        return this._items;
      }
    }
    class FakeFile {
      constructor(parts, name, opts) {
        this.name = name;
        this.type = opts?.type || '';
        this.size = parts[0]?.length || 0;
      }
    }

    const okRes = attachAndVerifyFileOnInput({
      fieldId: 'id:resume_file',
      fileKind: 'resume',
      fileName: 'Uday_Sahu_Frontend_Developer.pdf',
      mimeType: 'application/pdf',
      base64Data: Buffer.from('%PDF-1.4 fake-bytes').toString('base64'),
      resolveElement: () => resumeEl,
      DataTransferImpl: FakeDataTransfer,
      FileImpl: FakeFile,
      EventImpl: class {},
    });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.verified, true);
    assert.equal(okRes.fileName, 'Uday_Sahu_Frontend_Developer.pdf');

    // Site blocking programmatic files assignment -> returns clean manualFallback!
    const blockedEl = makeInput('resume_blocked', 'Upload Resume');
    Object.defineProperty(blockedEl, 'files', {
      get: () => [],
      set: () => {
        throw new Error('Not allowed');
      },
    });
    const blockedRes = attachAndVerifyFileOnInput({
      fieldId: 'id:resume_blocked',
      fileKind: 'resume',
      fileName: 'Uday_Sahu_Resume.pdf',
      mimeType: 'application/pdf',
      base64Data: Buffer.from('%PDF-1.4').toString('base64'),
      resolveElement: () => blockedEl,
      DataTransferImpl: FakeDataTransfer,
      FileImpl: FakeFile,
      EventImpl: class {},
    });
    assert.equal(blockedRes.ok, false);
    assert.equal(blockedRes.manualFallback, true);
  });

  it('automatically generates, fills text, and uploads/verifies cover letter PDFs for required & optional fields', async () => {
    const storageArea = makeStorageArea();
    const fields = findDocumentFields([
      { id: 'id:resume', label: 'Resume', type: 'file', category: 'resume_upload' },
      { id: 'id:cl_text', label: 'Cover Letter', type: 'textarea', category: 'cover_letter', required: false },
      { id: 'id:cl_file', label: 'Cover Letter PDF', type: 'file', category: 'cover_letter', required: false },
    ]);

    assert.equal(fields.hasCoverLetterField, true);
    assert.equal(fields.resumeUploadFields.length, 1);
    assert.equal(fields.coverLetterTextFields.length, 1);
    assert.equal(fields.coverLetterFileFields.length, 1);

    const uploaded = [];
    const clOut = await runContextCoverLetterAutomation({
      userId: 'u1',
      jobContextId: 'job_a',
      jobInfo: {
        jobTitle: 'Frontend Developer',
        companyName: 'Acme Corp',
        jobDescription: 'Build React and TypeScript interfaces for enterprise applications.',
      },
      candidateFullName: 'Uday Sahu',
      originalResume: { id: 'r1', originalFileName: 'Uday_Sahu_Resume.pdf' },
      targetTabId: 42,
      coverLetterTextFields: fields.coverLetterTextFields,
      coverLetterFileFields: fields.coverLetterFileFields,
      analyzeJob: async () => ({ ok: true, data: { analysis: { id: 'ja_1' } } }),
      generateLetter: async ({ jobAnalysisId }) => {
        assert.equal(jobAnalysisId, 'ja_1');
        return {
          ok: true,
          data: {
            coverLetter: {
              id: 'cl_1',
              letterContent: {
                salutation: 'Dear Acme Hiring Team,',
                paragraphs: ['I am excited to apply for the Frontend Developer role.'],
                signOff: 'Sincerely,',
                signatureName: 'Uday Sahu',
              },
            },
          },
        };
      },
      downloadLetterPdf: async () => ({
        ok: true,
        blob: new Blob(['%PDF-1.4 cover'], { type: 'application/pdf' }),
      }),
      uploadFile: async (_tabId, payload) => {
        uploaded.push(payload);
        return { ok: true, verified: true, fileName: payload.fileName };
      },
      storageArea,
    });

    assert.equal(clOut.ok, true);
    assert.match(clOut.text, /Dear Acme Hiring Team,/);
    assert.equal(clOut.fileName, 'Uday_Sahu_Cover_Letter_Frontend_Developer.pdf');
    assert.equal(clOut.fileResult.verified, true);
    assert.equal(uploaded[0].fileKind, 'cover_letter');
    assert.equal(uploaded[0].fileName, 'Uday_Sahu_Cover_Letter_Frontend_Developer.pdf');

    // Resume upload picks original resume when no job-specific resume was selected.
    const resOut = await runContextResumeUpload({
      userId: 'u1',
      jobContextId: 'job_a',
      originalResume: { id: 'r1', originalFileName: 'Uday_Sahu_Resume.pdf' },
      targetTabId: 42,
      resumeUploadFields: fields.resumeUploadFields,
      downloadOriginal: async () => ({
        ok: true,
        blob: new Blob(['%PDF-1.4 orig'], { type: 'application/pdf' }),
        fileName: 'Uday_Sahu_Resume.pdf',
      }),
      downloadJobSpecific: async () => {
        throw new Error('Must not download job-specific resume when normal mode is active');
      },
      uploadFile: async (_tabId, payload) => ({ ok: true, verified: true, fileName: payload.fileName }),
      storageArea,
    });
    assert.equal(resOut.verified, true);
    assert.equal(resOut.isJobSpecific, false);
    assert.equal(resOut.fileName, 'Uday_Sahu_Resume.pdf');

    assert.match(
      formatCoverLetterText({ salutation: 'Hi,', paragraphs: ['One', 'Two'], signOff: 'Best,', signatureName: 'Uday' }),
      /Hi,\n\nOne\n\nTwo\n\nBest,\nUday/
    );
  });
});

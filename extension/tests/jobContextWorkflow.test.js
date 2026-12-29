import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { extractJobDetailsFromDocument, findPortalApplyControl } from '../src/content/job/jobExtractor.js';
import {
  __resetJobContextStoreForTests,
  buildJobContextFingerprint,
  clearJobContextForTab,
  computeLocalSkillMatch,
  getRetainedJobContext,
  linkOpenerTabContext,
  saveJobContextForTab,
} from '../src/services/jobContextStore.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extRoot = path.resolve(currentDir, '..');

function makeSessionStorage() {
  const data = {};
  return {
    storage: {
      session: {
        async get(key) {
          return { [key]: data[key] };
        },
        async set(obj) {
          Object.assign(data, obj);
        },
        async remove(key) {
          delete data[key];
        },
      },
    },
  };
}

describe('Fill Application — Automatic Job Context, Cross-Page Continuity & Dual Mode', () => {
  beforeEach(() => {
    __resetJobContextStoreForTests();
  });

  it('extracts workMode, experience requirement, country, and Apply button label read-only', () => {
    let applyClicked = false;
    const applyBtn = {
      tagName: 'BUTTON',
      hidden: false,
      style: {},
      textContent: 'Quick Apply',
      getAttribute: () => null,
      click() { applyClicked = true; },
    };
    const doc = {
      title: 'Software Developer Internship — Boatigo',
      querySelector(sel) {
        if (sel === 'h1') return { textContent: 'Software Developer Internship', hidden: false, style: {}, getAttribute: () => null };
        if (sel === 'meta[property="og:site_name"]') return { getAttribute: () => 'Boatigo' };
        return null;
      },
      querySelectorAll(sel) {
        if (sel === 'script[type="application/ld+json"]') return [];
        if (sel === 'a, button, [role="button"]') return [applyBtn];
        if (sel === 'input, textarea, select') return [];
        if (sel === '#job-description') {
          return [{
            hidden: false,
            style: {},
            getAttribute: () => null,
            innerText: 'Location: Remote, India. Fresher internship. Looking for React, Node.js, TypeScript, REST APIs, PostgreSQL, and Python experience.',
          }];
        }
        return [];
      },
    };

    const res = extractJobDetailsFromDocument({
      doc,
      url: 'https://unstop.com/internships/software-developer-internship-boatigo-1871975',
    });

    assert.equal(res.ok, true);
    assert.equal(res.jobTitle, 'Software Developer Internship');
    assert.equal(res.companyName, 'Boatigo');
    assert.equal(res.workMode, 'Remote');
    assert.equal(res.country, 'India');
    assert.equal(res.experienceRequirement, 'Fresher');
    assert.equal(res.applyButtonLabel, 'Quick Apply');
    assert.equal(findPortalApplyControl(doc)?.label, 'Quick Apply');
    assert.equal(applyClicked, false); // Strictly read-only!
  });

  it('retains job context across same-origin route changes, external redirects when waiting, and new tabs', async () => {
    const chromeApi = makeSessionStorage();

    await saveJobContextForTab(
      10,
      {
        jobTitle: 'Software Developer Internship',
        companyName: 'Boatigo',
        sourceUrl: 'https://unstop.com/internships/software-developer-internship-boatigo-1871975',
        jobDescription: 'React Node.js PostgreSQL internship',
        waitingForForm: false,
      },
      { chromeApi, nowMs: 1000 }
    );

    // Same-origin SPA route change to /competitions/1871975/register keeps context!
    const sameSlug = await getRetainedJobContext(
      10,
      'https://unstop.com/competitions/1871975/register',
      { chromeApi, nowMs: 2000 }
    );
    assert.ok(sameSlug);
    assert.equal(sameSlug.companyName, 'Boatigo');

    // Unrelated external origin does NOT leak context when waitingForForm is false!
    const unrelated = await getRetainedJobContext(
      10,
      'https://freeconvert.com/mov-to-mp4',
      { chromeApi, nowMs: 2500 }
    );
    assert.equal(unrelated, null);

    // Different job slug on same portal does NOT reuse old Boatigo context!
    const diffJob = await getRetainedJobContext(
      10,
      'https://unstop.com/internships/other-job-9999999',
      { chromeApi, nowMs: 2600 }
    );
    assert.equal(diffJob, null);

    // When user clicks Fill Application (waitingForForm: true), external ATS redirect keeps context!
    await saveJobContextForTab(
      10,
      {
        jobTitle: 'Software Developer Internship',
        companyName: 'Boatigo',
        sourceUrl: 'https://unstop.com/internships/software-developer-internship-boatigo-1871975',
        waitingForForm: true,
      },
      { chromeApi, nowMs: 3000 }
    );
    const externalAts = await getRetainedJobContext(
      10,
      'https://jobs.lever.co/boatigo/apply',
      { chromeApi, nowMs: 4000 }
    );
    assert.ok(externalAts);
    assert.equal(externalAts.companyName, 'Boatigo');

    // New tab opened via Apply (openerTabId handoff) inherits context cleanly!
    await linkOpenerTabContext(25, 10, { chromeApi, nowMs: 5000 });
    const childCtx = await getRetainedJobContext(
      25,
      'https://careers.boatigo.com/apply',
      { chromeApi, nowMs: 6000 }
    );
    assert.ok(childCtx);
    assert.equal(childCtx.companyName, 'Boatigo');
    assert.equal(childCtx.inheritedFromTabId, 10);

    await clearJobContextForTab(10, { chromeApi });
    assert.equal(await getRetainedJobContext(10, 'https://unstop.com/competitions/1871975/register', { chromeApi, nowMs: 7000 }), null);
  });

  it('deduplicates job context fingerprints cleanly', () => {
    const a = buildJobContextFingerprint({
      url: 'https://unstop.com/jobs/123?utm_source=feed#top',
      jobTitle: 'Backend Dev',
      companyName: 'Acme',
      jobDescription: 'x'.repeat(120),
    });
    const b = buildJobContextFingerprint({
      url: 'https://unstop.com/jobs/123',
      jobTitle: 'backend dev',
      companyName: 'acme',
      jobDescription: 'x'.repeat(150),
    });
    assert.equal(a, b);
  });

  it('computes honest local skill matches without confusing Java/JavaScript or React/React Native', () => {
    const jd = 'We need React Native, Node.js, JavaScript, REST APIs, PostgreSQL, and Python experience.';
    const profile = {
      skills: {
        programming: ['Java', 'JavaScript'],
        frameworks: ['React Native', 'Node.js'],
        technical: ['REST APIs'],
        databases: ['PostgreSQL'],
      },
    };
    const match = computeLocalSkillMatch(jd, profile, null);
    assert.ok(match.matched.includes('React Native'));
    assert.ok(match.matched.includes('JavaScript'));
    assert.ok(match.matched.includes('Node.js'));
    assert.ok(match.matched.includes('REST APIs'));
    assert.ok(match.matched.includes('PostgreSQL'));
    assert.ok(match.missing.includes('Python'));
    assert.equal(match.matched.includes('React'), false); // Must NOT fire from "React Native" alone!
    assert.equal(match.matched.includes('Java'), false); // Must NOT fire from "JavaScript" alone!
    assert.equal(match.matched.length, 5);
    assert.equal(match.total, 6);
    assert.equal(match.label, 'Strong');
  });

  it('wires JobContextScreen, Tailor & Apply review, original-resume safety, and App.jsx cleanly', () => {
    const jobSrc = fs.readFileSync(path.resolve(extRoot, 'src/popup/components/fill/JobContextScreen.jsx'), 'utf8');
    const appSrc = fs.readFileSync(path.resolve(extRoot, 'src/popup/App.jsx'), 'utf8');
    const swSrc = fs.readFileSync(path.resolve(extRoot, 'src/background/serviceWorker.js'), 'utf8');
    const csSrc = fs.readFileSync(path.resolve(extRoot, 'src/content/contentScript.js'), 'utf8');

    assert.match(jobSrc, /Optimize Resume for This Job/);
    assert.match(jobSrc, /Continue Without Resume Optimization/);
    assert.match(jobSrc, /You have/);
    assert.match(jobSrc, /See the description/);
    assert.match(jobSrc, /Original resume stays unchanged/);
    assert.match(jobSrc, /analyzeJobDescription/);
    assert.match(jobSrc, /generateOptimizedResume/);
    assert.match(jobSrc, /downloadOptimizedResumePdf/);
    assert.match(jobSrc, /Waiting for the form/);
    assert.match(jobSrc, /Show me/);
    assert.doesNotMatch(jobSrc, /Rezifi|Last free application|Autofy_Tailored/i);

    assert.match(appSrc, /<JobContextScreen/);
    assert.match(appSrc, /getRetainedJobContext/);
    assert.match(appSrc, /saveJobContextForTab/);
    assert.match(appSrc, /user=\{authState\.user\}/); // Verifies ReferenceError fix on ProfileHubScreen!
    assert.match(swSrc, /linkOpenerTabContext/);
    assert.match(csSrc, /JOB_FOCUS_APPLY_CONTROL/);
  });
});

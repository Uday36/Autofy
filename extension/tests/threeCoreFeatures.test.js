import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { API_PATHS, EXTENSION_MESSAGES } from '../../shared/constants.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

function readExt(relPath) {
  return fs.readFileSync(path.resolve(extensionRoot, relPath), 'utf8');
}

describe('Three Core Features Redesign — Home, Auto Email & Auto Apply wiring', () => {
  it('renders exactly three primary actions on Home without repeating Profile/Docs content', () => {
    const homeSrc = readExt('src/popup/components/home/HomeScreen.jsx');
    const appSrc = readExt('src/popup/App.jsx');

    assert.match(homeSrc, /id:\s*'fill'/);
    assert.match(homeSrc, /title:\s*'Fill Application'/);
    assert.match(homeSrc, /id:\s*'email'/);
    assert.match(homeSrc, /title:\s*'Auto Email'/);
    assert.match(homeSrc, /id:\s*'apply'/);
    assert.match(homeSrc, /title:\s*'Auto Apply'/);
    assert.doesNotMatch(homeSrc, /Profile Readiness|Saved Answers|Recent Applications|Docs &amp; AI/i);

    assert.match(appSrc, /homeFeature === 'fill'/);
    assert.match(appSrc, /homeFeature === 'email'/);
    assert.match(appSrc, /homeFeature === 'apply'/);
    assert.match(appSrc, /<HomeScreen/);
    assert.match(appSrc, /<AutoEmailScreen/);
    assert.match(appSrc, /<AutoApplyScreen/);
  });

  it('wires Auto Email Gmail compose-only draft flow and Auto Apply real discovery handoff', () => {
    const emailSrc = readExt('src/popup/components/email/AutoEmailScreen.jsx');
    const applySrc = readExt('src/popup/components/apply/AutoApplyScreen.jsx');
    const gmailAuthSrc = readExt('src/services/gmailAuth.js');
    const swSrc = readExt('src/background/serviceWorker.js');
    const apiSrc = readExt('src/services/api.js');

    assert.equal(API_PATHS.APPLICATION_EMAIL_GENERATE, '/api/application-emails/generate');
    assert.equal(API_PATHS.APPLICATION_EMAIL_GMAIL_DRAFT, '/api/application-emails/gmail-draft');
    assert.equal(API_PATHS.JOB_DISCOVER, '/api/jobs/discover');
    assert.equal(EXTENSION_MESSAGES.GMAIL_CONNECT, 'AUTOFY_GMAIL_CONNECT');

    assert.match(gmailAuthSrc, /https:\/\/www\.googleapis\.com\/auth\/gmail\.compose/);
    assert.doesNotMatch(gmailAuthSrc, /gmail\.modify|gmail\.send|mail\.google\.com/);
    assert.match(swSrc, /GMAIL_CONNECT/);
    assert.match(emailSrc, /Create Gmail Draft/);
    assert.match(emailSrc, /Open Gmail Drafts/);
    assert.match(applySrc, /discoverJobs/);
    assert.match(applySrc, /Apply on Official Site/);
    assert.match(applySrc, /onStartFillOnNewTab/);
    assert.match(apiSrc, /export function generateApplicationEmail/);
    assert.match(apiSrc, /export function createGmailDraft/);
    assert.match(apiSrc, /export function discoverJobs/);
  });

  it('verifies final integration audit fixes (Auto+AI consent, numeric memory limit, resume sync, Google Forms expectedType)', () => {
    const fillSrc = readExt('src/popup/components/fill/FillScreen.jsx');
    const emailSrc = readExt('src/popup/components/email/AutoEmailScreen.jsx');
    const appSrc = readExt('src/popup/App.jsx');
    const gfHelperSrc = readExt('src/content/engine/googleFormsHelper.js');
    const controllerSrc = readExt('src/content/autofill/autofillController.js');

    // Numeric limit passed to fetchAnswerMemories (never { limit: 100 }).
    assert.match(fillSrc, /fetchAnswerMemories\(100\)/);
    assert.doesNotMatch(fillSrc, /fetchAnswerMemories\(\{/);
    assert.match(fillSrc, /Enable in Settings/);

    // AutoEmailScreen keeps resumeInfo synced if resume prop arrives after mount.
    assert.match(emailSrc, /useEffect\(\(\) => \{\s*if \(resume\)/);

    // First-time consent enables Auto + AI as default mode.
    assert.match(appSrc, /autofillConsentGranted:\s*true,\s*autofillMode:\s*AUTOFILL_MODES\.AUTO_WITH_AI_ANSWERS,\s*aiAnswersOptIn:\s*AI_ANSWERS_AVAILABLE/);

    // Google Forms locator respects expectedType before falling back to text input.
    assert.match(gfHelperSrc, /if \(expectedType === 'radio-group'\)/);
    assert.match(gfHelperSrc, /if \(expectedType === 'custom-select'\)/);
    assert.match(gfHelperSrc, /if \(expectedType === 'checkbox-group'\)/);
    assert.match(controllerSrc, /resolveElement\(item\.fieldId,\s*doc,\s*\{\s*expectedType:/);
  });
});

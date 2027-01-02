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
  it('wires Home = Fill Application (two modes), global BottomNav (Auto Email | Auto Apply), and job discovery in Auto Apply', () => {
    const homeSrc = readExt('src/popup/components/home/HomeScreen.jsx');
    const bottomNavSrc = readExt('src/popup/components/layout/BottomNav.jsx');
    const applySrc = readExt('src/popup/components/apply/AutoApplyScreen.jsx');
    const cardSrc = readExt('src/popup/components/home/JobCard.jsx');
    const fillSrc = readExt('src/popup/components/fill/FillScreen.jsx');
    const appSrc = readExt('src/popup/App.jsx');

    // Home = single Fill Application action only (no Tailor to Fill, no job listings)
    assert.doesNotMatch(homeSrc, /Tailor to Fill/);
    assert.match(homeSrc, /Fill Application/);
    assert.doesNotMatch(homeSrc, /discoverJobs|Needs Your Input|Profile Readiness/i);

    // Auto Apply owns ALL job discovery
    assert.match(applySrc, /For you/);
    assert.match(applySrc, /Saved/);
    assert.match(applySrc, /discoverJobs/);
    assert.match(cardSrc, /Top match/);
    assert.match(cardSrc, /Open job/);
    assert.doesNotMatch(applySrc, /19,146|19146|19,161|19161/);

    // Global permanent BottomNav with ONLY Auto Email | Auto Apply
    assert.match(bottomNavSrc, /Auto Email/);
    assert.match(bottomNavSrc, /Auto Apply/);
    assert.match(appSrc, /<BottomNav/);

    assert.match(fillSrc, /Application form found/);
    assert.match(fillSrc, /We fill it from your résumé\./);
    assert.match(fillSrc, /Goes in with/);
    assert.match(fillSrc, /Fill application →/);

    assert.match(appSrc, /<HomeScreen/);
    assert.match(appSrc, /<AutoEmailScreen/);
    assert.match(appSrc, /<AutoApplyScreen/);
    assert.match(appSrc, /isFillView/);
  });

  it('wires Auto Email direct gmail.send flow and Auto Apply real discovery handoff', () => {
    const emailSrc = readExt('src/popup/components/email/AutoEmailScreen.jsx');
    const applySrc = readExt('src/popup/components/apply/AutoApplyScreen.jsx');
    const gmailAuthSrc = readExt('src/services/gmailAuth.js');
    const swSrc = readExt('src/background/serviceWorker.js');
    const apiSrc = readExt('src/services/api.js');

    assert.equal(API_PATHS.APPLICATION_EMAIL_GENERATE, '/api/application-emails/generate');
    assert.equal(API_PATHS.APPLICATION_EMAIL_GMAIL_SEND, '/api/application-emails/gmail-send');
    assert.equal(API_PATHS.JOB_DISCOVER, '/api/jobs/discover');
    assert.equal(EXTENSION_MESSAGES.GMAIL_CONNECT, 'AUTOFY_GMAIL_CONNECT');
    assert.equal(EXTENSION_MESSAGES.GMAIL_SEND_EMAIL, 'AUTOFY_GMAIL_SEND_EMAIL');

    assert.match(gmailAuthSrc, /https:\/\/www\.googleapis\.com\/auth\/gmail\.send/);
    assert.doesNotMatch(gmailAuthSrc, /gmail\.compose|gmail\.modify|mail\.google\.com/);
    assert.match(swSrc, /GMAIL_CONNECT/);
    assert.match(swSrc, /GMAIL_SEND_EMAIL/);
    const emailHelpersSrc = readExt('src/popup/utils/emailHelpers.js');
    assert.match(emailSrc, /formatQueueSendButtonLabel/);
    assert.match(emailHelpersSrc, /'Send Email'/);
    assert.match(emailHelpersSrc, /Send All Emails \(/);
    assert.match(emailSrc, /Sending \{sendProgress\.current\} of \{sendProgress\.total\}\.\.\./);
    assert.doesNotMatch(emailSrc, /Create Gmail Draft|Creating Gmail draft|Open Gmail Drafts/);
    assert.match(applySrc, /discoverJobs/);
    assert.match(applySrc, /runAutonomousApplication/);
    assert.match(applySrc, /AgentProgressCard/);
    assert.match(applySrc, /onStartFillOnNewTab/);
    assert.match(apiSrc, /export function generateApplicationEmail/);
    assert.match(apiSrc, /export function sendGmailEmail/);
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

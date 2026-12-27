import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { FIELD_CATEGORIES } from '../../shared/constants.js';
import {
  buildManifestForConfig,
  isReleaseBuildEnabled,
  validateExtensionBuildConfig,
} from '../scripts/buildHelpers.js';
import { selectAdapterForUrl } from '../src/content/adapters/index.js';
import { findMatchingSelectOption } from '../src/content/autofill/fieldFiller.js';
import { MATCH_STATUS } from '../src/content/autofill/autofillConstants.js';
import { buildAutofillPlan } from '../src/content/autofill/fieldMatcher.js';
import { classifyField } from '../src/content/engine/fieldClassifier.js';
import { inspectNavigationControls } from '../src/content/multipage/stepDetector.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

describe('Priority 9A — Release build safety & manifest host_permissions', () => {
  it('keeps dev builds working with localhost fallback and rejects unsafe release configs', () => {
    assert.equal(isReleaseBuildEnabled('1'), true);
    assert.equal(isReleaseBuildEnabled('true'), true);
    assert.equal(isReleaseBuildEnabled('0'), false);
    assert.equal(isReleaseBuildEnabled(''), false);

    // Dev mode preserves localhost default.
    const devConfig = validateExtensionBuildConfig({ releaseMode: false });
    assert.equal(devConfig.apiBaseUrl, 'http://localhost:5000');
    assert.equal(devConfig.hostPermission, 'http://localhost:5000/*');

    // Release mode rejects missing URL, http://, localhost, 127.0.0.1, ::1, and missing Google Client ID.
    assert.throws(
      () => validateExtensionBuildConfig({ apiBaseUrl: '', googleClientId: 'cid', releaseMode: true }),
      /required/i
    );
    assert.throws(
      () => validateExtensionBuildConfig({ apiBaseUrl: 'http://api.example.com', googleClientId: 'cid', releaseMode: true }),
      /HTTPS/i
    );
    assert.throws(
      () => validateExtensionBuildConfig({ apiBaseUrl: 'https://localhost:5000', googleClientId: 'cid', releaseMode: true }),
      /localhost/i
    );
    assert.throws(
      () => validateExtensionBuildConfig({ apiBaseUrl: 'https://127.0.0.1:5000', googleClientId: 'cid', releaseMode: true }),
      /localhost|127\.0\.0\.1/i
    );
    assert.throws(
      () => validateExtensionBuildConfig({ apiBaseUrl: 'https://api.example.com', googleClientId: '', releaseMode: true }),
      /VITE_GOOGLE_CLIENT_ID/i
    );

    // Valid release build generates exact HTTPS host permission and zero localhost entries.
    const relConfig = validateExtensionBuildConfig({
      apiBaseUrl: 'https://api.example.com/v1',
      googleClientId: '12345.apps.googleusercontent.com',
      releaseMode: true,
    });
    assert.equal(relConfig.apiOrigin, 'https://api.example.com');
    assert.equal(relConfig.hostPermission, 'https://api.example.com/*');

    const baseManifest = {
      manifest_version: 3,
      permissions: ['activeTab', 'identity', 'scripting', 'storage'],
      host_permissions: ['http://localhost:5000/*'],
    };
    const relManifest = buildManifestForConfig(baseManifest, relConfig);
    assert.deepEqual(relManifest.host_permissions, ['https://api.example.com/*']);
    assert.deepEqual(relManifest.permissions, baseManifest.permissions);
    // Does not mutate source manifest object.
    assert.deepEqual(baseManifest.host_permissions, ['http://localhost:5000/*']);
  });
});

describe('Priority 9A — ATS adapter recognition & honest verification flags', () => {
  it('recognizes Workable/Apna and separates genericVerified from adapterVerified', () => {
    for (const url of [
      'https://apply.workable.com/acme/j/123/',
      'https://careers.apna.co/_/j/B5820BBA78/apply/',
      'https://boards.greenhouse.io/acme/jobs/1',
      'https://jobs.lever.co/acme/1',
      'https://acme.wd3.myworkdayjobs.com/careers',
    ]) {
      const adapter = selectAdapterForUrl(url);
      assert.notEqual(adapter.id, 'generic', `Expected dedicated wrapper for ${url}`);
      assert.equal(adapter.genericVerified, true);
      assert.equal(adapter.adapterVerified, false);
      assert.equal(adapter.tested, false);
    }

    const fallback = selectAdapterForUrl('https://custom.example.com/jobs/apply');
    assert.equal(fallback.id, 'generic');
    assert.equal(fallback.genericVerified, true);
    assert.equal(fallback.adapterVerified, false);
  });
});

describe('Priority 9A — File classification, Shadow DOM nav detection & select optimization', () => {
  it('does not classify unknown file inputs as RESUME_UPLOAD while keeping them manual', () => {
    const unknownFile = classifyField({
      type: 'file',
      label: 'Upload Transcript',
      name: 'transcript',
      id: 'transcript_file',
      labelConfidence: 0.9,
    });
    assert.equal(unknownFile.category, FIELD_CATEGORIES.UNKNOWN);

    const resumeFile = classifyField({
      type: 'file',
      label: 'Upload Resume',
      name: 'resume',
      id: 'resume_file',
      labelConfidence: 0.95,
    });
    assert.equal(resumeFile.category, FIELD_CATEGORIES.RESUME_UPLOAD);

    const plan = buildAutofillPlan({
      fields: [
        {
          id: 'id:transcript_file',
          label: 'Upload Transcript',
          name: 'transcript',
          type: 'file',
          category: unknownFile.category,
        },
      ],
      profile: { personal: { fullName: 'Jane Doe' } },
    });
    assert.equal(plan[0].status, MATCH_STATUS.MANUAL_ACTION_REQUIRED);
    assert.equal(plan[0].approved, false);
  });

  it('finds navigation/submit buttons inside open Shadow DOM and same-origin iframes without clicking', () => {
    let clicked = false;
    const shadowNext = {
      tagName: 'BUTTON',
      textContent: 'Save & Continue',
      hidden: false,
      style: {},
      parentElement: null,
      getAttribute: () => null,
      click() {
        clicked = true;
      },
    };
    const shadowRoot = {
      querySelectorAll(sel) {
        if (sel.includes('button')) return [shadowNext];
        return [];
      },
    };
    const shadowHost = { shadowRoot };

    const iframeSubmit = {
      tagName: 'BUTTON',
      textContent: 'Submit Application',
      hidden: false,
      style: {},
      parentElement: null,
      getAttribute: () => null,
      click() {
        clicked = true;
      },
    };
    const iframeDoc = {
      querySelectorAll(sel) {
        if (sel.includes('button')) return [iframeSubmit];
        return [];
      },
    };
    const iframeEl = { contentDocument: iframeDoc };

    const doc = {
      querySelectorAll(sel) {
        if (sel === '*') return [shadowHost];
        if (sel === 'iframe') return [iframeEl];
        return [];
      },
    };

    const nav = inspectNavigationControls(doc);
    assert.equal(nav.hasNextControl, true);
    assert.equal(nav.nextControlLabel, 'Save & Continue');
    assert.equal(nav.hasSubmitControl, true);
    assert.equal(nav.submitControlLabel, 'Submit Application');
    assert.equal(clicked, false);
  });

  it('matches native select options in a single pass, skips disabled options, and handles large lists', () => {
    const disabledExact = { value: 'IN', textContent: 'India', disabled: true };
    const activeExact = { value: 'india', textContent: 'India', disabled: false };
    const fillerOptions = Array.from({ length: 3500 }, (_, idx) => ({
      value: `opt_${idx}`,
      textContent: `University ${idx}`,
      disabled: false,
    }));

    const selectEl = { options: [disabledExact, ...fillerOptions, activeExact] };
    assert.equal(findMatchingSelectOption(selectEl, 'India'), activeExact);

    const synSelect = {
      options: [
        { value: 'b_tech', textContent: 'Bachelor of Technology', disabled: false },
        { value: 'm_tech', textContent: 'Master of Technology', disabled: false },
      ],
    };
    assert.equal(findMatchingSelectOption(synSelect, 'B.Tech').value, 'b_tech');

    const ambiguousPartial = {
      options: [
        { value: '1', textContent: 'State University North', disabled: false },
        { value: '2', textContent: 'State University South', disabled: false },
      ],
    };
    assert.equal(findMatchingSelectOption(ambiguousPartial, 'State'), null);
  });

  it('confirms unused legacy popup components were removed', () => {
    for (const rel of [
      'src/popup/components/assistant/AssistantScreen.jsx',
      'src/popup/components/assistant/AutofillResultSummary.jsx',
      'src/popup/components/assistant/DetectedFieldsList.jsx',
      'src/popup/components/dashboard/DashboardScreen.jsx',
      'src/popup/components/profile/SavedAnswersPlaceholder.jsx',
    ]) {
      assert.equal(fs.existsSync(path.resolve(extensionRoot, rel)), false, `${rel} should be removed`);
    }
  });
});

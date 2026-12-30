import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  BANNER_AUTO_DISMISS_MS,
  getBannerAutoDismissMs,
  getNextMenuIndex,
} from '../src/popup/utils/uiHelpers.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

function readPopupFile(relPath) {
  return fs.readFileSync(path.resolve(extensionRoot, 'src/popup', relPath), 'utf8');
}

describe('Priority 7 P0 + P1 UI helpers', () => {
  it('auto-dismisses transient success banners after 3.5s and keeps errors persistent', () => {
    assert.ok(BANNER_AUTO_DISMISS_MS >= 3000 && BANNER_AUTO_DISMISS_MS <= 4000);
    assert.equal(getBannerAutoDismissMs('success'), BANNER_AUTO_DISMISS_MS);
    assert.equal(getBannerAutoDismissMs('error'), 0);
    assert.equal(getBannerAutoDismissMs('warning'), 0);
    assert.equal(getBannerAutoDismissMs('info'), 0);
    assert.equal(getBannerAutoDismissMs('success', 0), 0);
    assert.equal(getBannerAutoDismissMs('info', 2000), 2000);
    assert.equal(getBannerAutoDismissMs('success', -50), 0);
  });

  it('computes wrapping roving menu indices for keyboard navigation', () => {
    assert.equal(getNextMenuIndex(0, 'ArrowDown', 3), 1);
    assert.equal(getNextMenuIndex(2, 'ArrowDown', 3), 0);
    assert.equal(getNextMenuIndex(0, 'ArrowUp', 3), 2);
    assert.equal(getNextMenuIndex(2, 'ArrowUp', 3), 1);
    assert.equal(getNextMenuIndex(1, 'Home', 3), 0);
    assert.equal(getNextMenuIndex(0, 'End', 3), 2);
    assert.equal(getNextMenuIndex(-1, 'ArrowDown', 3), 1);
    assert.equal(getNextMenuIndex(0, 'ArrowDown', 0), -1);
  });
});

describe('Priority 7 P0 + P1 regression checks', () => {
  it('uses parent tab navigation and embedded flags in Docs and Profile hubs', () => {
    const docsSrc = readPopupFile('components/docs/DocsScreen.jsx');
    const jobSrc = readPopupFile('components/assistant/JobAnalysisPanel.jsx');
    const optSrc = readPopupFile('components/assistant/OptimizedResumePanel.jsx');
    const clSrc = readPopupFile('components/assistant/CoverLetterPanel.jsx');
    const profileHubSrc = readPopupFile('components/profile/ProfileHubScreen.jsx');
    const profileSrc = readPopupFile('components/profile/ProfilePanel.jsx');
    const resumeSrc = readPopupFile('components/ResumePanel.jsx');

    assert.match(docsSrc, /embedded/);
    assert.match(docsSrc, /onSwitchTab=\{handleSwitchTab\}/);
    assert.match(jobSrc, /if \(onSwitchTab\)/);
    assert.match(jobSrc, /!embedded && \(/);
    assert.match(optSrc, /embedded = false/);
    assert.match(clSrc, /embedded = false/);

    assert.match(profileHubSrc, /<ProfilePanel[\s\S]*?embedded/);
    assert.match(profileHubSrc, /<ResumePanel[\s\S]*?embedded/);
    assert.match(profileSrc, /!embedded && onBack/);
    assert.match(resumeSrc, /!embedded && onBack/);
  });

  it('handles 401 onUnauthorized consistently in SettingsScreen and all AnswerMemory mutations', () => {
    const appSrc = readPopupFile('App.jsx');
    const settingsSrc = readPopupFile('components/settings/SettingsScreen.jsx');
    const memorySrc = readPopupFile('components/profile/AnswerMemorySection.jsx');

    assert.match(appSrc, /<SettingsScreen[\s\S]*?onUnauthorized=\{handleUnauthorized\}/);
    const settings401Matches = settingsSrc.match(/res\.status === 401 && onUnauthorized/g) || [];
    assert.ok(
      settings401Matches.length >= 2,
      `Expected >=2 401 checks in SettingsScreen, found ${settings401Matches.length}`
    );

    const memory401Matches = memorySrc.match(/res\.status === 401 && onUnauthorized/g) || [];
    assert.equal(
      memory401Matches.length,
      4,
      `Expected 4 401 checks in AnswerMemorySection (load, create, update, delete), found ${memory401Matches.length}`
    );
  });

  it('uses InlineConfirmDelete without window.confirm for destructive actions', () => {
    const targets = [
      'components/profile/AnswerMemorySection.jsx',
      'components/assistant/JobAnalysisPanel.jsx',
      'components/assistant/OptimizedResumePanel.jsx',
      'components/assistant/CoverLetterPanel.jsx',
    ];

    for (const relPath of targets) {
      const src = readPopupFile(relPath);
      assert.match(src, /<InlineConfirmDelete/, `${relPath} should use InlineConfirmDelete`);
      assert.doesNotMatch(src, /window\.confirm\s*\(/, `${relPath} must not use window.confirm`);
    }
  });

  it('updates stale Home dashboard wording in SettingsScreen', () => {
    const settingsSrc = readPopupFile('components/settings/SettingsScreen.jsx');
    assert.doesNotMatch(settingsSrc, /Home dashboard/i);
    assert.match(settingsSrc, /Fill screen/i);
  });

  it('removes 8px/9px micro-text from active polished popup components', () => {
    const activeFiles = [
      'components/settings/SettingsScreen.jsx',
      'components/profile/AnswerMemorySection.jsx',
      'components/profile/OriginBadge.jsx',
      'components/profile/ResumeSyncModal.jsx',
      'components/fill/FillScreen.jsx',
      'components/fill/FirstRunConsentCard.jsx',
      'components/assistant/JobAnalysisPanel.jsx',
      'components/assistant/OptimizedResumePanel.jsx',
      'components/assistant/CoverLetterPanel.jsx',
      'components/assistant/MultiPageProgressCard.jsx',
      'components/assistant/AutofillPreview.jsx',
    ];

    for (const relPath of activeFiles) {
      const src = readPopupFile(relPath);
      assert.doesNotMatch(
        src,
        /text-\[[89]px\]/,
        `${relPath} should not contain text-[8px] or text-[9px]`
      );
    }
  });

  it('wires edit input aria-labels and banner auto-dismiss', () => {
    const memorySrc = readPopupFile('components/profile/AnswerMemorySection.jsx');
    const bannerSrc = readPopupFile('components/ui/Banner.jsx');
    const appSrc = readPopupFile('App.jsx');

    assert.match(memorySrc, /aria-label="Edit saved question"/);
    assert.match(memorySrc, /aria-label="Edit saved answer"/);
    assert.match(memorySrc, /aria-label="Edit optional context hint"/);

    assert.match(bannerSrc, /getBannerAutoDismissMs/);
    assert.match(bannerSrc, /setTimeout\(/);
    assert.match(appSrc, /\{!errorMessage && \(/);
    assert.match(appSrc, /onClearGlobalBanners=\{clearGlobalBanners\}/);
  });

  it('keeps legacy Needs Your Input / Form Details headings removed while rendering live Fill progress & compact missing-question cards', () => {
    const fillSrc = readPopupFile('components/fill/FillScreen.jsx');
    const previewSrc = readPopupFile('components/assistant/AutofillPreview.jsx');
    const progressSrc = readPopupFile('components/fill/LiveFillProgressCard.jsx');
    const missingSrc = readPopupFile('components/fill/MissingQuestionsCard.jsx');

    assert.doesNotMatch(fillSrc, /NeedsInputList|Needs Your Input/i);
    assert.doesNotMatch(fillSrc, /FilledFieldsDrawer|Form details/i);
    assert.doesNotMatch(previewSrc, /label:\s*'Skipped'/);
    assert.match(fillSrc, /<LiveFillProgressCard/);
    assert.match(fillSrc, /<MissingQuestionsCard/);
    assert.match(progressSrc, /Reading application form/);
    assert.match(progressSrc, /Filling \$\{Math\.min\(displayIndex, displayTotal\)\} of \$\{displayTotal\}/);
    assert.match(progressSrc, /Unresolved/);
    assert.match(progressSrc, /Skipped/);
    assert.match(missingSrc, /Questions to confirm/);
    assert.match(missingSrc, /Save to Answer Memory/);
    assert.equal(
      fs.existsSync(path.resolve(extensionRoot, 'src/popup/components/fill/NeedsInputList.jsx')),
      false
    );
    assert.equal(
      fs.existsSync(path.resolve(extensionRoot, 'src/popup/components/fill/FilledFieldsDrawer.jsx')),
      false
    );
  });

  it('removes mode selector UI and header close button while enlarging the Profile trigger', () => {
    const appSrc = readPopupFile('App.jsx');
    const headerSrc = readPopupFile('components/layout/AppHeader.jsx');
    const profileMenuSrc = readPopupFile('components/layout/ProfileMenu.jsx');
    const settingsSrc = readPopupFile('components/settings/SettingsScreen.jsx');
    const consentSrc = readPopupFile('components/fill/FirstRunConsentCard.jsx');

    assert.doesNotMatch(appSrc, /PermissionSelector/);
    assert.doesNotMatch(appSrc, /onCloseAssistant/);
    assert.doesNotMatch(headerSrc, /onCloseAssistant/);
    assert.doesNotMatch(headerSrc, /Close side panel/);
    assert.doesNotMatch(settingsSrc, /role="radiogroup"[\s\S]*?Autofill permission mode/);
    assert.doesNotMatch(settingsSrc, /PERMISSION_MODE_OPTIONS/);
    assert.doesNotMatch(consentSrc, /Prefer Ask before filling/);
    assert.match(consentSrc, /AUTO_WITH_AI_ANSWERS/);
    assert.match(profileMenuSrc, /h-8/);
    assert.match(profileMenuSrc, /min-w-\[46px\]/);
    assert.match(profileMenuSrc, /top-9/);
    assert.equal(
      fs.existsSync(path.resolve(extensionRoot, 'src/popup/components/fill/PermissionSelector.jsx')),
      false
    );
  });

  it('keeps AuthScreen minimal with Autofy branding, real auth providers only, and no micro-text', () => {
    const authSrc = readPopupFile('components/auth/AuthScreen.jsx');
    const appSrc = readPopupFile('App.jsx');
    const cssSrc = readPopupFile('index.css');

    assert.match(cssSrc, /\.autofy-auth-grid-bg/);
    assert.match(appSrc, /autofy-auth-grid-bg/);
    assert.match(authSrc, /Continue with Google/);
    assert.match(authSrc, /Continue with email/);
    assert.match(authSrc, /Verify & Sign In/);
    assert.match(authSrc, /Terms of Service/);
    assert.match(authSrc, /Privacy Policy/);
    assert.doesNotMatch(authSrc, /Rezifi/i);
    assert.doesNotMatch(authSrc, /Continue with GitHub/i);
    assert.doesNotMatch(authSrc, /Continue with LinkedIn/i);
    assert.doesNotMatch(authSrc, /href="#"/);
    assert.doesNotMatch(authSrc, /text-\[[89]px\]/);
  });

  it('uses one permanent unified top navbar with clickable logo, icon-only Back arrow, and no Home button', () => {
    const appSrc = readPopupFile('App.jsx');
    const headerSrc = readPopupFile('components/layout/AppHeader.jsx');

    // No separate Home button or legacy variant fork
    assert.doesNotMatch(headerSrc, /IconHome|showHomeButton|<span>Home<\/span>/);
    assert.doesNotMatch(headerSrc, /variant === 'brand'/);

    // Clickable logo/name navigates Home
    assert.match(headerSrc, /onClick=\{onHome\}/);
    assert.match(headerSrc, /<IconLogo/);

    // Icon-only back arrow shown conditionally
    assert.match(headerSrc, /showBack && onBack/);
    assert.match(headerSrc, /<IconArrowLeft/);
    assert.match(headerSrc, /aria-label="Go back"/);
    assert.doesNotMatch(headerSrc, /<span>Back<\/span>/);

    // App maintains history stack and wires goBack / goHome globally
    assert.match(appSrc, /const \[navHistory, setNavHistory\] = useState\(\[\]\)/);
    assert.match(appSrc, /showBack=\{isSignedIn && \(!isHomeView \|\| navHistory\.length > 0\)\}/);
    assert.match(appSrc, /onBack=\{goBack\}/);
    assert.match(appSrc, /onHome=\{isSignedIn \? goHome : null\}/);
    assert.doesNotMatch(appSrc, /showHomeButton/);
  });
});

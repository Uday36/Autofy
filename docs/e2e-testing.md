# Autofy Playwright E2E Testing Guide

Autofy uses Playwright with **Chrome for Testing (Chromium)** because branded Google Chrome 137+ removed `--load-extension` support for unpacked Manifest V3 extensions.

## Prerequisites

1. Build the extension (`npm run build:extension` for dev or `npm run build:extension:release` for production).
2. Ensure Playwright Chromium is installed:
   ```powershell
   npx playwright install chromium
   ```

## Run E2E Tests

```powershell
# Run headed (MV3 extensions require non-headless Chrome for Testing)
npm run test:e2e

# Reuse a persistent Chrome profile where you signed in manually (Google/OTP)
$env:E2E_USER_DATA_DIR = "C:\path\to\autofy-e2e-profile"
npm run test:e2e
```

## What Is Tested

- Real MV3 service worker startup (`chrome-extension://<id>/background/serviceWorker.js`).
- Real Side Panel page mount (`chrome-extension://<id>/index.html?view=sidepanel`) with zero uncaught runtime/React errors.
- Real `chrome.scripting.executeScript` injection and `chrome.tabs.sendMessage` round-trips against 7 local representative ATS pages (`Greenhouse`, `Lever`, `Workday`, `Ashby`, `SmartRecruiters`, `LinkedIn Easy Apply`, `Custom Career Page`).
- Real DOM acceptance verification (text inputs, native selects, ARIA radio groups, Workday `data-automation-id` & pill dial codes, Lever `data-qa` & generic placeholder walk-up, Ashby/SmartRecruiters duplicate resume dropzone safety, legal checkbox protection, multi-step `Save and Continue` / `Next` transitions).
- Never clicks final Submit, never bypasses CAPTCHAs, never modifies live-site verification flags.

## Note on Least-Privilege Permissions

Autofy deliberately uses `optional_host_permissions: ["https://*/*", "http://*/*"]` (no mandatory `<all_urls>`). To allow `chrome.scripting.executeScript` against the local `http://127.0.0.1` test server during automated runs, grant access once in the persistent profile via Autofy's Side Panel **Allow site access** button (`E2E_USER_DATA_DIR`), or temporarily add `http://127.0.0.1/*` only inside an isolated test copy of `manifest.json` (never in production releases).

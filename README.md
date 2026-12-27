# Autofy — Personal AI Job Application Assistant (v1.0.0)

Zero-budget Chrome Manifest V3 extension (React + Vite + Tailwind CSS + JavaScript) backed by a Node.js + Express + MongoDB Atlas REST API deployed on Render's free tier.

- **Production Backend:** `https://autofy-api-c94a.onrender.com`
- **Production Extension Package:** `Autofy-Personal-Release-v1.0.0.zip` (built from `extension/dist`)
- **Current Chrome Extension ID:** `dffcbapgnplmdaalbgegmljbjhcdehnf`
- **Storage Driver (Production):** MongoDB Atlas GridFS (`RESUME_STORAGE_PROVIDER=gridfs`, private streams only, no payment card required)
- **Storage Driver (Local Dev):** Local disk (`server/storage/resumes`)

## Key Features

- **Authentication:** Google OAuth 2.0 (PKCE `S256` + `state`) and Resend Email OTP with rotating refresh tokens and single-flight client refresh.
- **Resume & Profile:** Private PDF/DOCX upload, parsing, smart non-destructive profile sync, and data-origin tracking (`resume`, `manual`, `user_confirmed`).
- **Minimal 4-Tab Popup (`390×560px`):** **Fill**, **Docs**, **Profile**, and **Settings** with first-run consent, **Ask / Auto / Auto + AI** permission modes, and collapsed filled/details drawers.
- **Form Detection & Autofill:** On-demand active-tab scanning (`activeTab` + `scripting`, no `<all_urls>`), sensitive-field and legal-context blocking, React-safe value filling, two-stage verification, phone country-code checks, and multi-page step tracking. Never clicks Next or Submit, and never bypasses CAPTCHAs.
- **AI Tools (Backend-Only Gemini):** Job description analysis, job-specific resume optimization (ATS PDF), cover letter generation (ATS PDF), and opt-in application question answering with reusable **Answer Memory**.
- **Privacy Controls:** Full JSON account export (`exportVersion: "1.0"`) and permanent account deletion (including GridFS resume chunks).

## Documentation

- [Setup & Manual Install Guide](docs/setup-guide.md)
- [Troubleshooting Guide](docs/troubleshooting.md)
- [Free-Tier Limitations](docs/free-tier-limitations.md)
- [Credential Rotation Checklist](docs/credential-rotation.md)
- [Privacy Policy](docs/privacy-policy.md)
- [Terms of Service](docs/terms-of-service.md)
- [Architecture & API Contract](docs/architecture.md)
- [Render Deployment Guide](docs/deployment-render.md)
- [Release & Compatibility Guide](docs/release-guide.md)

## Quick Install (Personal Chrome Developer Mode)

1. Extract `Autofy-Personal-Release-v1.0.0.zip` into a permanent folder (do not delete it after loading).
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
5. Pin **Autofy** to the Chrome toolbar and sign in.

See [docs/setup-guide.md](docs/setup-guide.md) for update steps and local development commands.

## Checks & Builds (Local Development)

```powershell
npm run check
npm run test:server
npm run test:extension
npm run build:extension            # Dev build (localhost)

# Production release build (HTTPS only, zero localhost)
$env:VITE_API_BASE_URL="https://autofy-api-c94a.onrender.com"
npm run build:extension:release
```

> **Note:** No real credentials are committed to this repository. Keep `server/.env` and `extension/.env` strictly local.

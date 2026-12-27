# Autofy — AI Job Application Assistant (v1.0.0)

Chrome Manifest V3 extension (React + Vite + Tailwind CSS + JavaScript) backed by a Node.js + Express + MongoDB Atlas REST API.

## Completed Phases (1–12)

1. **Project Foundation** — Monorepo, Helmet, explicit CORS, rate limiting, live `/api/health`.
2. **Authentication** — Google OAuth 2.0 (PKCE `S256` + `state`), Email OTP via Resend, rotating refresh tokens with reuse detection, `TRUSTED_CONTEXTS` storage.
3. **Resume Upload & Parsing** — Private local storage, PDF/DOCX extraction (`pdfjs-dist`, `mammoth`), safe replacement & download.
4. **Smart Professional Profile** — Section-safe MongoDB profile, data-origin tracking (`resume`, `manual`, `user_confirmed`), non-destructive resume sync comparison.
5. **Extension Interface** — Compact `390×560px` popup with Home, Assist, Resume, Profile, and Settings tabs.
6. **Form Detection Engine** — Read-only on-demand detection, sensitivity filter, `JobPosting` metadata, debounced `MutationObserver`, unsupported custom ARIA widget reporting.
7. **Intelligent Autofill Engine** — Profile matching with confidence thresholds, user-approved preview, React-safe value setting, post-fill verification, strict safety blocks.
8. **Multi-Page Application Automation** — Step detection, origin-isolated progress persistence, Stop/Resume without duplication, **Check next step**, **Take me there**, never auto-clicks Next/Submit.
9. **AI Job Description Analysis** — Backend-only Gemini analysis (`x-goog-api-key`), prompt-injection defense, anti-hallucination evidence grounding, analysis history.
10. **AI Resume Optimization** — Separate job-specific resumes, strict fact/metric guards, editable preview, zero-dependency ATS-friendly PDF 1.4 export.
11. **AI Cover Letter Generation** — Tailored drafts from analysis + optional optimized resume, edit/preview/regenerate, ATS PDF export, history.
12. **Compatibility, Security, Testing & Release** — Full user data export (`GET /api/account/export`), permanent account deletion (`DELETE /api/account`), `x-goog-api-key` header hardening, custom widget reporting, release guide.

## Documentation

- Architecture & API contract: [docs/architecture.md](docs/architecture.md)
- Production deployment, compatibility matrix & release checklist: [docs/release-guide.md](docs/release-guide.md)

## Quick Start (Windows PowerShell)

```powershell
# 1. Install dependencies
npm run install:all

# 2. Copy env templates (never commit .env files)
Copy-Item server\.env.example server\.env
Copy-Item extension\.env.example extension\.env

# 3. Generate strong backend secrets (run twice: ACCESS_TOKEN_SECRET & REFRESH_TOKEN_SECRET)
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"

# 4. Run checks, tests, and extension build
npm run check
npm run test:server
npm run test:extension
npm run build:extension

# 5. Start backend server (http://localhost:5000)
npm run dev:server
```

Load `extension\dist` in Chrome via `chrome://extensions` → **Developer mode** → **Load unpacked**.

See [server/.env.example](server/.env.example) and [extension/.env.example](extension/.env.example) for required environment variables (placeholders only).

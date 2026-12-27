# Autofy — Architecture Notes

## Monorepo Layout

- `extension/` — Chrome Manifest V3 extension (React, Vite, Tailwind CSS, JavaScript).
- `server/` — Express REST API backend with Mongoose, security middleware, AI orchestration, and authentication.
- `shared/` — Lightweight ES module constants shared by both `extension/` and `server/`.
- `docs/` — Architecture, release/deployment guide, and privacy policy template.

> **Backward Compatibility Note:** Existing JWT `iss` (`fillo-api`), `aud` (`fillo-extension`), and `FILLO_*` runtime message names are intentionally preserved so existing tokens and flows remain compatible.

## Core System Layers

1. **Authentication:** Google OAuth 2.0 PKCE (`S256`) + `state` via `chrome.identity.launchWebAuthFlow` in the background service worker, plus Resend Email OTP (HMAC-SHA256 hashed, single-use, attempt-limited, cooldown-protected). Short-lived HS256 access tokens (`15m`) + rotating 48-byte opaque refresh tokens with reuse detection (`sessions` collection). Tokens stored strictly in `chrome.storage.local` with `TRUSTED_CONTEXTS`.
2. **Resume & Profile:** Private resume storage via `storageService.js` supporting three drivers behind one interface with zero schema changes:
   - **`gridfs` (card-free production default):** MongoDB GridFS (`resumes` bucket via bundled `mongoose.mongo.GridFSBucket`, `gridfs:<userId>/<uuid>.<ext>` keys, strictly private with zero public URLs, reuses existing `MONGODB_URI`).
   - **`local` (development/test default):** Local disk (`<userId>/<uuid>.<ext>`); blocked in production so ephemeral container disks never hold permanent resumes.
   - **`r2` (optional future upgrade):** Cloudflare R2 S3-compatible SigV4 REST (`r2:<userId>/<uuid>.<ext>` keys, zero extra SDK dependency) when scaling past Atlas M0 512 MB.
   Structured `ProfessionalProfile` tracks field origins (`resume`, `manual`, `user_confirmed`) with non-destructive smart sync.
3. **Minimal Popup (`390×560px`):** Four tabs (`Fill`, `Docs`, `Profile`, `Settings`), default post-login screen `Fill`, header permission selector (`Ask`, `Auto`, `Auto + AI`), explicit first-run consent (`autofillConsentGranted`), separate AI opt-in (`aiAnswersOptIn`), automatic active-tab scanning, single primary **Autofill Page** CTA, and collapsed filled/details drawers.
4. **Detection, Compatibility & Autofill Engine:** On-demand injection (`activeTab` + `scripting` only — zero `<all_urls>`). Shared `domTraversal.js` traverses open Shadow DOM and same-origin iframes (used by both form scanning and `stepDetector.js`). Includes strict sensitivity/legal-context filtering, honeypot/hidden element rejection, colon-safe `name:`/`nameval:` identifiers (zero `pos:` index-based writes), pre-write identity verification, two-stage (`20ms` + `180ms`) Stop-aware verification, `input[role="combobox"]` / custom ARIA widget honest reporting with accurate summary counts, React `_valueTracker` reset, native value/checked setters, phone normalization & country-code mismatch blocking (`phoneHelper.js`), single-pass `select` synonym matching, explicit overwrite protection, and non-downgrading multi-page step persistence. Never clicks Next/Submit or bypasses CAPTCHAs.
   - **ATS Adapter Status:** `workableAdapter.js` (`workable.com`, `careers.apna.co`), `greenhouseAdapter.js` (`greenhouse.io`), `leverAdapter.js` (`lever.co`), and `workdayAdapter.js` (`myworkdayjobs.com`) are lightweight domain-recognition wrappers delegating to the generic engine (`genericVerified: true`, `adapterVerified: false`, `tested: false`). Manual testing verified the **generic engine** across all four platforms; dedicated ATS-specific DOM adapters are intentionally not implemented.
   - **Build Modes:** Dev builds (`npm run build:extension`) keep `http://localhost:5000/*`. Release builds (`AUTOFY_RELEASE_BUILD=1`) require an explicit non-localhost HTTPS `VITE_API_BASE_URL` and `VITE_GOOGLE_CLIENT_ID`, and generate `dist/manifest.json` `host_permissions` solely from the configured HTTPS API origin.
5. **AI Services (Backend-Only Gemini):** Reuses `invokeGeminiJson()` in `aiProviderService.js` with `x-goog-api-key` header, `GEMINI_MODEL=gemini-3.5-flash-lite`, XML delimiter prompt-injection defense, Zod output validation, 1 bounded retry for transient `502`/`503`/network failures only, and strict anti-hallucination guards across:
   - JD Analysis (`JobAnalysis`)
   - Resume Optimization + ATS PDF 1.4 export (`OptimizedResume`)
   - Cover Letter Generation + ATS PDF 1.4 export (`CoverLetter`)
   - Application Question Answering (`POST /api/application-answers/generate`) + Reusable `AnswerMemory` CRUD (`/api/answer-memory`) with sensitive blocking, metric/missing-skill/stale-company guards, and `>= 0.85` zero-warning direct autofill gating.
6. **Production Hardening (Priority 5):** Configurable `TRUST_PROXY` hop validation, `GET /api/health` (preserved), `GET /api/health/live`, `GET /api/health/ready` (`503` when DB disconnected), `X-Request-Id` header, structured PII-free production error logging, `unhandledRejection`/`uncaughtException` graceful shutdown, production config validation (`evaluateProductionReadiness`), `exportVersion: '1.0'` on data export, and DB-first account deletion ordering with empty-directory cleanup.

## Complete API Contract

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Overall backend & database health status (`200`) |
| `GET` | `/api/health/live` | Public | Process liveness probe (`200`) |
| `GET` | `/api/health/ready` | Public | Readiness probe (`200` when DB connected, `503` otherwise) |
| `POST` | `/api/auth/google` | Public | Exchange PKCE auth code for session tokens |
| `POST` | `/api/auth/email/send-otp` | Public | Send 6-digit OTP via Resend |
| `POST` | `/api/auth/email/verify-otp` | Public | Verify OTP and issue session tokens |
| `POST` | `/api/auth/refresh` | Public | Rotate refresh token and issue new tokens |
| `POST` | `/api/auth/logout` | Optional | Revoke active session |
| `GET` | `/api/auth/me` | Required | Return authenticated user summary |
| `POST/GET/DELETE` | `/api/resumes/upload`, `/current`, `/current/parsed`, `/current/download` | Required | Private PDF/DOCX upload, parse, stream, delete |
| `GET/PUT/POST` | `/api/profile`, `/resume-comparison`, `/resume-sync` | Required | Section-safe profile CRUD & smart sync |
| `POST/GET/DELETE` | `/api/job-analysis`, `/:id` | Required | AI JD analysis & history |
| `POST/GET/PUT/DELETE` | `/api/optimized-resumes`, `/:id`, `/:id/download` | Required | Optimized resumes & ATS PDF export |
| `POST/GET/PUT/DELETE` | `/api/cover-letters`, `/:id`, `/:id/regenerate`, `/:id/download` | Required | Cover letters & ATS PDF export |
| `POST` | `/api/application-answers/generate` | Required | Batch grounded AI answers (`15`/15 min/user) |
| `GET/POST/PUT/DELETE` | `/api/answer-memory`, `/:id` | Required | Reusable non-sensitive Answer Memory CRUD |
| `GET` | `/api/account/export` | Required | Secret-free JSON data export (`exportVersion: "1.0"`) |
| `DELETE` | `/api/account` | Required | Permanent account & data deletion (`{ confirm: "DELETE" }`) |

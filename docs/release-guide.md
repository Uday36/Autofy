# Autofy — Production Deployment, Compatibility & Release Guide (v1.0.0)

> For exact Render deployment steps, hosting provider comparison, and production release build commands, see [docs/deployment-render.md](deployment-render.md) and [render.yaml](../render.yaml).

## 1. Website Compatibility Matrix (Honest Status)

Autofy never claims verified live support for any ATS website that has not been tested end-to-end against live pages.

| Target | Adapter | Status | Notes |
| --- | --- | --- | --- |
| Standard HTML / React forms | `generic` | Unit & integration tested | Native value/checked setters, React `_valueTracker` reset, `focus`/`input`/`change`/`blur`, post-fill verification |
| Multi-step SPA & MPA wizards | `generic` + `multipage` | Unit tested | Auto-detects step changes on reopen & DOM mutation; persists origin-isolated progress; never clicks Next/Submit |
| Phone inputs (`maxlength=10` / dial codes) | `generic` + `phoneHelper` | Unit & integration tested | Handles `+91`/`+1`/etc. prefixes, digits-only patterns, adjacent country-code controls, strict normalized digit verification |
| Open Shadow DOM & same-origin iframes | `generic` | Unit tested | Cross-origin iframes and closed shadow roots are skipped safely |
| Apna Careers | `generic` | **Needs live re-test** | Phone normalization & overwrite protection hardened; verify live before claiming full support |
| Greenhouse (`*.greenhouse.io`) | `greenhouse-fallback` | **Untested live** (`tested: false`) | Routes to generic engine; `input[role="combobox"]` and custom ARIA widgets reported for manual selection |
| Lever (`*.lever.co`) | `lever-fallback` | **Untested live** (`tested: false`) | Routes to generic engine; verify manually before claiming full support |
| Workday (`*.myworkdayjobs.com`) | `workday-fallback` | **Untested live** (`tested: false`) | Routes to generic engine; complex custom dropdowns remain manual |

## 2. Production Architecture

- **Chrome Extension (MV3):** Built from `extension/` → `extension/dist/`. Minimal permissions (`activeTab`, `identity`, `scripting`, `storage`), no `<all_urls>`, no persistent `content_scripts`, zero backend secrets.
- **Backend API:** Node.js `>= 20` + Express + Mongoose behind HTTPS (Render, Railway, Fly.io, AWS, or Nginx).
- **Database:** MongoDB Atlas with dedicated least-privilege DB user, TLS enabled, Network Access restricted, and automated backups enabled.
- **Private Resume Storage:** **MongoDB Atlas GridFS** (`RESUME_STORAGE_PROVIDER=gridfs`, card-free production default via bundled `mongoose.mongo.GridFSBucket`, zero public URLs). Keys use `gridfs:<userId>/<uuid>.<ext>`. Legacy local keys (`<userId>/<uuid>.<ext>`) remain readable/deletable during migration; production refuses ephemeral local fallback. Optional future upgrade to Cloudflare R2 (`RESUME_STORAGE_PROVIDER=r2`) remains supported via zero-dependency `AWS4-HMAC-SHA256` REST in `storageService.js`.
- **External Integrations:**
  - **Google OAuth 2.0:** Authorization Code + PKCE (`S256`) + `state` via `chrome.identity.launchWebAuthFlow`.
  - **Resend:** Transactional Email OTP via verified custom sender domain (`SPF` / `DKIM` / `DMARC`).
  - **Google Gemini:** Backend-only via `x-goog-api-key` header (`GEMINI_MODEL=gemini-3.5-flash-lite`), XML prompt-injection defense, 1 bounded retry for transient `502`/`503`/network failures only.

## 3. Health Checks & Monitoring

| Endpoint | Purpose | Healthy | Degraded |
| --- | --- | --- | --- |
| `GET /api/health` | Full status summary (backward-compatible) | `200` (`status: "ok"`) | `200` (`status: "degraded"`) |
| `GET /api/health/live` | Process liveness probe | `200` (`check: "live"`) | Process unavailable |
| `GET /api/health/ready` | Traffic readiness probe | `200` (`check: "ready"`) | `503` (`status: "degraded"`) |

- Every response returns `X-Request-Id` (reuses safe incoming header or generates UUID).
- Production error logs emit structured PII-free JSON (`requestId`, `statusCode`, `method`, `path`, `code`, `errorName`, `timestamp`) — never request bodies, tokens, keys, emails, or stack traces.
- `SIGINT`, `SIGTERM`, `unhandledRejection`, and `uncaughtException` trigger graceful shutdown.

## 4. Required Production Environment Variables (`server/.env`)

Never commit real secrets.

- `NODE_ENV=production`
- `PORT=5000` (or host-assigned port)
- `TRUST_PROXY=1` (exact integer hop count `0–10`; never `"true"`)
- `MONGODB_URI=mongodb+srv://...`
- `CLIENT_ORIGIN=chrome-extension://<PRODUCTION_EXTENSION_ID>` (HTTPS/extension origins only — startup refuses `localhost` / `127.0.0.1` in production)
- `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` (distinct, >= 32 random chars)
- `ACCESS_TOKEN_EXPIRY=15m`, `REFRESH_TOKEN_EXPIRY=30d` *(JWT `iss: 'fillo-api'` and `aud: 'fillo-extension'` are preserved intentionally for backward compatibility.)*
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_ALLOWED_REDIRECT_URIS=https://<PRODUCTION_EXTENSION_ID>.chromiumapp.org/google`
- `RESEND_API_KEY`, `EMAIL_FROM=Autofy <noreply@your-verified-domain.com>` (verified custom domain — not `resend.dev`)
- `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `AI_REQUEST_TIMEOUT_MS=20000`
- `RESUME_STORAGE_PROVIDER=gridfs` (card-free production default on MongoDB Atlas — ephemeral local fallback is blocked)
- Optional future Cloudflare R2 upgrade (only if `RESUME_STORAGE_PROVIDER=r2`, requires payment method): `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_ENDPOINT`, `R2_TIMEOUT_MS`
- Optional (legacy migration / local dev only): `RESUME_STORAGE_DIR`

## 5. Production Setup Checklists

### MongoDB Atlas & Backup Strategy
1. Create a dedicated least-privilege DB user (`readWrite` on `autofy` DB only).
2. Restrict Network Access to static egress IP(s) / private networking (avoid `0.0.0.0/0`).
3. Enable automated Continuous Cloud Backups or daily snapshots.
4. Perform a restore drill into a staging database before launch and periodically thereafter.

### Google OAuth & Resend Verification
1. Publish Google OAuth consent screen out of *Testing* mode with privacy policy URL and support email.
2. Add exact Chrome Web Store redirect URI: `https://<PRODUCTION_EXTENSION_ID>.chromiumapp.org/google`.
3. Verify custom domain DNS records (`SPF`, `DKIM`, `DMARC`) in Resend and test delivery to Gmail + Outlook.

### Optional Future Upgrade: Cloudflare R2 Private Bucket Setup
*(Not required when using the default `RESUME_STORAGE_PROVIDER=gridfs` on MongoDB Atlas.)*
1. In Cloudflare Dashboard → **R2 Object Storage**, create a bucket (e.g., `autofy-resumes-prod`).
2. Keep **Public Access / r2.dev subdomain DISABLED** and attach **no** public custom domain.
3. Go to **R2 → Manage R2 API Tokens → Create API Token**:
   - Permissions: **Object Read & Write**
   - Specify bucket: select **only** `autofy-resumes-prod` (least privilege).
4. Copy `Account ID`, `Access Key ID`, `Secret Access Key`, and bucket name into backend-only env vars (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`). Never place them in `extension/.env`.
5. **Safe migration:** Existing `gridfs:` and legacy local keys remain readable and deletable alongside new `r2:` keys without schema changes. Copy each file, verify byte size/SHA-256 by downloading it back, update `Resume.storedFileKey`, and **only delete old copies after verification succeeds**.

### Chrome Extension Packaging (`extension/`)
1. Run the release build with public values only (never add server secrets):
   ```powershell
   $env:VITE_API_BASE_URL="https://<your-service>.onrender.com"
   $env:VITE_GOOGLE_CLIENT_ID="<your-google-client-id>"
   npm run build:extension:release
   ```
   This validates HTTPS non-localhost URLs, generates `extension/dist/manifest.json` with exact `host_permissions`, and blocks any `localhost` leak.
2. Verify `extension/dist` contains zero secrets or `localhost` references.
3. Zip the **contents** of `extension/dist/` and upload via the Chrome Web Store Developer Dashboard.
4. Publish privacy policy (see [docs/privacy-policy-template.md](privacy-policy-template.md)) and justify `activeTab`, `identity`, `scripting`, and `storage`.

## 6. Pre-Release Checklist

- [ ] `npm run check` passes
- [ ] `npm run test:server` passes
- [ ] `npm run test:extension` passes
- [ ] `npm run build:extension` passes
- [ ] `NODE_ENV=production` and `TRUST_PROXY=1` configured
- [ ] `GET /api/health/ready` returns `200` on production host
- [ ] Custom Resend sender domain verified (no `resend.dev` / placeholder)
- [ ] Google OAuth consent screen published with exact prod redirect URI
- [ ] MongoDB Atlas backups & network restrictions confirmed
- [ ] MongoDB GridFS private storage configured (`RESUME_STORAGE_PROVIDER=gridfs`) and verified across backend restart
- [ ] `npm run build:extension:release` produces HTTPS-only `extension/dist/manifest.json` with zero `localhost` permissions
- [ ] Live smoke test: Google Sign-In, Email OTP, Resume upload/download/delete, Profile sync, Auto/Ask/`Auto + AI` autofill, Answer Memory CRUD, JD Analysis, Optimized Resume PDF, Cover Letter PDF, Account Export (`exportVersion: "1.0"`), Account Deletion

## 7. Rollback Plan

1. **Backend API:** Immediately redeploy the previous known-good container image/commit from the hosting dashboard. Keep env vars backward compatible. Verify `GET /api/health/ready` returns `200`.
2. **Database:** Never run destructive migrations during release. If data corruption occurs, restore an Atlas snapshot to a **staging cluster first**, validate record counts and smoke-test, then switch `MONGODB_URI`.
3. **Resume Storage:** Preserve local private volume backups (and when R2 is introduced, retain the dual-driver `STORAGE_DRIVER` fallback until migration is verified).
4. **Chrome Extension:** Pause staged rollout or re-upload the prior zipped build in the Chrome Web Store Developer Dashboard. Because Chrome updates take hours to propagate, keep backend API routes backward compatible for at least one prior extension version.

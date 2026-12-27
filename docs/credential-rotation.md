# Autofy — Credential Rotation Checklist (Zero Secrets)

Because environment variable values were previously exposed in conversation history, rotate every production credential below **from its official dashboard**. Never paste new secret values into chat, Git, or extension files.

> **Safe Rollout Rule:** Update **Render Dashboard → autofy-api → Environment** with new credentials *before* revoking old ones whenever possible so your live backend stays online smoothly.

## Audit Status (Local Git Repository)
- **Git tracked files:** Only `server/.env.example` and `extension/.env.example` (no `.env`, `server/storage/`, or `extension/dist/`).
- **Git history scan (`commit 5075648`):** **0 real secrets found** (7 regex hits verified as fake test fixtures in `server/tests/`, prefix checks in `server/src/config/env.js`, and doc placeholders).
- **Extension release bundle scan:** **0 backend secret references found**.

---

## Rotation Order & Exact Dashboard Steps

### 1. MongoDB Atlas Credentials (`MONGODB_URI`)
- **Where:** MongoDB Atlas → **Database Access**
- **Steps:**
  1. Create a new least-privilege database user (`readWrite` on the `autofy` DB only) or click **Edit → Edit Password** on the existing user and generate a strong random password.
  2. Update `MONGODB_URI` in Render Dashboard → **Environment** and trigger a deploy.
  3. Verify `https://autofy-api-c94a.onrender.com/api/health/ready` returns `200` (`database.connected: true`).
  4. Update local `server/.env` so local dev keeps working.
  5. Delete/disable the old database user (if you created a new one).
- **Impact:** Brief reconnect during redeploy. No user data or GridFS resumes are lost.

### 2. JWT & Refresh Token Secrets (`ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`)
- **Generate locally in PowerShell (run twice — must be distinct values ≥32 chars):**
  ```powershell
  node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
  ```
- **Steps:**
  1. Paste the two new distinct values into Render Dashboard → **Environment**.
  2. Save & redeploy (keep JWT `iss: 'fillo-api'` and `aud: 'fillo-extension'` unchanged — no code edits needed).
  3. Update local `server/.env` with separate dev values (never reuse prod secrets locally).
- **Impact:** Existing logged-in sessions will be invalidated and you will need to **sign in once** in the extension.

### 3. Google OAuth Client Secret (`GOOGLE_CLIENT_SECRET`)
- **Where:** Google Cloud Console → **APIs & Services → Credentials → OAuth 2.0 Client IDs**
- **Steps:**
  1. Open your Web Application OAuth client.
  2. Under **Client secrets**, click **+ Add secret** (keeps the old secret working temporarily).
  3. Update `GOOGLE_CLIENT_SECRET` in Render Dashboard (and local `server/.env`).
  4. Verify Google Sign-In works in the extension.
  5. Back in Google Cloud Console, **disable/delete the old secret**.
- **Note:** `GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID` is a public identifier, not a secret, so you do **not** need to rebuild the extension when rotating only `GOOGLE_CLIENT_SECRET`.

### 4. Resend API Key (`RESEND_API_KEY`)
- **Where:** Resend Dashboard → **API Keys**
- **Steps:**
  1. Click **Create API Key** (permission: **Sending access** only).
  2. Update `RESEND_API_KEY` in Render Dashboard (and local `server/.env`).
  3. Test Email OTP sign-in to your verified address.
  4. **Revoke/delete** the old API key in Resend.

### 5. Google Gemini API Key (`GEMINI_API_KEY`)
- **Where:** Google AI Studio → **Get API key**
- **Steps:**
  1. Create a new API key in your project.
  2. Update `GEMINI_API_KEY` in Render Dashboard (and local `server/.env`).
  3. Run one live JD Analysis or AI Answer check.
  4. **Delete** the old API key in Google AI Studio.
- **Note:** Never place `GEMINI_API_KEY` in `extension/.env`.

---

## Final Verification After Rotation
- [ ] `GET https://autofy-api-c94a.onrender.com/api/health/ready` returns `200`
- [ ] Google Sign-In works
- [ ] Email OTP works (with your verified Resend recipient address)
- [ ] Resume download works (GridFS)
- [ ] One AI feature works (JD Analysis / Cover Letter / Optimized Resume / `Auto + AI`)
- [ ] All old exposed keys/secrets are revoked or deleted in their dashboards

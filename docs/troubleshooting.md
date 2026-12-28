# Autofy — Troubleshooting Guide

## 1. Requests Time Out or Backend Shows "Offline"
- **Cause:** Render's free Web Service sleeps after ~15 minutes of inactivity and takes ~40–60 seconds to wake up.
- **Fix:** Wait 10–30 seconds and click **Refresh** in **Settings → Connection Status** (or retry the action). You can also open `https://autofy-api-c94a.onrender.com/api/health/ready` in a browser tab to wake it up.

## 2. MongoDB Atlas Shows "Disconnected" (`503` on `/api/health/ready`)
- **Cause:** Atlas Network Access blocked Render's dynamic outbound IP, or `MONGODB_URI` credentials changed after rotation.
- **Fix:** In MongoDB Atlas → **Network Access**, allow Render's published `oregon` outbound CIDR ranges (or temporary `0.0.0.0/0` with a strong least-privilege DB user). Confirm `MONGODB_URI` in Render Dashboard matches the active Atlas user.

## 3. Google Sign-In or Gmail Draft Fails (`redirect_uri_mismatch`, `INVALID_REDIRECT_URI`, or CORS `403`)
- **Cause:** Your loaded Extension ID does not match Render's `CLIENT_ORIGIN` or `GOOGLE_ALLOWED_REDIRECT_URIS`, or the redirect URI is missing in Google Cloud Console. Because `manifest.json` has no fixed `key` field, Chrome computes an unpacked extension's ID from the **exact folder path** (e.g., `C:\Users\HP5CD\Desktop\Autofy\extension\dist` → `dffcbapgnplmdaalbgegmljbjhcdehnf`). Loading the extension from a different folder generates a different Extension ID and triggers `Error 400: redirect_uri_mismatch`.
- **Note:** Both **Google Sign-In** and **Gmail Draft (`gmail.compose`)** share the single redirect URI `https://<EXTENSION_ID>.chromiumapp.org/google`.
- **Fix:**
  1. Check your Extension ID at `chrome://extensions` (current personal ID: `dffcbapgnplmdaalbgegmljbjhcdehnf`).
  2. Confirm Render env vars contain:
     - `CLIENT_ORIGIN=chrome-extension://dffcbapgnplmdaalbgegmljbjhcdehnf`
     - `GOOGLE_ALLOWED_REDIRECT_URIS=https://dffcbapgnplmdaalbgegmljbjhcdehnf.chromiumapp.org/google`
  3. Confirm Google Cloud Console → **Credentials → OAuth 2.0 Client (Web application)** lists that exact redirect URI (`https://<YOUR_EXTENSION_ID>.chromiumapp.org/google`).
  4. Always load the unpacked extension from the **same** folder path so the Extension ID stays unchanged.
  5. If the OAuth consent screen is in *Testing* mode, confirm your Google account email is listed under **Test users**.

## 4. Email OTP Does Not Arrive or Returns `EMAIL_DELIVERY_FAILED`
- **Cause:** Resend's free testing sender (`onboarding@resend.dev`) only delivers emails to the verified Resend account owner address. It cannot send OTPs to arbitrary external email addresses without verifying a custom domain.
- **Fix:** Sign in with that verified email address, or use **Google Sign-In**.

## 5. AI Features Return `429`, `502`, or `503`
- **`429` (`AI_RATE_LIMITED`):** Gemini free-tier quota or Autofy per-user rate limit reached (15 analyses/15 min, 10 optimized resumes/15 min, 10 cover letters/15 min, 15 AI answer batches/15 min). Wait briefly and retry.
- **`503` (`AI_NOT_CONFIGURED` / `AI_AUTH_FAILED`):** Confirm `GEMINI_API_KEY` is valid in Render Dashboard.
- **`502` (`AI_MODEL_NOT_FOUND`):** Confirm `GEMINI_MODEL` in Render Dashboard is supported by your Google AI Studio key (default: `gemini-3.5-flash-lite`).

## 6. Unexpected Sign-Out / Session Expired
- Short-lived access tokens (`15m`) rotate automatically using single-flight refresh tokens (`30d`).
- If a refresh token expires, is revoked on logout, or if secrets (`ACCESS_TOKEN_SECRET`/`REFRESH_TOKEN_SECRET`) were rotated on Render, simply sign in again.

## 7. Form Field Shows "Needs Input" or "Manual Action Required"
- **Custom dropdowns / ARIA comboboxes / rich-text editors:** Autofy intentionally reports these instead of guessing clicks or risking wrong selections.
- **Phone country code mismatch:** Autofy never clicks or changes country-code selectors; select the country manually and retry if needed.
- **Sensitive fields (salary, notice period, visa/sponsorship, EEO, legal declarations):** Intentionally kept manual and never AI-generated.
- **Existing values:** Autofy protects pre-filled fields from silent overwrite.
- **Chrome-restricted pages:** Extensions cannot scan `chrome://`, Chrome Web Store, or PDF viewer tabs.

## 8. Resume Upload or Download Fails
- Only **PDF** and **DOCX** files up to **5 MB** with valid binary file signatures are accepted.
- In production, resumes are stored in MongoDB Atlas GridFS (512 MB shared M0 cluster quota). Deleting old unused files/accounts frees space if near quota.
- If a file uploaded locally before moving to Render shows missing on Render, re-upload your resume once against the Render backend (local disk files are not synced automatically to Atlas GridFS).

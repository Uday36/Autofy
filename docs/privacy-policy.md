# Privacy Policy — Autofy (Personal Release v1.0.0)

**Last Updated:** December 27, 2026  
**Distribution:** Personal use and private manual sharing (not a public Chrome Web Store listing)  
**Backend API:** `https://autofy-api-c94a.onrender.com`

This policy accurately describes how Autofy handles data as currently implemented. It does not claim formal legal certification (such as GDPR/CCPA/SOC 2 audits) or hardware-level encryption beyond what Chrome and MongoDB Atlas provide by default.

## 1. Data Autofy Collects & Processes

When you sign in and use Autofy, the app processes:
- **Account Information:** Your email address, authentication provider (`Google` or `Email OTP`), and session metadata (refresh token hashes, expiry, optional user-agent string).
- **Resumes & Professional Profile:** PDF/DOCX resume files you explicitly upload, extracted raw/parsed text, and profile details you enter or confirm.
- **Job & Form Context:** When you open Autofy on an active tab, it reads visible form fields and, when you trigger AI tools, the active job description text or open-ended application questions sent for drafting.
- **Generated Documents & Answer Memory:** Job analyses, optimized resumes, cover letters, and non-sensitive reusable answers you explicitly choose to save.

## 2. Data Autofy Does NOT Collect

- Background browsing history or activity from tabs where you do not open Autofy.
- Passwords, OTPs, payment cards, hidden tokens, or unrelated website content.
- Raw filled form values inside multi-page session tracking (only step progress and completion state are stored locally).

## 3. Chrome Extension Permissions

Autofy uses the minimum required Manifest V3 permissions:
- `activeTab`: Reads only the active tab when you invoke Autofy.
- `identity`: Launches Google OAuth 2.0 sign-in with PKCE (`S256`) and `state` validation.
- `scripting`: Injects the detection/autofill script on demand into the active tab (no `<all_urls>` and no persistent `content_scripts`).
- `storage`: Stores auth tokens in `chrome.storage.local` restricted to `TRUSTED_CONTEXTS` (popup and background service worker — never webpages or `localStorage`), plus UI preferences and origin-isolated multi-page progress.
- `host_permissions` (Release): Only `https://autofy-api-c94a.onrender.com/*`.

> **Important limitation:** Chrome's `chrome.storage.local` with `TRUSTED_CONTEXTS` isolates tokens from webpages and content scripts, but it does **not** provide hardware-backed OS encryption.

## 4. Storage & Third-Party Processors

When you use the hosted personal deployment, data passes through these free-tier services:
- **Render (Free Web Service):** Hosts the Node.js/Express API over HTTPS.
- **MongoDB Atlas (M0 Free Tier):** Stores user records, profiles, analyses, documents, Answer Memory, and uploaded resume binaries via **private GridFS** (no public download URLs).
- **Google OAuth 2.0:** Verifies Google identity during Sign-In.
- **Resend:** Delivers 6-digit Email OTP sign-in codes (testing sender restrictions apply — see [free-tier-limitations.md](free-tier-limitations.md)).
- **Google Gemini API:** Processes server-side AI requests (JD Analysis, Optimized Resume, Cover Letter, and opt-in `Auto + AI` answers). Requests are sent only when you invoke those features; API keys remain strictly on the backend.

Third-party providers process data under their own terms and privacy policies. Do not upload highly confidential documents or secrets.

## 5. AI Safety & User Control

- Autofill requires explicit first-run consent before automatically filling fields.
- AI application question answering (`Auto + AI`) is **off by default** and requires separate opt-in.
- Sensitive questions (salary, notice period, work authorization/visa/sponsorship, relocation, DOB, gender, ethnicity, disability, international IDs, criminal history, legal declarations) are excluded from AI generation and never automatically saved to Answer Memory.
- Autofy never clicks final Submit buttons or bypasses CAPTCHAs.

## 6. Data Retention, Export & Permanent Deletion

- Data remains stored in MongoDB Atlas until you delete individual items or your account.
- **Export:** Go to **Settings → Export my data (JSON)** to download a secret-free snapshot (`exportVersion: "1.0"`).
- **Delete:** Go to **Settings → Delete account & all data** and type `DELETE`. This removes your user record, profile, resume metadata, GridFS resume chunks, job analyses, optimized resumes, cover letters, Answer Memory entries, sessions, and OTP records.
- You can revoke autofill consent and disable AI opt-in anytime in **Settings**.

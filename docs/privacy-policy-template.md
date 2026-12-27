# Privacy Policy — Autofy (Template)

> Replace bracketed placeholders before publishing on your website and Chrome Web Store listing.

**Effective Date:** `<EFFECTIVE_DATE>`  
**Operator:** `<YOUR_COMPANY_OR_NAME>`  
**Contact:** `<SUPPORT_EMAIL>`

## 1. What Autofy Collects
When you create an account and use Autofy, we process only the data needed to help you fill job applications:
- **Account Information:** Email address, authentication provider (`Google` or `Email OTP`), and session metadata.
- **Resume & Professional Profile:** PDF/DOCX resumes you explicitly upload and profile details you enter or confirm.
- **Job & Application Context:** When you open Autofy on an active job page, Autofy reads visible form fields and, when you use AI features, the active job description text you ask us to analyze or draft against.
- **Saved Documents & Answer Memory:** Job analyses, optimized resumes, cover letters, and non-sensitive reusable answers you explicitly choose to save.

## 2. What Autofy Does NOT Collect
- Unrelated browsing history or background activity from tabs where you do not invoke Autofy.
- Passwords, OTPs, payment card details, government IDs, or hidden security tokens from webpages.
- Raw field values inside multi-page session tracking (only step progress and completion status are persisted locally).

## 3. Chrome Extension Permissions
- `activeTab`: Reads only the currently active tab when you click Autofy.
- `identity`: Launches Google OAuth 2.0 sign-in with PKCE.
- `scripting`: Injects Autofy's detection/autofill script on demand into the active job tab (no `<all_urls>` or persistent background scraping).
- `storage`: Stores authentication tokens in trusted extension contexts only (`TRUSTED_CONTEXTS`), UI preferences, and origin-isolated multi-page progress.

## 4. How AI Processing Works
- AI requests (Job Analysis, Resume Optimization, Cover Letter Generation, and opt-in Application Question Answering) are processed **server-side** using Google Gemini (`<MODEL_NAME>`).
- AI Application Question Answering is **off by default** and requires your separate explicit opt-in (`Auto + AI`).
- Sensitive/personal questions (salary, notice period, work authorization, demographics/EEO, legal declarations) are never AI-generated or saved to Answer Memory.
- Autofy never submits a job application automatically or bypasses CAPTCHAs.

## 5. Data Storage, Security & Retention
- Authentication tokens use short-lived JWT access tokens and rotating hashed refresh tokens.
- Uploaded resumes are stored privately with no public download URLs.
- Data is retained until you delete specific items or permanently delete your account.

## 6. Your Rights & Controls
- **Export:** Download a complete JSON copy of your account data via **Settings → Export my data (JSON)**.
- **Delete:** Permanently delete your account, stored resume file, profile, saved answers, analyses, and generated documents via **Settings → Delete account & all data**.
- **Revoke permissions:** Change autofill mode, disable AI opt-in, or revoke autofill consent anytime inside **Settings** or the popup header.

## 7. Contact
For privacy requests, questions, or deletion support, contact `<SUPPORT_EMAIL>`.

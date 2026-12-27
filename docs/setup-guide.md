# Autofy — Setup, Installation & Update Guide

## 1. Install the Personal Release Package in Chrome

This package is pre-configured for `https://autofy-api-c94a.onrender.com` and requires **no local backend server** and **no payment**.

1. Download or copy `Autofy-Personal-Release-v1.0.0.zip`.
2. Extract the ZIP into a permanent folder on your computer (for example, `C:\Users\YourName\Autofy-Extension`). Do **not** delete this folder while the extension is installed.
3. Open Chrome and navigate to `chrome://extensions`.
4. Turn on **Developer mode** (top-right toggle).
5. Click **Load unpacked**.
6. Select the extracted folder that directly contains `manifest.json`.
7. Click the puzzle icon in Chrome's toolbar and pin **Autofy**.

### First Sign-In Notes
- **Render Cold Start:** If the backend has been idle for 15+ minutes, the first request may take ~40–60 seconds while Render wakes up. If it times out, wait a few seconds and retry.
- **Google Sign-In:** Works only for Extension IDs registered in the backend's `GOOGLE_ALLOWED_REDIRECT_URIS` and Google Cloud Console. If someone else loads the unpacked ZIP, Chrome generates a different Extension ID on their machine unless the manifest includes a `key` field or their redirect URI is explicitly added.
- **Email OTP:** Currently uses Resend's testing sender. See [free-tier-limitations.md](free-tier-limitations.md) for recipient restrictions.

## 2. Update to a New Release

1. Download the new release ZIP and extract it over the **same** folder path (replacing old files keeps your Chrome Extension ID unchanged, preserving `chrome.storage.local` preferences and OAuth redirect URIs).
2. Open `chrome://extensions`.
3. Click the **Reload (↻)** icon on the **Autofy** card.
4. Close and reopen the Autofy popup.

## 3. Sharing With Another Person (Zero Budget)

- Share `Autofy-Personal-Release-v1.0.0.zip` directly (never share `.env` files or backend source code).
- Have them follow Section 1 above.
- **Important:** When another user loads an unpacked extension without a Chrome Web Store ID, their Chrome assigns a **different Extension ID**, so the Render backend's `CLIENT_ORIGIN` (CORS) and `GOOGLE_ALLOWED_REDIRECT_URIS` will block their origin until you explicitly add their `chrome-extension://<THEIR_ID>` and `https://<THEIR_ID>.chromiumapp.org/google` (and add their Google account as a Test User if OAuth consent is in Testing mode).
- Resend's testing sender can only deliver Email OTPs to the Resend account owner's verified email address.

## 4. Local Development (Unchanged)

Local development continues using `http://localhost:5000` and local disk resume storage (`server/storage/resumes`):

```powershell
# Start local backend
npm run dev:server

# Build dev extension (uses localhost)
npm run build:extension

# Build production release extension (HTTPS only, zero localhost)
$env:VITE_API_BASE_URL="https://autofy-api-c94a.onrender.com"
npm run build:extension:release

# Run checks & tests
npm run check
npm run test:server
npm run test:extension
```

Never commit `server/.env`, `extension/.env`, `server/storage/`, `extension/dist/`, or release `.zip` files containing secrets.

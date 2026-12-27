# Autofy — Free-Tier Limitations (Honest Summary)

Autofy is configured to run at **₹0 / $0** using free tiers. Free tiers are **not** unlimited or guaranteed — keep these exact constraints in mind:

| Service | Plan | Key Free Limits | Practical Impact on Autofy |
| --- | --- | --- | --- |
| **Render** | Free Web Service | 750 hrs/month · 512 MB RAM · sleeps after 15 min idle · dynamic outbound IPs · ephemeral local disk | First request after sleep takes ~40–60s (timeouts raised to 25–45s). Local disk is blocked in production (`gridfs` used instead). |
| **MongoDB Atlas** | M0 Shared Cluster | 512 MB total storage · limited connections/ops · shared CPU · basic snapshots | All data + private GridFS resumes share 512 MB (~200–1,000 typical resumes at ≤5 MB each, less as analyses/documents grow). |
| **Resend** | Free Testing Sender | `onboarding@resend.dev` sender · limited daily/monthly emails · **only delivers to the verified account owner email** | Email OTP works only for your own verified Resend email until you attach a verified custom domain (not purchased under zero budget). |
| **Google Gemini API** | Free Tier Quota | Rate-limited RPM/TPM/RPD per project/model (subject to Google changes) | Heavy back-to-back AI usage can hit HTTP `429`. Note Google's free-tier data usage terms in Google AI Studio. |
| **Google OAuth** | Testing / Personal | *Testing* mode limits sign-in to explicitly added Test Users (up to 100) and requires matching redirect URIs | Works smoothly for personal use. Sharing the unpacked extension with others requires registering their Extension ID / redirect URI and test email. |
| **GitHub** | Private Repo (Free) | Free private repo storage & Actions minutes | Fine for storing source code and triggering Render deploys. Never commit `.env` files. |
| **Chrome Extension** | Developer Mode (Unpacked) | No Chrome Web Store fee ($5 saved) | Extension ID is tied to the install folder path (without a manifest `key`). Manual ZIP updates required. |

## Important Safety Reminder
- Keep local backups of your original resume PDF/DOCX and occasionally click **Settings → Export my data (JSON)**.
- Do not rely on zero-budget free tiers for critical deadlines without verifying your application manually before final submission.

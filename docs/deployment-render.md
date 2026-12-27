# Autofy — Production Deployment Guide (Render, Zero Payment Card)

> Nothing in this repository deploys automatically or purchases any service. Production readiness is **not** claimed until you deploy and run live smoke tests against your hosted backend.

## 1. Free, Persistent & Private Resume Storage Comparison

Because **Cloudflare R2 requires a payment method on file even for the free tier**, and **Render's local disk is ephemeral** (wiped on every redeploy/restart), Autofy uses **MongoDB GridFS on your existing MongoDB Atlas M0 free cluster** as the default card-free production storage driver:

| Storage Option | Payment Card? | Persistent on Render? | Private (No Public URL)? | Extra Vendor / Keys? | Verdict |
| --- | --- | --- | --- | --- | --- |
| **MongoDB GridFS (Atlas M0)** | **No** | **Yes** | **Yes** (streamed via auth API only) | **None** (reuses `MONGODB_URI`) | **Recommended for MVP** — 512 MB shared free cluster quota (~200–1,000 typical resumes, max 5 MB each), included in Atlas backups |
| **Supabase Storage (Free)** | **No** | Yes | Yes (with private bucket + RLS) | Yes (Supabase project + service key) | Good alternative (1 GB storage), **but pauses after 7 days of inactivity** |
| **Cloudflare R2** | **Yes** | Yes | Yes | Yes (4 R2 credentials) | Best future upgrade for >512 MB scale (`RESUME_STORAGE_PROVIDER=r2`) |
| **Render Local Disk** | No | **No (wiped on deploy)** | Local only | None | **Blocked in production** (`env.js` refuses startup) |

---

## 2. Hosting Provider Comparison (Node.js / Express)

| Provider | Payment Card? | Free Tier Limits | Always-On? | Verdict |
| --- | --- | --- | --- | --- |
| **Render (Web Service)** | **No** | 750 hrs/mo · 512 MB RAM · 5 GB bandwidth/mo (suspends rather than billing) | No (sleeps after 15m idle, ~50–60s cold start; Starter $7/mo removes sleep) | **Recommended** — native Node.js Express, auto HTTPS, persistent env vars, single-proxy `TRUST_PROXY=1`, Blueprint (`render.yaml`) |
| **Back4App Containers** | **No** | Free container tier | Sleeps when idle | Viable fallback (requires Dockerfile) |
| **Railway** | Conditional (GitHub verification; card if upgrading) | Limited trial / $5 monthly allowance | While credits last | Credit-capped free usage |
| **Fly.io** | **Yes** | Free VM allowance | Yes | Ruled out for card-free priority |
| **Koyeb** | **Yes** (pre-auth hold) | Limited scale-to-zero | No | Ruled out for card-free priority |

---

## 3. Exact Render Deployment Steps

1. Initialize Git (if not already initialized) and push your repository to GitHub:
   ```powershell
   git init -b main
   git status   # Confirm server/.env, extension/.env, server/storage/, extension/dist/ are NOT listed
   git add .
   git commit -m "Prepare Autofy backend for Render GridFS deployment"
   git remote add origin https://github.com/<YOUR_USER>/<YOUR_REPO>.git
   git push -u origin main
   ```
2. In **MongoDB Atlas → Network Access**, ensure Render's outbound connections can reach your cluster. Render Free Web Services use dynamic outbound IPs (no static egress IP), so allowlist Render's published outbound CIDR ranges for the `oregon` region (shown in Render Dashboard → **Connect → Outbound**) — or use `0.0.0.0/0` only temporarily with a dedicated least-privilege database user (`readWrite` on `autofy` DB only) and a strong random password.
3. In Render Dashboard → **New → Blueprint**, select your Autofy repository and click **Apply**.
4. Render reads [render.yaml](../render.yaml):
   - **Important:** Do **not** set Root Directory to `server/` because `server/src/` imports `../shared/constants.js`.
   - Build command: `npm ci --prefix server --omit=dev` (uses `server/package-lock.json`, skips devDependencies)
   - Start command: `npm run start --prefix server`
   - Health check path: `/api/health/ready` (backend uses a `15000ms` MongoDB server selection timeout + 1 bounded startup retry for Atlas cold starts)
   - `RESUME_STORAGE_PROVIDER=gridfs` (no R2 credentials required!)
5. Configure all `sync: false` environment variables in Render's **Environment** tab:

| Variable | Production Value / Status |
| --- | --- |
| `NODE_ENV` | `production` (pre-set in `render.yaml`) |
| `PORT` | `10000` (pre-set in `render.yaml`) |
| `TRUST_PROXY` | `1` (single Render proxy hop; never `"true"`) |
| `RESUME_STORAGE_PROVIDER` | `gridfs` (pre-set in `render.yaml`; `local` is blocked in production) |
| `MONGODB_URI` | Your MongoDB Atlas SRV URI *(configured locally; paste into Render Dashboard)* |
| `CLIENT_ORIGIN` | **External setup needed:** `chrome-extension://<PUBLISHED_EXTENSION_ID>` (no `localhost`, no `*`) |
| `ACCESS_TOKEN_SECRET` | Generate fresh random secret (`>= 32` chars; distinct from refresh secret) |
| `REFRESH_TOKEN_SECRET` | Generate fresh random secret (`>= 32` chars) |
| `GOOGLE_CLIENT_ID` | Your Google OAuth 2.0 Web Application Client ID |
| `GOOGLE_CLIENT_SECRET` | Your Google OAuth 2.0 Client Secret |
| `GOOGLE_ALLOWED_REDIRECT_URIS` | **External setup needed:** `https://<PUBLISHED_EXTENSION_ID>.chromiumapp.org/google` |
| `RESEND_API_KEY` | Your Resend API key |
| `EMAIL_FROM` | **External setup needed:** verified custom domain sender (current local value looks like a placeholder/sandbox domain) |
| `GEMINI_API_KEY` | Your Google AI Studio Gemini API key |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` (pre-set in `render.yaml`) |

> **Local development storage is unchanged:** Without `RESUME_STORAGE_PROVIDER` set, `development` and `test` continue using local disk (`server/storage/resumes`). Existing local resume files remain readable/deletable during migration.

> **Optional future upgrade to Cloudflare R2:** When you add a payment method and scale beyond Atlas M0's 512 MB, set `RESUME_STORAGE_PROVIDER=r2` plus `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME`. Existing `gridfs:` records remain readable and deletable alongside new `r2:` records with zero schema changes.

---

## 4. Production Chrome Extension Release Build

```powershell
$env:VITE_API_BASE_URL="https://<your-service>.onrender.com"
$env:VITE_GOOGLE_CLIENT_ID="<your-google-client-id>"
npm run build:extension:release
```

Verifies HTTPS non-localhost URL, requires `VITE_GOOGLE_CLIENT_ID`, generates `extension/dist/manifest.json` with exact `host_permissions`, and scans release JS/manifest artifacts to guarantee zero `localhost` URLs leak in.

---

## 5. Post-Deploy Smoke Test Checklist

- [ ] `GET https://<your-service>.onrender.com/api/health/ready` returns `200` (`database.connected: true`)
- [ ] `GET /api/health/live` returns `200` and includes `X-Request-Id`
- [ ] Google Sign-In & Email OTP login work against the production API
- [ ] Resume upload → download → replace → delete work persistently across a Render redeploy/restart (confirm `gridfs:` storage survives restart)
- [ ] Profile sync, AI JD Analysis, Optimized Resume PDF, Cover Letter PDF, `Auto + AI`, and Answer Memory CRUD work live
- [ ] Account Export returns `exportVersion: "1.0"` with zero secrets
- [ ] Account Deletion removes MongoDB records **and** GridFS resume chunks (`resumes.files` / `resumes.chunks`) on a disposable test account
- [ ] `extension/dist/manifest.json` contains zero `localhost` permissions

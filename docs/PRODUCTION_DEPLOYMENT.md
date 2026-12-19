# Gulihar Estates: Production Vercel & Firebase Deployment Runbook

This runbook documents the complete Windows PowerShell workflow for deploying **Gulihar Estates** (`https://www.guliharestates.in`) to **Vercel** (`github.com/vtushant2959/gulihar-estates`, `main` branch) alongside targeted rules/indexes on Firebase project **`gulihar-estates`** (`763738561094`, Firestore `(default)` in `asia-south1`).

> **Honesty Note:** No live GitHub pushes, Vercel deployments, Firebase Console changes, billing updates, or GoDaddy DNS records are executed automatically from this repository. Run these steps from your own authenticated Windows PowerShell session.

---

## 1. Local Pre-Flight Verification (Windows PowerShell)

```powershell
# 1. Verify Node.js (>= 20 LTS) and Git
node -v
npm -v

# 2. Install root dependencies cleanly and run automated suite + production SEO build
npm ci
npx tsx --test src/utils/propertyFilters.test.ts src/utils/productionLogic.test.ts firestore.rules.test.ts src/utils/aiAssistant.test.ts
npm run build:seo
```

Expected: All 66 automated tests across 16 suites pass and `dist/` builds with 46 prerendered SEO HTML routes.

---

## 2. Targeted Firebase Rules & Indexes Deployment

Deploy only `firestore:rules` and `firestore:indexes` from the project root (do NOT deploy `hosting` when hosting the frontend and `/api/*` endpoints on Vercel):

```powershell
firebase login
firebase use gulihar-estates
firebase deploy --only firestore:rules,firestore:indexes
```

### Optional: If Firebase Cloud Storage Is Enabled (Blaze Plan)
```powershell
firebase deploy --only storage
gcloud storage buckets update gs://gulihar-estates.firebasestorage.app --cors-file=storage.cors.json
```

If Cloud Storage is not enabled on a Spark project, sell mandates still persist safely in Firestore and generate email alerts without blocking visitors.

---

## 3. Configure Vercel Environment Variables

In **Vercel Dashboard > Gulihar Estates > Settings > Environment Variables** (select **Production** and **Preview**):

1. Add all required server-only secrets (see `docs/ENVIRONMENT_VARIABLES.md`):
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_STORAGE_BUCKET`
   - `SMTP_HOST` (`smtp.gmail.com`), `SMTP_PORT` (`465`), `SMTP_SECURE` (`true`), `SMTP_USER` (`guliharestates9@gmail.com`), `SMTP_PASS`, `SMTP_FROM_NAME` (`Gulihar Estates`), `SMTP_FROM_EMAIL` (`guliharestates9@gmail.com`), `ENQUIRY_NOTIFICATION_EMAIL` (`guliharestates9@gmail.com`)
   - `ENFORCE_APP_CHECK` (`false` initially; set `true` after registering reCAPTCHA Enterprise / App Check)
   - Optional AI variables (see `docs/AI_ASSISTANT_SETUP.md`): `GEMINI_API_KEY` (leave unset for zero-cost deterministic fallback mode), `AI_AGENT_ENABLED` (`true`), `GEMINI_MODEL` (`gemini-4-hydrogen`), `AI_AGENT_DAILY_REQUEST_LIMIT` (`300`), `AI_AGENT_SESSION_REQUEST_LIMIT` (`20`)
2. Leave `VITE_API_BASE_URL` empty (`""`) so frontend forms call same-origin `/api/*` Vercel serverless functions.
3. Public `VITE_GA4_MEASUREMENT_ID` (`G-XHTJSYKCG4`), `VITE_GTM_ID` (`GTM-TKBPM9VX`), and `VITE_GSC_VERIFICATION` (`Re4jDugxqK4F9ujC4GgOpRimoT5VvHDa_ljAE6a5oYQ`) are pre-configured as safe public defaults (set optionally in Vercel to override). Add `VITE_BING_VERIFICATION` if using Bing Webmaster Tools.

---

## 4. Push to GitHub & Deploy on Vercel

```powershell
git status
git add .
git commit -m "Gulihar Estates V2.1 AI Property Advisor, security hardening, and docs"
git push origin main
```

In Vercel Build Settings, verify:
- **Framework Preset:** `Vite` (or `Other` with `vercel.json`)
- **Build Command:** `npm run build:seo`
- **Output Directory:** `dist`

---

## 5. Custom Domain & GoDaddy DNS Configuration

1. In **Vercel > Project Settings > Domains**:
   - Add `www.guliharestates.in` as the **Primary Canonical Domain**.
   - Add `guliharestates.in` and configure it to redirect permanently (`308`) to `https://www.guliharestates.in`.
2. In **GoDaddy DNS Management** for `guliharestates.in`:
   - Set apex `@` `A` record to Vercel's assigned IP (`76.76.21.21` or the exact IP shown in Vercel Domains).
   - Set `www` `CNAME` record to `cname.vercel-dns.com`.
   - Wait for SSL certificates to become **Valid Configuration** in Vercel.

---

## 6. First-Run Super Admin & Live Verification

```powershell
# Run once locally with FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY loaded in shell
$env:ADMIN_EMAIL="sunil@guliharestates.in"
$env:ADMIN_NAME="Sunil Gulihar"
$env:ADMIN_PASSWORD="Replace-With-Strong-16+Char-Password!"
$env:ADMIN_ROLE="SUPER_ADMIN"
node scripts/provision-super-admin.mjs
```

Post-Deployment Checks:
1. Open `https://www.guliharestates.in/api/health` and confirm `{ ok: true, readiness: { firebaseAdminConfigured: true, smtpConfigured: true, ... } }`.
2. Sign in at `https://www.guliharestates.in/admin`.
3. Open **AI Assistant > System Health**, verify `GEMINI_API_KEY` status, click **Run Diagnostic Ping** (`SUPER_ADMIN`), and verify a response inside **Sandbox Preview**.
4. Click **Taxonomy** -> **Initialize Default NCR Taxonomy** (Super Admin).
5. Open **Notifications** -> **Send Test Email** to confirm live Gmail SMTP delivery (`smtp.gmail.com:465`).
6. Submit a test enquiry on `/contact` (and verify email arrival + CRM appearance + test record cleanup).
7. Submit `https://www.guliharestates.in/sitemap.xml` inside Google Search Console and Bing Webmaster Tools.

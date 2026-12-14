# Gulihar Estates: Production Firebase & Domain Deployment Runbook

This runbook documents every step required to take the **Gulihar Estates** codebase (`gulihar-estates`) live on Firebase Hosting, Firestore, Cloud Storage, Cloud Functions Gen 2, and the custom GoDaddy domain **`guliharestates.in`**.

> **Important Honesty Note:** No live Firebase resources, Blaze billing upgrades, Cloud Functions deployments, or GoDaddy DNS records have been modified automatically. Complete the checklist below from your own authenticated Firebase CLI and GoDaddy DNS console.

---

## 1. Prerequisites & Firebase Plan Requirements

- **Firebase Project:** `gulihar-estates` (Hosting site: `https://gulihar-estates.web.app`)
- **Custom Domain (GoDaddy):** `guliharestates.in` (canonical) and `www.guliharestates.in` (redirect to apex)
- **Plan Note:**
  - **Spark (Free) Plan** supports Firebase Authentication, Firestore, and Firebase Hosting.
  - **Blaze (Pay-as-you-go) Plan** is required for **Cloud Functions Gen 2** (`/functions`), **Cloud Storage** buckets (on new projects), and **scheduled Firestore backups**. Review Firebase Blaze pricing and set a Google Cloud Billing budget alert before upgrading.

---

## 2. Firebase Console Setup Checklist

1. **Authentication:**
   - Open Firebase Console → **Authentication** → **Sign-in method**.
   - Enable **Email/Password** (leave Email link disabled unless required).
   - Keep public user self-registration disabled in the UI (admin accounts are provisioned only by Super Admins).
2. **Cloud Firestore:**
   - Create/verify the default Firestore database in **`asia-south1` (Mumbai)** for lowest latency across Delhi NCR.
3. **Cloud Storage:**
   - Enable Cloud Storage in **`asia-south1`** for property photography, blog covers, CMS imagery, and confidential owner `sell-property/` uploads.
4. **Firebase App Check (Recommended before public launch):**
   - Enable App Check with **reCAPTCHA Enterprise** for the web app (`gulihar-estates`).
   - Add the resulting site key to `.env.local` as `VITE_APP_CHECK_SITE_KEY`.
   - Monitor metrics first, then enforce App Check on Firestore and Cloud Storage.
5. **Google Analytics / Tag Manager / Search Console (Optional):**
   - Configure `VITE_GTM_ID` and `VITE_GSC_VERIFICATION` in `.env.local` when ready.

---

## 3. Deploy Rules, Indexes & Cloud Functions

Authenticate with Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase use gulihar-estates
```

Deploy Firestore rules, indexes, and Storage rules:

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

Install Cloud Functions dependencies and deploy Gen 2 functions (requires Blaze plan):

```bash
npm --prefix functions install
npm --prefix functions run build
firebase deploy --only functions
```

---

## 4. Provision First Super Admin Account

Set `GOOGLE_APPLICATION_CREDENTIALS` to a Firebase Admin SDK service account JSON key (never commit this file to git), then run:

```bash
ADMIN_EMAIL="owner@guliharestates.in" \
ADMIN_NAME="Sunil Gulihar" \
ADMIN_PASSWORD="Replace-With-Strong-16+Char-Password!" \
ADMIN_ROLE="SUPER_ADMIN" \
node scripts/provision-super-admin.mjs
```

Repeat with `Satvik Gulihar` or additional `ADMIN`, `CONTENT_MANAGER`, or `SALES_MANAGER` accounts as needed.

After signing in at `/admin`:
1. Click **Initialize Default NCR Taxonomy** once (Super Admin only) to persist Faridabad, Noida, Delhi, Other Locations, and all 6 property categories into Firestore.
2. Add your verified property listings, upload photography to Cloud Storage, and publish when ready.

---

## 5. Build, SEO Prerender & Staging Verification

Build the frontend and generate static route-level SEO HTML files:

```bash
npm run build:seo
```

Deploy to a temporary Firebase Hosting preview channel first:

```bash
firebase hosting:channel:deploy staging --expires 7d
```

Verify the staging URL across desktop & mobile:
- Public routes (`/`, `/properties`, `/properties/faridabad`, `/sell-your-property`, `/insights`, `/contact`)
- Enquiry submission & Sell Your Property private upload
- `/admin` Firebase Authentication sign-in, RBAC checks, and private document viewing
- `/sitemap.xml` and `/robots.txt`

Then deploy live to Hosting:

```bash
firebase deploy --only hosting
```

---

## 6. Connecting `guliharestates.in` via GoDaddy DNS

> **Status:** Domain is **not yet connected or verified**. Perform these steps in Firebase Console and GoDaddy DNS:

1. In **Firebase Console → Hosting → Add custom domain**, enter `guliharestates.in`.
2. Add the **TXT verification record** provided by Firebase into GoDaddy DNS Management for `@`.
3. Once verified, Firebase will provide **two A records** (IPv4 addresses). In GoDaddy DNS:
   - Remove any parked/default `@` A records.
   - Add both Firebase A records for host `@` (TTL: 600s).
4. Add `www.guliharestates.in` in Firebase Hosting and configure it to **Redirect to `guliharestates.in`**, adding the CNAME or A records Firebase specifies for `www`.
5. Wait for DNS propagation and automatic Google-managed SSL certificate provisioning (typically 15 minutes to 24 hours).

---

## 7. Scheduled Firestore Backups (Blaze Plan)

Configure daily automated Firestore backups via Google Cloud CLI (`gcloud`):

```bash
gcloud firestore backups schedules create \
  --database="(default)" \
  --recurrence=daily \
  --retention=14d \
  --project=gulihar-estates
```

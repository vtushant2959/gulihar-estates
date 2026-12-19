# Gulihar Estates Environment Variables Guide

All configuration is cleanly split into **optional public browser variables** (`VITE_*`), **server-only Vercel serverless secrets**, and **local CLI/script variables**. Missing optional frontend variables never break builds, previews, or core website behavior.

---

## 1. Public Frontend Variables (`VITE_*` - Safe in Browser, Strictly Optional)

Set in Vercel **Project Settings > Environment Variables** only for active integrations you wish to enable:

| Variable | Required? | Default / Empty Behavior | Purpose |
|---|---|---|---|
| `VITE_SITE_URL` | No | `https://www.guliharestates.in` | Canonical origin for SEO tags, JSON-LD, and share URLs |
| `VITE_API_BASE_URL` | No | `""` (same-origin `/api/*`) | Leave empty in Vercel production so frontend calls same-origin `/api/*` endpoints |
| `VITE_APP_CHECK_SITE_KEY` | No | App Check disabled in browser | Google reCAPTCHA v3 / Enterprise site key for Firebase App Check |
| `VITE_APP_CHECK_DEBUG_TOKEN` | No | Disabled | Local development App Check debug token only |
| `VITE_GA4_MEASUREMENT_ID` | No | `G-XHTJSYKCG4` | Google Analytics 4 ID, consent-gated on public pages only (`send_page_view: false`) |
| `VITE_GTM_ID` | No | `GTM-TKBPM9VX` | Google Tag Manager container ID, consent-gated on shared `window.dataLayer` |
| `VITE_GSC_VERIFICATION` | No | `Re4jDugxqK4F9ujC4GgOpRimoT5VvHDa_ljAE6a5oYQ` | Google Search Console verification token (also hardcoded once in root `index.html`) |
| `VITE_BING_VERIFICATION` | No | Meta tag omitted | Optional Bing Webmaster Tools site verification token |

Note: Never store secrets in `VITE_*` variables. All `VITE_*` values are embedded into public client JavaScript at build time.

---

## 2. Server-Only Vercel Serverless Variables (Never prefix with `VITE_`)

Configure these in **Vercel > Project Settings > Environment Variables** (Production & Preview as needed):

| Variable | Required For | Example / Expected Value |
|---|---|---|
| `FIREBASE_PROJECT_ID` | All authenticated `/api/*` endpoints | `gulihar-estates` |
| `FIREBASE_CLIENT_EMAIL` | Firebase Admin SDK | `firebase-adminsdk-xxxxx@gulihar-estates.iam.gserviceaccount.com` |
| `FIREBASE_PRIVATE_KEY` | Firebase Admin SDK | `"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"` |
| `FIREBASE_STORAGE_BUCKET` | Private Seller Document Storage | `gulihar-estates.firebasestorage.app` |
| `SMTP_HOST` | Lead & Diagnostic Emails | `smtp.gmail.com` |
| `SMTP_PORT` | Lead & Diagnostic Emails | `465` |
| `SMTP_SECURE` | Lead & Diagnostic Emails | `true` |
| `SMTP_USER` | Gmail SMTP Auth | `guliharestates9@gmail.com` |
| `SMTP_PASS` | Gmail SMTP Auth | 16-char Google App Password (`gulihar-estates-website`, spaces stripped or kept) |
| `SMTP_FROM_NAME` | Email Header Display Name | `Gulihar Estates` |
| `SMTP_FROM_EMAIL` | Sender Address | `guliharestates9@gmail.com` |
| `ENQUIRY_NOTIFICATION_EMAIL` | Business Lead Alert Inbox | `guliharestates9@gmail.com` |
| `ENFORCE_APP_CHECK` | Optional API Anti-Abuse Gate | `false` until App Check is enabled end-to-end; set `true` to enforce strictly |
| `AI_AGENT_ENABLED` | Gulihar AI Master Toggle (optional) | `true` (set `false` to keep zero-cost deterministic fallback mode active) |
| `AI_PROVIDER` | Gulihar AI Backend Provider (optional) | `gemini` |
| `GEMINI_API_KEY` | Live Gemini Advice (optional) | Google AI Studio free-tier API key; omit to run purely in zero-cost deterministic fallback mode |
| `GEMINI_MODEL` | Active Gemini Model (optional) | `gemini-4-hydrogen` (deprecated aliases are rejected and safely defaulted to `gemini-4-hydrogen`) |
| `AI_AGENT_MAX_OUTPUT_TOKENS` | AI Output Token Bound (optional) | `650` (clamped `150` to `2048`) |
| `AI_AGENT_DAILY_REQUEST_LIMIT` | Global Daily AI Call Cap (optional) | `300` (clamped `10` to `10000`, persisted transactionally in `_aiUsage/{YYYY-MM-DD}`) |
| `AI_AGENT_SESSION_REQUEST_LIMIT` | Per-Session Daily Message Cap (optional) | `20` (clamped `3` to `100`) |

Note: `GOOGLE_APPLICATION_CREDENTIALS` is NOT needed on Vercel when `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` are supplied. Never prefix `GEMINI_API_KEY` with `VITE_`.

---

## 3. Local CLI Provisioning Variables (One-Time Super Admin Bootstrap)

Used only locally inside an operator PowerShell/terminal session when running `node scripts/provision-super-admin.mjs`:

- `ADMIN_EMAIL` (e.g., `sunil@guliharestates.in`)
- `ADMIN_NAME` (e.g., `Sunil Gulihar`)
- `ADMIN_PASSWORD` (only when creating a new Auth user; rotate or store in a password manager)
- `ADMIN_ROLE` (`SUPER_ADMIN`)

---

## 4. Safe Degraded Behavior When Unconfigured

- **Public pages & builds:** Always render and compile cleanly even if every `VITE_*` and server credential is empty.
- **Gulihar AI (`GEMINI_API_KEY` absent or quota exhausted):** Automatically switches to deterministic zero-cost property matching, Indian budget parsing, FAQ grounding, lead qualification, and site-visit booking without throwing errors.
- **Unconfigured `/api/*` endpoints:** Return structured HTTP `503` guidance directing visitors to `+91 9220123800`.
- **`/api/health`:** Reports minimal boolean readiness flags (`firebaseAdminConfigured`, `smtpConfigured`, `appCheckEnforced`).

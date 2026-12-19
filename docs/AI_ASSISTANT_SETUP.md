# Gulihar AI Setup Guide (Vercel & Local Windows PowerShell)

Gulihar AI is designed to work out of the box with **zero Firebase Blaze upgrade** and **zero required paid subscriptions**. Configuring a free-tier Google AI Studio `GEMINI_API_KEY` enables natural conversational responses via Gemini Interactions API (`gemini-4-hydrogen`), while omitting it cleanly keeps the deterministic grounded advisor active.

---

## 1. Environment Variables Summary (All Strictly Server-Side)

Never prefix any AI key with `VITE_`. Set these in Vercel **Project Settings > Environment Variables** (or local `.env.local` for Vercel CLI / Node dev testing):

| Variable | Required? | Recommended Value | Behavior & Limits |
|---|---|---|---|
| `GEMINI_API_KEY` | Optional | Key from Google AI Studio | Enables live Gemini responses; if omitted, automatic zero-cost deterministic fallback handles all queries |
| `AI_AGENT_ENABLED` | Optional | `true` | Master server switch (`false` forces deterministic fallback while preserving UI availability) |
| `AI_PROVIDER` | Optional | `gemini` | Active AI backend selector |
| `GEMINI_MODEL` | Optional | `gemini-4-hydrogen` | Deprecated aliases (`gemini-1.0`, `gemini-1.5`, `gemini-2.0`, `gemini-pro`) are automatically blocked and reset to `gemini-4-hydrogen` |
| `AI_AGENT_MAX_OUTPUT_TOKENS` | Optional | `650` | Bounded server range: `150` to `2048` |
| `AI_AGENT_DAILY_REQUEST_LIMIT` | Optional | `300` | Global daily Gemini call cap tracked in `_aiUsage/{YYYY-MM-DD}` (`10` to `10000`) |
| `AI_AGENT_SESSION_REQUEST_LIMIT` | Optional | `20` | Per-session daily message cap (`3` to `100`) |

---

## 2. Obtaining a Free-Tier Gemini API Key

1. Open [Google AI Studio](https://aistudio.google.com/apikey) signed in with the business Google account (`guliharestates9@gmail.com` or authorized owner account).
2. Click **Create API Key** inside a Google Cloud project on the free tier.
3. Copy the generated key into your password manager. **Never** paste it into Git, `src/`, `public/`, `.env.example`, or client-side `VITE_*` variables.

---

## 3. Setting Variables in Vercel Dashboard

1. Open **Vercel Dashboard > Gulihar Estates > Settings > Environment Variables**.
2. Add `GEMINI_API_KEY` (mark both **Production** and **Preview**, or Production only if previews should use free deterministic mode).
3. Optionally set:
   - `AI_AGENT_ENABLED=true`
   - `AI_PROVIDER=gemini`
   - `GEMINI_MODEL=gemini-4-hydrogen`
   - `AI_AGENT_MAX_OUTPUT_TOKENS=650`
   - `AI_AGENT_DAILY_REQUEST_LIMIT=300`
   - `AI_AGENT_SESSION_REQUEST_LIMIT=20`
4. Trigger a Vercel redeploy so serverless functions pick up the updated environment variables.

---

## 4. Testing Locally on Windows PowerShell

1. Copy `.env.example` to `.env.local` (ignored by `.gitignore`).
2. Add your server variables (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, and optionally `GEMINI_API_KEY`) to `.env.local`.
3. Run the automated V2.1 test suite and production SEO build:

```powershell
npx tsx --test src/utils/propertyFilters.test.ts src/utils/productionLogic.test.ts firestore.rules.test.ts src/utils/aiAssistant.test.ts
npm run build:seo
```

Expected: All **66 tests across 16 suites** pass with 0 failures and `dist/` builds cleanly with 46 prerendered HTML routes.

---

## 5. Deploying Updated Firestore Rules for V2.1

V2.1 adds role-guarded Firestore rules for `settings/aiAssistant`, `aiKnowledge`, and read-only `aiTelemetry` while keeping `_aiUsage` and `_rateLimits` server-only (default deny). After deploying code:

```powershell
firebase use gulihar-estates
firebase deploy --only firestore:rules
```

---

## 6. Post-Deploy Diagnostic Check

1. Sign in to `https://www.guliharestates.in/admin` as `SUPER_ADMIN` (`sunil@guliharestates.in`).
2. Open **AI Assistant > System Health**.
3. Confirm `GEMINI_API_KEY` shows **Configured on Server** (or **Not Configured (Fallback Active)** if intentionally running in zero-key mode).
4. Click **Run Diagnostic Ping** (`SUPER_ADMIN` only) and verify `Status: live` alongside response latency.
5. Open **AI Assistant > Sandbox Preview** and send a test query (`"3 BHK in Faridabad under 1.5 Cr"`) to verify live responses without creating any CRM leads or sending emails.

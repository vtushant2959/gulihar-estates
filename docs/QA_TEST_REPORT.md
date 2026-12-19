# Gulihar Estates V2.1 QA & Regression Test Report

**Execution Date:** 2026-12-18
**Environment:** Local Node.js / Vite Sandbox (`http://localhost:3000`) + Production Static Build (`dist/`)

---

## 1. Automated Test Suite Summary

Command:
```bash
npx --yes tsx --test src/utils/propertyFilters.test.ts src/utils/productionLogic.test.ts firestore.rules.test.ts src/utils/aiAssistant.test.ts
```

**Total Result:** **66 tests across 16 suites passed (66 pass, 0 fail)**

| Suite / Scope | Coverage Highlights | Result |
|---|---|---|
| `src/utils/propertyFilters.test.ts` (6 tests) | INR price formatting (`Cr`, `Lakh`, rentals), area/slug determinism, multi-criteria filtering, sort orders, form/wizard validation, WhatsApp URL & CSV export formatting | Passed |
| `src/utils/productionLogic.test.ts` - RBAC & Sanitization | 4-role module permissions (`SUPER_ADMIN`, `ADMIN`, `CONTENT_MANAGER`, `SALES_MANAGER`), URL scheme validation (`javascript:`/`data:` block), `GE-ENQ`/`GE-SELL` IDs | Passed |
| `src/utils/productionLogic.test.ts` - Storage & Analytics | Storage filename traversal stripping, image/document MIME & size limits, PII scrubbing before GA4/Meta events, canonical URL helpers | Passed |
| `src/utils/productionLogic.test.ts` - CSV Formula Injection | Prefix neutralization (`=`, `+`, `-`, `@`, leading whitespace) | Passed |
| `src/utils/productionLogic.test.ts` - Brand Assets, Templates & Em-Dash | Transparent PNG RGBA verification (`colorType == 6`), legacy logo removal check, zero `Paste_` files, email HTML escaping & IST formatting, zero `\u2014` em dash scan across `src/`, `api/`, `scripts/`, `functions/src/`, `docs/`, `walkthrough.md` | Passed |
| `src/utils/productionLogic.test.ts` - SEO, AEO & Bot Trap | `SearchAction` schema, `FAQPage` JSON-LD, sitemap/robots integrity, honeypot trap blocking, fail-closed auth error classifier | Passed |
| `src/utils/productionLogic.test.ts` - Env & API Security Hardening | Confirmed GA4/GTM/GSC public defaults & overrides, consent-gated single GA4/GTM init, SPA `page_view` & lead deduplication, `/admin` isolation, `vercel.json` CSP cleanup (zero Ads/Meta domains), zero-BOM & negative lookahead rewrites, `/api/health` readiness minimization, `/api/enquiries` strict `privacyAccepted === true`, `/api/admin/private-document` auth + traversal blocking, production CORS origin scoping, pre-parsed `413` body limits | Passed |
| `firestore.rules.test.ts` (11 tests) | `firestore.rules` & `storage.rules` version-2 default deny, RBAC roles, unpublished draft isolation, append-only `leadActivities`, server-write-only `emailLogs`, `settings/aiAssistant`, `aiKnowledge`, `aiTelemetry`, hardened CSP headers, sitemap route coverage | Passed |
| `src/utils/aiAssistant.test.ts` (14 tests across 4 suites) | English/Hindi/Hinglish detection, Indian Lakh/Crore/Thousand/monthly budget parsing, NCR requirement extraction, unpublished/Draft/Archived exclusion, transparent near-alternatives, prompt injection & Aadhaar/PAN PII blocking, site-visit/seller/handover workflows, deprecated Gemini model guard, mocked live Gemini Interactions client filtering fabricated IDs, `429` quota fallback (`fallback_quota`), missing key fallback (`fallback_missing_key`), empty message `400` + `/api/admin/ai` `401` RBAC, AI Admin RBAC helpers, and zero em-dash check across V2.1 source files | Passed |

---

## 2. Build, Lint & Dependency Verification

| Check | Command | Outcome | Notes |
|---|---|---|---|
| Production Bundle & SEO Prerender | `npm run build:seo` | Passed | Built `dist/` cleanly in 1.36s, prerendered 46 SEO HTML routes, lazy-split `GuliharAIChatPanel` (~10.52 kB gzip), `aiAdvisorEngine` (~8.81 kB gzip), and `AdminAiAssistantPanel` (~9.18 kB gzip) |
| TypeScript & Vite Compile | `compile_applet` | Passed | Zero compilation errors |
| Linter Verification | `lint_applet` | Passed | `tsc --noEmit` exit code `0` |
| Dependency Security Audit | `bun audit` | Passed | 0 vulnerabilities across audited packages |
| Dist Secret Hygiene Check | `grep` across `dist/` | Passed | Zero `firebase-admin`, `nodemailer`, `@google/genai`, `GEMINI_API_KEY`, `FIREBASE_PRIVATE_KEY`, `bb1aa85c`, or `Paste_` leakage |
| Cloud Functions Compile | `npm --prefix functions run build` | Blocked in Sandbox | Failed only because `functions/node_modules` is not preinstalled in container; run locally via `npm --prefix functions ci && npm --prefix functions run build` |

---

## 3. Live Headless Chromium Verification (`playwright-cli`)

Tested against `http://localhost:3000` across Round 1 and Round 2 verification:
- **Desktop (`1440x900`):**
  - `/` (Hero preloader, navbar floating transparent `BrandLogo`, scrolled sticky light navbar with crisp `#002042` lockup plate, brand editorial section, footer with transparent lockup, Cookie Consent banner): zero horizontal overflow (`scrollWidth: 1440`), zero console errors.
  - **Gulihar AI Widget & Drawer:** Opens from floating launcher (`[data-testid="gulihar-ai-launcher"]`), executes NCR property searches, switches cleanly across `English` / `Hinglish` / `Hindi`, opens in-chat callback & site visit request modal (`Request Curated Advisory Callback`), and remains completely unmounted on `/admin` (`launcherPresentOnAdmin: false`).
  - `/contact` validation: clicking submit on an empty form surfaced all 5 `[role="alert"]` errors in WCAG AA contrast.
  - `/properties/faridabad`, `/sell-your-property`, `/admin`: rendered cleanly with zero broken images (`naturalWidth > 0` across active images; footer WebP lockup rendered `w: 653`) and zero runtime console exceptions.
- **Mobile (`390x844` & `320x740`):**
  - Zero horizontal overflow (`scrollWidth === innerWidth` on both `390px` and `320px`, `overflow320: false`).
  - Round 2 confirmed Cookie Consent banner, floating Call/WhatsApp bar, and Gulihar AI launcher sit with zero overlap, and compact chat headers render `"Gulihar AI"` cleanly without truncation.
- **Static & PWA Endpoints (`/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/admin/manifest.webmanifest`, `/admin/sw.js`, `/admin/offline.html`):**
  - All returned HTTP `200`, and `/admin/offline.html` loaded `gulihar-logo-lockup.png?v=2` (`naturalWidth: 653`).

---

## 4. External / Owner Post-Deployment Tests Required

Because private production credentials are intentionally excluded from git and sandbox environments, complete these live checks after adding Vercel environment variables and deploying Firebase rules:
1. Verify `GET https://www.guliharestates.in/api/health` returns `firebaseAdminConfigured: true` and `smtpConfigured: true`.
2. Sign in to `/admin` as `SUPER_ADMIN` (`sunil@guliharestates.in`), open **AI Assistant > System Health**, verify optional `GEMINI_API_KEY` status, run **Run Diagnostic Ping**, and verify **Sandbox Preview**.
3. Initialize default taxonomy if needed and trigger **Notifications > Send Test Email** for live Gmail SMTP delivery.
4. Submit one test enquiry on `/contact` (or via Gulihar AI) and one test mandate on `/sell-your-property`, confirming Firestore creation, Gmail delivery (business + customer acknowledgement), and cleanup deletion in Admin CRM.
5. Run `firebase emulators:exec` with `@firebase/rules-unit-testing` locally if full emulator rule simulation is desired prior to production rules push.

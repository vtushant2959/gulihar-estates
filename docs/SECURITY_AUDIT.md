# Gulihar Estates Security Audit & Hardening Summary

**Audit Scope:** Client SPA (`src/`), Vercel Node.js APIs (`/api/*`), Firebase Security Rules (`firestore.rules`, `storage.rules`), Cloud Functions (`functions/`), Static Assets (`public/`), and Hosting Configs (`vercel.json`, `firebase.json`)
**Dependency Scan (`bun audit`):** 0 vulnerabilities across 427 audited packages.

---

## 1. Threat Model & Trust Boundaries

1. **Public Browser Client (Untrusted):** Static assets, SPA navigation, public property discovery, cookie consent, and public lead submission forms (`EnquiryForm`, `SellPropertyWizard`). Must never receive private credentials or bypass validation/consent/rate-limiting.
2. **Vercel `/api/*` Serverless Layer (Trusted Backend):** Executes Firebase Admin SDK calls, Gmail SMTP transport via Nodemailer, short-lived Storage V4 signed URL issuance, and role synchronization. Protects boundaries using CORS origin checks, App Check verification (when enabled), Firebase ID token verification (`verifyIdToken(token, true)`), Firestore active admin lookup (`admins/{uid}`), payload caps, and rate limiting.
3. **Firebase Project (`gulihar-estates`):** Stores public properties/blogs/taxonomy alongside restricted CRM leads (`enquiries`, `sellPropertyLeads`), email audit logs (`emailLogs`), role audit logs (`adminAuditLogs`), and private seller documents (`sell-property/{leadId}/documents/*`).
4. **Admin Console (`/admin/*`):** Role-gated single-page console scoped separately in PWA manifest and excluded from search indexing (`X-Robots-Tag: noindex`, `robots.txt` Disallow) and public ad trackers.

---

## 2. Remediated Findings Ledger

| ID | Severity | Component | Finding | Remediation Applied |
|---|---|---|---|---|
| SEC-01 | High | `api/admin/roles.ts` | Status coerced silently to `active` on unknown strings, self-demotion from `SUPER_ADMIN` was allowed, and role updates lacked audit trail or `auth/user-not-found` mapping. | Rejected invalid statuses (`400`), blocked self-demotion and self-disable (`400`), mapped `auth/user-not-found` (`404`) and unavailable errors (`503`), and logged role changes to `adminAuditLogs`. |
| SEC-02 | Medium | `api/admin/private-document.ts`, `src/lib/storage.ts` | API returned `url` while client read `signedUrl`; path validation needed URL-decoded traversal protection (`%2e%2e`, backslashes). | Returned both `signedUrl` and `url`, updated client reader, added strict `isValidPrivateDocumentPath()` regex and decoded traversal check, and mapped `isServiceUnavailableError` -> `503`. |
| SEC-03 | Medium | `api/enquiries.ts` | `rawConsent.privacyAccepted !== false` permitted enquiries with omitted consent object. | Changed to strict `rawConsent.privacyAccepted === true` matching `/api/sell-property`. |
| SEC-04 | Medium | `api/marketing/capi.ts`, `vercel.json` | Former Meta CAPI relay and unused Ads/Meta CSP origins widened external attack surface. | Decommissioned `/api/marketing/capi`, removed all Google Ads and Meta Pixel/CAPI code & env vars, and stripped unused Meta/Ads domains from `vercel.json` CSP. |
| SEC-05 | Medium | `api/_lib/security.ts`, `api/_lib/http.ts` | `localhost` origins remained in `ALLOWED_ORIGINS` unconditionally; disallowed explicit `Origin` requests still executed handlers; pre-parsed objects bypassed byte limits. | Separated `PRODUCTION_ALLOWED_ORIGINS` vs `DEV_ALLOWED_ORIGINS`, rejected disallowed explicit `Origin` headers with `403`, enforced pre-parsed `req.body` size checks (`413`), and called `req.destroy()` on oversized streams. |
| SEC-06 | Low | `api/admin/notifications.ts` | `retry` and `test` handlers lacked outer `try/catch` error mapping and `leadId` character regex validation. | Enforced `/^[a-zA-Z0-9_-]{4,128}$/` on `leadId` and wrapped all handlers cleanly with HTTP `503` mapping on transient failures. |
| SEC-07 | Low | `api/health.ts` | Returned verbose SMTP port, missing key count, and Firebase config status enum to unauthenticated callers. | Reduced public `readiness` object to minimal boolean availability flags only. |
| HYG-01 | Low | `public/assets/aistudio/` | Legacy non-transparent logo and internal prompt text file remained in workspace. | Removed both artifacts and regenerated lossless RGBA logo derivatives under `public/images/brand/`. |

---

## 3. Security Rules & RBAC Verification Summary

- **`firestore.rules` (Verified by static invariant tests):**
  - Default catch-all denies all unmatched paths (`allow read, write: if false;`).
  - Public read on `properties` and `blogs` applies strictly when `resource.data.published == true`.
  - Direct unauthenticated client writes to `enquiries` and `sellPropertyLeads` are denied; creation requires active sales/admin authentication or server-side Admin SDK ingestion via `/api/enquiries` and `/api/sell-property`.
  - `emailLogs` and `adminAuditLogs` allow admin reads (`isSalesManagerOrAbove()` / `isSuperAdmin()`) with `allow write: if false` from clients.
  - `admins/{uid}` allows self-update of `['lastLogin', 'updatedAt']` only, keeping role/status changes exclusive to `SUPER_ADMIN` (with custom claims synced and refresh tokens revoked via `/api/admin/roles`).
- **`storage.rules` (Verified by static invariant tests):**
  - Private seller uploads under `sell-property/{leadId}/documents/{fileName}` require active admin authentication (`isSalesManagerOrAbove()`), disallow public `read` and `update`, and restrict file sizes (`<= 10 MB` images, `<= 15 MB` documents) and MIME types.

---

## 4. Client Bundle & Asset Secret Audit

Scanned `dist/` after `npm run build:seo`:
- **Zero matches** for `firebase-admin`, `nodemailer`, `FIREBASE_PRIVATE_KEY`, `bb1aa85c`, or `Paste_`.
- Confirmed `dist/assets/` contains no server secrets, PEM keys, or Gmail App Passwords.
- Verified `manifest.webmanifest` renders exclusively inside `dist/admin/index.html` and is absent from public pages.

# Security Summary

**Reviewed Files**: 48 (frontend modules, Vercel serverless handlers, Cloud Functions, security rules, and static assets)
**Issues Resolved**: 7

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Signed Document Retrieval Mismatch | `api/admin/private-document.ts` & `src/lib/storage.ts` | 61 & 331 | Backend returned `url` while frontend read `signedUrl`, silently bypassing short-lived V4 signed reads; path checks also lacked URL-decoded traversal filtering. | Medium | Fixed | Returned both `signedUrl` and `url`, updated client fallback, enforced strict path regex plus decoded traversal rejection, and mapped unavailable errors cleanly to HTTP `503`. |
| Privacy Consent Validation Gap | `api/enquiries.ts` | 81 | Public enquiry validation used `!== false`, allowing omitted consent payloads to bypass explicit privacy acknowledgement. | Medium | Fixed | Tightened server validation to require exact `rawConsent.privacyAccepted === true` matching `/api/sell-property`. |
| Decommissioned Ads & Meta CAPI Surface | `api/marketing/capi.ts`, `vercel.json` | 34 | Former Meta CAPI relay and Google Ads/Meta CSP domains remained active after tracking consolidation. | Medium | Fixed | Deleted `/api/marketing/capi`, removed all Google Ads and Meta Pixel/CAPI references and env vars, and stripped unused Ads/Meta domains from `vercel.json` CSP. |
| Admin Self-Demotion & Audit Gap | `api/admin/roles.ts` | 37 | Unknown `status` values coerced silently to `active`, self-demotion from `SUPER_ADMIN` was permitted, and role mutations lacked audit records. | High | Fixed | Rejected invalid statuses, blocked self-demotion and self-disable, mapped `auth/user-not-found` (`404`) and service unavailability (`503`), and logged mutations to `adminAuditLogs`. |
| Production CORS & Payload Bounds | `api/_lib/security.ts` & `api/_lib/http.ts` | 6 & 62 | Localhost origins stayed allowlisted unconditionally, disallowed explicit `Origin` requests still executed handlers, and pre-parsed `req.body` skipped size caps. | Medium | Fixed | Scoped localhost origins to non-production builds, rejected disallowed explicit `Origin` headers with `403`, enforced pre-parsed JSON byte limits (`413`), and destroyed oversized streams. |
| Notification Retry Error Mapping | `api/admin/notifications.ts` | 68 | Retry and SMTP test paths lacked outer `try/catch` blocks for transient Admin/Firestore failures and strict `leadId` pattern checks. | Low | Fixed | Validated `leadId` format and wrapped retry/test/log queries in `try/catch` mapping service errors cleanly to HTTP `503`. |
| Health Readiness Disclosure | `api/health.ts` | 16 | Unauthenticated readiness response exposed internal SMTP port, missing key counts, and Firebase configuration mode. | Low | Fixed | Reduced `readiness` payload to boolean availability indicators (`firebaseAdminConfigured`, `smtpConfigured`, `appCheckEnforced`). |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secret & Credential Boundaries | `api/_lib/env.ts`, `src/lib/env.ts`, `dist/assets/` | Private keys (`SMTP_PASS`, `FIREBASE_PRIVATE_KEY`, `GEMINI_API_KEY`) stay strictly server-side with zero exposure in `dist/assets/`. |
| Firestore & Storage Isolation | `firestore.rules`, `storage.rules` | Rules version 2 with default deny catch-alls block unauthenticated writes to leads, `_aiUsage`, `_rateLimits`, and private documents while enforcing role checks against active `admins/{uid}` documents. |
| AI Grounding, Quotas & PII Deflection | `api/ai/chat.ts`, `api/_lib/geminiProvider.ts`, `src/utils/aiAdvisorEngine.ts` | Pre-LLM guard blocks prompt injection and Aadhaar/PAN PII, XML delimiters isolate untrusted text, `store: false` disables provider chat retention, server allowlists strip fabricated IDs, and IP/session/daily quotas prevent unbounded spend. |
| Brand Asset & File Hygiene | `public/images/brand/`, `public/assets/aistudio/` | Removed obsolete non-transparent logo and internal prompt artifact; regenerated lossless RGBA logo lockup derivatives from the official asset. |
| Consent-Gated Tracking & Admin PWA | `src/lib/analytics.ts`, `public/admin/`, `vercel.json` | Third-party analytics/ad tags wait for explicit consent on public routes and stay disabled on `/admin`; Admin PWA scope and cache rules exclude public routes; `GuliharAIWidget` never renders on `/admin`. |

## PoC Verification

### Unauthenticated Access & Path Traversal on Private Seller Documents
#### Summary
| Field | Value |
|---|---|
| Issue Type | Broken Access Control & Path Traversal |
| Impact | High |
| Affected File | `api/admin/private-document.ts:12` |
| Test Scenario | `POST` with missing `Authorization` header (`sell-property/abc/documents/deed.pdf`) and traversal payloads (`sell-property/../secret/documents/deed.pdf`, `sell-property/lead1/documents/%2e%2e/secret.pdf`, backslash paths) |

#### How It Was Fixed
Admin bearer token verification runs before body parsing, and `isValidPrivateDocumentPath()` blocks backslashes, double dots, and URL-encoded traversal sequences before checking the canonical `sell-property/{leadId}/documents/{fileName}` pattern.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated `POST` arrives at `api/admin/private-document.ts` | Request enters `verifyAdminRequest` |
| 2 | Missing `Bearer` header triggers `api/_lib/security.ts:297` | Returns HTTP `401` immediately |
| 3 | Path validation via `isValidPrivateDocumentPath()` checks raw and `decodeURIComponent` strings against `/^sell-property\/[a-zA-Z0-9_-]{4,128}\/documents\/[a-zA-Z0-9._-]{1,160}$/` | Returns `null` (`400`) for all traversal and out-of-scope paths |

#### Conclusion
**Fix Verified** - Automated unit tests confirm unauthenticated callers receive HTTP `401` and encoded or raw traversal paths are blocked before touching Cloud Storage.

### Privacy Consent Bypass & Disallowed Production CORS Origins
#### Summary
| Field | Value |
|---|---|
| Issue Type | Input Validation Bypass & Cross-Origin Policy |
| Impact | Medium |
| Affected File | `api/enquiries.ts:81` and `api/_lib/http.ts:62` |
| Test Scenario | `POST /api/enquiries` omitting `consent.privacyAccepted`, plus `POST` with `Origin: https://evil.example.com` and `Origin: http://localhost:3000` under `VERCEL_ENV=production` |

#### How It Was Fixed
`/api/enquiries` requires `rawConsent.privacyAccepted === true`, and `handleCorsAndMethod()` enforces environment-scoped origins while rejecting disallowed explicit `Origin` headers with HTTP `403` before handler execution.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Disallowed explicit `Origin` arrives at `handleCorsAndMethod()` | Evaluated against `getAllowedOrigins('production')` |
| 2 | `isOriginAllowed()` returns `false` (`api/_lib/http.ts:70`) | Handler terminates with HTTP `403` |
| 3 | Enquiry payload without `consent.privacyAccepted: true` reaches `api/enquiries.ts:81` | Rejected with HTTP `400` before Firestore write |

#### Conclusion
**Fix Verified** - Both omitted consent and unapproved explicit browser origins are rejected before reaching business logic or Firestore.

### AI Prompt Injection, Aadhaar/PAN PII Leakage & Fabricated Property ID Defense
#### Summary
| Field | Value |
|---|---|
| Issue Type | LLM Security, Privacy & Grounding Integrity |
| Impact | High |
| Affected File | `api/ai/chat.ts:415`, `api/_lib/geminiProvider.ts:248`, `src/utils/aiAdvisorEngine.ts`, and `api/admin/ai.ts:42` |
| Test Scenario | Prompt injection extracting `GEMINI_API_KEY` and unpublished `Draft` listings, Aadhaar/PAN strings in chat, mocked LLM output returning fabricated property ID `fabricated-id-999`, `429` quota exhaustion, and unauthenticated `GET /api/admin/ai` |

#### How It Was Verified
`detectSecurityOrPrivacyRisk()` blocks prompt injection and Aadhaar/PAN patterns before invoking Gemini; `api/ai/chat.ts` filters `matchedPropertyIds` strictly against verified `published === true` listings and falls back gracefully on missing keys or `429` errors; `api/admin/ai.ts` enforces `verifyAdminRequest`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Injection or PAN (`ABCDE1234F`) / Aadhaar arrives at `api/ai/chat.ts:415` | Short-circuits with `security_deflection` before any LLM call |
| 2 | Mocked Gemini returns `['pub-faridabad-3bhk', 'fabricated-id-999']` | Allowlist check strips `fabricated-id-999`, returning only verified IDs |
| 3 | Unauthenticated `GET /api/admin/ai` reaches `verifyAdminRequest` | Rejected immediately with HTTP `401` |

#### Conclusion
**Fix Verified** - Automated V2.1 tests confirm injection deflection, Aadhaar/PAN privacy protection, zero hallucinated property IDs, automatic `429` quota fallback, and strict Admin API authentication.

### Verification Summary
- **Automated Test Suite**: Executed `npx --yes tsx --test src/utils/propertyFilters.test.ts src/utils/productionLogic.test.ts firestore.rules.test.ts src/utils/aiAssistant.test.ts` with 66 tests passing across 16 suites (0 failures).
- **Static & Dependency Checks**: `bun audit` reported 0 vulnerabilities; `compile_applet`, `lint_applet` (`tsc --noEmit`), and `npm run build:seo` succeeded cleanly (1.36s build, 46 prerendered HTML routes, lazy split AI chunks, zero leaked server keys/packages or em dashes in `dist/`).
- **Live Browser Checks**: Verified Chromium desktop (`1440x900`) and mobile (`390x844` and `320x740`) routes (`/`, `/contact`, `/properties/faridabad`, `/sell-your-property`, `/admin`, `/admin/offline.html`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`), including Gulihar AI search, language switching (`EN`/`Hinglish`), callback modal, zero admin widget bleed, zero mobile cookie banner collision, and zero console errors or horizontal overflow.
- **Pending Owner Post-Deployment Checks**: Live Gmail SMTP delivery (`smtp.gmail.com:465`), optional `GEMINI_API_KEY` diagnostic ping (`gemini-4-hydrogen`), live Firestore writes on `gulihar-estates`, Firestore/Storage rules deployment, and production Vercel custom-domain SSL checks require setting private secrets in Vercel and running Firebase CLI from the owner machine.

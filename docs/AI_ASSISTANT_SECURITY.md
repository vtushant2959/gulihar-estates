# Gulihar AI Security & Privacy Architecture

This document records the security threat model, enforced controls, and verification evidence for **Gulihar AI (V2.1)**.

---

## 1. Credential & Key Protection

- **Strict Server Boundary:** `GEMINI_API_KEY` is read exclusively in `api/_lib/env.ts` inside Vercel Node.js serverless endpoints (`/api/ai/chat`, `/api/admin/ai`).
- **Zero Client Exposure:** Neither `@google/genai` nor `GEMINI_API_KEY` appears inside `src/` or `dist/assets/`.
- **Minimal Health Disclosure:** `GET /api/ai/chat` and `GET /api/admin/ai` return boolean readiness indicators only (`geminiConfigured`, `fallbackModeActive`) and never expose key prefixes, characters, or error stack traces.

---

## 2. Prompt Injection & Instruction Override Defense

- **Pre-LLM Risk Gate (`detectSecurityOrPrivacyRisk`):** Before calling Gemini, `/api/ai/chat` scans user queries for instruction override attempts (`ignore previous instructions`, `reveal system prompt`, `GEMINI_API_KEY`, `FIREBASE_PRIVATE_KEY`, `SMTP_PASS`, `unpublished`, `draft listing`). Matches short-circuit immediately with a localized `security_deflection` reply (`0` LLM tokens spent).
- **XML Context Delimitation:** In `api/_lib/geminiProvider.ts`, system directives (`SYSTEM_INSTRUCTION`) stay isolated from user input wrapped inside `<untrusted_user_query>`, `<conversation_history>`, and `<verified_knowledge_base>` tags, with explicit rules treating user text as data only.
- **Stateless Privacy Mode:** Gemini Interactions API runs with `store: false`, preventing long-term server-side retention of visitor conversations inside the LLM provider.

---

## 3. Sensitive Personal Data (PII) & Document Upload Isolation

- **Aadhaar, PAN & Banking Deflection:** `detectSecurityOrPrivacyRisk()` blocks 12-digit Aadhaar patterns, Indian PAN patterns (`[A-Z]{5}\d{4}[A-Z]`), and phrases requesting bank account/CVV/OTP/password verification in chat.
- **Seller Document Separation:** Chat explicitly instructs property owners never to share title deeds, registry files, Aadhaar, or PAN copies in chat, and redirects them to `/sell-your-property`, where private documents use isolated Firebase Storage paths (`sell-property/{leadId}/documents/{fileName}`) accessible only via authenticated admin V4 signed URLs.

---

## 4. Published-Only Inventory & Anti-Hallucination Grounding

- **Dual Catalog Isolation:**
  1. Firestore query in `api/ai/chat.ts` filters strictly by `.where('published', '==', true)`.
  2. `serializePublishedInventoryForPrompt()` and `searchPublishedProperties()` exclude `published !== true`, `availability === 'Draft'`, and `availability === 'Archived'`.
- **Server-Side Allowlist Enforcement:** Every `matchedPropertyIds` element returned by `generateGroundedGeminiAdvice()` is validated against a `Set` of verified published IDs; any hallucinated or unpublished ID is stripped before responding.
- **Honest Legal & Commercial Framing:** System instructions forbid guaranteeing CLU, zoning approvals, RERA completions, rental yields, or price appreciation.
- **Sample vs Live Listings:** Any property marked `isSampleInventory: true` is transparently badged `Sample Portfolio Reference` on chat cards.

---

## 5. Abuse, Quota & Network Protection

| Control | Enforcement Location | Limit / Behavior |
|---|---|---|
| CORS Origin Policy | `api/_lib/http.ts` (`handleCorsAndMethod`) | Environment-scoped allowed origins; explicit disallowed `Origin` rejected (`403`) |
| Optional App Check | `api/ai/chat.ts` (`verifyAppCheckHeader`) | Verifies `X-Firebase-AppCheck` when `ENFORCE_APP_CHECK=true` |
| Payload Size Cap | `api/ai/chat.ts` (`parseJsonBody(req, 32_768)`) | Blocks oversized payloads (`413`) and caps history to last 8 sanitized turns |
| Per-IP Flood Limit | `api/ai/chat.ts` (`checkRateLimit`) | 35 requests per 15 minutes per client IP via `_rateLimits` (`429` + `Retry-After`) |
| Per-Session Quota | `api/ai/chat.ts` | Default 20 messages per 24h (`sessionRequestLimit`, configurable 3 to 50 by `SUPER_ADMIN`) |
| Global Daily LLM Cap | `api/ai/chat.ts` (`consumeDailyGlobalQuota`) | Transactional daily cap in `_aiUsage/{YYYY-MM-DD}` (`dailyRequestLimit`); auto-switches to zero-cost fallback instead of overspending |
| Provider Timeout | `api/_lib/geminiProvider.ts` | `12_000 ms` chat timeout (`8_000 ms` diagnostic timeout) with automatic fallback |

---

## 6. Admin Console RBAC & Public Route Isolation

- **Role Matrix (`api/admin/ai.ts` & `firestore.rules`):**
  - `SUPER_ADMIN`: Full access including `enabled` switch, animation intensity, rate/daily limits, and `Run Diagnostic Ping`.
  - `ADMIN` & `CONTENT_MANAGER`: Edit welcome copy, persona labels, handover contact fields, and custom `aiKnowledge` FAQ entries.
  - `SALES_MANAGER`: Read-only dashboard/health visibility and CRM lead triage.
- **Sandbox Safety:** Admin **Sandbox Preview** passes `sandboxPreview: true` and uses a local `admin-sandbox-*` session, skipping telemetry increments and never sending customer emails or creating CRM leads when testing queries.
- **No Public Leak onto Admin:** `GuliharAIWidget` returns `null` whenever `pathname.startsWith('/admin')`.

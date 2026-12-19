# Gulihar AI Architecture (`V2.1`)

**Assistant Name:** Gulihar AI (Personal Property Advisor)  
**Primary Domain:** `https://www.guliharestates.in`  
**Principals & Escalation:** Sunil Gulihar, Satvik Gulihar (`+91 9220123800`, `advisory@guliharestates.in`)

---

## 1. Architectural Goals

Gulihar AI is engineered to integrate natively into the Gulihar Estates V2.0 Vercel + Firebase platform with zero Firebase Blaze dependency, zero exposure of private secrets in client bundles, and graceful deterministic fallback whenever `GEMINI_API_KEY` is unconfigured or throttled.

1. **Public-Only Branded Concierge:** Renders exclusively on public routes (`/` and subpages) via `GuliharAIWidget`, and never mounts on `/admin` or sub-routes (`pathname.startsWith('/admin')`).
2. **Lazy Code Splitting:** The interactive drawer (`GuliharAIChatPanel`), client fallback NLU (`src/utils/aiAdvisorEngine.ts`), and Admin control center (`AdminAiAssistantPanel`) are dynamically imported on demand so first-load public pages remain fast.
3. **Zero-Hallucination Grounding:** Every property card rendered in chat is mapped directly from verified `published === true` listings (excluding `Draft` and `Archived`) using server-side ID allowlists.
4. **Zero-Cost Fallback Continuity:** All core NLU capabilities (English, Devanagari Hindi, Hinglish detection, Indian Lakh/Crore/monthly parsing, NCR corridor filtering, FAQ lookup, lead qualification, and site-visit booking) work cleanly without an external LLM key.

---

## 2. End-to-End Component Architecture

### A. Frontend Modules (`src/`)

| File | Responsibility |
|---|---|
| `src/components/ai/GuliharMascot.tsx` | Animated geometric SVG architectural emblem mascot representing the Gulihar brand monogram with GSAP idle/hover/thinking/welcome/answering states, configurable animation intensity (`standard`, `subtle`, `minimal`), and `prefers-reduced-motion` safety. |
| `src/components/ai/GuliharAIWidget.tsx` | Floating bottom-right launcher above the mobile Call/WhatsApp bar, syncs runtime settings from `GET /api/ai/chat`, suppresses mobile proactive bubbles when `ge_cookie_consent_v1` is unset, detects route/property context, and lazy-loads `GuliharAIChatPanel`. |
| `src/components/ai/GuliharAIChatPanel.tsx` | Slide-over architectural chat drawer supporting `EN / HI / Hinglish` toggle, verified property cards, in-chat callback/site-visit scheduling form (`POST /api/enquiries`), seller workflow guidance (`/sell-your-property`), WhatsApp/call handover links, and `visualViewport` mobile keyboard adaptation. |
| `src/services/aiAssistantService.ts` | Browser API client for `GET /api/ai/chat`, `POST /api/ai/chat`, and authenticated `GET/POST /api/admin/ai`; dynamically imports `aiAdvisorEngine` only when the network or API bridge fails. |
| `src/utils/aiAdvisorEngine.ts` | Deterministic NLU engine: language detection (`en`, `hi`, `hinglish`), Indian currency parser (`L`, `Lakh`, `Cr`, `Crore`, `thousand/month`, `₹80,00,000`), NCR corridor & category extraction, prompt-injection & Aadhaar/PAN blocker, and published-only search. |
| `src/data/aiKnowledgeBase.ts` | Grounded built-in advisory FAQs, route-context welcome copy (`general`, `residential`, `commercial`, `rental`, `investment`, `industrial`, `agricultural`, `sell_property`, `property_detail`, `contact`), and default `AiAssistantConfig`. |
| `src/pages/Admin/AdminAiAssistantPanel.tsx` | Lazy-loaded 6-tab Admin control module inside `AdminPage.tsx` (`Overview`, `Assistant Settings`, `Knowledge Base`, `AI Leads`, `System Health`, `Sandbox Preview`). |

### B. Serverless Backend (`api/`)

| File | Responsibility |
|---|---|
| `api/_lib/env.ts` | Server-only `getAiAssistantEnv()` parsing `AI_AGENT_ENABLED`, `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL` (blocking legacy/deprecated models), `AI_AGENT_MAX_OUTPUT_TOKENS`, `AI_AGENT_DAILY_REQUEST_LIMIT`, and `AI_AGENT_SESSION_REQUEST_LIMIT`. |
| `api/_lib/geminiProvider.ts` | `@google/genai` (`^2.4.0`) Interactions API (`client.interactions.create`, `store: false`, JSON Schema `response_format`, `gemini-4-hydrogen`) with strict XML-delimited untrusted input isolation and server diagnostic ping helper (`pingGeminiDiagnostic`). |
| `api/ai/chat.ts` | Public AI gateway (`GET` runtime config & `POST` conversation handler). Applies CORS, optional App Check, 32 KB body cap, IP/session rate limits, prompt-injection/PII short-circuit, daily global quota guard, Gemini call + server ID allowlist filtering, telemetry counter updates, and deterministic fallback on missing key or `429`/error. |
| `api/admin/ai.ts` | RBAC-protected Admin control API (`verifyAdminRequest(req.headers.authorization, ADMIN_ROLES)`). Serves metrics/config/knowledge/health booleans (`GET`) and handles `save_config`, `save_knowledge`, `delete_knowledge`, and `SUPER_ADMIN`-only `diagnostic_ping` (`POST`). |

---

## 3. Firestore Data Collections Used in V2.1

| Collection / Document | Access Pattern | Purpose |
|---|---|---|
| `settings/aiAssistant` | Public read, `CONTENT_MANAGER+` write (global limits/enable `SUPER_ADMIN` only) | Assistant display name, tagline, default language, animation intensity, rate caps, contextual multilingual greetings, handover phone/WhatsApp |
| `aiKnowledge/{entryId}` | Enabled entries public read; full CRUD `CONTENT_MANAGER+` | Custom NCR locality, RERA, legal, and service guidance synced into chat context |
| `aiTelemetry/summary` | Server Admin SDK write only; active admin read | Non-PII counters (`totalConversations`, `totalMessages`, `aiResponses`, `fallbackResponses`, `propertySearches`, `aiLeadsSubmitted`, `siteVisitRequests`, `humanHandovers`, `rateLimitedRequests`, `providerErrors`, `lastDiagnosticAt`) |
| `_aiUsage/{YYYY-MM-DD}` | Server Admin SDK only (default-deny in `firestore.rules`) | Atomic transactional daily global LLM quota enforcement |
| `_rateLimits/{key}` | Server Admin SDK only (default-deny in `firestore.rules`) | Rolling window per-IP and per-session AI rate limiting |
| `enquiries/{leadId}` | Server Admin SDK create via `/api/enquiries`; CRM read/update `SALES_MANAGER+` | Stores AI-qualified callback & site-visit leads with `leadSourceChannel`, `preferredContactMethod`, `preferredContactTime`, `timeline`, `siteVisitDetails`, and `aiSummary` |

---

## 4. Conversation Request Lifecycle

1. User opens `GuliharAIWidget` on a public route and submits a message (`EN`, `HI`, or `Hinglish`).
2. `GuliharAIChatPanel` posts `{ message, history, language, sessionId, routePath, activePropertyId, publicPropertiesFallback }` to `POST /api/ai/chat`.
3. `/api/ai/chat` validates CORS, optional App Check, and 32 KB JSON bounds, then checks per-IP (`35 / 15 min`) and per-session (`sessionRequestLimit / 24h`) limits.
4. `detectSecurityOrPrivacyRisk()` inspects the query before any LLM invocation. Prompt injection, key extraction, or Aadhaar/PAN/bank numbers are deflected deterministically with zero LLM spend.
5. If `AI_AGENT_ENABLED=false`, `config.enabled=false`, or `GEMINI_API_KEY` is absent, `/api/ai/chat` responds cleanly in deterministic fallback mode (`providerStatus: 'fallback_missing_key'` or `'fallback_disabled'`).
6. When live Gemini is enabled and daily `_aiUsage` cap is available, `generateGroundedGeminiAdvice()` calls `client.interactions.create` on `gemini-4-hydrogen` (`store: false`, JSON schema).
7. Any `matchedPropertyIds` returned by the model are checked against the server `published === true` property map; fabricated IDs are dropped automatically.
8. If Gemini throws `429` or times out (`12s`), `/api/ai/chat` returns the deterministic reply transparently with `providerStatus: 'fallback_quota'` or `'fallback_error'`.

---

## 5. Production Build Chunking Summary

Measured during `npm run build:seo` (`vite build && node scripts/prerender-routes.mjs`, 46 prerendered SEO HTML routes):
- `dist/assets/GuliharAIChatPanel-*.js`: ~49.01 kB raw (~10.52 kB gzip), loaded only when a visitor opens the chat drawer.
- `dist/assets/aiAdvisorEngine-*.js`: ~26.18 kB raw (~8.81 kB gzip), dynamically loaded in browser only if the `/api/ai/chat` network call fails.
- `dist/assets/AdminAiAssistantPanel-*.js`: ~53.17 kB raw (~9.18 kB gzip), loaded only inside authenticated `/admin` when opening the AI Assistant module.

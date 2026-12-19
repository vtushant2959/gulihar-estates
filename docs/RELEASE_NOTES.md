# Gulihar Estates V2.1 Release Notes (Gulihar AI Advisor)

**Release Date:** 2026-12-18
**Domain:** `https://www.guliharestates.in`

---

## V2.1 Highlights & Capabilities

### 1. Gulihar AI Personal Property Advisor & Branded Mascot (`GuliharMascot`)
- Added a custom animated architectural monogram mascot (`GuliharMascot`) and floating public launcher (`GuliharAIWidget`) positioned cleanly above the mobile Call/WhatsApp bar and hidden automatically on `/admin` routes.
- Built a slide-over conversational drawer (`GuliharAIChatPanel`) with `EN / HI / Hinglish` language switching, route-aware contextual welcomes, `visualViewport` mobile keyboard adaptation, and `prefers-reduced-motion` support.

### 2. Grounded Multilingual Search, Lead Qualification & Site Visit Requests
- Implemented deterministic Indian real estate NLU (`aiAdvisorEngine.ts`) parsing Lakh/Crore/monthly budgets, NCR corridors (`Faridabad`, `Noida`, `Delhi`), property categories, and FAQs.
- Paired `@google/genai` (`^2.4.0`) Interactions API (`api/_lib/geminiProvider.ts`, `gemini-4-hydrogen`, `store: false`, JSON Schema output) inside `/api/ai/chat` with automatic zero-cost deterministic fallback when `GEMINI_API_KEY` is absent, throttled (`429`), or timed out.
- Added in-chat advisory callback and site-visit booking persisted into CRM (`POST /api/enquiries`, `confirmationStatus: "Pending Advisory Confirmation"`), seller workflow redirection to `/sell-your-property`, and direct WhatsApp/call handover to Sunil & Satvik Gulihar (`+91 9220123800`).

### 3. Admin Console Control Center (`AI Assistant` & CRM `AI` Filter)
- Added a 6-tab **AI Assistant** module (`Overview`, `Assistant Settings`, `Knowledge Base`, `AI Leads`, `System Health` with `SUPER_ADMIN` `Run Diagnostic Ping`, and isolated `Sandbox Preview`).
- Updated **Leads / CRM** with an `AI Assistant Qualified Leads` filter and structured inspection of qualification summaries and site-visit slots.

### 4. Privacy, Security & Lazy Chunking
- Blocked prompt injection, key exfiltration, and Aadhaar/PAN/banking PII prior to any LLM call, restricted property grounding strictly to `published === true` non-Draft/non-Archived listings, enforced IP/session/daily limits, and dynamically split `GuliharAIChatPanel`, `aiAdvisorEngine`, and `AdminAiAssistantPanel`.

---

# Gulihar Estates V2.0 Release Notes

**Release Date:** 2026-12-18
**Domain:** `https://www.guliharestates.in`

---

## Highlights & Improvements

### 1. Official Transparent Brand Identity Across Every Touchpoint
- Replaced all legacy logo instances with lossless RGBA transparent PNG, lossless WebP, favicon (`16px`, `32px`, `64px`, `192px`, `.ico`), iOS Apple Touch (`180x180`), maskable PWA (`512x512`), and Open Graph share (`1200x630`) assets derived directly from the official Gulihar Estates logo.
- Updated `BrandLogo` to float seamlessly over dark hero/footer/admin surfaces and preserve high-contrast `#002042` backing on scrolled cream navigation and editorial bands.
- Updated email HTML templates, offline admin shell (`v2`), `seedContent`, and dynamic Open Graph SEO defaults cleanly.

### 2. API Security, Validation & Reliability Hardening
- **`/api/admin/private-document` & `src/lib/storage.ts`:** Fixed client/server `signedUrl` field mismatch so short-lived V4 signed reads execute reliably, enforced canonical path regex and decoded traversal guards (`..`, `%2e`, `\`), and mapped unavailable errors cleanly to HTTP `503`.
- **`/api/enquiries`:** Tightened consent validation to require explicit `privacyAccepted === true`.
- **Analytics & Tracking Cleanup (V2.1 Final):** Configured GA4 (`G-XHTJSYKCG4`, `send_page_view: false`), GTM (`GTM-TKBPM9VX`, shared `window.dataLayer`), and permanent Google Search Console meta verification while completely removing Google Ads and Meta Pixel/CAPI (`/api/marketing/capi`).
- **`/api/admin/roles`:** Blocked invalid status coercion, prevented self-demotion/self-disable of active `SUPER_ADMIN` sessions, mapped `auth/user-not-found` (`404`) and unavailable states (`503`), and logged role mutations to `adminAuditLogs`.
- **`api/_lib/http.ts` & `api/_lib/security.ts`:** Scoped localhost CORS origins out of production, rejected disallowed explicit `Origin` headers with `403`, enforced pre-parsed `req.body` size caps (`413`), and terminated oversized incoming streams cleanly.
- **`/api/health` & `/api/admin/notifications`:** Minimized unauthenticated health payload details and hardened `leadId` validation and `503` exception handling on notification retries/tests.

### 3. Accessibility & Hygiene Enhancements
- Upgraded WCAG AA text contrast on validation alerts (`text-red-700` on light, `text-red-300` on dark) and form helper/footer captions.
- Added `Escape` key dismissal, `role="dialog"`, `aria-modal="true"`, and close button `aria-label` on Admin Leads private document previews.
- Removed obsolete logo files and leaked prompt text artifacts from `public/assets/aistudio/`, and enforced zero-em-dash writing across code and `docs/`.

### 4. Preserved Foundation
- Preserved all client-approved layouts, color palette (`#F5F2EA`, `#171917`, `#343A31`, `#B79A69`, `#002042`), typography (`Cormorant Garamond`, `Manrope`, `JetBrains Mono`), GSAP motion, Lenis scrolling, Three.js courtyard pavilion, 46 prerendered SEO routes, consent-gated analytics, and scoped `/admin/` PWA experience.

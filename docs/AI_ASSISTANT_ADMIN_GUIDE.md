# Gulihar AI Admin User Guide

This guide explains how Gulihar Estates administrators monitor, configure, and triage leads from **Gulihar AI** inside `https://www.guliharestates.in/admin` (**AI Assistant** tab).

---

## 1. Role Permissions

| Admin Role | Overview & Telemetry | Persona & Welcome Copy | Custom Knowledge Base | Global Enable, Rate Caps & Diagnostic Ping |
|---|---|---|---|---|
| `SUPER_ADMIN` | View | Edit | Full CRUD | Full Control (`diagnostic_ping` enabled) |
| `ADMIN` | View | Edit | Full CRUD | View only (cannot override global safety limits) |
| `CONTENT_MANAGER` | View | Edit | Full CRUD | View only |
| `SALES_MANAGER` | View | Read-only | Read-only | View only (triage AI Leads & Site Visits in CRM) |

---

## 2. Managing the 6 Control Tabs

### Tab 1: `Overview`
Displays live non-PII metrics from `aiTelemetry/summary`:
- Total conversations and turns (`totalConversations`, `totalMessages`)
- Verified catalog searches (`propertySearches`)
- Routing breakdown (`aiResponses` Gemini live vs `fallbackResponses` deterministic fallback)
- AI-qualified CRM leads & site visit requests
- Active runtime mode (`Gemini Live` vs `Fallback Active`) and recent AI leads snapshot

### Tab 2: `Assistant Settings`
Configure live behavior persisted to `settings/aiAssistant`:
1. **Visibility & Safety Limits (`SUPER_ADMIN`):**
   - `Enable Public Widget`: Show or pause the floating assistant across all public routes.
   - `Animation Intensity`: Choose `Standard (GSAP Architectural)`, `Subtle (Gentle Float)`, or `Minimal (Static Reduced Motion)`.
   - `Daily Global Request Cap` (`10` to `5000`) and `Per-Session Message Cap` (`3` to `50`).
2. **Behavior & Brand Persona (`CONTENT_MANAGER+`):**
   - Toggle `Proactive Welcome` greeting bubble.
   - Set `Default Language` (`en`, `hi`, `hinglish`), `Assistant Name`, `Assistant Subtitle`, `Handover Phone Number`, and `Handover WhatsApp Number`.
3. **Context Welcome Messages (`CONTENT_MANAGER+`):**
   - Select any section (`General / Homepage`, `Residential`, `Commercial`, `Rental & Lease`, `Investment Advisory`, `Industrial`, `Agricultural Land`, `Sell Your Property`, `Property Detail Page`, `Contact & Consultation`) and tailor greetings in **English**, **Hindi (Devanagari)**, and **Hinglish**.
4. Click **Save Assistant Settings** to persist to Firestore immediately.

### Tab 3: `Knowledge Base`
Combine verified built-in guidance with custom Firestore entries (`aiKnowledge`):
- Use the search bar to inspect built-in NCR/RERA/service FAQs.
- Click **Add Custom Guidance** to create localized corridor guides, process notes, or FAQs (`Title`, `Category`, `Trigger Keywords`, `English Response`, plus optional `Hindi` and `Hinglish` translations).
- Toggle **Enable / Disable**, **Edit**, or delete custom entries as market conditions change.
- **Note:** Never add unpublished inventory, confidential seller documents, or guaranteed legal/investment return claims to the knowledge base.

### Tab 4: `AI Leads` & Main `Leads / CRM` Integration
All callback requests and site visit requests submitted through Gulihar AI enter `POST /api/enquiries`, create standard CRM lead records (`GE-ENQ-...`), trigger Gmail alerts, and appear in both:
- **AI Assistant > AI Leads** (focused quick queue), and
- **Leads / CRM** with source filter **`AI Assistant Qualified Leads`**.

Each AI lead card displays:
- **`· AI`** source tag and `leadSourceChannel: 'AI Assistant'`
- **`AI Qualification & Visit Schedule Details`**:
  - `preferredContactMethod` (`Phone Call`, `WhatsApp`, or `Email`) & `preferredContactTime`
  - Purchase/leasing `timeline`
  - **`siteVisitDetails`**: `preferredDate`, `preferredTime`, `visitorCount`, and **`confirmationStatus: "Pending Advisory Confirmation"`**
  - **`aiSummary`**: Structured summary of buyer requirements discussed in chat

**Advisory Workflow:** Contact the visitor via phone or WhatsApp, confirm property availability and visit slot, then update the CRM lead status (`Site Visit Scheduled`, `Contacted`, `Qualified`, etc.) inside **Leads / CRM**.

### Tab 5: `System Health`
Displays server readiness booleans without transmitting any private keys:
- `GEMINI_API_KEY` status (`Configured on Server` or `Not Configured (Fallback Active)`)
- Active model (`gemini-4-hydrogen`)
- Firebase Admin SDK status and rate limits
- `SUPER_ADMIN` can click **Run Diagnostic Ping** to run a live `pingGeminiDiagnostic()` latency test and update `lastDiagnosticAt` / `lastDiagnosticStatus`.

### Tab 6: `Sandbox Preview`
Test how **Gulihar AI** responds across any route context (`/`, `/properties`, `/commercial`, `/rental`, `/sell-your-property`, `/investment-advisory`) in `EN`, `HI`, or `Hinglish`:
- Uses an isolated `admin-sandbox-*` session with `sandboxPreview: true`.
- Does **not** increment public telemetry counters, write CRM leads, or send Gmail alerts.
- Note: Interactive lead capture modals are intentionally disabled inside Sandbox Preview so admins can safely verify responses without mutating production CRM records.

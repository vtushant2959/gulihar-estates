# Security Summary

During the Gulihar Estates production readiness and security review, two protective hardening improvements were implemented alongside full verification of existing access controls:

- **Removed an internal prompt artifact from public static hosting assets:** An uploaded text specification file inside `public/assets/aistudio/` would otherwise have been bundled into `dist/` and publicly readable once deployed to Firebase Hosting. The file was removed while preserving the official Gulihar Estates logo asset, and automated tests now verify that only approved brand assets exist in that folder.
- **Added silent bot-trap (honeypot) filtering on public lead endpoints:** Both the client enquiry forms (`EnquiryForm` and `SellPropertyWizard`) and the server-side Gen 2 Cloud Functions (`submitEnquiryApi` and `submitSellPropertyApi`) now include an off-screen honeypot field that rejects automated form-filling bots before any Firestore write occurs, layered on top of existing IP rate limiting, schema validation, and Firebase App Check verification.
- **Confirmed admin safety controls and role boundaries:** Destructive deletions in the Properties and Locations admin panels now require explicit inline confirmation modals (with no browser native dialogs), and unsaved-change warnings protect active property, blog, and CMS edits. Existing Firestore and Cloud Storage security rules continue to block unauthenticated reads of private CRM leads and seller documents.

## PoC Verification

### 1. Public Static Asset Exposure Check (Fixed)
- **Attack Vector:** Any file stored inside `public/` is copied verbatim into `dist/` by Vite and served publicly by Firebase Hosting. Before remediation, `/assets/aistudio/Paste_December_13__2026_-_12_43PM_e835ec5b` existed inside `public/assets/aistudio/`.
- **Verification:** Deleted the internal file and verified via automated unit tests (`src/utils/productionLogic.test.ts` and `firestore.rules.test.ts`) that `public/assets/aistudio/` contains exclusively `gulihar_bb1aa85c.png` and that `dist/assets/aistudio/` contains no internal text artifacts after `npm run build`.

### 2. Automated Spam Bot Submission Check (Fixed)
- **Attack Vector:** Automated bots attempting to flood `/api/enquiries` or `/api/sell-property` by auto-filling all DOM inputs in public forms.
- **Verification:** Automated tests in `src/utils/productionLogic.test.ts` invoke both `submitPublicEnquiry` and `submitSellPropertyLead` with a populated `website` honeypot value and assert immediate rejection (`ok: false`) prior to network dispatch, while `functions/src/enquiries/handlers.ts` mirrors the check server-side (`HTTP 400`) before touching Firestore.

### 3. Role-Based Access Control, Input Sanitization & CSV Injection Checks (Verified)
- **Verification:** Existing unit suites in `src/utils/productionLogic.test.ts` and `firestore.rules.test.ts` confirm strict role scoping (`SUPER_ADMIN`, `ADMIN`, `CONTENT_MANAGER`, `SALES_MANAGER`), safe URL validation blocking `javascript:` and `data:` protocols, MIME and file-size enforcement on uploads, HTML escaping in transactional email templates, and formula-prefix neutralization (`=`, `+`, `-`, `@`) on CRM CSV exports.
- **Boundary Note:** Firebase Emulator Suite runtime security-rule execution requires Java 17+ (not installed in this container), and `npm audit` requires a `package-lock.json` lockfile (absent in this container). Both checks remain documented for execution on the operator's local Windows workstation prior to production deployment.

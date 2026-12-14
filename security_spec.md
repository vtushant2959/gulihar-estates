# Gulihar Estates: Security Specification & Threat Model

## 1. Access Control & Role Matrix (RBAC)

Every admin permission check in `firestore.rules` and `storage.rules` verifies:
1. `request.auth != null` (valid Firebase Authentication session).
2. `exists(/databases/(default)/documents/admins/$(request.auth.uid))` with `status == 'active'`.
3. Role matches the permitted set for that collection or Storage path:

| Role | Properties & Taxonomy | CRM Leads & Private Docs | Website CMS, Blog, SEO | Admin Users & Settings |
| --- | --- | --- | --- | --- |
| `SUPER_ADMIN` | Full CRUD | Full CRUD + Activity Log | Full CRUD | Full CRUD |
| `ADMIN` | Full CRUD | Full CRUD + Activity Log | Full CRUD | Read self only |
| `CONTENT_MANAGER` | Read published only | Denied | Full CRUD | Read self only |
| `SALES_MANAGER` | Read published only | Read, Update, Delete + Activity Log | Read public only | Read self only |
| Unauthenticated Public | Read `published == true` only | Create-only (`enquiries`, `sellPropertyLeads`); ZERO reads | Read public (`published == true` blogs) | Denied |

## 2. Data Invariants

1. **Zero Public PII Leakage:** Unauthenticated users can NEVER `get` or `list` `enquiries`, `sellPropertyLeads`, `leadActivities`, `admins`, or `mediaAssets`.
2. **Draft Inventory & Article Isolation:** Unauthenticated users can only read `properties` and `blogs` where `resource.data.published == true`.
3. **Private Owner Document Isolation:** Files uploaded to `sell-property/{leadId}/documents/{fileName}` in Cloud Storage are write-once (`create` only) with strict MIME type and size caps (<= 15 MB) and are NEVER publicly readable (`allow read` restricted strictly to active `SUPER_ADMIN`, `ADMIN`, `SALES_MANAGER`).
4. **Immutable Audit History:** `leadActivities` permits `create` only with `actorUid == request.auth.uid` and `createdAt == request.time`, and forbids `update` and `delete`.
5. **No Self-Privilege Escalation:** Users can NEVER create or promote their own `admins/{uid}` document or mutate their `role` or `status`; only an active `SUPER_ADMIN` can manage `admins`.
6. **Field Allowlists & Size Bounds:** Public `enquiries` and `sellPropertyLeads` creation enforces strict field allowlists (`keys().hasOnly(...)`), string length caps, `status == 'New'`, `notes.size() == 0`, and server timestamp integrity (`createdAt == request.time`).
7. **Default Deny:** Unmatched Firestore paths (`match /{document=**}`) and Storage paths (`match /{allPaths=**}`) explicitly deny all reads and writes.

## 3. Dirty Dozen Attack Payloads Defended Against

1. Unauthenticated `list` on `/enquiries` or `/sellPropertyLeads` -> **DENY**
2. Unauthenticated `get` on draft property (`published == false`) -> **DENY**
3. Unauthenticated `read` on private Cloud Storage `sell-property/{id}/documents/deed.pdf` -> **DENY**
4. Public enquiry submission injecting forged `status: "Converted"` or extra unknown fields -> **DENY**
5. Public enquiry submission forging backdated `createdAt` -> **DENY**
6. Non-admin authenticated user attempting to write `/admins/{selfUid}` with `role: "SUPER_ADMIN"` -> **DENY**
7. Disabled admin (`status == "disabled"`) attempting any CRM or CMS operation -> **DENY**
8. `SALES_MANAGER` attempting to create/edit/delete a property or CMS copy -> **DENY**
9. `CONTENT_MANAGER` attempting to read confidential CRM leads or private owner documents -> **DENY**
10. Admin attempting to tamper with or delete historical `leadActivities` audit logs -> **DENY**
11. Public user uploading executable `.html` / `.js` / `.exe` or >15 MB payload to `sell-property/` -> **DENY**
12. Public user overwriting an existing private document in `sell-property/` -> **DENY** (create-only, no update/overwrite)

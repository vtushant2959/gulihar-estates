# Gulihar Estates Admin Management Console Guide

**Console URL:** `https://www.guliharestates.in/admin`
**Authentication:** Firebase Email/Password + server-verified active `admins/{uid}` role & custom claims.

---

## 1. Admin Roles & Permissions

| Role | Scope of Access | Intended Team Member |
|---|---|---|
| `SUPER_ADMIN` | Full access: Overview, Properties, Taxonomy & Regions, CRM Leads & Private Docs, Email Notifications & SMTP Test, Content CMS, Blog & Articles, SEO Manager, Marketing/Analytics Status, Admin & Role Provisioning | Principals (`Sunil Gulihar`, `Satvik Gulihar`) |
| `ADMIN` | Overview, Properties, Taxonomy & Regions, CRM Leads & Private Docs, Email Notifications, Content CMS, Blog & Articles, SEO Manager, Marketing Status | Operations Administrator |
| `CONTENT_MANAGER` | Overview, Content CMS, Blog & Articles, SEO Manager | Editorial / Marketing Coordinator |
| `SALES_MANAGER` | Overview, CRM Leads & Enquiries, Private Seller Documents, Email Notification Retry & Logs | Sales Advisor / Relationship Manager |

---

## 2. Installing the Admin Console App (PWA)

The Admin Console includes a dedicated Web App Manifest scoped strictly to `/admin/`:
1. Open `https://www.guliharestates.in/admin` in Chrome or Edge (desktop) or Safari/Chrome (mobile).
2. Choose **Install Gulihar Estates Console** from the browser address bar or share menu.
3. The public marketing pages remain unaffected and unindexed by the Admin Service Worker.

---

## 3. Core Daily Workflows

### Managing Properties
- Open **Properties** to create, edit, draft, publish, unpublish, or mark listings as `Sold`, `Rented`, or `Leased`.
- Add rich images, indicative pricing (`priceInr`), sector/location tags, specifications, highlights, and page-level SEO title/description overrides.

### Handling Enquiries & Sell Your Property Mandates
- Open **Leads & Enquiries** to view incoming buyer/tenant enquiries (`enquiries`) and confidential seller submissions (`sellPropertyLeads`).
- Filter by stage (`New`, `Contacted`, `Qualified`, `Follow-up Required`, `Site Visit Scheduled`, `Negotiation`, `Converted`, `Closed`, `Lost`), priority (`Urgent`, `High`, `Normal`, `Low`), or search name/phone/reference (`GE-ENQ-...`, `GE-SELL-...`).
- Assign advisors, schedule follow-up dates, add private CRM notes, and review the immutable **Activity Audit Timeline**.
- Export filtered leads safely via **Export CSV** (formula-injection protected).

### Viewing Private Seller Documents
- On `SELL PROPERTY LEAD` items containing attachments, click **View** or **Download** in the Private Cloud Storage panel.
- The console requests a short-lived (120-second) V4 signed URL from `/api/admin/private-document` verified against your active admin session. Press `Escape` or click `X` to close document previews cleanly.

### Email Notifications & Retries
- Check **Consent & Email Delivery** badges on any lead (`sent`, `partial`, `failed`) and click **Retry Email** if an earlier SMTP send failed.
- Open **Notifications** to audit the last 100 delivery logs (timestamps in IST) or run **Send Test Email** (`SUPER_ADMIN` only).

### Provisioning or Updating Team Admins (`SUPER_ADMIN` Only)
1. Create the team member's user account in **Firebase Console > Authentication > Users** and copy their UID.
2. Open **Admins** inside `/admin`, enter UID, Name, Email, Role, and Status (`active`, `pending`, or `disabled`), and save.
3. `/api/admin/roles` updates Firebase Custom Claims, revokes stale refresh tokens on role change or disablement, updates `admins/{uid}`, and logs the change to `adminAuditLogs`. Note: Self-demotion or self-disabling your active `SUPER_ADMIN` account is blocked for safety.

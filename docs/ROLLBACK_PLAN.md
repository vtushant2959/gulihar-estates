# Gulihar Estates Rollback & Incident Recovery Plan

Use this plan if a production deployment introduces a regression in frontend rendering, `/api/*` lead submission, Admin Console authentication, or security rules.

---

## 1. Instant Frontend & `/api/*` Vercel Rollback (Under 60 Seconds)

If an issue occurs right after a GitHub push / Vercel deployment:
1. Open **Vercel Dashboard > Gulihar Estates > Deployments**.
2. Locate the last known healthy **Production** deployment.
3. Open the `...` action menu on that deployment and click **Instant Rollback** (or **Promote to Production**).
4. Verify restoration via:
   - `GET https://www.guliharestates.in/api/health`
   - Smoke check on `/`, `/contact`, and `/admin`.

### Git Source Revert (Recommended After Emergency Rollback)
```powershell
git log -n 5 --oneline
git revert <bad_commit_sha>
git push origin main
```

---

## 2. Targeted Firestore / Storage Security Rules Rollback

If a rule deployment rejects expected reads/writes:
1. Checkout the last known-good commit for `firestore.rules` or `storage.rules`:
   ```powershell
   git checkout <last_good_commit> -- firestore.rules storage.rules
   firebase use gulihar-estates
   firebase deploy --only firestore:rules
   ```
2. Never apply permissive `allow read, write: if true;` fallbacks in production, even temporarily.

---

## 3. Compromised Credentials or SMTP Incident Response

### If `SMTP_PASS` (Google App Password) Is Suspected Exposed
1. Open Google Account (`guliharestates9@gmail.com`) > **Security > 2-Step Verification > App Passwords**.
2. Revoke `gulihar-estates-website` immediately and generate a new 16-character App Password.
3. Update `SMTP_PASS` in **Vercel > Project Settings > Environment Variables** and redeploy production.
4. During rotation, website enquiries still save securely in Firestore and can be re-notified later using **Retry Email** inside `/admin`.

### If `FIREBASE_PRIVATE_KEY` Is Suspected Exposed
1. Open **Firebase Console > Project Settings > Service Accounts** (or Google Cloud IAM Service Accounts).
2. Delete the compromised private key and generate a new JSON key.
3. Update `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` in Vercel and redeploy.

### If an Admin Account Must Be Revoked Immediately
1. Open `/admin` > **Admins** (as another `SUPER_ADMIN`) and set Status to `disabled` (or run `node scripts/provision-super-admin.mjs` / disable user in Firebase Console > Authentication).
2. `/api/admin/roles` revokes refresh tokens immediately and sets `admin: false` custom claims alongside `admins/{uid}.status = 'disabled'`.

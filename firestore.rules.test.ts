import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const firestoreRules = fs.readFileSync(path.resolve(rootDir, 'firestore.rules'), 'utf8');
const storageRules = fs.readFileSync(path.resolve(rootDir, 'storage.rules'), 'utf8');
const firebaseJson = JSON.parse(
  fs.readFileSync(path.resolve(rootDir, 'firebase.json'), 'utf8')
) as {
  hosting?: {
    ignore?: string[];
    headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
  };
};
const staticSitemap = fs.readFileSync(path.resolve(rootDir, 'public/sitemap.xml'), 'utf8');
const dynamicSitemapTs = fs.readFileSync(
  path.resolve(rootDir, 'functions/src/seo/sitemap.ts'),
  'utf8'
);

describe('Firestore Security Rules: Production Hardening Invariants', () => {
  it('uses rules_version = 2 and explicit default deny catch-all', () => {
    assert.match(firestoreRules, /rules_version\s*=\s*'2'/);
    assert.match(firestoreRules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  });

  it('enforces active admin verification via admins/{uid} for RBAC', () => {
    assert.match(firestoreRules, /get\(adminDocPath\(\)\)\.data\.status == 'active'/);
    assert.match(firestoreRules, /'SUPER_ADMIN'/);
    assert.match(firestoreRules, /'ADMIN'/);
    assert.match(firestoreRules, /'CONTENT_MANAGER'/);
    assert.match(firestoreRules, /'SALES_MANAGER'/);
  });

  it('blocks unauthenticated reads AND unauthenticated direct Firestore creates on enquiries and sellPropertyLeads', () => {
    const enquiriesBlock = firestoreRules.slice(
      firestoreRules.indexOf('match /enquiries/{enquiryId}'),
      firestoreRules.indexOf('match /sellPropertyLeads/{leadId}')
    );
    assert.match(enquiriesBlock, /allow read:\s*if isSalesManagerOrAbove\(\);/);
    assert.match(enquiriesBlock, /allow create:\s*if isSalesManagerOrAbove\(\)/);
    assert.doesNotMatch(enquiriesBlock, /allow read:\s*if true/);

    const sellBlock = firestoreRules.slice(
      firestoreRules.indexOf('match /sellPropertyLeads/{leadId}'),
      firestoreRules.indexOf('match /leadActivities/{activityId}')
    );
    assert.match(sellBlock, /allow read:\s*if isSalesManagerOrAbove\(\);/);
    assert.match(sellBlock, /allow create:\s*if isSalesManagerOrAbove\(\)/);
    assert.doesNotMatch(sellBlock, /allow read:\s*if true/);
  });

  it('enforces public read ONLY when published == true on properties and blogs', () => {
    assert.match(
      firestoreRules,
      /match \/properties\/\{propertyId\}[\s\S]*allow read:\s*if resource\.data\.published == true \|\| isAdminOrSuper\(\);/
    );
    assert.match(
      firestoreRules,
      /match \/blogs\/\{blogId\}[\s\S]*allow read:\s*if resource\.data\.published == true \|\| isContentManagerOrAbove\(\);/
    );
  });

  it('enforces field allowlists, New status, empty notes, and request.time on lead creation validators', () => {
    assert.match(firestoreRules, /data\.keys\(\)\.hasOnly\(/);
    assert.match(firestoreRules, /data\.status == 'New'/);
    assert.match(firestoreRules, /data\.notes\.size\(\) == 0/);
    assert.match(firestoreRules, /data\.createdAt == request\.time/);
    assert.match(firestoreRules, /data\.sellDetails\.consentAccepted == true/);
  });

  it('keeps leadActivities immutable (append-only) and binds actorUid to request.auth.uid', () => {
    const activityBlock = firestoreRules.slice(
      firestoreRules.indexOf('match /leadActivities/{activityId}'),
      firestoreRules.indexOf('match /blogs/{blogId}')
    );
    assert.match(activityBlock, /request\.resource\.data\.actorUid == request\.auth\.uid/);
    assert.match(activityBlock, /allow update, delete:\s*if false;/);
  });

  it('allows active admins to update ONLY their own lastLogin/updatedAt while restricting role/status changes to SUPER_ADMIN', () => {
    const adminsBlock = firestoreRules.slice(
      firestoreRules.indexOf('match /admins/{uid}'),
      firestoreRules.indexOf('match /properties/{propertyId}')
    );
    assert.match(adminsBlock, /allow create:\s*if isSuperAdmin\(\)/);
    assert.match(adminsBlock, /hasOnly\(\['lastLogin', 'updatedAt'\]\)/);
    assert.match(adminsBlock, /request\.auth\.uid == uid/);
    assert.match(adminsBlock, /allow delete:\s*if isSuperAdmin\(\) && request\.auth\.uid != uid;/);
  });

  it('supports Follow-up Required, Closed stages and priority enum while protecting emailLogs as server-write-only', () => {
    assert.match(firestoreRules, /'Follow-up Required'/);
    assert.match(firestoreRules, /'Closed'/);
    assert.match(firestoreRules, /'Urgent'/);
    const emailLogsBlock = firestoreRules.slice(
      firestoreRules.indexOf('match /emailLogs/{logId}'),
      firestoreRules.indexOf('match /settings/{docId}')
    );
    assert.match(emailLogsBlock, /allow read:\s*if isSalesManagerOrAbove\(\);/);
    assert.match(emailLogsBlock, /allow write:\s*if false;/);
  });
});

describe('Cloud Storage Security Rules: Private Document Isolation & Upload Protection', () => {
  it('uses rules_version = 2 and explicit default deny catch-all', () => {
    assert.match(storageRules, /rules_version\s*=\s*'2'/);
    assert.match(storageRules, /match \/\{allPaths=\*\*\}\s*\{\s*allow read, write: if false;/);
  });

  it('blocks unauthenticated direct client uploads to sell-property/{leadId}/documents/{fileName}', () => {
    const sellStorageBlock = storageRules.slice(
      storageRules.indexOf('match /sell-property/{leadId}/documents/{fileName}'),
      storageRules.indexOf('match /{allPaths=**}')
    );
    assert.match(sellStorageBlock, /allow create:\s*if isSalesManagerOrAbove\(\)/);
    assert.match(sellStorageBlock, /allow read:\s*if isSalesManagerOrAbove\(\);/);
    assert.match(sellStorageBlock, /allow update:\s*if false;/);
    assert.match(sellStorageBlock, /allow delete:\s*if isSalesManagerOrAbove\(\);/);
    assert.doesNotMatch(sellStorageBlock, /allow read:\s*if true/);
  });

  it('enforces MIME type and file size limits on all upload paths', () => {
    assert.match(storageRules, /10 \* 1024 \* 1024/);
    assert.match(storageRules, /15 \* 1024 \* 1024/);
    assert.match(storageRules, /application\/pdf/);
    assert.match(storageRules, /image\/\(jpeg\|png\|webp\|avif\)/);
  });
});

describe('Deployment, Hosting Headers, Public Asset Hygiene & Sitemap Invariants', () => {
  it('does not contain exposed internal AI Studio specification or non-image files in public/assets', () => {
    const dir = path.resolve(rootDir, 'public/assets/aistudio');
    if (fs.existsSync(dir)) {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        assert.doesNotMatch(file, /^Paste_/i, `Exposed internal paste file found: ${file}`);
        assert.match(
          file,
          /\.(png|jpe?g|webp|avif|svg)$/i,
          `Unexpected non-image file in public/assets/aistudio: ${file}`
        );
      }
    }
  });

  it('ships official logo OG image, transparent lockup derivatives, and architectural hero image in public/', () => {
    assert.equal(fs.existsSync(path.resolve(rootDir, 'public/assets/aistudio/gulihar_bb1aa85c.png')), false);
    assert.equal(fs.existsSync(path.resolve(rootDir, 'public/images/brand/og-brand-card.png')), true);
    assert.equal(fs.existsSync(path.resolve(rootDir, 'public/images/brand/gulihar-logo-lockup.png')), true);
    assert.equal(fs.existsSync(path.resolve(rootDir, 'public/images/brand/gulihar-logo-lockup.webp')), true);
    assert.equal(fs.existsSync(path.resolve(rootDir, 'public/images/hero-architectural.jpg')), true);
  });

  it('excludes static sitemap.xml from Firebase Hosting deploy and hardens CSP headers', () => {
    assert.ok(firebaseJson.hosting?.ignore?.includes('sitemap.xml'));
    const cspHeader = firebaseJson.hosting?.headers
      ?.flatMap((h) => h.headers)
      .find((h) => h.key === 'Content-Security-Policy')?.value;
    assert.ok(cspHeader, 'CSP header must be configured in firebase.json');
    assert.match(cspHeader, /frame-ancestors 'none'/);
    assert.match(cspHeader, /media-src /);
  });

  it('uses /properties/:slug (never /property/:slug) and includes all industrial, land, and rental subcategories in sitemaps', () => {
    assert.doesNotMatch(dynamicSitemapTs, /\/property\/\$\{/);
    assert.match(dynamicSitemapTs, /\/properties\/\$\{slug\}/);

    const requiredSubRoutes = [
      '/properties/industrial/industrial-properties',
      '/properties/industrial/industrial-plots',
      '/properties/industrial/warehouses',
      '/properties/land/other-land-and-plots',
      '/properties/rentals/residential-rentals',
      '/properties/rentals/commercial-rentals',
      '/properties/rentals/industrial-rentals',
    ];
    for (const route of requiredSubRoutes) {
      assert.ok(staticSitemap.includes(route), `static sitemap missing ${route}`);
      assert.ok(dynamicSitemapTs.includes(route), `dynamic sitemap missing ${route}`);
    }
  });
});

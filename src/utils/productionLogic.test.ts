import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import {
  canAccessModule,
  canManageAdmins,
  canManageContentAndSeo,
  canManageLeads,
  canManageProperties,
  canManageTaxonomy,
  generateLeadReference,
  isSafeWebUrl,
  sanitizePlainText,
} from './rbac';
import { sanitizeStorageFileName, validateUploadFile } from '../lib/storage';
import {
  __resetAnalyticsGuardsForTest,
  initializeMarketingIntegrations,
  sanitizeAnalyticsParams,
  setCookieConsentChoice,
  trackLeadConversion,
  trackPageView,
} from '../lib/analytics';
import { buildCanonicalUrl, seoDocIdFromPath } from '../services/seoService';
import { buildSafeCsv, sanitizeCsvCell } from './csv';
import {
  isValidEmail,
  sanitizeUploadFileName,
  validateUploadDescriptors,
} from '../../functions/src/validation/pure';
import {
  buildEnquiryConfirmationEmail,
  buildSellPropertyMandateEmail,
} from '../../functions/src/utils/emailTemplates';
import { buildSocialShareUrls } from './shareLinks';
import { buildFaqPageJsonLd, CATEGORY_FAQS, LOCATION_FAQS } from '../data/faqData';
import { submitPublicEnquiry } from '../services/enquiryService';
import { submitSellPropertyLead } from '../services/sellPropertyService';
import { classifyAdminVerificationError } from '../lib/auth';
import { parseAttributionFromUrl } from './attribution';
import {
  getAllowedOrigins,
  hasHeaderInjection,
  normalizePhoneNumber,
  sanitizeAttribution,
  sanitizeSingleLineHeaderValue,
} from '../../api/_lib/security';
import {
  buildBusinessNotificationEmail,
  buildCustomerAcknowledgementEmail,
  buildSmtpDiagnosticEmail,
} from '../../api/_lib/emailTemplates';
import {
  DEFAULT_GA4_MEASUREMENT_ID,
  DEFAULT_GSC_VERIFICATION,
  DEFAULT_GTM_CONTAINER_ID,
  resolveFrontendEnv,
} from '../lib/env';
import { buildApiUrl } from '../lib/api';
import {
  getFirebaseAdminEnv,
  getSmtpEnv,
  resolveFirebasePrivateKey,
  shouldEnforceAppCheck,
} from '../../api/_lib/env';
import healthHandler from '../../api/health';
import enquiriesHandler from '../../api/enquiries';
import sellPropertyHandler from '../../api/sell-property';
import adminRolesHandler from '../../api/admin/roles';
import privateDocumentHandler, {
  isValidPrivateDocumentPath,
} from '../../api/admin/private-document';
import {
  handleCorsAndMethod,
  isOriginAllowed,
  parseJsonBody,
  type ApiRequest,
  type ApiResponse,
} from '../../api/_lib/http';

describe('RBAC Matrix & Access Helpers', () => {
  it('grants SUPER_ADMIN access to every admin module including admins', () => {
    assert.equal(canAccessModule('SUPER_ADMIN', 'admins'), true);
    assert.equal(canManageAdmins('SUPER_ADMIN'), true);
    assert.equal(canManageProperties('SUPER_ADMIN'), true);
    assert.equal(canManageTaxonomy('SUPER_ADMIN'), true);
    assert.equal(canManageLeads('SUPER_ADMIN'), true);
    assert.equal(canManageContentAndSeo('SUPER_ADMIN'), true);
  });

  it('restricts ADMIN from managing admin accounts while allowing properties, taxonomy, CRM, CMS', () => {
    assert.equal(canAccessModule('ADMIN', 'admins'), false);
    assert.equal(canManageAdmins('ADMIN'), false);
    assert.equal(canManageProperties('ADMIN'), true);
    assert.equal(canManageLeads('ADMIN'), true);
    assert.equal(canManageContentAndSeo('ADMIN'), true);
  });

  it('scopes CONTENT_MANAGER exclusively to overview, content, blog, and seo', () => {
    assert.equal(canAccessModule('CONTENT_MANAGER', 'content'), true);
    assert.equal(canAccessModule('CONTENT_MANAGER', 'blog'), true);
    assert.equal(canAccessModule('CONTENT_MANAGER', 'seo'), true);
    assert.equal(canAccessModule('CONTENT_MANAGER', 'leads'), false);
    assert.equal(canAccessModule('CONTENT_MANAGER', 'properties'), false);
    assert.equal(canManageLeads('CONTENT_MANAGER'), false);
  });

  it('scopes SALES_MANAGER exclusively to overview and CRM leads', () => {
    assert.equal(canAccessModule('SALES_MANAGER', 'leads'), true);
    assert.equal(canManageLeads('SALES_MANAGER'), true);
    assert.equal(canAccessModule('SALES_MANAGER', 'properties'), false);
    assert.equal(canAccessModule('SALES_MANAGER', 'content'), false);
    assert.equal(canManageProperties('SALES_MANAGER'), false);
  });

  it('scopes notifications and marketing admin modules appropriately by role', () => {
    assert.equal(canAccessModule('SUPER_ADMIN', 'notifications'), true);
    assert.equal(canAccessModule('ADMIN', 'notifications'), true);
    assert.equal(canAccessModule('SALES_MANAGER', 'notifications'), true);
    assert.equal(canAccessModule('CONTENT_MANAGER', 'notifications'), false);

    assert.equal(canAccessModule('SUPER_ADMIN', 'marketing'), true);
    assert.equal(canAccessModule('ADMIN', 'marketing'), true);
    assert.equal(canAccessModule('SALES_MANAGER', 'marketing'), false);
    assert.equal(canAccessModule('CONTENT_MANAGER', 'marketing'), false);
  });

  it('denies null/undefined roles everywhere', () => {
    assert.equal(canAccessModule(null, 'overview'), false);
    assert.equal(canAccessModule(undefined, 'leads'), false);
  });
});

describe('Input Sanitization, URL Safety & Reference Generation', () => {
  it('strips control characters and trims length in sanitizePlainText', () => {
    assert.equal(sanitizePlainText('  Hello\u0000World\u0007  ', 20), 'HelloWorld');
    assert.equal(sanitizePlainText('abcdefghij', 5), 'abcde');
  });

  it('blocks javascript: and data: URLs while allowing safe https and relative routes', () => {
    assert.equal(isSafeWebUrl('https://www.guliharestates.in/properties'), true);
    assert.equal(isSafeWebUrl('/properties/faridabad'), true);
    assert.equal(isSafeWebUrl('javascript:alert(1)'), false);
    assert.equal(isSafeWebUrl('data:text/html,<script>alert(1)</script>'), false);
    assert.equal(isSafeWebUrl('//evil.example.com'), false);
  });

  it('generates formatted GE-ENQ and GE-SELL reference numbers', () => {
    assert.match(generateLeadReference('ENQ'), /^GE-ENQ-\d{8}-\d{4}$/);
    assert.match(generateLeadReference('SELL'), /^GE-SELL-\d{8}-\d{4}$/);
  });
});

describe('Cloud Storage File Validation & Filename Sanitization', () => {
  it('sanitizes unsafe filenames and strips traversal dots', () => {
    assert.equal(sanitizeStorageFileName('../../My Property (1).JPG'), 'my-property-1-.jpg');
    assert.equal(sanitizeStorageFileName('...'), 'upload-file');
  });

  it('validates allowed image and private document MIME types and size caps', () => {
    assert.equal(
      validateUploadFile({ name: 'facade.webp', type: 'image/webp', size: 512_000 }, 'image').valid,
      true
    );
    assert.equal(
      validateUploadFile({ name: 'payload.html', type: 'text/html', size: 1200 }, 'image').valid,
      false
    );
    assert.equal(
      validateUploadFile({ name: 'huge.jpg', type: 'image/jpeg', size: 12 * 1024 * 1024 }, 'image')
        .valid,
      false
    );
    assert.equal(
      validateUploadFile({ name: 'registry.pdf', type: 'application/pdf', size: 2_000_000 }, 'document')
        .valid,
      true
    );
    assert.equal(
      validateUploadFile({ name: 'script.js', type: 'application/javascript', size: 500 }, 'document')
        .valid,
      false
    );
  });
});

describe('Privacy-Safe Analytics & Canonical SEO Helpers', () => {
  it('strips all PII keys before forwarding analytics params', () => {
    const clean = sanitizeAnalyticsParams({
      location: 'Faridabad',
      category: 'Residential',
      email: 'client@example.com',
      phone: '+919999999999',
      fullName: 'Confidential Name',
      address: 'Private Street 12',
    });
    assert.deepEqual(clean, { location: 'Faridabad', category: 'Residential' });
  });

  it('builds absolute canonical URLs on https://www.guliharestates.in and safe Firestore SEO doc IDs', () => {
    assert.equal(buildCanonicalUrl('/'), 'https://www.guliharestates.in/');
    assert.equal(
      buildCanonicalUrl('/properties/faridabad'),
      'https://www.guliharestates.in/properties/faridabad'
    );
    assert.equal(seoDocIdFromPath('/'), 'home');
    assert.equal(seoDocIdFromPath('/properties/faridabad'), 'properties__faridabad');
  });

  it('enforces consent-gated single GA4/GTM init, SPA page_view deduplication, lead deduplication, and /admin isolation', () => {
    const prevWindow = (globalThis as { window?: unknown }).window;
    const prevDocument = (globalThis as { document?: unknown }).document;
    const storage = new Map<string, string>();
    const appendedScripts: Array<{ id: string; src: string }> = [];
    const metaTags: Array<{ name: string; content: string }> = [
      {
        name: 'google-site-verification',
        content: DEFAULT_GSC_VERIFICATION,
      },
    ];

    const mockLocation = {
      pathname: '/',
      search: '',
      origin: 'https://www.guliharestates.in',
    };
    const mockWindow = {
      location: mockLocation,
      localStorage: {
        getItem: (k: string) => storage.get(k) ?? null,
        setItem: (k: string, v: string) => {
          storage.set(k, v);
        },
      },
      dataLayer: [] as unknown[],
    };
    const mockDocument = {
      title: 'Gulihar Estates',
      head: {
        appendChild: (el: { id?: string; src?: string; name?: string; content?: string }) => {
          if (el.src && el.id) appendedScripts.push({ id: el.id, src: el.src });
          if (el.name) metaTags.push({ name: el.name, content: el.content || '' });
        },
      },
      getElementById: (id: string) => appendedScripts.find((s) => s.id === id) ?? null,
      createElement: () => ({ id: '', src: '', async: false, name: '', content: '' }),
      querySelectorAll: (selector: string) => {
        if (selector.includes('google-site-verification')) {
          return metaTags.filter((m) => m.name === 'google-site-verification');
        }
        if (selector.includes('msvalidate.01')) {
          return metaTags.filter((m) => m.name === 'msvalidate.01');
        }
        return [];
      },
    };

    (globalThis as { window?: unknown }).window = mockWindow;
    (globalThis as { document?: unknown }).document = mockDocument;
    __resetAnalyticsGuardsForTest();

    try {
      // Pre-consent: zero tracking scripts injected, zero page_view emitted
      initializeMarketingIntegrations(null);
      assert.equal(appendedScripts.length, 0);
      assert.equal(metaTags.filter((m) => m.name === 'google-site-verification').length, 1);
      assert.equal(trackPageView('/', '', 'Home'), false);

      // Admin route: strictly excluded even after consent
      mockLocation.pathname = '/admin/marketing';
      setCookieConsentChoice('all');
      initializeMarketingIntegrations(null);
      assert.equal(appendedScripts.length, 0);
      assert.equal(trackPageView('/admin/marketing', '', 'Admin'), false);

      // Public route after consent: single GA4 & single GTM script injected
      mockLocation.pathname = '/';
      initializeMarketingIntegrations(null);
      initializeMarketingIntegrations(null);
      assert.equal(appendedScripts.filter((s) => s.id === 'ge-ga4-script').length, 1);
      assert.equal(appendedScripts.filter((s) => s.id === 'ge-gtm-script').length, 1);
      assert.ok(appendedScripts.some((s) => s.src.includes(DEFAULT_GA4_MEASUREMENT_ID)));
      assert.ok(appendedScripts.some((s) => s.src.includes(DEFAULT_GTM_CONTAINER_ID)));

      const configEntries = mockWindow.dataLayer.filter(
        (item) =>
          item &&
          typeof item === 'object' &&
          (item as Record<number, unknown>)[0] === 'config' &&
          (item as Record<number, unknown>)[1] === DEFAULT_GA4_MEASUREMENT_ID
      );
      assert.equal(configEntries.length, 1);
      assert.equal(
        ((configEntries[0] as Record<number, Record<string, unknown>>)[2] || {}).send_page_view,
        false
      );

      // SPA page_view deduplication
      assert.equal(trackPageView('/', '', 'Home'), true);
      assert.equal(trackPageView('/', '', 'Home'), false);
      assert.equal(trackPageView('/properties/faridabad', '', 'Faridabad'), true);

      // Lead conversion deduplication
      assert.equal(
        trackLeadConversion({
          referenceNumber: 'GE-ENQ-20261218-0001',
          enquiryType: 'Buy a Property',
          location: 'Faridabad',
        }),
        true
      );
      assert.equal(
        trackLeadConversion({
          referenceNumber: 'GE-ENQ-20261218-0001',
          enquiryType: 'Buy a Property',
          location: 'Faridabad',
        }),
        false
      );
    } finally {
      __resetAnalyticsGuardsForTest();
      (globalThis as { window?: unknown }).window = prevWindow;
      (globalThis as { document?: unknown }).document = prevDocument;
    }
  });
});

describe('CRM CSV Export Formula-Injection Protection', () => {
  it('neutralizes formula trigger prefixes (=, +, -, @, tab, CR) even after leading whitespace', () => {
    assert.equal(sanitizeCsvCell('=HYPERLINK("http://evil.com","click")'), '"\'=HYPERLINK(""http://evil.com"",""click"")"');
    assert.equal(sanitizeCsvCell('+1+1'), '"\'+1+1"');
    assert.equal(sanitizeCsvCell('-cmd|"/C calc"!A0'), '"\'-cmd|""/C calc""!A0"');
    assert.equal(sanitizeCsvCell('@SUM(A1:A10)'), '"\'@SUM(A1:A10)"');
    assert.equal(sanitizeCsvCell('   =2+2'), '"\'   =2+2"');
    assert.equal(sanitizeCsvCell('Sunil Gulihar'), '"Sunil Gulihar"');
  });

  it('builds valid multi-row CSV with neutralized dangerous cells', () => {
    const csv = buildSafeCsv(
      ['Name', 'Note'],
      [['Alice', '=1+1'], ['Bob "Jr"', 'Standard enquiry']]
    );
    assert.equal(csv, '"Name","Note"\n"Alice","\'=1+1"\n"Bob ""Jr""","Standard enquiry"');
  });
});

describe('Cloud Functions Validation Schemas (Email & Upload Descriptors)', () => {
  it('rejects blank email addresses by default and allows optional blank only when required=false', () => {
    assert.equal(isValidEmail(''), false);
    assert.equal(isValidEmail('   '), false);
    assert.equal(isValidEmail('invalid-email'), false);
    assert.equal(isValidEmail('client@guliharestates.in'), true);
    assert.equal(isValidEmail('', false), true);
  });

  it('sanitizes upload filenames (stripping path traversal) and enforces count, MIME, and file size caps', () => {
    assert.equal(sanitizeUploadFileName('../secret/Deed (1).PDF'), 'Deed_1_.PDF');

    const validResult = validateUploadDescriptors(
      [{ fileName: 'front.jpg', contentType: 'image/jpeg', sizeBytes: 2_000_000 }],
      'image'
    );
    assert.equal(validResult.ok, true);

    const badMime = validateUploadDescriptors(
      [{ fileName: 'exploit.html', contentType: 'text/html', sizeBytes: 1024 }],
      'document'
    );
    assert.equal(badMime.ok, false);

    const oversized = validateUploadDescriptors(
      [{ fileName: 'huge.pdf', contentType: 'application/pdf', sizeBytes: 20 * 1024 * 1024 }],
      'document'
    );
    assert.equal(oversized.ok, false);

    const tooMany = validateUploadDescriptors(
      Array.from({ length: 6 }, (_, i) => ({
        fileName: `doc-${i}.pdf`,
        contentType: 'application/pdf',
        sizeBytes: 1024,
      })),
      'document'
    );
    assert.equal(tooMany.ok, false);
  });
});

describe('Official Brand Assets, Scoped Admin PWA, Email Templates & Zero-Em-Dash Governance', () => {
  it('provides all required official logo, favicon, scoped admin PWA, and llms.txt assets in public/', () => {
    const requiredAssets = [
      'public/assets/aistudio/gulihar_logo_bg_b979a1c2.png',
      'public/images/brand/gulihar-logo-lockup.png',
      'public/images/brand/gulihar-logo-lockup.webp',
      'public/images/brand/og-brand-card.png',
      'public/images/brand/favicon-32x32.png',
      'public/images/brand/favicon-64x64.png',
      'public/images/brand/favicon-192x192.png',
      'public/images/brand/apple-touch-icon.png',
      'public/images/brand/icon-512x512.png',
      'public/images/brand/icon-maskable-512x512.png',
      'public/favicon.ico',
      'public/admin/manifest.webmanifest',
      'public/admin/sw.js',
      'public/admin/offline.html',
      'public/llms.txt',
    ];
    for (const rel of requiredAssets) {
      const fullPath = path.resolve(process.cwd(), rel);
      assert.equal(fs.existsSync(fullPath), true, `Missing required brand/PWA asset: ${rel}`);
      assert.ok(fs.statSync(fullPath).size > 100, `Brand/PWA asset appears empty: ${rel}`);
    }

    assert.equal(
      fs.existsSync(path.resolve(process.cwd(), 'public/assets/aistudio/gulihar_bb1aa85c.png')),
      false,
      'Obsolete legacy logo file must remain removed'
    );

    const lockupBuf = fs.readFileSync(
      path.resolve(process.cwd(), 'public/images/brand/gulihar-logo-lockup.png')
    );
    assert.equal(lockupBuf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    // IHDR colorType byte at offset 25: 6 = RGBA with alpha channel
    assert.equal(lockupBuf[25], 6, 'Official logo lockup PNG must have RGBA transparency channel');

    const adminManifest = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'public/admin/manifest.webmanifest'), 'utf8')
    ) as { start_url?: string; scope?: string };
    assert.equal(adminManifest.start_url, '/admin');
    assert.equal(adminManifest.scope, '/admin/');

    const publicIndexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    assert.equal(publicIndexHtml.includes('manifest.webmanifest'), false);
  });

  it('renders branded enquiry, business alert, customer acknowledgement, and SMTP test HTML templates with official www logo and escaping', () => {
    const enq = buildEnquiryConfirmationEmail({
      referenceId: 'GE-ENQ-20261209-1234',
      fullName: 'Aarav <script>alert(1)</script>',
      enquiryType: 'BUYER ENQUIRY',
      location: 'Faridabad',
    });
    assert.ok(enq.html.includes('https://www.guliharestates.in/images/brand/gulihar-logo-lockup.png'));
    assert.ok(enq.html.includes('alt="Gulihar Estates"'));
    assert.equal(enq.html.includes('<script>'), false);
    assert.equal(enq.html.includes('\u2014'), false);

    const sell = buildSellPropertyMandateEmail({
      referenceId: 'GE-SELL-20261209-5678',
      ownerName: 'Meera Sharma',
      propertyCategory: 'Residential',
      locationGroup: 'Noida',
      purpose: 'Sell',
    });
    assert.ok(sell.html.includes('https://www.guliharestates.in/images/brand/gulihar-logo-lockup.png'));
    assert.equal(sell.html.includes('\u2014'), false);

    const businessAlert = buildBusinessNotificationEmail({
      referenceNumber: 'GE-ENQ-20261218-4455',
      leadId: 'lead-4455',
      leadCollection: 'enquiries',
      fullName: 'Vikram <img src=x onerror=alert(1)>',
      phone: '+91 9811002233',
      email: 'vikram@example.com',
      enquiryType: 'Buy a Property',
      location: 'Sector 15, Faridabad',
      budget: 'INR 3 Cr to 6 Cr',
      message: 'Looking for 4 BHK builder floor',
      source: 'properties_residential',
      assignedTo: 'Satvik Gulihar',
    });
    assert.ok(businessAlert.subject.includes('GE-ENQ-20261218-4455'));
    assert.ok(businessAlert.html.includes('IST'));
    assert.equal(businessAlert.html.includes('<img src=x'), false);
    assert.equal(businessAlert.html.includes('\u2014'), false);

    const customerAck = buildCustomerAcknowledgementEmail({
      referenceNumber: 'GE-ENQ-20261218-4455',
      leadId: 'lead-4455',
      leadCollection: 'enquiries',
      fullName: 'Vikram Malhotra',
      phone: '+91 9811002233',
      email: 'vikram@example.com',
      enquiryType: 'Buy a Property',
      location: 'Sector 15, Faridabad',
      budget: 'INR 3 Cr to 6 Cr',
      message: 'Looking for 4 BHK builder floor',
      source: 'properties_residential',
      assignedTo: 'Satvik Gulihar',
    });
    assert.ok(customerAck.html.includes('https://www.guliharestates.in/images/brand/gulihar-logo-lockup.png'));
    assert.ok(customerAck.html.includes('+91 9220123800'));
    assert.equal(customerAck.html.includes('\u2014'), false);

    const diag = buildSmtpDiagnosticEmail('sunil@guliharestates.in');
    assert.ok(diag.subject.includes('SMTP Diagnostics Verification'));
    assert.equal(diag.html.includes('\u2014'), false);
  });

  it('validates server-side header injection guards, phone normalization, and UTM attribution parsing', () => {
    assert.equal(hasHeaderInjection('normal@example.com'), false);
    assert.equal(hasHeaderInjection('bad\r\nBcc: evil@attacker.com'), true);
    assert.equal(hasHeaderInjection('bad%0aBcc:evil'), true);
    assert.equal(sanitizeSingleLineHeaderValue('Hello\r\nWorld'), 'Hello World');

    assert.deepEqual(normalizePhoneNumber('9220123800'), { normalized: '+91 9220123800', valid: true });
    assert.deepEqual(normalizePhoneNumber('+919220123800'), { normalized: '+91 9220123800', valid: true });
    assert.equal(normalizePhoneNumber('12345').valid, false);

    const parsedAttr = parseAttributionFromUrl(
      '?utm_source=google&utm_medium=cpc&utm_campaign=faridabad_floors&gclid=test123',
      '/properties/faridabad',
      'https://www.google.com/'
    );
    assert.equal(parsedAttr.utm_source, 'google');
    assert.equal(parsedAttr.utm_medium, 'cpc');
    assert.equal(parsedAttr.gclid, 'test123');
    assert.equal(parsedAttr.referrer, 'https://www.google.com/');

    const serverCleanAttr = sanitizeAttribution({
      ...parsedAttr,
      maliciousField: 'should-be-dropped',
    });
    assert.equal(serverCleanAttr.utm_source, 'google');
    assert.equal('maliciousField' in serverCleanAttr, false);
  });

  it('contains zero em dash characters across source code, api, metadata, scripts, functions, and public admin/llms files', () => {
    const root = process.cwd();
    const filesToScan: string[] = [
      path.join(root, 'index.html'),
      path.join(root, 'metadata.json'),
      path.join(root, 'firestore.rules'),
      path.join(root, '.env.example'),
      path.join(root, 'functions/.env.example'),
      path.join(root, 'docs/PRODUCTION_DEPLOYMENT.md'),
      path.join(root, 'public/llms.txt'),
      path.join(root, 'public/admin/offline.html'),
      path.join(root, 'public/admin/sw.js'),
    ];
    const walkthroughPath = path.join(root, 'walkthrough.md');
    if (fs.existsSync(walkthroughPath)) {
      filesToScan.push(walkthroughPath);
    }

    function walk(dir: string) {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'lib') continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx|js|mjs|json|html|css|md|txt)$/.test(entry.name)) filesToScan.push(full);
      }
    }
    walk(path.join(root, 'src'));
    walk(path.join(root, 'api'));
    walk(path.join(root, 'scripts'));
    walk(path.join(root, 'functions/src'));
    walk(path.join(root, 'docs'));

    const offenders: string[] = [];
    for (const file of filesToScan) {
      const content = fs.readFileSync(file, 'utf8');
      if (content.includes('\u2014')) {
        offenders.push(path.relative(root, file));
      }
    }
    assert.deepEqual(offenders, [], `Em dash found in files: ${offenders.join(', ')}`);
  });
});

describe('SMO Share Links, AEO FAQPage Schema, Sitemap & Bot-Trap Protection', () => {
  it('builds canonical https://www.guliharestates.in social sharing links for properties and insights', () => {
    const share = buildSocialShareUrls(
      '/properties/sector-15-builder-floor',
      'Sector 15 Independent Floor'
    );
    assert.equal(share.canonicalUrl, 'https://www.guliharestates.in/properties/sector-15-builder-floor');
    assert.ok(share.whatsapp.startsWith('https://wa.me/?text='));
    assert.ok(share.linkedin.includes(encodeURIComponent(share.canonicalUrl)));
    assert.ok(share.twitter.includes(encodeURIComponent(share.canonicalUrl)));
  });

  it('generates valid FAQPage Schema.org JSON-LD across all location and category FAQ sets', () => {
    const faridabadSchema = buildFaqPageJsonLd(LOCATION_FAQS.faridabad);
    assert.ok(faridabadSchema);
    assert.equal(faridabadSchema['@type'], 'FAQPage');
    assert.ok(faridabadSchema.mainEntity.length >= 2);
    assert.equal(faridabadSchema.mainEntity[0]['@type'], 'Question');
    assert.equal(faridabadSchema.mainEntity[0].acceptedAnswer['@type'], 'Answer');

    const agriSchema = buildFaqPageJsonLd(CATEGORY_FAQS['Agricultural Land']);
    assert.ok(agriSchema);
    assert.ok(agriSchema.mainEntity.length >= 2);
    assert.equal(buildFaqPageJsonLd([]), null);
  });

  it('includes WebSite SearchAction in index.html, Cookie Policy & www canonicals in sitemap.xml, robots.txt disallow rules, and zero leaked prompt files', () => {
    const root = process.cwd();
    const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    assert.ok(indexHtml.includes('"@type": "WebSite"'));
    assert.ok(indexHtml.includes('SearchAction'));
    assert.ok(indexHtml.includes('https://www.guliharestates.in/'));
    const gscMatches = indexHtml.match(
      /<meta name="google-site-verification" content="Re4jDugxqK4F9ujC4GgOpRimoT5VvHDa_ljAE6a5oYQ" \/>/g
    );
    assert.equal(gscMatches?.length, 1, 'Exact GSC verification tag must appear once in index.html');
    assert.equal(indexHtml.includes('gtm.js'), false, 'No unconditional GTM script in index.html');
    assert.equal(indexHtml.includes('ns.html'), false, 'No unconditional GTM noscript iframe bypassing consent');

    const sitemapXml = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
    assert.ok(sitemapXml.includes('https://www.guliharestates.in/cookie-policy'));
    assert.ok(sitemapXml.includes('https://www.guliharestates.in/properties/rental'));
    assert.ok(sitemapXml.includes('https://www.guliharestates.in/properties/investment'));

    const robotsTxt = fs.readFileSync(path.join(root, 'public/robots.txt'), 'utf8');
    assert.ok(robotsTxt.includes('Disallow: /admin'));
    assert.ok(robotsTxt.includes('Disallow: /thank-you'));
    assert.ok(robotsTxt.includes('Sitemap: https://www.guliharestates.in/sitemap.xml'));

    const aistudioDir = path.join(root, 'public/assets/aistudio');
    const files = fs.readdirSync(aistudioDir);
    assert.deepEqual(files, ['gulihar_logo_bg_b979a1c2.png']);
  });

  it('blocks automated bot submissions when honeypot website field is populated', async () => {
    const enqRes = await submitPublicEnquiry({
      fullName: 'Bot Test',
      phone: '+91 9811122233',
      email: 'bot@example.com',
      enquiryType: 'General Enquiry',
      location: 'Faridabad',
      budget: '2 Cr',
      message: 'Spam payload',
      website: 'https://spam.example.com',
    });
    assert.equal(enqRes.ok, false);

    const sellRes = await submitSellPropertyLead({
      form: {
        fullName: 'Bot Seller',
        mobile: '+91 9811122233',
        whatsapp: '+91 9811122233',
        email: 'bot@example.com',
        propertyCategory: 'Residential',
        propertySubcategory: 'Flats',
        locationGroup: 'Faridabad',
        completeAddress: 'Sector 15',
        areaValue: '2000',
        areaUnit: 'sq. ft.',
        expectedPrice: '2 Cr',
        propertyDescription: 'Test',
        ownershipType: 'Freehold',
        currentStatus: 'Ready to Move / Vacant',
        consentAccepted: true,
      },
      imageFiles: [],
      documentFiles: [],
      website: 'https://spam.example.com',
    });
    assert.equal(sellRes.ok, false);
  });

  it('classifies Firestore permission-denied errors cleanly while staying strictly fail-closed', () => {
    const withClaims = classifyAdminVerificationError({
      errorCode: 'permission-denied',
      errorMessage: 'Missing or insufficient permissions.',
      claimRole: 'SUPER_ADMIN',
      claimAdmin: true,
      projectId: 'gulihar-estates',
    });
    assert.equal(withClaims.reason, 'not_authorized');
    assert.match(withClaims.message || '', /SUPER_ADMIN/);
    assert.match(withClaims.message || '', /firestore\.rules/);

    const withoutClaims = classifyAdminVerificationError({
      errorCode: 'permission-denied',
      errorMessage: 'Missing or insufficient permissions.',
      claimRole: null,
      claimAdmin: false,
      projectId: 'gulihar-estates',
    });
    assert.equal(withoutClaims.reason, 'not_authorized');
    assert.equal(
      withoutClaims.message,
      'Your account does not have permission to access the Gulihar Estates Management Console.'
    );

    const networkErr = classifyAdminVerificationError({
      errorCode: 'unavailable',
      errorMessage: 'Failed to get document because the client is offline.',
      claimRole: 'SUPER_ADMIN',
      claimAdmin: true,
      projectId: 'gulihar-estates',
    });
    assert.equal(networkErr.reason, 'network_error');
  });
});

function createMockApiResponse() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let jsonPayload: unknown = null;
  let endedBody = '';

  const res = {
    statusCode: 200,
    setHeader(name: string, val: string | number | readonly string[]) {
      headers[name.toLowerCase()] = Array.isArray(val) ? val.join(', ') : String(val);
    },
    status(code: number) {
      statusCode = code;
      res.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      jsonPayload = payload;
    },
    end(chunk?: string) {
      if (chunk) endedBody += chunk;
      statusCode = res.statusCode || statusCode;
    },
  } as unknown as ApiResponse;

  return {
    res,
    getResult: () => ({
      statusCode,
      headers,
      body: jsonPayload ?? (endedBody ? JSON.parse(endedBody) : null),
    }),
  };
}

describe('Environment Validation Governance & Vercel Serverless Safety', () => {
  it('configures confirmed GA4/GTM/GSC public defaults and treats optional vars as non-mandatory', () => {
    const defaultResolved = resolveFrontendEnv({});
    assert.equal(defaultResolved.siteUrl, 'https://www.guliharestates.in');
    assert.equal(defaultResolved.apiBaseUrl, '');
    assert.equal(defaultResolved.appCheck.siteKey, '');
    assert.equal(defaultResolved.appCheck.enabled, false);
    assert.equal(defaultResolved.marketing.ga4MeasurementId, 'G-XHTJSYKCG4');
    assert.equal(defaultResolved.marketing.gtmContainerId, 'GTM-TKBPM9VX');
    assert.equal(
      defaultResolved.marketing.gscVerificationToken,
      'Re4jDugxqK4F9ujC4GgOpRimoT5VvHDa_ljAE6a5oYQ'
    );
    assert.equal(defaultResolved.integrations.appCheck, false);
    assert.equal(defaultResolved.integrations.ga4, true);
    assert.equal(defaultResolved.integrations.gtm, true);
    assert.equal(defaultResolved.integrations.gscVerification, true);
    assert.equal(defaultResolved.integrations.bingVerification, false);
    assert.equal(defaultResolved.integrations.customApiBaseUrl, false);

    // Same-origin Vercel /api/* endpoint when VITE_API_BASE_URL is empty
    assert.equal(buildApiUrl('/api/enquiries'), '/api/enquiries');
    assert.equal(buildApiUrl('api/sell-property'), '/api/sell-property');

    // Explicit env overrides work cleanly
    const overrideResolved = resolveFrontendEnv({
      VITE_GA4_MEASUREMENT_ID: 'G-CUSTOM1234',
      VITE_GTM_ID: 'GTM-CUSTOM1',
      VITE_GSC_VERIFICATION: 'customVerificationToken123',
      VITE_BING_VERIFICATION: 'bingVerificationToken123',
    });
    assert.equal(overrideResolved.marketing.ga4MeasurementId, 'G-CUSTOM1234');
    assert.equal(overrideResolved.marketing.gtmContainerId, 'GTM-CUSTOM1');
    assert.equal(overrideResolved.integrations.bingVerification, true);

    // Ignores invalid or whitespace tracking values without throwing
    const invalidResolved = resolveFrontendEnv({
      VITE_GA4_MEASUREMENT_ID: 'not-a-ga4-id',
      VITE_GTM_ID: 'javascript:alert(1)',
      VITE_API_BASE_URL: '   ',
    });
    assert.equal(invalidResolved.integrations.ga4, false);
    assert.equal(invalidResolved.integrations.gtm, false);
    assert.equal(invalidResolved.apiBaseUrl, '');
  });

  it('normalizes FIREBASE_PRIVATE_KEY formats and succeeds without GOOGLE_APPLICATION_CREDENTIALS', () => {
    const fakePemBody = 'A'.repeat(120);
    const escapedPem = `"-----BEGIN PRIVATE KEY-----\\n${fakePemBody}\\n-----END PRIVATE KEY-----\\n"`;
    const normalized = resolveFirebasePrivateKey(escapedPem);
    assert.ok(normalized.startsWith('-----BEGIN PRIVATE KEY-----\n'));
    assert.ok(normalized.endsWith('\n-----END PRIVATE KEY-----'));

    const adminEnv = getFirebaseAdminEnv({
      FIREBASE_CLIENT_EMAIL: 'firebase-adminsdk@gulihar-estates.iam.gserviceaccount.com',
      FIREBASE_PRIVATE_KEY: escapedPem,
    });
    assert.equal(adminEnv.projectId, 'gulihar-estates');
    assert.equal(adminEnv.configured, true);
    assert.equal(adminEnv.configStatus, 'configured_service_account');

    const invalidKeyEnv = getFirebaseAdminEnv({
      FIREBASE_CLIENT_EMAIL: 'firebase-adminsdk@gulihar-estates.iam.gserviceaccount.com',
      FIREBASE_PRIVATE_KEY: 'too-short-or-corrupted',
    });
    assert.equal(invalidKeyEnv.configured, false);
    assert.equal(invalidKeyEnv.configStatus, 'invalid_private_key');

    const missingEnv = getFirebaseAdminEnv({});
    assert.equal(missingEnv.configured, false);
    assert.equal(missingEnv.configStatus, 'missing_credentials');

    const smtpEnv = getSmtpEnv({});
    assert.equal(smtpEnv.host, 'smtp.gmail.com');
    assert.equal(smtpEnv.port, 465);
    assert.equal(smtpEnv.secure, true);
    assert.equal(smtpEnv.configured, false);

    assert.equal(shouldEnforceAppCheck({}), false);
    assert.equal(shouldEnforceAppCheck({ ENFORCE_APP_CHECK: 'true' }), true);
  });

  it('validates vercel.json JSON integrity, zero BOM, and static/API SPA rewrite exclusions', () => {
    const vercelRaw = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'));
    assert.equal(
      vercelRaw[0] === 0xef && vercelRaw[1] === 0xbb && vercelRaw[2] === 0xbf,
      false,
      'vercel.json must not contain UTF-8 BOM'
    );
    const parsed = JSON.parse(vercelRaw.toString('utf8')) as {
      rewrites: Array<{ source: string; destination: string }>;
    };
    const publicCatchAll = parsed.rewrites.find((r) => r.destination === '/index.html');
    const adminCatchAll = parsed.rewrites.find(
      (r) => r.destination === '/admin/index.html' && r.source !== '/admin'
    );
    assert.ok(publicCatchAll);
    assert.ok(adminCatchAll);

    // Simulate Vercel path-to-regexp matching behavior for negative lookaheads
    const publicInner = publicCatchAll.source.slice(1); // strip leading /
    const publicRegex = new RegExp(`^/${publicInner}$`);
    assert.equal(publicRegex.test('/properties/faridabad'), true);
    assert.equal(publicRegex.test('/contact'), true);
    assert.equal(publicRegex.test('/api/enquiries'), false);
    assert.equal(publicRegex.test('/sitemap.xml'), false);
    assert.equal(publicRegex.test('/robots.txt'), false);
    assert.equal(publicRegex.test('/llms.txt'), false);
    assert.equal(publicRegex.test('/assets/main.js'), false);
    assert.equal(publicRegex.test('/images/brand/gulihar-logo-lockup.png'), false);

    const adminInner = adminCatchAll.source.replace(/^\/admin\//, '');
    const adminRegex = new RegExp(`^/admin/${adminInner}$`);
    assert.equal(adminRegex.test('/admin/leads'), true);
    assert.equal(adminRegex.test('/admin/sw.js'), false);
    assert.equal(adminRegex.test('/admin/manifest.webmanifest'), false);
    assert.equal(adminRegex.test('/admin/offline.html'), false);
  });

  it('validates vercel.json CSP retains GA4/GTM and removes Google Ads and Meta domains', () => {
    const vercelContent = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8');
    assert.ok(vercelContent.includes('https://www.googletagmanager.com'));
    assert.ok(vercelContent.includes('https://www.google-analytics.com'));
    for (const removedDomain of [
      'googleadservices.com',
      'googleads.g.doubleclick.net',
      'td.doubleclick.net',
      'connect.facebook.net',
      'www.facebook.com',
      'graph.facebook.com',
    ]) {
      assert.equal(
        vercelContent.includes(removedDomain),
        false,
        `Removed ads/Meta domain still present in vercel.json: ${removedDomain}`
      );
    }

    const envExample = fs.readFileSync(path.resolve(process.cwd(), '.env.example'), 'utf8');
    assert.ok(envExample.includes('VITE_GA4_MEASUREMENT_ID="G-XHTJSYKCG4"'));
    assert.ok(envExample.includes('VITE_GTM_ID="GTM-TKBPM9VX"'));
    assert.ok(
      envExample.includes('VITE_GSC_VERIFICATION="Re4jDugxqK4F9ujC4GgOpRimoT5VvHDa_ljAE6a5oYQ"')
    );
    for (const removedKey of [
      'VITE_GOOGLE_ADS_ID',
      'VITE_GOOGLE_ADS_CONVERSION_LABEL',
      'VITE_META_PIXEL_ID',
      'META_PIXEL_ID',
      'META_CONVERSIONS_API_TOKEN',
    ]) {
      assert.equal(
        envExample.includes(removedKey),
        false,
        `Removed env key still present in .env.example: ${removedKey}`
      );
    }
  });

  it('handles /api/health, /api/enquiries, /api/sell-property, and /api/admin/roles safely when unconfigured', async () => {
    const healthMock = createMockApiResponse();
    await healthHandler(
      { method: 'GET', headers: {} } as unknown as ApiRequest,
      healthMock.res
    );
    const healthRes = healthMock.getResult();
    assert.equal(healthRes.statusCode, 200);
    const healthBody = healthRes.body as { ok?: boolean; readiness?: Record<string, unknown> };
    assert.equal(healthBody.ok, true);
    assert.equal('readiness' in (healthBody as Record<string, unknown>), true);
    assert.equal('capiConfigured' in (healthBody.readiness || {}), false);
    assert.equal('smtpPort' in (healthBody.readiness || {}), false);
    assert.equal('firebaseAdminConfigStatus' in (healthBody.readiness || {}), false);

    const enqMissingConsentMock = createMockApiResponse();
    await enquiriesHandler(
      {
        method: 'POST',
        headers: {},
        body: {
          fullName: 'Rohan Kapoor',
          phone: '9811122233',
          email: 'rohan@example.com',
          enquiryType: 'Buy a Property',
        },
      } as unknown as ApiRequest,
      enqMissingConsentMock.res
    );
    assert.equal(enqMissingConsentMock.getResult().statusCode, 400);

    const enqBadMock = createMockApiResponse();
    await enquiriesHandler(
      {
        method: 'POST',
        headers: {},
        body: { fullName: 'A', phone: '123', email: 'bad' },
      } as unknown as ApiRequest,
      enqBadMock.res
    );
    assert.equal(enqBadMock.getResult().statusCode, 400);

    const enqValidMissingCredsMock = createMockApiResponse();
    await enquiriesHandler(
      {
        method: 'POST',
        headers: {},
        body: {
          fullName: 'Rohan Kapoor',
          phone: '9811122233',
          email: 'rohan@example.com',
          enquiryType: 'Buy a Property',
          location: 'Faridabad',
          budget: '3 Cr',
          consent: { privacyAccepted: true },
        },
      } as unknown as ApiRequest,
      enqValidMissingCredsMock.res
    );
    assert.equal(enqValidMissingCredsMock.getResult().statusCode, 503);

    const sellMissingCredsMock = createMockApiResponse();
    await sellPropertyHandler(
      {
        method: 'POST',
        headers: {},
        body: {
          fullName: 'Meera Sharma',
          phone: '9811122233',
          email: 'meera@example.com',
          sellDetails: {
            propertyCategory: 'Residential',
            locationGroup: 'Faridabad',
            completeAddress: 'Sector 15 Plot 22',
            consentAccepted: true,
          },
        },
      } as unknown as ApiRequest,
      sellMissingCredsMock.res
    );
    assert.equal(sellMissingCredsMock.getResult().statusCode, 503);

    const rolesUnauthMock = createMockApiResponse();
    await adminRolesHandler(
      { method: 'POST', headers: {}, body: {} } as unknown as ApiRequest,
      rolesUnauthMock.res
    );
    assert.equal(rolesUnauthMock.getResult().statusCode, 401);

    const privDocUnauthMock = createMockApiResponse();
    await privateDocumentHandler(
      { method: 'POST', headers: {}, body: { storagePath: 'sell-property/abc/documents/deed.pdf' } } as unknown as ApiRequest,
      privDocUnauthMock.res
    );
    assert.equal(privDocUnauthMock.getResult().statusCode, 401);
  });

  it('enforces production CORS origin scoping, pre-parsed payload limits, and private document path hardening', async () => {
    assert.equal(getAllowedOrigins('production').includes('http://localhost:3000'), false);
    assert.equal(getAllowedOrigins('development').includes('http://localhost:3000'), true);
    assert.equal(isOriginAllowed('http://localhost:3000', 'production'), false);
    assert.equal(isOriginAllowed('https://evil.example.com', 'development'), false);
    assert.equal(isOriginAllowed('https://www.guliharestates.in', 'production'), true);

    const corsRejectMock = createMockApiResponse();
    const allowed = handleCorsAndMethod(
      { method: 'POST', headers: { origin: 'https://evil.example.com' } } as unknown as ApiRequest,
      corsRejectMock.res,
      ['POST']
    );
    assert.equal(allowed, false);
    assert.equal(corsRejectMock.getResult().statusCode, 403);

    const oversizeBodyRes = await parseJsonBody(
      {
        headers: {},
        body: { padding: 'x'.repeat(2000) },
      } as unknown as ApiRequest,
      512
    );
    assert.equal(oversizeBodyRes.ok, false);
    if (!oversizeBodyRes.ok) {
      assert.equal(oversizeBodyRes.status, 413);
    }

    assert.equal(
      isValidPrivateDocumentPath('sell-property/lead_abc123/documents/registry-deed.pdf'),
      'sell-property/lead_abc123/documents/registry-deed.pdf'
    );
    assert.equal(isValidPrivateDocumentPath('sell-property/../secret/documents/deed.pdf'), null);
    assert.equal(isValidPrivateDocumentPath('sell-property/lead1/documents/%2e%2e/secret.pdf'), null);
    assert.equal(isValidPrivateDocumentPath('sell-property\\lead1\\documents\\deed.pdf'), null);
    assert.equal(isValidPrivateDocumentPath('properties/prop1/images/hero.jpg'), null);
  });

  it('prevents ERR_REQUIRE_ESM regression and locks down backend TS and vercel.json hygiene', () => {
    const req = createRequire(import.meta.url);
    const adminApp = req('firebase-admin/app');
    const adminAuth = req('firebase-admin/auth');
    const adminFirestore = req('firebase-admin/firestore');
    const adminStorage = req('firebase-admin/storage');
    const adminAppCheck = req('firebase-admin/app-check');
    const jwksRsa = req('jwks-rsa');
    const jose = req('jose');

    assert.equal(typeof adminApp.initializeApp, 'function');
    assert.equal(typeof adminAuth.getAuth, 'function');
    assert.equal(typeof adminFirestore.getFirestore, 'function');
    assert.equal(typeof adminStorage.getStorage, 'function');
    assert.equal(typeof adminAppCheck.getAppCheck, 'function');
    assert.equal(typeof jwksRsa, 'function');
    assert.equal(typeof jose.jwtVerify, 'function');

    const rootPkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')
    ) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
      engines?: { node?: string };
    };
    const lock = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'package-lock.json'), 'utf8')
    ) as {
      packages: Record<string, { version?: string }>;
    };

    assert.ok(lock.packages['node_modules/firebase-admin']?.version?.startsWith('13.'));
    assert.ok(lock.packages['node_modules/jwks-rsa']?.version?.startsWith('3.'));
    assert.ok(lock.packages['node_modules/jose']?.version?.startsWith('4.'));
    assert.match(lock.packages['node_modules/esbuild']?.version ?? '', /^0\.(27|28)\./);
    assert.ok(rootPkg.engines?.node);
    assert.equal(fs.existsSync(path.resolve(process.cwd(), 'bun.lock')), false);

    const rootTsconfig = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'tsconfig.json'), 'utf8')
    ) as { exclude?: string[] };
    assert.ok(rootTsconfig.exclude?.includes('api'));

    const apiTsconfig = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'api/tsconfig.json'), 'utf8')
    ) as { compilerOptions?: { types?: string[]; noEmit?: boolean } };
    assert.deepEqual(apiTsconfig.compilerOptions?.types, ['node']);
    assert.equal(apiTsconfig.compilerOptions?.types?.includes('vite/client'), false);
    assert.equal(apiTsconfig.compilerOptions?.noEmit, true);

    const vercelConfig = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8')
    ) as { rewrites: Array<{ source: string; destination: string }> };
    assert.equal(
      vercelConfig.rewrites.some((r) => r.source === '/api/(.*)' && r.destination === '/api/$1'),
      false,
      'vercel.json must not contain an unnecessary /api/(.*) self-rewrite'
    );
  });
});





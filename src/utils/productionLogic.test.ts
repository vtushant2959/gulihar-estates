import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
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
import { sanitizeAnalyticsParams } from '../lib/analytics';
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
    assert.equal(isSafeWebUrl('https://guliharestates.in/properties'), true);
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

  it('builds absolute canonical URLs on https://guliharestates.in and safe Firestore SEO doc IDs', () => {
    assert.equal(buildCanonicalUrl('/'), 'https://guliharestates.in/');
    assert.equal(
      buildCanonicalUrl('/properties/faridabad'),
      'https://guliharestates.in/properties/faridabad'
    );
    assert.equal(seoDocIdFromPath('/'), 'home');
    assert.equal(seoDocIdFromPath('/properties/faridabad'), 'properties__faridabad');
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

describe('Official Brand Assets, Email Templates & Zero-Em-Dash Governance', () => {
  it('provides all required official logo and favicon derivatives in public/', () => {
    const requiredAssets = [
      'public/assets/aistudio/gulihar_bb1aa85c.png',
      'public/images/brand/gulihar-logo-lockup.png',
      'public/images/brand/favicon-32x32.png',
      'public/images/brand/favicon-64x64.png',
      'public/images/brand/favicon-192x192.png',
      'public/images/brand/apple-touch-icon.png',
      'public/favicon.ico',
    ];
    for (const rel of requiredAssets) {
      const fullPath = path.resolve(process.cwd(), rel);
      assert.equal(fs.existsSync(fullPath), true, `Missing required brand asset: ${rel}`);
      assert.ok(fs.statSync(fullPath).size > 100, `Brand asset appears empty: ${rel}`);
    }
  });

  it('renders branded enquiry and sell-property HTML email templates with official logo and safe escaping', () => {
    const enq = buildEnquiryConfirmationEmail({
      referenceId: 'GE-ENQ-20261209-1234',
      fullName: 'Aarav <script>alert(1)</script>',
      enquiryType: 'BUYER ENQUIRY',
      location: 'Faridabad',
    });
    assert.ok(enq.html.includes('https://guliharestates.in/images/brand/gulihar-logo-lockup.png'));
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
    assert.ok(sell.html.includes('https://guliharestates.in/images/brand/gulihar-logo-lockup.png'));
    assert.equal(sell.html.includes('\u2014'), false);
  });

  it('contains zero em dash characters across source code, metadata, scripts, and functions', () => {
    const root = process.cwd();
    const filesToScan: string[] = [
      path.join(root, 'index.html'),
      path.join(root, 'metadata.json'),
      path.join(root, 'firestore.rules'),
      path.join(root, '.env.example'),
      path.join(root, 'functions/.env.example'),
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
        else if (/\.(ts|tsx|js|mjs|json|html|css|md)$/.test(entry.name)) filesToScan.push(full);
      }
    }
    walk(path.join(root, 'src'));
    walk(path.join(root, 'scripts'));
    walk(path.join(root, 'functions/src'));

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
  it('builds canonical https://guliharestates.in social sharing links for properties and insights', () => {
    const share = buildSocialShareUrls(
      '/properties/sector-15-builder-floor',
      'Sector 15 Independent Floor'
    );
    assert.equal(share.canonicalUrl, 'https://guliharestates.in/properties/sector-15-builder-floor');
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

  it('includes WebSite SearchAction in index.html, Cookie Policy in sitemap.xml, and zero leaked prompt files in public/assets/aistudio', () => {
    const root = process.cwd();
    const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    assert.ok(indexHtml.includes('"@type": "WebSite"'));
    assert.ok(indexHtml.includes('SearchAction'));

    const sitemapXml = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
    assert.ok(sitemapXml.includes('https://guliharestates.in/cookie-policy'));

    const aistudioDir = path.join(root, 'public/assets/aistudio');
    const files = fs.readdirSync(aistudioDir);
    assert.deepEqual(files, ['gulihar_bb1aa85c.png']);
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
});




#!/usr/bin/env node
/**
 * Static Route HTML Prerenderer for Gulihar Estates SEO
 *
 * After `vite build`, generates route-specific HTML entry points in `dist/`
 * with unique <title>, <meta name="description">, <link rel="canonical">,
 * OpenGraph, and Twitter Card tags so search engines and social crawlers
 * receive accurate metadata even before client JS executes.
 */
import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = (
  (process.env.VITE_SITE_URL || '').trim() || 'https://www.guliharestates.in'
).replace(/\/+$/, '');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const BASE_HTML_PATH = path.join(DIST_DIR, 'index.html');

const ROUTES = [
  {
    route: '/properties',
    title: 'Properties Across Faridabad, Noida & Delhi NCR | Gulihar Estates',
    description:
      'Discover residential builder floors, plots, flats, SCO commercial spaces, industrial properties, agricultural land, and rentals across Delhi NCR.',
  },
  {
    route: '/properties/faridabad',
    title: 'Properties in Faridabad: Residential, Commercial & Land | Gulihar Estates',
    description:
      'Explore independent builder floors, residential plots, SCO spaces, industrial properties, and land in Faridabad with Gulihar Estates.',
  },
  {
    route: '/properties/noida',
    title: 'Properties in Noida: Flats, Shops, Studio Apartments & Plots | Gulihar Estates',
    description:
      'Discover flats, commercial shops, studio apartments, and real estate advisory opportunities across Noida with Gulihar Estates.',
  },
  {
    route: '/properties/delhi',
    title: 'Properties in Delhi: Homes, Floors, Commercial & Advisory | Gulihar Estates',
    description:
      'Curated residential, commercial, and leasing advisory across South Delhi and wider Delhi locations with Gulihar Estates.',
  },
  {
    route: '/properties/other-locations',
    title: 'Properties Across Wider Delhi NCR Locations | Gulihar Estates',
    description:
      'Explore strategic residential, industrial, commercial, and agricultural land opportunities across wider Delhi NCR.',
  },
  {
    route: '/properties/residential',
    title: 'Residential Properties in Delhi NCR: Floors, Plots & Flats | Gulihar Estates',
    description:
      'Browse independent builder floors, residential plots, and flats across Faridabad, Noida, Delhi, and Delhi NCR.',
  },
  {
    route: '/properties/residential/independent-builder-floors',
    title: 'Independent Builder Floors in Faridabad & Delhi NCR | Gulihar Estates',
    description:
      'Discover independent freehold builder floors across Faridabad, Noida, and Delhi with Gulihar Estates.',
  },
  {
    route: '/properties/residential/residential-plots',
    title: 'Residential Plots in Faridabad, Noida & Delhi NCR | Gulihar Estates',
    description:
      'Explore freehold residential plots across prime sectors of Faridabad, Noida, and Delhi NCR.',
  },
  {
    route: '/properties/residential/flats',
    title: 'Flats & Apartments in Noida, Faridabad & Delhi NCR | Gulihar Estates',
    description:
      'Explore curated residential flats and gated community apartments across Delhi NCR.',
  },
  {
    route: '/properties/commercial',
    title: 'Commercial Properties: SCO, Shops & Studio Apartments | Gulihar Estates',
    description:
      'Discover SCO plots, retail shops, office floors, and studio apartments across Faridabad, Noida, and Delhi NCR.',
  },
  {
    route: '/properties/commercial/sco',
    title: 'SCO Commercial Properties in Faridabad & Delhi NCR | Gulihar Estates',
    description:
      'Explore Shop-Cum-Office (SCO) commercial opportunities across high-footfall corridors of Faridabad and Delhi NCR.',
  },
  {
    route: '/properties/commercial/shops',
    title: 'Commercial Shops & Retail Spaces in Noida, Faridabad & Delhi | Gulihar Estates',
    description:
      'High-visibility retail shops and showroom spaces across Faridabad, Noida, and Delhi NCR.',
  },
  {
    route: '/properties/commercial/studio-apartments',
    title: 'Studio Apartments in Noida & Delhi NCR | Gulihar Estates',
    description:
      'Commercial studio apartments along expressway and business corridors across Delhi NCR.',
  },
  {
    route: '/properties/industrial',
    title: 'Industrial Properties, Plots & Warehouses in Delhi NCR | Gulihar Estates',
    description:
      'Industrial plots, factory premises, and warehousing facilities across Faridabad and Delhi NCR logistics corridors.',
  },
  {
    route: '/properties/industrial/industrial-properties',
    title: 'Industrial Properties & Factory Units in Delhi NCR | Gulihar Estates',
    description:
      'Operational factory buildings and integrated production facilities across Faridabad, Noida, and Delhi NCR.',
  },
  {
    route: '/properties/industrial/industrial-plots',
    title: 'Industrial Plots in Faridabad & Delhi NCR | Gulihar Estates',
    description:
      'Approved industrial land parcels for custom factory and build-to-suit developments across Delhi NCR.',
  },
  {
    route: '/properties/industrial/warehouses',
    title: 'Warehouses & Logistics Facilities in Delhi NCR | Gulihar Estates',
    description:
      'High-eave storage and distribution warehouses with heavy-vehicle access across Delhi NCR corridors.',
  },
  {
    route: '/properties/agricultural-land',
    title: 'Agricultural Land in Delhi NCR & Faridabad | Gulihar Estates',
    description:
      'Private advisory for agricultural land parcels and farmland investment opportunities across Delhi NCR.',
  },
  {
    route: '/properties/land',
    title: 'Land & Plots in Faridabad, Noida & Delhi NCR | Gulihar Estates',
    description:
      'Strategic investment land parcels, residential plots, and commercial land across Delhi NCR.',
  },
  {
    route: '/properties/land/other-land-and-plots',
    title: 'Freehold Investment Plots & Commercial Land in Delhi NCR | Gulihar Estates',
    description:
      'Explore strategic non-agricultural landholdings and freehold investment plots across Delhi NCR.',
  },
  {
    route: '/properties/rental',
    title: 'Residential, Commercial & Industrial Rentals in Delhi NCR | Gulihar Estates',
    description:
      'Explore residential rentals, commercial leasing, and industrial warehouse leasing across Delhi NCR.',
  },
  {
    route: '/properties/rentals',
    title: 'Residential, Commercial & Industrial Rentals in Delhi NCR | Gulihar Estates',
    description:
      'Explore residential rentals, commercial leasing, and industrial warehouse leasing across Delhi NCR.',
  },
  {
    route: '/properties/rentals/residential-rentals',
    title: 'Residential Rentals in Faridabad, Noida & Delhi | Gulihar Estates',
    description:
      'Independent builder floors and apartments for rent across Faridabad, Noida, Delhi, and wider NCR.',
  },
  {
    route: '/properties/rentals/commercial-rentals',
    title: 'Commercial Rentals: SCO, Shops & Offices in Delhi NCR | Gulihar Estates',
    description:
      'Leasable SCO floors, retail shops, offices, and studio suites across Delhi NCR commercial nodes.',
  },
  {
    route: '/properties/rentals/industrial-rentals',
    title: 'Industrial & Warehouse Rentals in Delhi NCR | Gulihar Estates',
    description:
      'Operational warehouses, logistics sheds, and industrial production units for lease across Delhi NCR.',
  },
  {
    route: '/sell-your-property',
    title: 'Sell Your Property in Faridabad, Noida & Delhi NCR | Gulihar Estates',
    description:
      'Submit your property mandate directly to Gulihar Estates for discreet valuation guidance and buyer matching across Delhi NCR.',
  },
  {
    route: '/about',
    title: 'About Gulihar Estates | Sunil Gulihar & Satvik Gulihar',
    description:
      'Meet Gulihar Estates, a founder-led real estate advisory serving residential, commercial, industrial, and land clients across Delhi NCR.',
  },
  {
    route: '/services',
    title: 'Real Estate Advisory Services Across Delhi NCR | Gulihar Estates',
    description:
      'Property buying, selling, rentals, leasing, real estate investments, consultation, and valuation assistance across Delhi NCR.',
  },
  {
    route: '/investment',
    title: 'Real Estate Investment Advisory in Delhi NCR | Gulihar Estates',
    description:
      'Long-term real estate investment perspectives across residential, commercial SCO, industrial, and land corridors in Delhi NCR.',
  },
  {
    route: '/properties/investment',
    title: 'Real Estate Investment Advisory in Delhi NCR | Gulihar Estates',
    description:
      'Long-term real estate investment perspectives across residential, commercial SCO, industrial, and land corridors in Delhi NCR.',
  },
  {
    route: '/insights',
    title: 'Delhi NCR Real Estate Insights & Market Perspectives | Gulihar Estates',
    description:
      'Editorial research, market perspectives, and advisory guides covering Faridabad, Noida, Delhi, and wider NCR property markets.',
  },
  {
    route: '/contact',
    title: 'Contact Gulihar Estates | +91 9220123800',
    description:
      'Connect with Sunil Gulihar and Satvik Gulihar for private real estate consultations across Faridabad, Noida, Delhi, and Delhi NCR.',
  },
  // SEO Landing Combination Pages
  {
    route: '/residential-properties-in-faridabad',
    title: 'Residential Properties in Faridabad | Gulihar Estates',
    description: 'Explore independent builder floors, residential plots, and flats across prime Faridabad sectors.',
  },
  {
    route: '/builder-floors-in-faridabad',
    title: 'Independent Builder Floors in Faridabad | Gulihar Estates',
    description: 'Discover thoughtfully planned independent builder floors in Faridabad with Gulihar Estates.',
  },
  {
    route: '/flats-in-noida',
    title: 'Flats in Noida | Gulihar Estates',
    description: 'Explore residential flats and apartments across Noida sectors and expressway corridors.',
  },
  {
    route: '/residential-plots-in-delhi-ncr',
    title: 'Residential Plots in Delhi NCR | Gulihar Estates',
    description: 'Freehold residential plots across Faridabad, Noida, and wider Delhi NCR with Gulihar Estates.',
  },
  {
    route: '/sco-properties-in-faridabad',
    title: 'SCO Properties in Faridabad | Gulihar Estates',
    description: 'Shop-Cum-Office commercial properties across Faridabad with Gulihar Estates.',
  },
  {
    route: '/shops-in-noida',
    title: 'Commercial Shops in Noida | Gulihar Estates',
    description: 'Retail shops and commercial showroom opportunities across Noida with Gulihar Estates.',
  },
  {
    route: '/agricultural-land-in-delhi-ncr',
    title: 'Agricultural Land in Delhi NCR | Gulihar Estates',
    description: 'Private advisory for agricultural land opportunities across Delhi NCR with Gulihar Estates.',
  },
  {
    route: '/industrial-properties-in-delhi-ncr',
    title: 'Industrial Properties & Warehouses in Delhi NCR | Gulihar Estates',
    description: 'Industrial plots, factory facilities, and warehousing opportunities across Delhi NCR.',
  },
  {
    route: '/privacy-policy',
    title: 'Privacy Policy | Gulihar Estates',
    description: 'Privacy Policy for Gulihar Estates explaining enquiry data collection, usage, and contact preferences.',
  },
  {
    route: '/terms-and-conditions',
    title: 'Terms & Conditions | Gulihar Estates',
    description: 'Terms and Conditions for using the Gulihar Estates real estate discovery website.',
  },
  {
    route: '/property-disclaimer',
    title: 'Property Disclaimer | Gulihar Estates',
    description: 'Property Disclaimer for Gulihar Estates covering sample portfolio references, indicative pricing, and verification standards.',
  },
  {
    route: '/cookie-policy',
    title: 'Cookie Policy | Gulihar Estates',
    description: 'Cookie Policy for Gulihar Estates explaining essential session storage, security protection tokens, and analytics preferences.',
  },
];

function escapeHtmlAttr(str) {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function injectMeta(baseHtml, { route, title, description }) {
  const canonical = `${SITE_URL}${route}`;
  const safeTitle = escapeHtmlAttr(title);
  const safeDesc = escapeHtmlAttr(description);

  return baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<link\s+rel="canonical"[\s\S]*?\/>/i,
      `<link rel="canonical" href="${canonical}" />`
    )
    .replace(
      /<meta\s+property="og:url"[\s\S]*?\/>/i,
      `<meta property="og:url" content="${canonical}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    );
}

if (!fs.existsSync(BASE_HTML_PATH)) {
  console.error('dist/index.html not found. Run `npm run build` before prerendering.');
  process.exit(1);
}

const baseHtml = fs.readFileSync(BASE_HTML_PATH, 'utf8');
let generated = 0;

for (const entry of ROUTES) {
  const relDir = entry.route.replace(/^\/+/, '');
  const outDir = path.join(DIST_DIR, relDir);
  fs.mkdirSync(outDir, { recursive: true });
  const html = injectMeta(baseHtml, entry);
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  generated++;
}

// Generate noindex confirmation landing page without manifest
const thankYouDir = path.join(DIST_DIR, 'thank-you');
fs.mkdirSync(thankYouDir, { recursive: true });
const thankYouHtml = injectMeta(baseHtml, {
  route: '/thank-you',
  title: 'Enquiry Received | Gulihar Estates',
  description: 'Confirmation of your enquiry submitted to Gulihar Estates.',
}).replace(
  /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/i,
  '<meta name="robots" content="noindex, nofollow, noarchive" />'
);
fs.writeFileSync(path.join(thankYouDir, 'index.html'), thankYouHtml, 'utf8');
generated++;

// Generate scoped Admin PWA HTML strictly inside dist/admin/index.html
const adminDir = path.join(DIST_DIR, 'admin');
fs.mkdirSync(adminDir, { recursive: true });
const adminHtml = injectMeta(baseHtml, {
  route: '/admin',
  title: 'Gulihar Estates Console',
  description: 'Authorized Gulihar Estates advisory management, CRM pipeline, and content console.',
})
  .replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/i,
    '<meta name="robots" content="noindex, nofollow, noarchive" />'
  )
  .replace(
    /<\/head>/i,
    `    <link rel="manifest" href="/admin/manifest.webmanifest" />\n    <meta name="apple-mobile-web-app-capable" content="yes" />\n    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />\n    <meta name="apple-mobile-web-app-title" content="Gulihar Admin" />\n  </head>`
  );
fs.writeFileSync(path.join(adminDir, 'index.html'), adminHtml, 'utf8');
generated++;

console.log(`Prerendered SEO metadata HTML for ${generated} routes under ${DIST_DIR}.`);

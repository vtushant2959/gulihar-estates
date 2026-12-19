import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';

const SITE_URL = 'https://www.guliharestates.in';

const STATIC_ROUTES: { path: string; changefreq: string; priority: string }[] = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/properties', changefreq: 'daily', priority: '0.9' },
  { path: '/properties/faridabad', changefreq: 'weekly', priority: '0.9' },
  { path: '/properties/noida', changefreq: 'weekly', priority: '0.9' },
  { path: '/properties/delhi', changefreq: 'weekly', priority: '0.9' },
  { path: '/properties/other-locations', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/residential', changefreq: 'weekly', priority: '0.9' },
  { path: '/properties/residential/independent-builder-floors', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/residential/residential-plots', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/residential/flats', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/commercial', changefreq: 'weekly', priority: '0.9' },
  { path: '/properties/commercial/sco', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/commercial/shops', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/commercial/studio-apartments', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/industrial', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/industrial/industrial-properties', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/industrial/industrial-plots', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/industrial/warehouses', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/agricultural-land', changefreq: 'weekly', priority: '0.9' },
  { path: '/properties/land', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/land/other-land-and-plots', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/rental', changefreq: 'weekly', priority: '0.85' },
  { path: '/properties/rentals', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/rentals/residential-rentals', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/rentals/commercial-rentals', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/rentals/industrial-rentals', changefreq: 'weekly', priority: '0.8' },
  { path: '/properties/investment', changefreq: 'weekly', priority: '0.85' },
  { path: '/residential-properties-in-faridabad', changefreq: 'weekly', priority: '0.8' },
  { path: '/builder-floors-in-faridabad', changefreq: 'weekly', priority: '0.8' },
  { path: '/flats-in-noida', changefreq: 'weekly', priority: '0.8' },
  { path: '/residential-plots-in-delhi-ncr', changefreq: 'weekly', priority: '0.8' },
  { path: '/sco-properties-in-faridabad', changefreq: 'weekly', priority: '0.8' },
  { path: '/shops-in-noida', changefreq: 'weekly', priority: '0.8' },
  { path: '/agricultural-land-in-delhi-ncr', changefreq: 'weekly', priority: '0.8' },
  { path: '/industrial-properties-in-delhi-ncr', changefreq: 'weekly', priority: '0.8' },
  { path: '/sell-your-property', changefreq: 'monthly', priority: '0.9' },
  { path: '/services', changefreq: 'monthly', priority: '0.8' },
  { path: '/investment', changefreq: 'monthly', priority: '0.8' },
  { path: '/insights', changefreq: 'weekly', priority: '0.8' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
  { path: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
  { path: '/terms-and-conditions', changefreq: 'yearly', priority: '0.3' },
  { path: '/property-disclaimer', changefreq: 'yearly', priority: '0.3' },
  { path: '/cookie-policy', changefreq: 'yearly', priority: '0.3' },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toLastMod(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const d = (value as { toDate: () => Date }).toDate();
    return d.toISOString().slice(0, 10);
  }
  if (typeof value === 'string' && value.length >= 10) {
    return value.slice(0, 10);
  }
  return null;
}

/**
 * Dynamic XML Sitemap served at https://www.guliharestates.in/sitemap.xml
 * Combines static discovery routes with live published Firestore properties,
 * active locations, and published blog insights.
 */
export const dynamicSitemap = onRequest(
  {
    region: 'asia-south1',
    maxInstances: 10,
  },
  async (_req, res) => {
    const db = admin.firestore();
    const urlEntries: string[] = [];

    for (const r of STATIC_ROUTES) {
      urlEntries.push(
        `  <url><loc>${SITE_URL}${r.path}</loc><changefreq>${r.changefreq}</changefreq><priority>${r.priority}</priority></url>`
      );
    }

    try {
      const [propsSnap, blogsSnap, locsSnap] = await Promise.all([
        db.collection('properties').where('published', '==', true).limit(1000).get(),
        db.collection('blogs').where('published', '==', true).limit(500).get(),
        db.collection('locations').where('enabled', '==', true).limit(100).get(),
      ]);

      const knownStatic = new Set(STATIC_ROUTES.map((r) => r.path));

      locsSnap.forEach((docSnap) => {
        const slug = String(docSnap.data().slug || '').trim();
        const route = `/properties/${slug}`;
        if (slug && !knownStatic.has(route)) {
          urlEntries.push(
            `  <url><loc>${escapeXml(`${SITE_URL}${route}`)}</loc><changefreq>weekly</changefreq><priority>0.85</priority></url>`
          );
        }
      });

      propsSnap.forEach((docSnap) => {
        const data = docSnap.data();
        const slug = String(data.slug || '').trim();
        if (!slug) return;
        const lastmod = toLastMod(data.updatedAt);
        urlEntries.push(
          `  <url><loc>${escapeXml(`${SITE_URL}/properties/${slug}`)}</loc>${
            lastmod ? `<lastmod>${lastmod}</lastmod>` : ''
          }<changefreq>weekly</changefreq><priority>0.8</priority></url>`
        );
      });

      blogsSnap.forEach((docSnap) => {
        const data = docSnap.data();
        const slug = String(data.slug || '').trim();
        if (!slug) return;
        const lastmod = toLastMod(data.updatedAt || data.publishedAt);
        urlEntries.push(
          `  <url><loc>${escapeXml(`${SITE_URL}/insights/${slug}`)}</loc>${
            lastmod ? `<lastmod>${lastmod}</lastmod>` : ''
          }<changefreq>monthly</changefreq><priority>0.7</priority></url>`
        );
      });
    } catch (err) {
      console.error('dynamicSitemap Firestore query warning:', err);
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries.join(
      '\n'
    )}\n</urlset>\n`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=1800, s-maxage=3600');
    res.status(200).send(xml);
  }
);

import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';
import { ALLOWED_ORIGINS, sanitizeText } from '../validation/schemas';

/**
 * Multi-criteria server-side property search API endpoint.
 * Always filters to `published == true` so draft or unpublished inventory
 * is never leaked to public callers.
 */
export const searchPropertiesApi = onRequest(
  {
    region: 'asia-south1',
    cors: ALLOWED_ORIGINS,
    maxInstances: 20,
  },
  async (req, res) => {
    if (req.method !== 'GET') {
      res.status(405).json({ error: 'Method not allowed. Use GET.' });
      return;
    }

    const db = admin.firestore();
    const locationSlug = sanitizeText(req.query.location, 80);
    const category = sanitizeText(req.query.category, 80);
    const subCategorySlug = sanitizeText(req.query.subcategory, 80);
    const transactionType = sanitizeText(req.query.transaction, 40);
    const keyword = sanitizeText(req.query.q, 120).toLowerCase();
    const minPrice = Number(req.query.minPrice || 0);
    const maxPrice = Number(req.query.maxPrice || 0);
    const pageSize = Math.min(48, Math.max(1, Number(req.query.limit || 24)));

    try {
      let queryRef: admin.firestore.Query = db
        .collection('properties')
        .where('published', '==', true);

      if (locationSlug && locationSlug !== 'all') {
        queryRef = queryRef.where('locationSlug', '==', locationSlug);
      }
      if (category && category !== 'All') {
        queryRef = queryRef.where('category', '==', category);
      }
      if (subCategorySlug && subCategorySlug !== 'all') {
        queryRef = queryRef.where('subCategorySlug', '==', subCategorySlug);
      }
      if (transactionType && transactionType !== 'All') {
        queryRef = queryRef.where('transactionType', '==', transactionType);
      }

      const snap = await queryRef.limit(120).get();
      let items = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Record<string, unknown>[];

      if (minPrice > 0) {
        items = items.filter((p) => Number(p.priceInr || 0) >= minPrice);
      }
      if (maxPrice > 0) {
        items = items.filter((p) => Number(p.priceInr || 0) <= maxPrice);
      }
      if (keyword) {
        items = items.filter((p) => {
          const hay = `${p.title || ''} ${p.location || ''} ${p.sector || ''} ${p.subType || ''} ${
            p.referenceId || ''
          }`.toLowerCase();
          return hay.includes(keyword);
        });
      }

      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=120');
      res.status(200).json({
        ok: true,
        total: items.length,
        items: items.slice(0, pageSize),
      });
    } catch (err) {
      console.error('searchPropertiesApi error:', err);
      res.status(500).json({ error: 'Unable to execute property search.' });
    }
  }
);

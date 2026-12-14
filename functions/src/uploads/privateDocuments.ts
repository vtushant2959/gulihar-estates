import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';
import { ALLOWED_ORIGINS, sanitizeText, verifyAdminRequest } from '../validation/schemas';

/**
 * Generates short-lived (5-minute) signed URLs for authenticated admins
 * (SUPER_ADMIN, ADMIN, SALES_MANAGER) to view or download confidential
 * owner files stored under `sell-property/{leadId}/documents/...`.
 */
export const getPrivateDocumentUrl = onRequest(
  {
    region: 'asia-south1',
    cors: ALLOWED_ORIGINS,
    maxInstances: 10,
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed. Use POST.' });
      return;
    }

    const authCheck = await verifyAdminRequest(req.headers.authorization, [
      'SUPER_ADMIN',
      'ADMIN',
      'SALES_MANAGER',
    ]);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const storagePath = sanitizeText(req.body?.storagePath, 300);
    if (!storagePath || !storagePath.startsWith('sell-property/') || storagePath.includes('..')) {
      res.status(400).json({ error: 'Invalid private document storagePath.' });
      return;
    }

    try {
      const bucket = admin.storage().bucket();
      const file = bucket.file(storagePath);
      const [exists] = await file.exists();
      if (!exists) {
        res.status(404).json({ error: 'Requested private document was not found.' });
        return;
      }

      const [signedUrl] = await file.getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: Date.now() + 5 * 60 * 1000,
      });

      res.status(200).json({
        ok: true,
        signedUrl,
        expiresInSeconds: 300,
      });
    } catch (err) {
      console.error('getPrivateDocumentUrl error:', err);
      res.status(500).json({ error: 'Unable to generate signed document URL.' });
    }
  }
);

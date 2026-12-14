import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';
import {
  ADMIN_ROLES,
  ALLOWED_ORIGINS,
  isValidEmail,
  sanitizeText,
  verifyAdminRequest,
  type AdminRole,
} from '../validation/schemas';

/**
 * Super Admin HTTP endpoint to create or update admin role assignments
 * and synchronize Firebase Auth custom claims (`{ role }`) with Firestore `admins/{uid}`.
 */
export const manageAdminRole = onRequest(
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

    const authCheck = await verifyAdminRequest(req.headers.authorization, ['SUPER_ADMIN']);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const body = req.body || {};
    const targetUid = sanitizeText(body.uid, 128);
    const name = sanitizeText(body.name, 120);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const role = body.role as AdminRole;
    const status = body.status === 'disabled' || body.status === 'pending' ? body.status : 'active';

    if (!targetUid || !name || !isValidEmail(email, true) || !ADMIN_ROLES.includes(role)) {
      res.status(400).json({ error: 'Valid uid, name, email, and role are required.' });
      return;
    }

    if (targetUid === authCheck.uid && status !== 'active') {
      res.status(400).json({ error: 'Cannot disable your own active SUPER_ADMIN account.' });
      return;
    }

    try {
      const adminRef = admin.firestore().collection('admins').doc(targetUid);
      const existingSnap = await adminRef.get();
      const previousRole = existingSnap.exists ? (existingSnap.data()?.role as AdminRole | undefined) : undefined;

      await admin.auth().setCustomUserClaims(targetUid, {
        role,
        admin: status === 'active',
      });

      if (status === 'disabled' || (previousRole && previousRole !== role)) {
        await admin.auth().revokeRefreshTokens(targetUid);
      }

      const payload: Record<string, unknown> = {
        uid: targetUid,
        name,
        email,
        role,
        status,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedByUid: authCheck.uid,
      };
      if (!existingSnap.exists) {
        payload.createdAt = admin.firestore.FieldValue.serverTimestamp();
      }

      await adminRef.set(payload, { merge: true });

      res.status(200).json({
        ok: true,
        uid: targetUid,
        role,
        status,
        claimsSynced: true,
      });
    } catch (err) {
      console.error('manageAdminRole error:', err);
      res.status(500).json({ error: 'Unable to update admin custom claims and Firestore role.' });
    }
  }
);

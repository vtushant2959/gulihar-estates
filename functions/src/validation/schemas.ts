import * as admin from 'firebase-admin';
import {
  ADMIN_ROLES,
  type AdminRole,
} from './pure';

export {
  ADMIN_ROLES,
  ALLOWED_DOCUMENT_MIMES,
  ALLOWED_IMAGE_MIMES,
  ALLOWED_ORIGINS,
  generateReference,
  isValidEmail,
  isValidPhone,
  sanitizeText,
  sanitizeUploadFileName,
  validateUploadDescriptors,
  type AdminRole,
  type UploadDescriptor,
} from './pure';

/**
 * Verifies the Firebase App Check token header when present, and strictly requires it
 * when ENFORCE_APP_CHECK=true in Cloud Functions environment configuration.
 */
export async function verifyAppCheckHeader(
  headerValue: string | string[] | undefined
): Promise<{ ok: true; verified: boolean } | { ok: false; status: number; error: string }> {
  const token = Array.isArray(headerValue) ? headerValue[0]?.trim() : headerValue?.trim();
  const enforce = process.env.ENFORCE_APP_CHECK === 'true';

  if (!token) {
    if (enforce) {
      return {
        ok: false,
        status: 401,
        error: 'App Check verification token is required.',
      };
    }
    return { ok: true, verified: false };
  }

  try {
    await admin.appCheck().verifyToken(token);
    return { ok: true, verified: true };
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'Invalid or expired App Check verification token.',
    };
  }
}

/**
 * Firestore-backed sliding window rate limiter to prevent spam and abuse
 * on public enquiry and sell-property API endpoints.
 */
export async function checkRateLimit(
  db: admin.firestore.Firestore,
  key: string,
  maxRequests = 8,
  windowMs = 15 * 60 * 1000
): Promise<{ allowed: boolean; retryAfterSec?: number }> {
  const docRef = db.collection('_rateLimits').doc(key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120));
  const now = Date.now();
  const cutoff = now - windowMs;

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(docRef);
    const existing: number[] = Array.isArray(snap.data()?.timestamps)
      ? (snap.data()?.timestamps as number[]).filter((ts) => ts > cutoff)
      : [];

    if (existing.length >= maxRequests) {
      const oldest = existing[0] || now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }

    existing.push(now);
    tx.set(
      docRef,
      {
        timestamps: existing,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return { allowed: true };
  });
}

/**
 * Verifies Firebase Auth ID token from Authorization: Bearer <token> header
 * AND confirms active role status in Firestore `admins/{uid}`.
 */
export async function verifyAdminRequest(
  authHeader: string | undefined,
  allowedRoles: readonly AdminRole[]
): Promise<{ ok: true; uid: string; role: AdminRole; email: string } | { ok: false; status: number; error: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing Bearer authentication token.' };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return { ok: false, status: 401, error: 'Empty authentication token.' };
  }

  try {
    const decoded = await admin.auth().verifyIdToken(token, true);
    const adminSnap = await admin.firestore().collection('admins').doc(decoded.uid).get();
    if (!adminSnap.exists) {
      return { ok: false, status: 403, error: 'Account is not registered in admins directory.' };
    }
    const data = adminSnap.data() || {};
    const role = data.role as AdminRole;
    if (data.status !== 'active' || !ADMIN_ROLES.includes(role)) {
      return { ok: false, status: 403, error: 'Admin account is disabled or lacks a valid role.' };
    }
    if (!allowedRoles.includes(role)) {
      return { ok: false, status: 403, error: 'Insufficient role permissions for this operation.' };
    }
    return {
      ok: true,
      uid: decoded.uid,
      role,
      email: decoded.email || String(data.email || ''),
    };
  } catch {
    return { ok: false, status: 401, error: 'Invalid or expired Firebase authentication token.' };
  }
}

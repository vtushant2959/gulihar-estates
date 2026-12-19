import { FieldValue, getAdminAuth, getAdminDb } from '../_lib/firebaseAdmin.ts';
import {
  handleCorsAndMethod,
  parseJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.ts';
import {
  ADMIN_ROLES,
  isServiceUnavailableError,
  isValidEmail,
  sanitizeText,
  verifyAdminRequest,
  type AdminRole,
} from '../_lib/security.ts';

const ALLOWED_STATUSES = ['active', 'disabled', 'pending'] as const;
type AdminStatus = (typeof ALLOWED_STATUSES)[number];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!handleCorsAndMethod(req, res, ['POST'])) return;

  const authCheck = await verifyAdminRequest(req.headers.authorization, ['SUPER_ADMIN']);
  if (authCheck.ok === false) {
    sendJson(res, authCheck.status, { error: authCheck.error });
    return;
  }

  const parsed = await parseJsonBody(req);
  if (parsed.ok === false) {
    sendJson(res, parsed.status, { error: parsed.error });
    return;
  }
  const body = parsed.body;

  const targetUid = sanitizeText(body.uid, 128);
  const name = sanitizeText(body.name, 120);
  const email = sanitizeText(body.email, 160).toLowerCase();
  const role = body.role as AdminRole;

  let status: AdminStatus = 'active';
  if (body.status !== undefined) {
    if (
      typeof body.status !== 'string' ||
      !(ALLOWED_STATUSES as readonly string[]).includes(body.status)
    ) {
      sendJson(res, 400, { error: 'Status must be active, disabled, or pending.' });
      return;
    }
    status = body.status as AdminStatus;
  }

  if (!targetUid || !name || !isValidEmail(email, true) || !ADMIN_ROLES.includes(role)) {
    sendJson(res, 400, { error: 'Valid uid, name, email, and role are required.' });
    return;
  }

  if (targetUid === authCheck.uid && (role !== 'SUPER_ADMIN' || status !== 'active')) {
    sendJson(res, 400, {
      error: 'Cannot disable or demote your own active SUPER_ADMIN account.',
    });
    return;
  }

  const db = getAdminDb();
  const adminAuth = getAdminAuth();
  if (!db || !adminAuth) {
    sendJson(res, 503, { error: 'Firebase Admin service unavailable.' });
    return;
  }

  try {
    const adminRef = db.collection('admins').doc(targetUid);
    const existingSnap = await adminRef.get();
    const previousRole = existingSnap.exists
      ? (existingSnap.data()?.role as AdminRole | undefined)
      : undefined;

    await adminAuth.setCustomUserClaims(targetUid, {
      role,
      admin: status === 'active',
    });

    if (status === 'disabled' || (previousRole && previousRole !== role)) {
      await adminAuth.revokeRefreshTokens(targetUid);
    }

    const payload: Record<string, unknown> = {
      uid: targetUid,
      name,
      email,
      role,
      status,
      updatedAt: FieldValue.serverTimestamp(),
      updatedByUid: authCheck.uid,
    };
    if (!existingSnap.exists) {
      payload.createdAt = FieldValue.serverTimestamp();
    }

    await adminRef.set(payload, { merge: true });

    try {
      await db.collection('adminAuditLogs').add({
        action: 'admin_role_updated',
        actorUid: authCheck.uid,
        actorEmail: authCheck.email,
        targetUid,
        targetEmail: email,
        previousRole: previousRole || null,
        newRole: role,
        status,
        createdAt: FieldValue.serverTimestamp(),
      });
    } catch (auditErr) {
      console.warn('Admin audit log write skipped:', auditErr);
    }

    sendJson(res, 200, {
      ok: true,
      uid: targetUid,
      role,
      status,
      claimsSynced: true,
    });
  } catch (err) {
    console.error('api/admin/roles error:', err);
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (code === 'auth/user-not-found') {
      sendJson(res, 404, { error: 'Target Firebase Authentication user was not found.' });
      return;
    }
    if (isServiceUnavailableError(err)) {
      sendJson(res, 503, { error: 'Firebase Admin role synchronization service unavailable.' });
      return;
    }
    sendJson(res, 500, { error: 'Unable to update admin custom claims and Firestore role.' });
  }
}

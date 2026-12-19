import crypto from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { shouldEnforceAppCheck } from './env.ts';
import { FieldValue, getAdminAppCheck, getAdminAuth, getAdminDb } from './firebaseAdmin.ts';

export const PRODUCTION_ALLOWED_ORIGINS = [
  'https://www.guliharestates.in',
  'https://guliharestates.in',
  'https://gulihar-estates.web.app',
  'https://gulihar-estates.firebaseapp.com',
] as const;

export const DEV_ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
] as const;

export const ALLOWED_ORIGINS = PRODUCTION_ALLOWED_ORIGINS;

export function getAllowedOrigins(vercelEnv = process.env.VERCEL_ENV): readonly string[] {
  if (vercelEnv === 'production') {
    return PRODUCTION_ALLOWED_ORIGINS;
  }
  return [...PRODUCTION_ALLOWED_ORIGINS, ...DEV_ALLOWED_ORIGINS];
}

export const ADMIN_ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'CONTENT_MANAGER',
  'SALES_MANAGER',
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export const ALLOWED_ENQUIRY_TYPES = [
  'General Enquiry',
  'Buy a Property',
  'SELL PROPERTY LEAD',
  'Rent a Property',
  'Commercial Property Enquiry',
  'Industrial Property Enquiry',
  'Agricultural Land Enquiry',
  'Investment Enquiry',
  'Property Consultation',
] as const;

export const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const ALLOWED_DOCUMENT_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export function hasHeaderInjection(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  return /[\r\n]/.test(value) || /%0[ad]/i.test(value);
}

export function sanitizeText(value: unknown, maxLength = 2000): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeSingleLineHeaderValue(value: unknown, maxLength = 160): string {
  return sanitizeText(value, maxLength).replace(/[\r\n]+/g, ' ').trim();
}

export function normalizePhoneNumber(raw: string): { normalized: string; valid: boolean } {
  const cleaned = sanitizeText(raw, 32).replace(/[^\d+]/g, '');
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return { normalized: sanitizeText(raw, 24), valid: false };
  }
  if (/^[6-9]\d{9}$/.test(digits)) {
    return { normalized: `+91 ${digits}`, valid: true };
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return { normalized: `+91 ${digits.slice(2)}`, valid: true };
  }
  return {
    normalized: cleaned.startsWith('+') ? cleaned : `+${digits}`,
    valid: true,
  };
}

export function isValidEmail(email: string, required = true): boolean {
  const trimmed = email.trim();
  if (!trimmed) return !required;
  if (hasHeaderInjection(trimmed)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) && trimmed.length <= 160;
}

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function hashAuditValue(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex').slice(0, 16);
}

export function generateReference(prefix: 'ENQ' | 'SELL'): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomInt(1000, 9999);
  return `GE-${prefix}-${y}${m}${d}-${rand}`;
}

export interface UploadDescriptor {
  kind: 'image' | 'document';
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export function sanitizeUploadFileName(raw: string): string {
  const leaf = sanitizeText(raw, 200).split(/[/\\]/).pop() || '';
  const cleaned = leaf
    .replace(/^\.+/, '')
    .replace(/\.\.+/g, '.')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 120);
  return cleaned || `file_${Date.now()}`;
}

export function validateUploadDescriptors(
  rawList: unknown,
  kind: 'image' | 'document'
): { ok: true; items: UploadDescriptor[] } | { ok: false; error: string } {
  if (!Array.isArray(rawList)) return { ok: true, items: [] };
  const maxCount = kind === 'image' ? 8 : 5;
  const maxBytes = kind === 'image' ? 10 * 1024 * 1024 : 15 * 1024 * 1024;
  const allowedMimes = kind === 'image' ? ALLOWED_IMAGE_MIMES : ALLOWED_DOCUMENT_MIMES;

  if (rawList.length > maxCount) {
    return {
      ok: false,
      error: `Maximum ${maxCount} ${kind === 'image' ? 'property photos' : 'ownership documents'} allowed.`,
    };
  }

  const items: UploadDescriptor[] = [];
  for (const raw of rawList) {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: 'Invalid upload file descriptor.' };
    }
    const obj = raw as Record<string, unknown>;
    const fileName = sanitizeUploadFileName(String(obj.fileName || obj.name || ''));
    const contentType = sanitizeText(obj.contentType, 120).toLowerCase();
    const sizeBytes = Number(obj.sizeBytes ?? obj.size);

    if (!allowedMimes.has(contentType)) {
      return { ok: false, error: `Unsupported ${kind} file type: ${contentType || 'unknown'}.` };
    }
    if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > maxBytes) {
      return {
        ok: false,
        error: `${fileName} exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB).`,
      };
    }
    items.push({ kind, fileName, contentType, sizeBytes });
  }

  return { ok: true, items };
}

export async function verifyAppCheckHeader(
  headerValue: string | string[] | undefined
): Promise<{ ok: true; verified: boolean } | { ok: false; status: number; error: string }> {
  const token = Array.isArray(headerValue) ? headerValue[0]?.trim() : headerValue?.trim();
  const enforce = shouldEnforceAppCheck();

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

  const appCheck = getAdminAppCheck();
  if (!appCheck) {
    return enforce
      ? { ok: false, status: 503, error: 'App Check verification service unavailable.' }
      : { ok: true, verified: false };
  }

  try {
    await appCheck.verifyToken(token);
    return { ok: true, verified: true };
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'Invalid or expired App Check verification token.',
    };
  }
}

export async function checkRateLimit(
  db: Firestore,
  key: string,
  maxRequests = 8,
  windowMs = 15 * 60 * 1000
): Promise<{ allowed: boolean; retryAfterSec?: number }> {
  const docRef = db
    .collection('_rateLimits')
    .doc(key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120));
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
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return { allowed: true };
  });
}

export interface IdempotencyRecord {
  leadId: string;
  referenceNumber: string;
  assignedTo?: string;
}

export async function findIdempotentLead(
  db: Firestore,
  idempotencyKey: string
): Promise<IdempotencyRecord | null> {
  const cleanKey = sanitizeText(idempotencyKey, 120);
  if (!cleanKey) return null;
  const docId = crypto.createHash('sha256').update(cleanKey).digest('hex').slice(0, 48);
  const snap = await db.collection('_idempotency').doc(docId).get();
  if (!snap.exists) return null;
  const data = snap.data() || {};
  const leadId = typeof data.leadId === 'string' ? data.leadId : '';
  const referenceNumber = typeof data.referenceNumber === 'string' ? data.referenceNumber : '';
  if (!leadId || !referenceNumber) return null;
  return {
    leadId,
    referenceNumber,
    assignedTo: typeof data.assignedTo === 'string' ? data.assignedTo : undefined,
  };
}

export async function saveIdempotentLead(
  db: Firestore,
  idempotencyKey: string,
  record: IdempotencyRecord
): Promise<void> {
  const cleanKey = sanitizeText(idempotencyKey, 120);
  if (!cleanKey) return;
  const docId = crypto.createHash('sha256').update(cleanKey).digest('hex').slice(0, 48);
  await db
    .collection('_idempotency')
    .doc(docId)
    .set(
      {
        ...record,
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
}

export async function verifyAdminRequest(
  authHeader: string | string[] | undefined,
  allowedRoles: readonly AdminRole[]
): Promise<
  | { ok: true; uid: string; role: AdminRole; email: string }
  | { ok: false; status: number; error: string }
> {
  const rawHeader = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!rawHeader || !rawHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing Bearer authentication token.' };
  }
  const token = rawHeader.slice('Bearer '.length).trim();
  if (!token) {
    return { ok: false, status: 401, error: 'Empty authentication token.' };
  }

  const adminAuth = getAdminAuth();
  const db = getAdminDb();
  if (!adminAuth || !db) {
    return {
      ok: false,
      status: 503,
      error: 'Server Firebase Admin configuration is unavailable in this environment.',
    };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token, true);
    const adminSnap = await db.collection('admins').doc(decoded.uid).get();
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

export function sanitizeAttribution(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const allowedFields = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'gclid',
    'gbraid',
    'wbraid',
    'fbclid',
    'landingUrl',
    'referrer',
    'firstTouchSource',
    'firstTouchMedium',
    'firstTouchCampaign',
  ];
  const clean: Record<string, string> = {};
  for (const key of allowedFields) {
    const val = sanitizeText(obj[key], 300);
    if (val) clean[key] = val;
  }
  return clean;
}

export function isServiceUnavailableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err || '').toLowerCase();
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '').toLowerCase()
      : '';
  return (
    code === 'unauthenticated' ||
    code === 'permission-denied' ||
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === '16' ||
    code === '14' ||
    msg.includes('could not load the default credentials') ||
    msg.includes('invalid_grant') ||
    msg.includes('private key') ||
    msg.includes('service account') ||
    msg.includes('unauthenticated') ||
    msg.includes('unavailable')
  );
}

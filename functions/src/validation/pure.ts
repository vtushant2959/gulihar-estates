export const ALLOWED_ORIGINS = [
  'https://guliharestates.in',
  'https://www.guliharestates.in',
  'https://gulihar-estates.web.app',
  'https://gulihar-estates.firebaseapp.com',
];

export const ADMIN_ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'CONTENT_MANAGER',
  'SALES_MANAGER',
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export function sanitizeText(value: unknown, maxLength = 2000): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidEmail(email: string, required = true): boolean {
  const trimmed = email.trim();
  if (!trimmed) return !required;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) && trimmed.length <= 160;
}

export const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const ALLOWED_DOCUMENT_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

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

export function generateReference(prefix: 'ENQ' | 'SELL'): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `GE-${prefix}-${y}${m}${d}-${rand}`;
}

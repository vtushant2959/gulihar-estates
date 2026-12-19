import type { AdminRole } from '../types/index.ts';

export type AdminModule =
  | 'overview'
  | 'properties'
  | 'taxonomy'
  | 'leads'
  | 'notifications'
  | 'content'
  | 'blog'
  | 'seo'
  | 'marketing'
  | 'ai'
  | 'admins';

const ROLE_MODULE_MATRIX: Record<AdminRole, AdminModule[]> = {
  SUPER_ADMIN: [
    'overview',
    'properties',
    'taxonomy',
    'leads',
    'notifications',
    'content',
    'blog',
    'seo',
    'marketing',
    'ai',
    'admins',
  ],
  ADMIN: [
    'overview',
    'properties',
    'taxonomy',
    'leads',
    'notifications',
    'content',
    'blog',
    'seo',
    'marketing',
    'ai',
  ],
  CONTENT_MANAGER: ['overview', 'content', 'blog', 'seo', 'ai'],
  SALES_MANAGER: ['overview', 'leads', 'notifications', 'ai'],
};

export function canAccessModule(role: AdminRole | undefined | null, module: AdminModule): boolean {
  if (!role) return false;
  return ROLE_MODULE_MATRIX[role]?.includes(module) ?? false;
}

export function canManageProperties(role: AdminRole | undefined | null): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN';
}

export function canManageTaxonomy(role: AdminRole | undefined | null): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN';
}

export function canManageLeads(role: AdminRole | undefined | null): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'SALES_MANAGER';
}

export function canManageContentAndSeo(role: AdminRole | undefined | null): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'CONTENT_MANAGER';
}

export function canConfigureAiLimits(role: AdminRole | undefined | null): boolean {
  return role === 'SUPER_ADMIN';
}

export function canEditAiKnowledge(role: AdminRole | undefined | null): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'CONTENT_MANAGER';
}

export function canManageAdmins(role: AdminRole | undefined | null): boolean {
  return role === 'SUPER_ADMIN';
}

export function getRoleDisplayLabel(role: AdminRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Super Admin';
    case 'ADMIN':
      return 'Admin';
    case 'CONTENT_MANAGER':
      return 'Content Manager';
    case 'SALES_MANAGER':
      return 'Sales Manager';
  }
}

/**
 * Sanitizes plain-text user input by stripping control characters and clamping length.
 */
export function sanitizePlainText(input: string, maxLength = 2000): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates that a URL uses an allowed web scheme (blocks javascript: and data: URIs).
 */
export function isSafeWebUrl(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Generates a unique, human-readable lead reference number (e.g. GE-ENQ-20261209-4821).
 */
export function generateLeadReference(prefix: 'ENQ' | 'SELL'): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `GE-${prefix}-${y}${m}${d}-${rand}`;
}

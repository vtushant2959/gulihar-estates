import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  COLLECTIONS,
  handleFirestoreError,
  nowServerTimestamp,
  OperationType,
  stripUndefined,
  toIsoString,
} from '../lib/firestore';
import type { SeoPageConfig } from '../types';
import { sanitizePlainText } from '../utils/rbac';

export const PRODUCTION_SITE_URL =
  ((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_SITE_URL)?.replace(
    /\/+$/,
    ''
  ) || 'https://guliharestates.in';

export function buildCanonicalUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return cleanPath === '/' ? `${PRODUCTION_SITE_URL}/` : `${PRODUCTION_SITE_URL}${cleanPath}`;
}

export function seoDocIdFromPath(path: string): string {
  if (path === '/' || !path.trim()) return 'home';
  return path
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-z0-9]+/g, '__');
}

export async function fetchSeoPages(): Promise<SeoPageConfig[]> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.seoPages));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        path: String(data.path || '/'),
        label: String(data.label || data.path || '/'),
        title: String(data.title || ''),
        description: String(data.description || ''),
        canonicalUrl: String(data.canonicalUrl || buildCanonicalUrl(String(data.path || '/'))),
        ogTitle: String(data.ogTitle || data.title || ''),
        ogDescription: String(data.ogDescription || data.description || ''),
        ogImage: String(data.ogImage || ''),
        noIndex: Boolean(data.noIndex),
        updatedAt: toIsoString(data.updatedAt),
      } satisfies SeoPageConfig;
    });
  } catch (err) {
    console.warn('Unable to load seoPages from Firestore:', err);
    return [];
  }
}

export async function saveSeoPageAdmin(config: SeoPageConfig): Promise<SeoPageConfig> {
  const id = config.id || seoDocIdFromPath(config.path);
  const canonicalUrl = config.canonicalUrl?.trim()
    ? config.canonicalUrl.trim()
    : buildCanonicalUrl(config.path);

  const sanitized: SeoPageConfig = {
    ...config,
    id,
    title: sanitizePlainText(config.title, 160),
    description: sanitizePlainText(config.description, 320),
    ogTitle: sanitizePlainText(config.ogTitle || config.title, 160),
    ogDescription: sanitizePlainText(config.ogDescription || config.description, 320),
    canonicalUrl,
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(
      doc(db, COLLECTIONS.seoPages, id),
      stripUndefined({
        ...sanitized,
        updatedAt: nowServerTimestamp(),
      }),
      { merge: true }
    );
    return sanitized;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${COLLECTIONS.seoPages}/${id}`);
  }
}

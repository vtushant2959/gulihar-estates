import { addDoc, collection, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import {
  COLLECTIONS,
  handleFirestoreError,
  nowServerTimestamp,
  OperationType,
  stripUndefined,
  toIsoString,
} from '../lib/firestore.ts';
import type { MediaAssetRecord, SiteContent, SiteSettings } from '../types/index.ts';

const SITE_CONTENT_DOC_ID = 'main';
const PUBLIC_SETTINGS_DOC_ID = 'public';

export async function fetchSiteContent(): Promise<SiteContent | null> {
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.siteContent, SITE_CONTENT_DOC_ID));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ...(data as SiteContent),
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch (err) {
    console.warn('Unable to load siteContent from Firestore; using baseline copy:', err);
    return null;
  }
}

export async function saveSiteContentAdmin(content: SiteContent): Promise<void> {
  const payload = stripUndefined({
    ...content,
    updatedAt: nowServerTimestamp(),
  });
  try {
    await setDoc(doc(db, COLLECTIONS.siteContent, SITE_CONTENT_DOC_ID), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `${COLLECTIONS.siteContent}/${SITE_CONTENT_DOC_ID}`
    );
  }
}

export async function fetchPublicSettings(): Promise<SiteSettings | null> {
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.settings, PUBLIC_SETTINGS_DOC_ID));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      siteUrl: String(data.siteUrl || 'https://www.guliharestates.in'),
      ga4MeasurementId: data.ga4MeasurementId ? String(data.ga4MeasurementId) : undefined,
      gtmContainerId: data.gtmContainerId ? String(data.gtmContainerId) : undefined,
      gscVerificationToken: data.gscVerificationToken
        ? String(data.gscVerificationToken)
        : undefined,
      bingVerificationToken: data.bingVerificationToken
        ? String(data.bingVerificationToken)
        : undefined,
      appCheckEnabled: Boolean(data.appCheckEnabled),
      maintenanceMode: Boolean(data.maintenanceMode),
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch {
    return null;
  }
}

export async function savePublicSettingsAdmin(settings: SiteSettings): Promise<void> {
  const payload = stripUndefined({
    ...settings,
    updatedAt: nowServerTimestamp(),
  });
  try {
    await setDoc(doc(db, COLLECTIONS.settings, PUBLIC_SETTINGS_DOC_ID), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `${COLLECTIONS.settings}/${PUBLIC_SETTINGS_DOC_ID}`
    );
  }
}

export async function recordMediaAssetAdmin(
  asset: Omit<MediaAssetRecord, 'id' | 'createdAt'>
): Promise<void> {
  try {
    await addDoc(
      collection(db, COLLECTIONS.mediaAssets),
      stripUndefined({
        ...asset,
        createdAt: nowServerTimestamp(),
      })
    );
  } catch (err) {
    console.warn('Unable to record mediaAsset metadata:', err);
  }
}

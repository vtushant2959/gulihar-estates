import { applicationDefault, cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAppCheck } from 'firebase-admin/app-check';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { getFirebaseAdminEnv, type ResolvedFirebaseAdminEnv } from './env.ts';

let initError: string | null = null;

export function isFirebaseAdminConfigured(): boolean {
  return getFirebaseAdminEnv().configured;
}

export function getFirebaseAdminConfigStatus(): ResolvedFirebaseAdminEnv['configStatus'] {
  return getFirebaseAdminEnv().configStatus;
}

export function ensureFirebaseAdminApp(): App | null {
  if (getApps().length > 0) {
    initError = null;
    return getApp();
  }

  const adminEnv = getFirebaseAdminEnv();
  if (adminEnv.configStatus === 'invalid_private_key') {
    initError = 'FIREBASE_PRIVATE_KEY is malformed or incomplete PEM format.';
    return null;
  }

  if (!adminEnv.configured) {
    initError =
      'Firebase Admin service account credentials (FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) are missing.';
    return null;
  }

  try {
    if (adminEnv.hasExplicitServiceAccount) {
      initError = null;
      return initializeApp({
        credential: cert({
          projectId: adminEnv.projectId,
          clientEmail: adminEnv.clientEmail,
          privateKey: adminEnv.privateKey,
        }),
        projectId: adminEnv.projectId,
        storageBucket: adminEnv.storageBucket,
      });
    }

    if (adminEnv.googleApplicationCredentials) {
      initError = null;
      return initializeApp({
        credential: applicationDefault(),
        projectId: adminEnv.projectId,
        storageBucket: adminEnv.storageBucket,
      });
    }

    initError =
      'Firebase Admin service account credentials (FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY) are missing.';
    return null;
  } catch (err) {
    initError = err instanceof Error ? err.message : 'Unable to initialize Firebase Admin SDK.';
    console.error('Firebase Admin init error:', initError);
    return null;
  }
}

export function getAdminInitError(): string | null {
  return initError;
}

export function getAdminDb(): Firestore | null {
  const app = ensureFirebaseAdminApp();
  if (!app) return null;
  return getFirestore(app);
}

export function getAdminAuth() {
  const app = ensureFirebaseAdminApp();
  if (!app) return null;
  return getAuth(app);
}

export function getAdminAppCheck() {
  const app = ensureFirebaseAdminApp();
  if (!app) return null;
  return getAppCheck(app);
}

export function getAdminStorageBucket() {
  const app = ensureFirebaseAdminApp();
  if (!app) return null;
  const bucketName = getFirebaseAdminEnv().storageBucket;
  if (!bucketName) return null;
  try {
    return getStorage(app).bucket(bucketName);
  } catch {
    return null;
  }
}

export { FieldValue };

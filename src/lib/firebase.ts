import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import {
  getAnalytics,
  isSupported as isAnalyticsSupported,
  type Analytics,
} from 'firebase/analytics';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from 'firebase/app-check';
import registeredWebConfig from './firebaseConfig.json';
import { frontendEnv } from './env.ts';

/**
 * Firebase Web Application Configuration
 *
 * Uses the existing registered Firebase project `gulihar-estates`
 * (`https://gulihar-estates.web.app` / `https://www.guliharestates.in`).
 * Environment variables (`VITE_FIREBASE_*`) override values for staging/CI environments.
 * Never store service-account credentials or private secrets in frontend code.
 */
export const firebaseConfig = {
  apiKey: frontendEnv.firebaseOverrides.apiKey || registeredWebConfig.apiKey,
  authDomain: frontendEnv.firebaseOverrides.authDomain || registeredWebConfig.authDomain,
  projectId: frontendEnv.firebaseOverrides.projectId || registeredWebConfig.projectId,
  storageBucket:
    frontendEnv.firebaseOverrides.storageBucket || registeredWebConfig.storageBucket,
  messagingSenderId:
    frontendEnv.firebaseOverrides.messagingSenderId || registeredWebConfig.messagingSenderId,
  appId: frontendEnv.firebaseOverrides.appId || registeredWebConfig.appId,
  measurementId:
    frontendEnv.firebaseOverrides.measurementId || registeredWebConfig.measurementId,
};

export const firebaseApp: FirebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const db: Firestore = getFirestore(firebaseApp);
export const auth: Auth = getAuth(firebaseApp);
export const storage: FirebaseStorage = getStorage(firebaseApp);

/**
 * Firebase App Check (reCAPTCHA Enterprise)
 *
 * Only activates when `VITE_APP_CHECK_SITE_KEY` is explicitly configured and verified.
 * Enforcement remains disabled in Firebase Console until provider testing is complete.
 */
let appCheckInstance: AppCheck | null = null;
if (typeof window !== 'undefined' && frontendEnv.appCheck.enabled && frontendEnv.appCheck.siteKey) {
  try {
    if (frontendEnv.appCheck.debugToken) {
      (
        window as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }
      ).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    appCheckInstance = initializeAppCheck(firebaseApp, {
      provider: new ReCaptchaEnterpriseProvider(frontendEnv.appCheck.siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn('Firebase App Check initialization deferred:', err);
  }
}

export const appCheck = appCheckInstance;

/**
 * Firebase Analytics (lazily resolved only in supported browser contexts)
 */
let analyticsPromise: Promise<Analytics | null> | null = null;

export function getFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined') {
    return Promise.resolve(null);
  }
  if (!analyticsPromise) {
    analyticsPromise = isAnalyticsSupported()
      .then((supported) => (supported ? getAnalytics(firebaseApp) : null))
      .catch(() => null);
  }
  return analyticsPromise;
}

/**
 * Startup connectivity check against Firestore (runs once in browser).
 * Surfaces clear diagnostic guidance if Firestore is unreachable or not initialized.
 */
export interface FirestoreHealthStatus {
  checked: boolean;
  reachable: boolean;
  offline: boolean;
  message?: string;
}

let connectionCheckPromise: Promise<FirestoreHealthStatus> | null = null;

export function testFirestoreConnection(): Promise<FirestoreHealthStatus> {
  if (typeof window === 'undefined') {
    return Promise.resolve({ checked: false, reachable: false, offline: false });
  }
  if (!connectionCheckPromise) {
    connectionCheckPromise = getDocFromServer(doc(db, 'settings', 'public'))
      .then(() => ({ checked: true, reachable: true, offline: false }))
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        const isOffline =
          message.toLowerCase().includes('the client is offline') ||
          message.toLowerCase().includes('unavailable');
        if (isOffline) {
          console.warn(
            'Firestore connectivity check reported offline state. Verify Firestore is enabled for project gulihar-estates.'
          );
        }
        return {
          checked: true,
          reachable: !isOffline,
          offline: isOffline,
          message,
        };
      });
  }
  return connectionCheckPromise;
}

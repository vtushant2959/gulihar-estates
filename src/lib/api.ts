import { getToken as getAppCheckToken } from 'firebase/app-check';
import { appCheck, auth } from './firebase';

const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

/**
 * Resolves a backend Cloud Functions API endpoint.
 * Defaults to same-origin Firebase Hosting rewrites (`/api/...`),
 * with optional `VITE_API_BASE_URL` override for staging or emulator environments.
 */
export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = (env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

/**
 * Builds standard JSON request headers including `X-Firebase-AppCheck`
 * when Firebase App Check is initialized in the browser.
 */
export async function buildPublicApiHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  if (appCheck) {
    try {
      const tokenResult = await getAppCheckToken(appCheck, false);
      if (tokenResult?.token) {
        headers['X-Firebase-AppCheck'] = tokenResult.token;
      }
    } catch (err) {
      console.warn('App Check token could not be attached:', err);
    }
  }

  return headers;
}

/**
 * Builds authenticated JSON request headers with the current admin's
 * Firebase ID token (`Authorization: Bearer <token>`) and optional App Check token.
 */
export async function buildAdminApiHeaders(
  forceRefreshToken = false
): Promise<Record<string, string>> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Your administrator session has expired. Please sign in again.');
  }

  const [baseHeaders, idToken] = await Promise.all([
    buildPublicApiHeaders(),
    currentUser.getIdToken(forceRefreshToken),
  ]);

  return {
    ...baseHeaders,
    Authorization: `Bearer ${idToken}`,
  };
}

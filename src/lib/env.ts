/**
 * Centralized, non-blocking frontend environment configuration.
 *
 * Confirmed public Google Analytics 4, Google Tag Manager, and Google Search Console
 * identifiers are provided as safe defaults and remain overridable via VITE_* env vars.
 * Optional integrations (App Check, Bing verification, custom API base URL) gracefully
 * disable themselves when omitted.
 */

export type EnvRecord = Record<string, string | boolean | undefined>;

export const DEFAULT_GA4_MEASUREMENT_ID = 'G-XHTJSYKCG4';
export const DEFAULT_GTM_CONTAINER_ID = 'GTM-TKBPM9VX';
export const DEFAULT_GSC_VERIFICATION = 'Re4jDugxqK4F9ujC4GgOpRimoT5VvHDa_ljAE6a5oYQ';

function cleanEnvValue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function validatePattern(value: unknown, pattern: RegExp): string | undefined {
  const cleaned = cleanEnvValue(value);
  if (!cleaned) return undefined;
  return pattern.test(cleaned) ? cleaned : undefined;
}

function normalizeUrlBase(value: unknown): string | undefined {
  const cleaned = cleanEnvValue(value);
  if (!cleaned) return undefined;
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    return cleaned.replace(/\/+$/, '');
  } catch {
    return undefined;
  }
}

function resolveWithPublicDefault(
  env: EnvRecord,
  key: string,
  pattern: RegExp,
  fallback: string
): string | undefined {
  if (Object.prototype.hasOwnProperty.call(env, key)) {
    const raw = env[key];
    if (raw === undefined) return fallback;
    return validatePattern(raw, pattern);
  }
  return fallback;
}

export interface FrontendEnvConfig {
  siteUrl: string;
  apiBaseUrl: string;
  firebaseOverrides: {
    apiKey?: string;
    authDomain?: string;
    projectId?: string;
    storageBucket?: string;
    messagingSenderId?: string;
    appId?: string;
    measurementId?: string;
  };
  appCheck: {
    siteKey: string;
    debugToken: boolean;
    enabled: boolean;
  };
  marketing: {
    ga4MeasurementId?: string;
    gtmContainerId?: string;
    gscVerificationToken?: string;
    bingVerificationToken?: string;
  };
  integrations: {
    appCheck: boolean;
    ga4: boolean;
    gtm: boolean;
    gscVerification: boolean;
    bingVerification: boolean;
    customApiBaseUrl: boolean;
  };
}

export function resolveFrontendEnv(rawEnv?: EnvRecord): FrontendEnvConfig {
  const env: EnvRecord =
    rawEnv ?? ((import.meta as { env?: EnvRecord }).env ?? {});

  const siteUrl =
    normalizeUrlBase(env.VITE_SITE_URL) || 'https://www.guliharestates.in';
  const apiBaseUrl = normalizeUrlBase(env.VITE_API_BASE_URL) || '';

  const appCheckSiteKey = cleanEnvValue(env.VITE_APP_CHECK_SITE_KEY) || '';
  const appCheckDebugToken = cleanEnvValue(env.VITE_APP_CHECK_DEBUG_TOKEN) === 'true';

  const ga4MeasurementId = resolveWithPublicDefault(
    env,
    'VITE_GA4_MEASUREMENT_ID',
    /^G-[A-Z0-9]+$/i,
    DEFAULT_GA4_MEASUREMENT_ID
  );
  const gtmContainerId = resolveWithPublicDefault(
    env,
    'VITE_GTM_ID',
    /^GTM-[A-Z0-9]+$/i,
    DEFAULT_GTM_CONTAINER_ID
  );
  const gscVerificationToken = resolveWithPublicDefault(
    env,
    'VITE_GSC_VERIFICATION',
    /^[a-zA-Z0-9_=-]{8,140}$/,
    DEFAULT_GSC_VERIFICATION
  );
  const bingVerificationToken = validatePattern(
    env.VITE_BING_VERIFICATION,
    /^[a-zA-Z0-9_-]{8,140}$/
  );

  return {
    siteUrl,
    apiBaseUrl,
    firebaseOverrides: {
      apiKey: cleanEnvValue(env.VITE_FIREBASE_API_KEY),
      authDomain: cleanEnvValue(env.VITE_FIREBASE_AUTH_DOMAIN),
      projectId: cleanEnvValue(env.VITE_FIREBASE_PROJECT_ID),
      storageBucket: cleanEnvValue(env.VITE_FIREBASE_STORAGE_BUCKET),
      messagingSenderId: cleanEnvValue(env.VITE_FIREBASE_MESSAGING_SENDER_ID),
      appId: cleanEnvValue(env.VITE_FIREBASE_APP_ID),
      measurementId: cleanEnvValue(env.VITE_FIREBASE_MEASUREMENT_ID),
    },
    appCheck: {
      siteKey: appCheckSiteKey,
      debugToken: appCheckDebugToken,
      enabled: Boolean(appCheckSiteKey),
    },
    marketing: {
      ga4MeasurementId,
      gtmContainerId,
      gscVerificationToken,
      bingVerificationToken,
    },
    integrations: {
      appCheck: Boolean(appCheckSiteKey),
      ga4: Boolean(ga4MeasurementId),
      gtm: Boolean(gtmContainerId),
      gscVerification: Boolean(gscVerificationToken),
      bingVerification: Boolean(bingVerificationToken),
      customApiBaseUrl: Boolean(apiBaseUrl),
    },
  };
}

export const frontendEnv = resolveFrontendEnv();

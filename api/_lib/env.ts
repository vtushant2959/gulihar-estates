/**
 * Strictly server-side environment validation for Vercel `/api/*` endpoints.
 * Never import this module from `src/` browser bundles.
 */

export const DEFAULT_FIREBASE_PROJECT_ID = 'gulihar-estates';
export const DEFAULT_FIREBASE_STORAGE_BUCKET = 'gulihar-estates.firebasestorage.app';

export type ServerEnvMap = Record<string, string | undefined>;

function cleanServerString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function stripOuterQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/**
 * Normalizes `FIREBASE_PRIVATE_KEY` whether supplied as:
 * - Single-line escaped `\n` in `.env.local` or Vercel Dashboard
 * - Multiline PEM pasted directly into environment variables
 * - CRLF (`\r\n`) or accidentally wrapped in single/double quotes
 */
export function resolveFirebasePrivateKey(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const unwrapped = stripOuterQuotes(raw);
  if (!unwrapped) return '';
  return unwrapped
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .trim();
}

export function isValidPemPrivateKey(normalizedKey: string): boolean {
  if (!normalizedKey) return false;
  return (
    normalizedKey.includes('-----BEGIN ') &&
    normalizedKey.includes('PRIVATE KEY-----') &&
    normalizedKey.length > 100
  );
}

export interface ResolvedFirebaseAdminEnv {
  projectId: string;
  storageBucket: string;
  clientEmail: string;
  privateKey: string;
  hasValidPrivateKey: boolean;
  hasExplicitServiceAccount: boolean;
  googleApplicationCredentials: string;
  configured: boolean;
  configStatus:
    | 'configured_service_account'
    | 'configured_adc'
    | 'invalid_private_key'
    | 'missing_credentials';
}

export function getFirebaseAdminEnv(env: ServerEnvMap = process.env): ResolvedFirebaseAdminEnv {
  const projectId =
    cleanServerString(env.FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID) ||
    DEFAULT_FIREBASE_PROJECT_ID;
  const storageBucket =
    cleanServerString(env.FIREBASE_STORAGE_BUCKET || env.VITE_FIREBASE_STORAGE_BUCKET) ||
    DEFAULT_FIREBASE_STORAGE_BUCKET;

  const clientEmail = cleanServerString(env.FIREBASE_CLIENT_EMAIL);
  const rawPrivateKey = env.FIREBASE_PRIVATE_KEY;
  const privateKey = resolveFirebasePrivateKey(rawPrivateKey);
  const hasValidPrivateKey = isValidPemPrivateKey(privateKey);
  const hasExplicitServiceAccount = Boolean(clientEmail && hasValidPrivateKey);
  const googleApplicationCredentials = cleanServerString(env.GOOGLE_APPLICATION_CREDENTIALS);

  let configStatus: ResolvedFirebaseAdminEnv['configStatus'] = 'missing_credentials';
  if (hasExplicitServiceAccount) {
    configStatus = 'configured_service_account';
  } else if (clientEmail && rawPrivateKey && !hasValidPrivateKey) {
    configStatus = 'invalid_private_key';
  } else if (googleApplicationCredentials) {
    configStatus = 'configured_adc';
  }

  return {
    projectId,
    storageBucket,
    clientEmail,
    privateKey,
    hasValidPrivateKey,
    hasExplicitServiceAccount,
    googleApplicationCredentials,
    configured: hasExplicitServiceAccount || Boolean(googleApplicationCredentials),
    configStatus,
  };
}

export interface ResolvedSmtpEnv {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
  notificationEmail: string;
  configured: boolean;
  missingKeys: string[];
}

export function getSmtpEnv(env: ServerEnvMap = process.env): ResolvedSmtpEnv {
  const host = cleanServerString(env.SMTP_HOST) || 'smtp.gmail.com';
  const parsedPort = Number(cleanServerString(env.SMTP_PORT) || '465');
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 465;
  const rawSecure = cleanServerString(env.SMTP_SECURE);
  const secure = rawSecure ? rawSecure.toLowerCase() === 'true' : port === 465;
  const user = cleanServerString(env.SMTP_USER);
  const pass = cleanServerString(env.SMTP_PASS);
  const fromName =
    cleanServerString(env.SMTP_FROM_NAME).replace(/[\r\n]+/g, ' ').slice(0, 80) ||
    'Gulihar Estates';
  const fromEmail = cleanServerString(env.SMTP_FROM_EMAIL) || user;
  const notificationEmail = cleanServerString(env.ENQUIRY_NOTIFICATION_EMAIL) || user;

  const missingKeys: string[] = [];
  if (!host) missingKeys.push('SMTP_HOST');
  if (!user) missingKeys.push('SMTP_USER');
  if (!pass) missingKeys.push('SMTP_PASS');
  if (!fromEmail) missingKeys.push('SMTP_FROM_EMAIL');
  if (!notificationEmail) missingKeys.push('ENQUIRY_NOTIFICATION_EMAIL');

  return {
    host,
    port,
    secure,
    user,
    pass,
    fromName,
    fromEmail,
    notificationEmail,
    configured: Boolean(host && user && pass && fromEmail && notificationEmail),
    missingKeys,
  };
}

export function shouldEnforceAppCheck(env: ServerEnvMap = process.env): boolean {
  return cleanServerString(env.ENFORCE_APP_CHECK).toLowerCase() === 'true';
}

export interface ResolvedAiAssistantEnv {
  enabled: boolean;
  provider: string;
  geminiApiKey: string;
  geminiModel: string;
  maxOutputTokens: number;
  dailyRequestLimit: number;
  sessionRequestLimit: number;
  geminiConfigured: boolean;
}

const DEPRECATED_OR_UNSUPPORTED_MODELS = [
  'gemini-1.0',
  'gemini-1.5',
  'gemini-2.0',
  'gemini-pro',
];

function parseBoundedInt(raw: string, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(num)));
}

export function getAiAssistantEnv(env: ServerEnvMap = process.env): ResolvedAiAssistantEnv {
  const rawEnabled = cleanServerString(env.AI_AGENT_ENABLED);
  const enabled = rawEnabled ? rawEnabled.toLowerCase() !== 'false' : true;
  const provider = cleanServerString(env.AI_PROVIDER).toLowerCase() || 'gemini';
  const geminiApiKey = cleanServerString(env.GEMINI_API_KEY);
  const requestedModel = cleanServerString(env.GEMINI_MODEL);
  const isDeprecated =
    requestedModel &&
    DEPRECATED_OR_UNSUPPORTED_MODELS.some((prefix) => requestedModel.toLowerCase().startsWith(prefix));
  const geminiModel =
    requestedModel && !isDeprecated ? requestedModel : 'gemini-4-hydrogen';

  return {
    enabled,
    provider,
    geminiApiKey,
    geminiModel,
    maxOutputTokens: parseBoundedInt(cleanServerString(env.AI_AGENT_MAX_OUTPUT_TOKENS), 650, 150, 2048),
    dailyRequestLimit: parseBoundedInt(cleanServerString(env.AI_AGENT_DAILY_REQUEST_LIMIT), 300, 10, 10000),
    sessionRequestLimit: parseBoundedInt(cleanServerString(env.AI_AGENT_SESSION_REQUEST_LIMIT), 20, 3, 100),
    geminiConfigured: enabled && provider === 'gemini' && geminiApiKey.length >= 12,
  };
}


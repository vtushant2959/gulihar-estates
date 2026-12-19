import { frontendEnv } from './env.ts';
import type { SiteSettings } from '../types/index.ts';

export type AnalyticsEventName =
  | 'page_view'
  | 'view_item'
  | 'search'
  | 'generate_lead'
  | 'enquiry_submit'
  | 'callback_request'
  | 'site_visit_request'
  | 'sell_property_submit'
  | 'whatsapp_click'
  | 'phone_click'
  | 'email_click'
  | 'property_share'
  | 'property_filter'
  | 'hero_cta_clicked'
  | 'form_start'
  | 'form_submit'
  | 'sell_property_started'
  | 'blog_viewed'
  | 'thank_you_viewed'
  | 'cookie_consent_updated'
  | 'ai_assistant_open'
  | 'ai_conversation_started'
  | 'ai_property_search'
  | 'ai_property_recommended'
  | 'ai_property_clicked'
  | 'ai_human_handover'
  | 'ai_assistant_lead';

export type CookieConsentChoice = 'all' | 'essential' | 'unset';

export interface AnalyticsRuntimeStatus {
  ga4MeasurementId: string;
  gtmContainerId: string;
  gscVerificationToken: string;
  bingVerificationToken: string;
  consentChoice: CookieConsentChoice;
  ga4ScriptLoaded: boolean;
  ga4Configured: boolean;
  gtmScriptLoaded: boolean;
  adminIsolated: boolean;
}

const CONSENT_STORAGE_KEY = 'ge_cookie_consent_v1';

type SafeAnalyticsParamValue = string | number | boolean;
export type AnalyticsParams = Record<string, SafeAnalyticsParamValue | undefined>;

const BLOCKED_PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'whatsapp',
  'fullname',
  'full_name',
  'ownername',
  'owner_name',
  'address',
  'completeaddress',
  'message',
  'password',
  'aadhaar',
  'pan',
]);

export function sanitizeAnalyticsParams(
  params: AnalyticsParams = {}
): Record<string, SafeAnalyticsParamValue> {
  const safe: Record<string, SafeAnalyticsParamValue> = {};
  for (const [key, val] of Object.entries(params)) {
    if (val === undefined || val === '') continue;
    if (BLOCKED_PII_KEYS.has(key.toLowerCase())) continue;
    if (typeof val === 'string') {
      safe[key] = val.slice(0, 120);
    } else if (typeof val === 'number' || typeof val === 'boolean') {
      safe[key] = val;
    }
  }
  return safe;
}

export function getCookieConsentChoice(): CookieConsentChoice {
  if (typeof window === 'undefined') return 'unset';
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw === 'all' || raw === 'essential') return raw;
    return 'unset';
  } catch {
    return 'unset';
  }
}

export function setCookieConsentChoice(choice: 'all' | 'essential'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Ignore storage denial
  }

  if (typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: choice === 'all' ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let activeMarketingSettings: SiteSettings | null = null;
let consentDefaultInitialized = false;
let lastTrackedPagePath: string | null = null;
const loadedScriptIds = new Set<string>();
const configuredGa4Ids = new Set<string>();
const firedLeadConversionRefs = new Set<string>();

export function isAdminAnalyticsPath(pathname?: string): boolean {
  const current =
    pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '');
  return current === '/admin' || current.startsWith('/admin/');
}

function injectExternalScript(id: string, src: string): void {
  if (typeof document === 'undefined' || loadedScriptIds.has(id) || document.getElementById(id)) {
    return;
  }
  loadedScriptIds.add(id);
  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

function ensureDataLayerAndGtag(isGranted: boolean): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      // Standard gtag.js pattern pushes the Arguments object into shared window.dataLayer
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
  if (!consentDefaultInitialized) {
    consentDefaultInitialized = true;
    window.gtag('consent', 'default', {
      analytics_storage: isGranted ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }
}

export function resolveEffectiveSiteSettings(
  settings: SiteSettings | null | undefined
): SiteSettings {
  return {
    siteUrl: settings?.siteUrl?.trim() || frontendEnv.siteUrl,
    ga4MeasurementId:
      settings?.ga4MeasurementId?.trim() || frontendEnv.marketing.ga4MeasurementId,
    gtmContainerId:
      settings?.gtmContainerId?.trim() || frontendEnv.marketing.gtmContainerId,
    gscVerificationToken:
      settings?.gscVerificationToken?.trim() || frontendEnv.marketing.gscVerificationToken,
    bingVerificationToken:
      settings?.bingVerificationToken?.trim() || frontendEnv.marketing.bingVerificationToken,
    appCheckEnabled: settings?.appCheckEnabled ?? frontendEnv.appCheck.enabled,
    maintenanceMode: Boolean(settings?.maintenanceMode),
    updatedAt: settings?.updatedAt,
  };
}

export function getAnalyticsRuntimeStatus(
  settings?: SiteSettings | null
): AnalyticsRuntimeStatus {
  const resolved = resolveEffectiveSiteSettings(settings ?? activeMarketingSettings);
  const ga4Id = resolved.ga4MeasurementId?.trim() || '';
  const gtmId = resolved.gtmContainerId?.trim() || '';
  const hasDoc = typeof document !== 'undefined';

  return {
    ga4MeasurementId: ga4Id,
    gtmContainerId: gtmId,
    gscVerificationToken: resolved.gscVerificationToken?.trim() || '',
    bingVerificationToken: resolved.bingVerificationToken?.trim() || '',
    consentChoice: getCookieConsentChoice(),
    ga4ScriptLoaded:
      loadedScriptIds.has('ge-ga4-script') ||
      (hasDoc && Boolean(document.getElementById('ge-ga4-script'))),
    ga4Configured: Boolean(ga4Id && configuredGa4Ids.has(ga4Id)),
    gtmScriptLoaded:
      loadedScriptIds.has('ge-gtm-script') ||
      (hasDoc && Boolean(document.getElementById('ge-gtm-script'))),
    adminIsolated: true,
  };
}

/**
 * Resets internal deduplication guards for automated tests only.
 */
export function __resetAnalyticsGuardsForTest(): void {
  activeMarketingSettings = null;
  consentDefaultInitialized = false;
  lastTrackedPagePath = null;
  loadedScriptIds.clear();
  configuredGa4Ids.clear();
  firedLeadConversionRefs.clear();
}

/**
 * Initializes GA4 (with send_page_view: false), GTM (sharing window.dataLayer),
 * and verification meta tags strictly on public routes (never inside /admin) and
 * only loads tracking scripts after explicit visitor consent ('all').
 *
 * GA4 owns page_view and conversion events directly; GTM must not fire a duplicate GA4 tag.
 */
export function initializeMarketingIntegrations(
  settings?: SiteSettings | null
): void {
  if (typeof window === 'undefined' || isAdminAnalyticsPath()) return;
  const resolved = resolveEffectiveSiteSettings(settings);
  activeMarketingSettings = resolved;

  const consentChoice = getCookieConsentChoice();
  const isGranted = consentChoice === 'all';

  ensureDataLayerAndGtag(isGranted);

  // Verification meta tags (safe, cookie-less; avoid duplicating existing tags)
  if (resolved.gscVerificationToken?.trim()) {
    const token = resolved.gscVerificationToken.trim();
    const metas = document.querySelectorAll<HTMLMetaElement>(
      'meta[name="google-site-verification"]'
    );
    if (metas.length === 0) {
      const meta = document.createElement('meta');
      meta.name = 'google-site-verification';
      meta.content = token;
      document.head.appendChild(meta);
    } else {
      metas[0].content = token;
    }
  }
  if (resolved.bingVerificationToken?.trim()) {
    const token = resolved.bingVerificationToken.trim();
    const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="msvalidate.01"]');
    if (metas.length === 0) {
      const meta = document.createElement('meta');
      meta.name = 'msvalidate.01';
      meta.content = token;
      document.head.appendChild(meta);
    } else {
      metas[0].content = token;
    }
  }

  // Only inject GA4 / GTM scripts after explicit consent acceptance ('all')
  if (!isGranted) return;

  const ga4Id = resolved.ga4MeasurementId?.trim();
  if (ga4Id && /^G-[A-Z0-9]+$/i.test(ga4Id) && !configuredGa4Ids.has(ga4Id)) {
    configuredGa4Ids.add(ga4Id);
    injectExternalScript(
      'ge-ga4-script',
      `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`
    );
    window.gtag?.('js', new Date());
    window.gtag?.('config', ga4Id, {
      send_page_view: false,
      anonymize_ip: true,
    });
  }

  const gtmId = resolved.gtmContainerId?.trim();
  if (gtmId && /^GTM-[A-Z0-9]+$/i.test(gtmId) && !loadedScriptIds.has('ge-gtm-script')) {
    window.dataLayer?.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    injectExternalScript(
      'ge-gtm-script',
      `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`
    );
  }
}

/**
 * Tracks a single React Router SPA page_view without duplicating consecutive hits,
 * strictly excluding /admin routes and requiring explicit analytics consent.
 */
export function trackPageView(
  pathname: string,
  search = '',
  title?: string,
  force = false
): boolean {
  if (typeof window === 'undefined' || isAdminAnalyticsPath(pathname)) return false;
  if (getCookieConsentChoice() !== 'all') return false;

  const pagePath = `${pathname || '/'}${search || ''}`;
  if (!force && lastTrackedPagePath === pagePath) return false;
  lastTrackedPagePath = pagePath;

  const pageTitle = (title ?? (typeof document !== 'undefined' ? document.title : '')).slice(0, 120);
  const pageLocation = `${window.location.origin}${pagePath}`;
  const cleanParams = sanitizeAnalyticsParams({
    page_path: pagePath,
    page_location: pageLocation,
    page_title: pageTitle,
  });

  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      event: 'page_view',
      ...cleanParams,
    });
  }

  if (typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', cleanParams);
  }
  return true;
}

export function trackEvent(eventName: AnalyticsEventName, params: AnalyticsParams = {}): void {
  if (typeof window === 'undefined' || isAdminAnalyticsPath()) return;
  const cleanParams = sanitizeAnalyticsParams(params);
  const consentChoice = getCookieConsentChoice();

  if (consentChoice !== 'all' && eventName !== 'cookie_consent_updated') return;

  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      event: eventName,
      ...cleanParams,
    });
  }

  if (consentChoice === 'all' && typeof window.gtag === 'function') {
    window.gtag('event', eventName, cleanParams);
  }
}

/**
 * Sends a deduplicated GA4 `generate_lead` conversion event once per referenceNumber.
 */
export function trackLeadConversion(options: {
  referenceNumber: string;
  enquiryType: string;
  location: string;
  eventId?: string;
}): boolean {
  if (typeof window === 'undefined' || isAdminAnalyticsPath()) return false;
  if (getCookieConsentChoice() !== 'all') return false;

  const eventId = (options.eventId || options.referenceNumber || '').trim();
  if (!eventId || firedLeadConversionRefs.has(eventId)) return false;
  firedLeadConversionRefs.add(eventId);

  trackEvent('generate_lead', {
    lead_type: options.enquiryType,
    location: options.location,
    reference_id: options.referenceNumber,
    event_id: eventId,
  });
  return true;
}

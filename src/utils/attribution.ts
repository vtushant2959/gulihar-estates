import type { LeadAttribution } from '../types/index.ts';

const FIRST_TOUCH_STORAGE_KEY = 'ge_first_touch_attribution_v1';
const LAST_TOUCH_STORAGE_KEY = 'ge_last_touch_attribution_v1';
const CONFIRMATION_STATE_KEY = 'ge_last_lead_confirmation_v1';

const UTM_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'gclid',
  'gbraid',
  'wbraid',
  'fbclid',
] as const;

export function parseAttributionFromUrl(
  search: string,
  pathname = '/',
  referrer = ''
): Partial<LeadAttribution> {
  const params = new URLSearchParams(search || '');
  const result: Partial<LeadAttribution> = {};
  for (const key of UTM_PARAMS) {
    const val = params.get(key)?.trim();
    if (val) {
      result[key] = val.slice(0, 200);
    }
  }
  if (pathname) {
    result.landingUrl = `${pathname}${search || ''}`.slice(0, 300);
  }
  if (referrer && !referrer.includes('guliharestates.in')) {
    result.referrer = referrer.slice(0, 300);
  }
  return result;
}

export function captureSessionAttribution(): void {
  if (typeof window === 'undefined') return;
  try {
    const parsed = parseAttributionFromUrl(
      window.location.search,
      window.location.pathname,
      document.referrer
    );

    const existingFirstRaw = window.localStorage.getItem(FIRST_TOUCH_STORAGE_KEY);
    if (!existingFirstRaw) {
      window.localStorage.setItem(
        FIRST_TOUCH_STORAGE_KEY,
        JSON.stringify({
          firstTouchSource: parsed.utm_source || (parsed.gclid ? 'google' : parsed.fbclid ? 'meta' : 'direct'),
          firstTouchMedium: parsed.utm_medium || (parsed.gclid ? 'cpc' : parsed.fbclid ? 'paid_social' : 'organic'),
          firstTouchCampaign: parsed.utm_campaign || '',
          landingUrl: parsed.landingUrl || window.location.pathname,
          referrer: parsed.referrer || '',
        })
      );
    }

    const hasCampaignParams = UTM_PARAMS.some((k) => Boolean(parsed[k]));
    const existingLastRaw = window.sessionStorage.getItem(LAST_TOUCH_STORAGE_KEY);
    if (hasCampaignParams || !existingLastRaw) {
      window.sessionStorage.setItem(
        LAST_TOUCH_STORAGE_KEY,
        JSON.stringify({
          ...parsed,
          landingUrl: parsed.landingUrl || window.location.pathname,
        })
      );
    }
  } catch {
    // Storage access may be restricted in hardened browser modes
  }
}

export function getLeadAttribution(): LeadAttribution {
  if (typeof window === 'undefined') return {};
  try {
    const firstRaw = window.localStorage.getItem(FIRST_TOUCH_STORAGE_KEY);
    const lastRaw = window.sessionStorage.getItem(LAST_TOUCH_STORAGE_KEY);
    const first = firstRaw ? (JSON.parse(firstRaw) as Partial<LeadAttribution>) : {};
    const last = lastRaw ? (JSON.parse(lastRaw) as Partial<LeadAttribution>) : {};
    return {
      ...first,
      ...last,
      firstTouchSource: first.firstTouchSource,
      firstTouchMedium: first.firstTouchMedium,
      firstTouchCampaign: first.firstTouchCampaign,
      landingUrl: last.landingUrl || first.landingUrl || window.location.pathname,
      referrer: last.referrer || first.referrer || '',
    };
  } catch {
    return {};
  }
}

export interface ThankYouConfirmationPayload {
  referenceNumber: string;
  enquiryType: string;
  location: string;
  budget?: string;
  leadCollection: 'enquiries' | 'sellPropertyLeads';
  submittedAt: string;
  conversionFired?: boolean;
  emailStatus?: string;
}

export function saveConfirmationSession(payload: ThankYouConfirmationPayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(CONFIRMATION_STATE_KEY, JSON.stringify(payload));
  } catch {
    // Non-fatal
  }
}

export function readConfirmationSession(): ThankYouConfirmationPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(CONFIRMATION_STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ThankYouConfirmationPayload;
  } catch {
    return null;
  }
}

export function markConfirmationConversionFired(referenceNumber: string): boolean {
  if (typeof window === 'undefined' || !referenceNumber) return false;
  try {
    const flagKey = `ge_conv_fired_${referenceNumber}`;
    if (window.sessionStorage.getItem(flagKey) === '1') {
      return false;
    }
    window.sessionStorage.setItem(flagKey, '1');
    return true;
  } catch {
    return true;
  }
}

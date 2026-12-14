import { logEvent } from 'firebase/analytics';
import { getFirebaseAnalytics } from './firebase';

export type AnalyticsEventName =
  | 'property_viewed'
  | 'property_search'
  | 'filter_applied'
  | 'whatsapp_clicked'
  | 'phone_clicked'
  | 'enquiry_submitted'
  | 'sell_property_started'
  | 'sell_property_submitted'
  | 'blog_viewed'
  | 'content_shared';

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
]);

/**
 * Strips any accidental PII keys before dispatching to Firebase Analytics or GTM dataLayer.
 */
export function sanitizeAnalyticsParams(
  params: AnalyticsParams = {}
): Record<string, SafeAnalyticsParamValue> {
  const safe: Record<string, SafeAnalyticsParamValue> = {};
  for (const [key, val] of Object.entries(params)) {
    if (val === undefined || val === '') continue;
    if (BLOCKED_PII_KEYS.has(key.toLowerCase())) continue;
    if (typeof val === 'string') {
      safe[key] = val.slice(0, 100);
    } else if (typeof val === 'number' || typeof val === 'boolean') {
      safe[key] = val;
    }
  }
  return safe;
}

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function trackEvent(eventName: AnalyticsEventName, params: AnalyticsParams = {}): void {
  if (typeof window === 'undefined') return;
  const cleanParams = sanitizeAnalyticsParams(params);

  // Forward to Google Tag Manager dataLayer if present
  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      event: eventName,
      ...cleanParams,
    });
  }

  // Forward to Firebase Analytics asynchronously
  getFirebaseAnalytics()
    .then((analytics) => {
      if (analytics) {
        logEvent(analytics, eventName, cleanParams);
      }
    })
    .catch(() => {
      // Analytics failures are non-blocking
    });
}

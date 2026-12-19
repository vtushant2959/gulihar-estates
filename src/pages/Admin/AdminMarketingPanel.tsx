import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
  SearchCheck,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import {
  DEFAULT_GA4_MEASUREMENT_ID,
  DEFAULT_GSC_VERIFICATION,
  DEFAULT_GTM_CONTAINER_ID,
} from '../../lib/env';
import { getAnalyticsRuntimeStatus } from '../../lib/analytics';
import type { SiteSettings } from '../../types';

const TRACKED_EVENTS = [
  'page_view',
  'view_item',
  'search',
  'property_filter',
  'generate_lead',
  'enquiry_submit',
  'callback_request',
  'site_visit_request',
  'sell_property_submit',
  'whatsapp_click',
  'phone_click',
  'email_click',
  'property_share',
  'ai_assistant_open',
  'ai_assistant_lead',
];

export function AdminMarketingPanel() {
  const { siteSettings, updateSiteSettings } = useEstate();
  const [draft, setDraft] = useState<SiteSettings>(siteSettings);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraft(siteSettings);
  }, [siteSettings]);

  const status = getAnalyticsRuntimeStatus(draft);
  const ga4Configured = Boolean(status.ga4MeasurementId && /^G-[A-Z0-9]+$/i.test(status.ga4MeasurementId));
  const gtmConfigured = Boolean(status.gtmContainerId && /^GTM-[A-Z0-9]+$/i.test(status.gtmContainerId));
  const gscConfigured = Boolean(status.gscVerificationToken);
  const bingConfigured = Boolean(status.bingVerificationToken);

  const validateTagFormats = (): string | null => {
    if (draft.ga4MeasurementId?.trim() && !/^G-[A-Z0-9]+$/i.test(draft.ga4MeasurementId.trim())) {
      return 'GA4 Measurement ID must begin with G- (for example G-XHTJSYKCG4).';
    }
    if (draft.gtmContainerId?.trim() && !/^GTM-[A-Z0-9]+$/i.test(draft.gtmContainerId.trim())) {
      return 'Google Tag Manager ID must begin with GTM- (for example GTM-TKBPM9VX).';
    }
    return null;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const validationError = validateTagFormats();
    if (validationError) {
      setFeedback({ type: 'err', text: validationError });
      return;
    }

    setSaving(true);
    const cleaned: SiteSettings = {
      ...draft,
      siteUrl: draft.siteUrl.trim() || 'https://www.guliharestates.in',
      ga4MeasurementId: draft.ga4MeasurementId?.trim() || '',
      gtmContainerId: draft.gtmContainerId?.trim() || '',
      gscVerificationToken: draft.gscVerificationToken?.trim() || '',
      bingVerificationToken: draft.bingVerificationToken?.trim() || '',
    };

    const res = await updateSiteSettings(cleaned);
    setSaving(false);

    if (!res.ok) {
      setFeedback({
        type: 'err',
        text: res.error || 'Unable to save analytics & verification settings.',
      });
    } else {
      setFeedback({
        type: 'ok',
        text: 'Analytics and search verification settings saved to Firestore.',
      });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <span className="font-mono text-[10px] tracking-[0.26em] uppercase text-[#B79A69]">
          Analytics &amp; Search Console
        </span>
        <h2 className="mt-2 font-serif text-3xl text-[#171917] font-light">
          Analytics &amp; Search Verification
        </h2>
        <p className="mt-1 text-sm text-[#4A4E48]">
          Manage Google Analytics 4, Google Tag Manager, Google Search Console, and Bing Webmaster
          Tools verification tokens cleanly without editing code.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`border px-4 py-3 text-sm flex items-center gap-2.5 ${
            feedback.type === 'ok'
              ? 'border-emerald-700/25 bg-emerald-50 text-emerald-900'
              : 'border-red-700/25 bg-red-50 text-red-900'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Honest 3-Tier Status Overview (no fabricated traffic metrics) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="border border-[#171917]/12 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48]">
              Google Analytics 4
            </span>
            <Activity className="h-4 w-4 text-[#B79A69]" />
          </div>
          <p className="font-mono text-sm font-medium text-[#171917]">
            {status.ga4MeasurementId || 'Not configured'}
          </p>
          <div className="space-y-1 text-[11px] text-[#5A5952]">
            <p>
              Configured:{' '}
              <strong className={ga4Configured ? 'text-emerald-800' : 'text-[#5A5952]'}>
                {ga4Configured ? 'Yes (Public Default)' : 'No'}
              </strong>
            </p>
            <p>
              Initialized Here:{' '}
              <strong>No (Isolated on /admin)</strong>
            </p>
            <p>
              Live Data Verified:{' '}
              <strong className="text-amber-800">Pending External Check</strong>
            </p>
          </div>
        </div>

        <div className="border border-[#171917]/12 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48]">
              Google Tag Manager
            </span>
            <Tag className="h-4 w-4 text-[#B79A69]" />
          </div>
          <p className="font-mono text-sm font-medium text-[#171917]">
            {status.gtmContainerId || 'Not configured'}
          </p>
          <div className="space-y-1 text-[11px] text-[#5A5952]">
            <p>
              Configured:{' '}
              <strong className={gtmConfigured ? 'text-emerald-800' : 'text-[#5A5952]'}>
                {gtmConfigured ? 'Yes (Public Default)' : 'No'}
              </strong>
            </p>
            <p>
              Initialized Here:{' '}
              <strong>No (Isolated on /admin)</strong>
            </p>
            <p>
              Live Data Verified:{' '}
              <strong className="text-amber-800">Pending External Check</strong>
            </p>
          </div>
        </div>

        <div className="border border-[#171917]/12 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48]">
              Google Search Console
            </span>
            <SearchCheck className="h-4 w-4 text-[#B79A69]" />
          </div>
          <p className="font-mono text-xs text-[#171917] break-all">
            {status.gscVerificationToken
              ? `${status.gscVerificationToken.slice(0, 14)}...`
              : 'Not configured'}
          </p>
          <div className="space-y-1 text-[11px] text-[#5A5952]">
            <p>
              Configured:{' '}
              <strong className={gscConfigured ? 'text-emerald-800' : 'text-[#5A5952]'}>
                {gscConfigured ? 'Yes (In root HTML)' : 'No'}
              </strong>
            </p>
            <p>
              Sitemap:{' '}
              <strong className="font-mono">/sitemap.xml</strong>
            </p>
            <p>
              Ownership Verified:{' '}
              <strong className="text-amber-800">Pending Owner Check</strong>
            </p>
          </div>
        </div>

        <div className="border border-[#171917]/12 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48]">
              Bing Webmaster Tools
            </span>
            <SearchCheck className="h-4 w-4 text-[#B79A69]" />
          </div>
          <p className="font-mono text-sm font-medium text-[#171917]">
            {bingConfigured ? 'Token Set' : 'Optional'}
          </p>
          <div className="space-y-1 text-[11px] text-[#5A5952]">
            <p>
              Configured:{' '}
              <strong className={bingConfigured ? 'text-emerald-800' : 'text-[#5A5952]'}>
                {bingConfigured ? 'Yes' : 'Not set'}
              </strong>
            </p>
            <p>
              Meta Tag:{' '}
              <strong className="font-mono">msvalidate.01</strong>
            </p>
            <p>
              Ownership Verified:{' '}
              <strong className="text-amber-800">Pending Owner Check</strong>
            </p>
          </div>
        </div>
      </div>

      <div className="border border-[#B79A69]/35 bg-[#FAF8F3] p-5 flex items-start gap-3 text-xs text-[#46453F]">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#B79A69]" />
        <div className="space-y-1.5">
          <p className="font-medium text-[#171917]">
            Consent-Gated Execution, Single DataLayer &amp; Strict Admin Isolation
          </p>
          <p className="leading-relaxed">
            GA4 (<code className="font-mono">{DEFAULT_GA4_MEASUREMENT_ID}</code>) and GTM (
            <code className="font-mono">{DEFAULT_GTM_CONTAINER_ID}</code>) load strictly on public
            pages only after explicit cookie consent (<code className="font-mono">Accept Analytics</code>
            ) and share one <code className="font-mono">window.dataLayer</code>. GA4 owns{' '}
            <code className="font-mono">page_view</code> and conversion events directly with{' '}
            <code className="font-mono">send_page_view: false</code> on config so GTM must not
            deploy a duplicate GA4 page-view tag. Tracking scripts never initialize inside{' '}
            <code className="font-mono">/admin</code>, and no PII (names, phones, emails, addresses,
            Aadhaar, or PAN) is transmitted.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="border border-[#171917]/12 bg-white p-6 md:p-8 space-y-6"
      >
        <div className="flex items-center gap-2 border-b border-[#171917]/10 pb-4">
          <Tag className="w-4 h-4 text-[#B79A69]" />
          <h3 className="font-serif text-2xl text-[#171917]">Active Analytics &amp; Verification IDs</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="mkt-ga4"
              className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1.5"
            >
              Google Analytics 4 (Measurement ID)
            </label>
            <input
              id="mkt-ga4"
              type="text"
              value={draft.ga4MeasurementId || ''}
              onChange={(e) => setDraft({ ...draft, ga4MeasurementId: e.target.value })}
              placeholder={DEFAULT_GA4_MEASUREMENT_ID}
              className="w-full border border-[#171917]/15 px-3.5 py-2.5 text-sm font-mono text-[#171917]"
            />
            <p className="mt-1 text-[11px] text-[#5A5952]">
              Leave blank to inherit confirmed default: {DEFAULT_GA4_MEASUREMENT_ID}
            </p>
          </div>

          <div>
            <label
              htmlFor="mkt-gtm"
              className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1.5"
            >
              Google Tag Manager Container ID
            </label>
            <input
              id="mkt-gtm"
              type="text"
              value={draft.gtmContainerId || ''}
              onChange={(e) => setDraft({ ...draft, gtmContainerId: e.target.value })}
              placeholder={DEFAULT_GTM_CONTAINER_ID}
              className="w-full border border-[#171917]/15 px-3.5 py-2.5 text-sm font-mono text-[#171917]"
            />
            <p className="mt-1 text-[11px] text-[#5A5952]">
              Leave blank to inherit confirmed default: {DEFAULT_GTM_CONTAINER_ID}
            </p>
          </div>

          <div>
            <label
              htmlFor="mkt-gsc"
              className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1.5"
            >
              Google Search Console Verification Token
            </label>
            <input
              id="mkt-gsc"
              type="text"
              value={draft.gscVerificationToken || ''}
              onChange={(e) => setDraft({ ...draft, gscVerificationToken: e.target.value })}
              placeholder={DEFAULT_GSC_VERIFICATION}
              className="w-full border border-[#171917]/15 px-3.5 py-2.5 text-sm font-mono text-[#171917]"
            />
            <p className="mt-1 text-[11px] text-[#5A5952]">
              Also embedded permanently inside root HTML head across all prerendered routes.
            </p>
          </div>

          <div>
            <label
              htmlFor="mkt-bing"
              className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1.5"
            >
              Bing Webmaster Verification Token (Optional)
            </label>
            <input
              id="mkt-bing"
              type="text"
              value={draft.bingVerificationToken || ''}
              onChange={(e) => setDraft({ ...draft, bingVerificationToken: e.target.value })}
              placeholder="Paste msvalidate.01 content token"
              className="w-full border border-[#171917]/15 px-3.5 py-2.5 text-sm font-mono text-[#171917]"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="mkt-site-url"
              className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#4A4E48] mb-1.5"
            >
              Canonical Website Origin
            </label>
            <input
              id="mkt-site-url"
              type="url"
              value={draft.siteUrl}
              onChange={(e) => setDraft({ ...draft, siteUrl: e.target.value })}
              placeholder="https://www.guliharestates.in"
              className="w-full border border-[#171917]/15 px-3.5 py-2.5 text-sm font-mono text-[#171917]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-11 items-center gap-2 bg-[#171917] text-[#F5F2EA] px-6 py-3 text-xs uppercase tracking-[0.22em] hover:bg-[#343A31] disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving Settings...' : 'Save Analytics Configuration'}
        </button>
      </form>

      {/* Event Instrumentation & Attribution Coverage */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="border border-[#171917]/12 bg-white p-6 space-y-4">
          <h3 className="font-serif text-xl text-[#171917]">Instrumented GA4 &amp; DataLayer Events</h3>
          <p className="text-xs text-[#5A5952] leading-relaxed">
            Events emit only after explicit analytics consent, carry zero PII, and deduplicate{' '}
            <code className="font-mono">page_view</code> and{' '}
            <code className="font-mono">generate_lead</code> per route/lead reference.
          </p>
          <div className="flex flex-wrap gap-2">
            {TRACKED_EVENTS.map((ev) => (
              <span
                key={ev}
                className="border border-[#171917]/12 bg-[#FAF8F3] px-2.5 py-1 font-mono text-[11px] text-[#171917]"
              >
                {ev}
              </span>
            ))}
          </div>
        </div>

        <div className="border border-[#171917]/12 bg-white p-6 space-y-3 text-xs text-[#46453F]">
          <h3 className="font-serif text-xl text-[#171917]">Attribution &amp; External Verification</h3>
          <p className="leading-relaxed">
            <strong>Campaign &amp; Organic Attribution:</strong> UTM parameters (
            <code className="font-mono">utm_source</code>,{' '}
            <code className="font-mono">utm_medium</code>,{' '}
            <code className="font-mono">utm_campaign</code>,{' '}
            <code className="font-mono">utm_term</code>,{' '}
            <code className="font-mono">utm_content</code>), referrer, and landing URL continue to
            persist with every CRM enquiry and seller mandate.
          </p>
          <p className="leading-relaxed">
            <strong>Honest Reporting Note:</strong> This panel verifies configuration inside the
            application only. Live GA4 Realtime traffic, GTM Preview tags, and Google Search
            Console ownership verification must be confirmed directly inside your Google accounts
            after deployment.
          </p>
        </div>
      </div>
    </div>
  );
}

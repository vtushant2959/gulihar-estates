import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, X } from 'lucide-react';
import {
  getCookieConsentChoice,
  initializeMarketingIntegrations,
  setCookieConsentChoice,
  trackEvent,
  trackPageView,
} from '../../lib/analytics';
import { useEstate } from '../../context/EstateContext';

export function CookieConsentBanner() {
  const { pathname } = useLocation();
  const { siteSettings } = useEstate();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (pathname.startsWith('/admin')) {
      setVisible(false);
      return;
    }
    const current = getCookieConsentChoice();
    setVisible(current === 'unset');
  }, [pathname]);

  if (!visible || pathname.startsWith('/admin')) {
    return null;
  }

  const handleChoice = (choice: 'all' | 'essential') => {
    setCookieConsentChoice(choice);
    initializeMarketingIntegrations(siteSettings);
    if (choice === 'all') {
      trackPageView(pathname, window.location.search, document.title, true);
    }
    trackEvent('cookie_consent_updated', { consent_mode: choice });
    setVisible(false);
  };

  return (
    <aside
      aria-label="Cookie and privacy preference"
      data-testid="cookie-consent-banner"
      className="fixed bottom-[136px] left-4 right-4 z-40 max-w-md border border-[#B79A69]/35 bg-[#171917]/97 p-4 text-[#F5F2EA] shadow-xl backdrop-blur-md sm:bottom-4 sm:left-5 sm:right-auto sm:z-30 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B79A69]" aria-hidden="true" />
          <div>
            <p className="text-xs font-medium tracking-wide text-[#F5F2EA]">
              Privacy &amp; Cookie Preferences
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#A7A49B]">
              We use essential storage for site security and optional analytics cookies to understand
              property discovery journeys. Read our{' '}
              <Link to="/cookie-policy" className="text-[#B79A69] underline underline-offset-2">
                Cookie Policy
              </Link>
              .
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Dismiss with essential cookies only"
          onClick={() => handleChoice('essential')}
          className="text-[#A7A49B] transition-colors hover:text-[#F5F2EA]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => handleChoice('all')}
          className="bg-[#B79A69] px-4 py-1.5 text-[11px] font-medium tracking-[0.06em] text-[#171917] transition-opacity hover:opacity-90"
        >
          Accept Analytics
        </button>
        <button
          type="button"
          onClick={() => handleChoice('essential')}
          className="border border-[#F5F2EA]/25 px-4 py-1.5 text-[11px] font-medium text-[#F5F2EA] transition-colors hover:border-[#F5F2EA]"
        >
          Essential Only
        </button>
      </div>
    </aside>
  );
}

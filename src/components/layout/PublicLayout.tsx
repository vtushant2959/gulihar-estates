import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { MessageCircle, Phone } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { initializeMarketingIntegrations, trackEvent } from '../../lib/analytics';
import { buildWhatsAppUrl } from '../../utils/propertyFilters';
import { Header } from '../navigation/Header';
import { Footer } from '../footer/Footer';
import { ScrollProgressBar } from '../animations/Reveal';
import { CookieConsentBanner } from '../common/CookieConsentBanner';
import { GuliharAIWidget } from '../ai/GuliharAIWidget';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { siteContent, siteSettings } = useEstate();

  useEffect(() => {
    initializeMarketingIntegrations(siteSettings);
  }, [siteSettings]);

  const whatsappUrl = buildWhatsAppUrl(
    siteContent.whatsappNumber,
    'Hello Gulihar Estates, I would like to connect regarding a property enquiry.'
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F2EA] text-[#171917]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:border focus:border-[#B79A69] focus:bg-[#171917] focus:px-4 focus:py-2.5 focus:text-xs focus:font-medium focus:tracking-[0.08em] focus:text-[#F5F2EA]"
      >
        Skip to main content
      </a>

      <ScrollProgressBar />
      <Header />

      <motion.main
        id="main-content"
        tabIndex={-1}
        initial={{ opacity: 0.96 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="flex-1 focus:outline-none"
      >
        {children}
      </motion.main>

      <Footer />
      <CookieConsentBanner />
      <GuliharAIWidget />

      {/* Compact Floating Advisory Actions (keeps mobile sticky height <= 15%) */}
      <div className="fixed bottom-5 right-4 sm:right-5 z-40 flex items-center gap-2.5">
        <a
          href={siteContent.phoneHref}
          onClick={() => trackEvent('phone_click', { placement: 'floating_bar' })}
          aria-label={`Call ${siteContent.brandName} at ${siteContent.phoneDisplay}`}
          className="flex h-12 w-12 items-center justify-center border border-[#F5F2EA]/20 bg-[#171917] text-[#F5F2EA] shadow-md transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#343A31] md:hidden"
        >
          <Phone className="h-5 w-5 text-[#B79A69]" aria-hidden="true" />
        </a>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('whatsapp_click', { placement: 'floating_bar' })}
          aria-label="Message Gulihar Estates on WhatsApp"
          className="flex h-12 items-center gap-2 border border-[#171917]/15 bg-[#171917] px-4 text-xs font-medium tracking-wide text-[#F5F2EA] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#343A31]"
        >
          <MessageCircle className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
          <span className="hidden whitespace-nowrap sm:inline">WhatsApp</span>
        </a>
      </div>
    </div>
  );
}

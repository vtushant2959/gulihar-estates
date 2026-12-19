import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { trackEvent } from '../../lib/analytics';
import { buildWhatsAppUrl } from '../../utils/propertyFilters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { SplitHeading } from '../../components/animations/Reveal';
import { EnquiryForm } from '../../components/forms/EnquiryForm';

export function ContactPage() {
  const { siteContent } = useEstate();
  const { hash } = useLocation();
  const formContainerRef = useRef<HTMLDivElement | null>(null);

  usePageSeo({
    title: 'Contact Gulihar Estates | Speak With Our Advisors',
    description:
      'Connect with Sunil Gulihar and Satvik Gulihar at Gulihar Estates via phone (+91 9220123800), WhatsApp, or private enquiry.',
  });

  useEffect(() => {
    if (hash !== '#enquiry-form') return;
    const timer = window.setTimeout(() => {
      const container = formContainerRef.current;
      if (!container) return;
      container.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const firstInput = container.querySelector<HTMLInputElement>('input[type="text"]');
      firstInput?.focus({ preventScroll: true });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [hash]);

  const whatsappUrl = buildWhatsAppUrl(
    siteContent.whatsappNumber,
    'Hello Gulihar Estates, I would like to schedule a property consultation.'
  );

  return (
    <div className="bg-[#F5F2EA] pb-24 pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Contact Us' }]} />

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">CONTACT US</p>
            <SplitHeading
              as="h1"
              immediate
              text="Let's Find Your Next Address."
              className="mt-4 font-serif text-4xl font-normal leading-[1.08] text-[#171917] sm:text-6xl"
            />
            <p className="mt-5 text-base leading-relaxed text-[#5A5952]">
              Reach out directly for residential, commercial, industrial, agricultural land, or
              rental advisory across Faridabad, Noida, Delhi, and Delhi NCR. Every enquiry is
              reviewed personally by our team.
            </p>

            <div className="mt-10 space-y-6 border-t border-[#171917]/12 pt-8">
              <div>
                <p className="text-xs tracking-[0.12em] text-[#7A7870]">PHONE</p>
                <a
                  href={siteContent.phoneHref}
                  onClick={() => trackEvent('phone_click', { placement: 'contact_page' })}
                  className="mt-1.5 inline-flex items-center gap-2.5 font-serif text-2xl text-[#171917] hover:text-[#343A31] tabular-nums"
                >
                  <Phone className="h-5 w-5 text-[#B79A69]" aria-hidden="true" />
                  <span>{siteContent.phoneDisplay}</span>
                </a>
              </div>

              <div>
                <p className="text-xs tracking-[0.12em] text-[#7A7870]">WHATSAPP</p>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('whatsapp_click', { placement: 'contact_page' })}
                  className="mt-1.5 inline-flex items-center gap-2.5 font-serif text-2xl text-[#171917] hover:text-[#343A31]"
                >
                  <MessageCircle className="h-5 w-5 text-[#B79A69]" aria-hidden="true" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>

              <div>
                <p className="text-xs tracking-[0.12em] text-[#7A7870]">MARKETS SERVED</p>
                <p className="mt-1.5 inline-flex items-center gap-2.5 text-base text-[#171917]">
                  <MapPin className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                  <span>{siteContent.primaryMarket}</span>
                </p>
                {siteContent.businessAddress?.trim() && (
                  <p className="mt-2 text-sm text-[#5A5952]">{siteContent.businessAddress}</p>
                )}
              </div>

              <div className="border-t border-[#171917]/12 pt-6">
                <p className="text-xs tracking-[0.12em] text-[#7A7870]">PRINCIPALS</p>
                <p className="mt-1.5 font-serif text-xl text-[#171917]">
                  Sunil Gulihar · Satvik Gulihar
                </p>
              </div>
            </div>
          </div>

          <div
            id="enquiry-form"
            ref={formContainerRef}
            className="scroll-mt-28 border border-[#171917]/12 bg-white p-8 lg:col-span-7 lg:p-12"
          >
            <h2 className="font-serif text-3xl text-[#171917]">Start a Conversation</h2>
            <p className="mt-2 text-sm text-[#5A5952]">
              Complete the enquiry form below and we will respond promptly.
            </p>
            <div className="mt-8">
              <EnquiryForm ctaLabel="Start a Conversation" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

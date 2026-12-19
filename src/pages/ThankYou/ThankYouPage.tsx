import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Home, MessageCircle, Phone, Sparkles } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { trackEvent, trackLeadConversion } from '../../lib/analytics';
import {
  markConfirmationConversionFired,
  readConfirmationSession,
  type ThankYouConfirmationPayload,
} from '../../utils/attribution';
import { buildWhatsAppUrl } from '../../utils/propertyFilters';
import { BrandLogo } from '../../components/common/BrandLogo';

export function ThankYouPage() {
  const location = useLocation();
  const { siteContent } = useEstate();

  const routerState = location.state as ThankYouConfirmationPayload | null;
  const sessionRecord = readConfirmationSession();
  const confirmation = routerState?.referenceNumber ? routerState : sessionRecord;
  const isFreshSubmission = Boolean(routerState?.referenceNumber);

  usePageSeo({
    path: '/thank-you',
    title: 'Thank You for Contacting Gulihar Estates',
    description:
      'Your enquiry has been recorded securely with Gulihar Estates. Our principals will review your brief and connect with you directly.',
    noIndex: true,
  });

  useEffect(() => {
    if (!confirmation?.referenceNumber) return;

    trackEvent('thank_you_viewed', {
      reference_id: confirmation.referenceNumber,
      lead_type: confirmation.enquiryType,
      fresh_submission: isFreshSubmission,
    });

    if (isFreshSubmission && markConfirmationConversionFired(confirmation.referenceNumber)) {
      trackLeadConversion({
        referenceNumber: confirmation.referenceNumber,
        enquiryType: confirmation.enquiryType,
        location: confirmation.location,
        eventId: confirmation.referenceNumber,
      });
    }
  }, [confirmation, isFreshSubmission]);

  const refNumber = confirmation?.referenceNumber || '';
  const enquiryType = confirmation?.enquiryType || 'Property Advisory Enquiry';
  const preferredLocation = confirmation?.location || 'Delhi NCR';
  const waText = refNumber
    ? `Hello Gulihar Estates, I am following up on my reference ${refNumber} regarding ${enquiryType} in ${preferredLocation}.`
    : 'Hello Gulihar Estates, I just submitted an enquiry on your website and would like to speak with an advisor.';

  const whatsappUrl = buildWhatsAppUrl(siteContent.whatsappNumber, waText);

  return (
    <section
      data-testid="thank-you-page"
      className="min-h-[82vh] bg-[#F5F2EA] pb-24 pt-28 lg:pt-36"
    >
      <div className="mx-auto max-w-3xl px-6 lg:px-12">
        <div className="border border-[#171917]/12 bg-white shadow-sm">
          {/* Brand Banner */}
          <div className="flex flex-col items-center justify-between gap-4 border-b border-[#B79A69]/30 bg-[#002042] px-6 py-8 text-center sm:flex-row sm:px-10 sm:text-left">
            <BrandLogo size="md" surface="dark" priority />
            <span className="inline-flex items-center gap-2 border border-[#B79A69]/45 bg-[#B79A69]/15 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.14em] text-[#F5F2EA]">
              <Check className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
              <span>ENQUIRY LOGGED SECURELY</span>
            </span>
          </div>

          <div className="p-7 sm:p-10 lg:p-12">
            <p className="flex items-center gap-2 text-xs font-medium tracking-[0.16em] text-[#B79A69]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>PRIVATE ADVISORY ACKNOWLEDGEMENT</span>
            </p>

            <h1 className="mt-3 font-serif text-3xl font-normal leading-tight text-[#171917] sm:text-5xl">
              Thank You for Contacting Gulihar Estates
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-[#5A5952] sm:text-base">
              {confirmation
                ? 'Your requirement has been saved directly to our advisory desk. Our principal advisors, Sunil Gulihar and Satvik Gulihar, review every brief personally and will connect with you to discuss curated options.'
                : 'Your message has been logged with our advisory team. Sunil Gulihar and Satvik Gulihar review every enquiry personally and will connect with you directly.'}
            </p>

            {confirmation && (
              <dl className="mt-8 grid grid-cols-1 gap-4 border border-[#171917]/12 bg-[#FAF8F3] p-5 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-[#7A7870]">Reference Number</dt>
                  <dd
                    data-testid="thank-you-reference"
                    className="mt-1 font-mono text-sm font-medium text-[#171917] tabular-nums"
                  >
                    {confirmation.referenceNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#7A7870]">Selected Category</dt>
                  <dd className="mt-1 font-medium text-[#171917]">{enquiryType}</dd>
                </div>
                <div>
                  <dt className="text-[#7A7870]">Preferred Location</dt>
                  <dd className="mt-1 font-medium text-[#171917]">{preferredLocation}</dd>
                </div>
                {confirmation.budget && (
                  <div>
                    <dt className="text-[#7A7870]">Indicative Budget / Value</dt>
                    <dd className="mt-1 font-medium text-[#171917]">{confirmation.budget}</dd>
                  </div>
                )}
              </dl>
            )}

            <div className="mt-8 border-t border-[#171917]/10 pt-7">
              <p className="text-xs font-medium tracking-[0.12em] text-[#7A7870]">
                WHAT HAPPENS NEXT
              </p>
              <ol className="mt-4 grid grid-cols-1 gap-4 text-xs leading-relaxed text-[#46453F] sm:grid-cols-3">
                <li className="border-l-2 border-[#B79A69] pl-3">
                  <strong className="block text-[#171917]">01. Advisor Review</strong>
                  Your location, format, and requirement brief are reviewed by our principals.
                </li>
                <li className="border-l-2 border-[#B79A69] pl-3">
                  <strong className="block text-[#171917]">02. Direct Outreach</strong>
                  We connect by phone, WhatsApp, or email with relevant inventory or guidance.
                </li>
                <li className="border-l-2 border-[#B79A69] pl-3">
                  <strong className="block text-[#171917]">03. Private Walkthrough</strong>
                  Private property viewings and structured due-diligence coordination as needed.
                </li>
              </ol>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-3 border-t border-[#171917]/10 pt-7">
              <a
                href={siteContent.phoneHref}
                onClick={() => trackEvent('phone_click', { placement: 'thank_you_page' })}
                className="inline-flex min-h-12 items-center gap-2 bg-[#171917] px-6 py-3 text-xs font-medium tracking-[0.08em] text-[#F5F2EA] transition-colors hover:bg-[#343A31]"
              >
                <Phone className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                <span className="tabular-nums">Call {siteContent.phoneDisplay}</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', { placement: 'thank_you_page' })}
                className="inline-flex min-h-12 items-center gap-2 bg-[#B79A69] px-6 py-3 text-xs font-medium tracking-[0.08em] text-[#171917] transition-opacity hover:opacity-90"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp Advisory</span>
              </a>
              <Link
                to="/properties"
                className="inline-flex min-h-12 items-center gap-2 border border-[#171917]/25 px-5 py-3 text-xs font-medium tracking-[0.08em] text-[#171917] transition-colors hover:border-[#171917]"
              >
                <span>Explore Properties</span>
                <ArrowRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
              </Link>
              <Link
                to="/"
                className="inline-flex min-h-12 items-center gap-2 px-3 py-3 text-xs font-medium text-[#5A5952] underline-offset-4 hover:text-[#171917] hover:underline"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Return Home</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MessageCircle, Phone, ShieldAlert } from 'lucide-react';
import { ARCHITECTURAL_MEDIA } from '../../data/media';
import { useEstate } from '../../context/EstateContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { trackEvent } from '../../lib/analytics';
import { PRODUCTION_SITE_URL } from '../../services/seoService';
import { buildWhatsAppUrl } from '../../utils/propertyFilters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ArchitecturalImage } from '../../components/common/ArchitecturalImage';
import { FaqAccordion } from '../../components/common/FaqAccordion';
import { EnquiryForm } from '../../components/forms/EnquiryForm';
import { buildFaqPageJsonLd, CATEGORY_FAQS } from '../../data/faqData';
import { PropertiesPage } from './PropertiesPage';

const DUE_DILIGENCE_PILLARS = [
  {
    index: '01',
    title: 'Site Context & Approach Road',
    body: 'Evaluating physical access width, neighboring landholding character, perimeter boundaries, and practical connectivity to arterial NCR roads.',
  },
  {
    index: '02',
    title: 'Revenue & Ownership Documentation',
    body: 'Supporting organized review of ownership chains, mutation entries, and physical demarcation alongside your independent legal counsel.',
  },
  {
    index: '03',
    title: 'Clear Land-Use Boundaries',
    body: 'Agricultural land is governed by specific state revenue and land-use regulations. We discuss existing classifications transparently without speculation.',
  },
];

export function AgriculturalLandPage() {
  const { locations, siteContent } = useEstate();
  const activeLocations = useMemo(() => locations.filter((l) => l.enabled), [locations]);

  const agriFaqs = useMemo(() => CATEGORY_FAQS['Agricultural Land'] ?? [], []);
  const whatsappUrl = buildWhatsAppUrl(
    siteContent.whatsappNumber,
    'Hello Gulihar Estates, I would like to discuss agricultural land requirements in Delhi NCR.'
  );

  const structuredData = useMemo(() => {
    const faqSchema = buildFaqPageJsonLd(agriFaqs);
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${PRODUCTION_SITE_URL}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Properties',
            item: `${PRODUCTION_SITE_URL}/properties`,
          },
          { '@type': 'ListItem', position: 3, name: 'Agricultural Land' },
        ],
      },
      ...(faqSchema ? [faqSchema] : []),
    ];
  }, [agriFaqs]);

  usePageSeo({
    title: 'Agricultural Land in Delhi NCR | Gulihar Estates',
    description:
      'Explore dedicated agricultural land opportunities across Faridabad and wider Delhi NCR corridors with transparent consultation from Gulihar Estates.',
    ogImage: ARCHITECTURAL_MEDIA.aerialLand,
    structuredData,
  });

  return (
    <div className="bg-[#F5F2EA]">
      {/* Full-Width Agricultural Land Hero */}
      <section className="relative flex min-h-[54vh] items-end overflow-hidden bg-[#171917] pb-14 pt-32 text-[#F5F2EA]">
        <div className="absolute inset-0">
          <ArchitecturalImage
            src={ARCHITECTURAL_MEDIA.aerialLand}
            alt="Expansive green agricultural landscape across Delhi NCR peripheral corridor"
            priority
            className="h-full w-full"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#171917]/92 via-[#171917]/48 to-[#171917]/30"
        />
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 lg:px-12">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
            DEDICATED LAND ADVISORY · DELHI NCR
          </p>
          <h1 className="mt-3 font-serif text-4xl font-normal text-[#F5F2EA] sm:text-6xl lg:text-7xl">
            Agricultural Land
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#F5F2EA]/85">
            Contiguous acreage and open green-belt landholdings across Faridabad’s peripheral
            corridors and wider NCR belts, advised with grounded discipline and full transparency.
          </p>
        </div>
      </section>

      {/* Breadcrumbs */}
      <div className="mx-auto max-w-[1440px] px-6 pt-10 lg:px-12">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Properties', href: '/properties' },
            { label: 'Agricultural Land' },
          ]}
        />
      </div>

      {/* Enquiry-First Dedicated Agricultural Consultation & Regulatory Notice */}
      <section
        id="agricultural-enquiry"
        aria-label="Agricultural Land Consultation"
        className="border-y border-[#171917]/12 bg-[#171917] py-16 text-[#F5F2EA] lg:py-20"
      >
        <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                AGRICULTURAL LAND CONSULTATION
              </p>
              <h2 className="mt-3 font-serif text-4xl font-normal text-[#F5F2EA]">
                Discuss Acreage, Ownership &amp; Site Inspection.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#A7A49B]">
                Whether seeking agricultural acreage or considering the sale of family-held land
                across Faridabad or wider NCR corridors, connect directly with Sunil Gulihar and
                Satvik Gulihar for a confidential conversation.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={siteContent.phoneHref}
                  onClick={() => trackEvent('phone_click', { placement: 'agricultural_hero_form' })}
                  className="inline-flex min-h-11 items-center gap-2 border border-[#F5F2EA]/25 px-4 py-2 text-xs font-medium text-[#F5F2EA] hover:border-[#B79A69] tabular-nums"
                >
                  <Phone className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                  <span>{siteContent.phoneDisplay}</span>
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent('whatsapp_click', { placement: 'agricultural_hero_form' })
                  }
                  className="inline-flex min-h-11 items-center gap-2 bg-[#B79A69] px-4 py-2 text-xs font-medium text-[#171917] hover:bg-[#c9ae7f]"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>WhatsApp Advisory</span>
                </a>
              </div>

              {/* Explicit Regulatory & Non-Guarantee Notice */}
              <div className="mt-8 border border-[#B79A69]/35 bg-[#1F221F] p-6">
                <div className="flex items-start gap-3">
                  <ShieldAlert
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#B79A69]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-medium tracking-[0.1em] text-[#B79A69]">
                      IMPORTANT LAND-USE &amp; LEGAL NOTICE
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#A7A49B]">
                      Gulihar Estates makes no legal, zoning, land-use, CLU (Change of Land Use), or
                      agricultural conversion guarantees. Buyers and landowners must independently
                      verify title deeds, jamabandi/khatauni revenue records, local master plans,
                      and state statutory regulations through qualified legal counsel prior to any
                      agreement.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border border-[#F5F2EA]/15 bg-[#1D201D] p-8 lg:col-span-7 lg:p-10">
              <EnquiryForm
                mode="agricultural"
                dark
                ctaLabel="Request Agricultural Land Consultation"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Stewardship & Due Diligence Pillars */}
      <section className="mx-auto max-w-[1440px] px-6 pt-16 lg:px-12">
        <div className="grid grid-cols-1 gap-12 border-b border-[#171917]/12 pb-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
              STEWARDSHIP &amp; CLARITY
            </p>
            <h2 className="mt-3 font-serif text-3xl text-[#171917] sm:text-4xl">
              Land Deserves Measured Evaluation, Not Speculation.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#46453F]">
              Agricultural land stands apart from urban residential and commercial formats. Its
              evaluation depends on acreage geometry, paved approach roads, clean ownership
              documentation, and long-horizon personal or agricultural objectives.
            </p>
            <div className="mt-6 flex flex-wrap gap-4 text-xs">
              {activeLocations.map((loc) => (
                <Link
                  key={loc.id}
                  to={`/properties/${loc.slug}`}
                  className="editorial-link inline-flex items-center gap-1 font-medium text-[#171917]"
                >
                  <span>{loc.name}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 lg:col-span-7">
            {DUE_DILIGENCE_PILLARS.map((pillar) => (
              <div key={pillar.index} className="border border-[#171917]/12 bg-white p-6">
                <p className="font-mono text-xs text-[#B79A69] tabular-nums">{pillar.index}</p>
                <h3 className="mt-3 font-serif text-2xl text-[#171917]">{pillar.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#5A5952]">{pillar.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Agricultural Land Listings & Filters */}
      <section aria-label="Agricultural Land Listings">
        <div className="mx-auto max-w-[1440px] px-6 pt-14 lg:px-12">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
            AGRICULTURAL LAND PORTFOLIO
          </p>
          <h2 className="mt-2 font-serif text-3xl text-[#171917] sm:text-4xl">
            Browse Agricultural Land Opportunities
          </h2>
        </div>
        <PropertiesPage
          lockedCategory="Agricultural Land"
          lockedSubCategorySlug="agricultural-land"
          pageTitle="Agricultural Land"
          pageSubtitle="Filter agricultural acreage by location, land area, and price."
          embedded
          skipSeo
        />
      </section>

      {/* Agricultural Land AEO FAQs */}
      {agriFaqs.length > 0 && (
        <section className="border-t border-[#171917]/10 bg-white py-16 lg:py-20">
          <div className="mx-auto max-w-4xl px-6 lg:px-12">
            <FaqAccordion
              items={agriFaqs}
              eyebrow="AGRICULTURAL LAND FAQ"
              heading="Key Questions on Agricultural Land & Documentation"
            />
          </div>
        </section>
      )}
    </div>
  );
}

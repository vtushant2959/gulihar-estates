import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { ARCHITECTURAL_MEDIA } from '../../data/media';
import { usePageSeo } from '../../hooks/usePageSeo';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ParallaxFrame, Reveal, SplitHeading } from '../../components/animations/Reveal';
import { EnquiryForm } from '../../components/forms/EnquiryForm';

const SERVICE_FAQS = [
  {
    q: 'What property categories does Gulihar Estates assist with?',
    a: 'We advise across residential properties (independent builder floors, residential plots, flats), commercial assets (SCO plots, shops, studio apartments), industrial facilities and warehouses, agricultural land, other land parcels, and rentals.',
  },
  {
    q: 'Do you provide property valuation assistance before listing?',
    a: 'Yes. We share grounded neighborhood and comparable context across Faridabad, Noida, Delhi, and adjacent markets to help owners establish realistic positioning before entering negotiations.',
  },
  {
    q: 'Can Gulihar Estates coordinate corporate leasing and industrial warehousing requirements?',
    a: 'Yes. We support occupiers seeking commercial spaces, retail showrooms, and industrial or logistics facilities across regional corridors.',
  },
];

export function ServicesPage() {
  const { siteContent } = useEstate();

  usePageSeo({
    title: 'Real Estate Advisory & Property Services | Gulihar Estates',
    description:
      'Property buying, selling, rentals, leasing, investment advisory, property consultation, and valuation assistance across Faridabad, Noida, Delhi, and Delhi NCR.',
    ogImage: ARCHITECTURAL_MEDIA.commercialTower,
  });

  return (
    <div className="bg-[#F5F2EA] pb-24 pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Services' }]} />

        <div className="grid grid-cols-1 items-end gap-10 border-b border-[#171917]/12 pb-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
              ADVISORY SERVICES
            </p>
            <SplitHeading
              as="h1"
              immediate
              text="Thoughtful Real Estate Counsel Across Every Stage."
              className="mt-4 font-serif text-4xl font-normal leading-[1.08] text-[#171917] sm:text-6xl"
            />
          </div>
          <div className="lg:col-span-5">
            <p className="text-base leading-relaxed text-[#5A5952]">
              Whether acquiring a family residence, positioning an asset for sale, securing a
              commercial lease, or evaluating agricultural or freehold land across Faridabad,
              Noida, and Delhi, our services are built around clarity and personal accountability.
            </p>
          </div>
        </div>

        {/* Complete Services Directory */}
        <div className="mt-14 divide-y divide-[#171917]/12 border-b border-[#171917]/12">
          {siteContent.services.map((srv, idx) => (
            <Reveal
              key={srv.id}
              delay={idx * 0.04}
              className="grid grid-cols-1 items-center gap-6 py-10 lg:grid-cols-12"
            >
              <span className="font-mono text-sm text-[#B79A69] tabular-nums lg:col-span-1">
                {srv.index}.
              </span>
              <h2 className="font-serif text-3xl font-normal text-[#171917] lg:col-span-4">
                {srv.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#5A5952] lg:col-span-5">{srv.summary}</p>
              <div className="lg:col-span-2 lg:text-right">
                <Link
                  to={srv.href}
                  className="editorial-link inline-flex items-center gap-2 text-xs font-medium tracking-[0.08em] text-[#171917]"
                >
                  <span>{srv.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Valuation Assistance Spotlight */}
        <div className="mt-20 grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <ParallaxFrame
              src={ARCHITECTURAL_MEDIA.commercialTower}
              alt="Architectural commercial building representing Gulihar Estates valuation and leasing advisory"
              aspectClassName="aspect-[4/3]"
            />
          </div>
          <div className="lg:col-span-6">
            <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
              07. VALUATION ASSISTANCE
            </p>
            <h2 className="mt-3 font-serif text-3xl text-[#171917] sm:text-4xl">
              Grounded Pricing Perspective Before You Act.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#46453F]">
              Accurate positioning protects both sellers and buyers. We assist clients in
              evaluating plot orientation, sector desirability, road width, construction quality,
              and local market dynamics across Delhi NCR before entering negotiations.
            </p>
            <div className="mt-8 space-y-5 border-t border-[#171917]/12 pt-6">
              {SERVICE_FAQS.map((faq) => (
                <div key={faq.q}>
                  <h3 className="font-serif text-xl text-[#171917]">{faq.q}</h3>
                  <p className="mt-1.5 text-sm text-[#5A5952]">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Consultation Form */}
        <section className="mt-24 border border-[#171917]/12 bg-white p-8 lg:p-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                SCHEDULE CONSULTATION
              </p>
              <h2 className="mt-3 font-serif text-3xl text-[#171917] sm:text-4xl">
                Discuss Your Requirement With Our Principals
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#5A5952]">
                Share your objective (buying, selling, renting, leasing, or advisory), and we will
                respond directly.
              </p>
            </div>
            <div className="lg:col-span-7">
              <EnquiryForm
                defaultEnquiryType="Property Consultation"
                ctaLabel="Request Consultation"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

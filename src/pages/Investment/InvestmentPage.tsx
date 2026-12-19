import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ARCHITECTURAL_MEDIA } from '../../data/media';
import { usePageSeo } from '../../hooks/usePageSeo';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ParallaxFrame, Reveal, SplitHeading } from '../../components/animations/Reveal';
import { EnquiryForm } from '../../components/forms/EnquiryForm';

const INVESTMENT_PILLARS = [
  {
    index: '01',
    title: 'Residential & Freehold Plots',
    summary:
      'Evaluating neighborhood maturity, civic infrastructure, plot orientation, and end-user livability across Faridabad, Noida, Delhi, and emerging corridors.',
    link: '/properties/residential/residential-plots',
    linkLabel: 'Explore Residential Plots',
  },
  {
    index: '02',
    title: 'Commercial SCO, Shops & Studios',
    summary:
      'Analyzing arterial visibility, parking ratios, catchment demographics, and occupier utility across high-street commercial and expressway business hubs.',
    link: '/properties/commercial',
    linkLabel: 'Explore Commercial',
  },
  {
    index: '03',
    title: 'Industrial & Agricultural Land',
    summary:
      'Reviewing zoning context, freight road access, clear-span warehousing utility, and rural landholding considerations with full independent due diligence.',
    link: '/properties/agricultural-land',
    linkLabel: 'Explore Agricultural Land',
  },
];

export function InvestmentPage() {
  usePageSeo({
    title: 'Real Estate Investment Consultation | Gulihar Estates',
    description:
      'Real Estate. Considered Differently. Measured advisory across residential, commercial, industrial, and land opportunities in Faridabad, Noida, Delhi, and Delhi NCR.',
    ogImage: ARCHITECTURAL_MEDIA.aerialLand,
  });

  return (
    <div className="bg-[#F5F2EA]">
      {/* Dark Olive Architectural Header */}
      <section className="bg-[#343A31] pb-20 pt-28 text-[#F5F2EA] lg:pt-36">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
          <Breadcrumbs
            light
            items={[{ label: 'Home', href: '/' }, { label: 'Property Investment' }]}
          />
          <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                INVESTMENT ADVISORY
              </p>
              <SplitHeading
                as="h1"
                immediate
                text="Real Estate. Considered Differently."
                className="mt-4 font-serif text-4xl font-normal leading-[1.08] text-[#F5F2EA] sm:text-6xl lg:text-7xl"
              />
            </div>
            <div className="lg:col-span-5">
              <p className="text-base leading-relaxed text-[#F5F2EA]/85">
                Real estate investment rewards patience, physical site understanding, and clear
                verification. We assist clients in weighing residential, commercial, industrial,
                and land opportunities without guaranteeing appreciation or projecting speculative
                returns.
              </p>
            </div>
          </div>

          <div className="mt-12">
            <ParallaxFrame
              src={ARCHITECTURAL_MEDIA.aerialLand}
              alt="Aerial view of planned green estates and regional connectivity"
              aspectClassName="aspect-[16/9] max-h-[540px]"
              priority
            />
          </div>
        </div>
      </section>

      {/* Investment Enquiry-First Section & Asset Perspectives */}
      <section className="mx-auto max-w-[1440px] px-6 py-20 lg:px-12">
        <div
          id="investment-enquiry"
          className="border border-[#171917]/12 bg-[#171917] p-8 text-[#F5F2EA] lg:p-14"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                INVESTMENT CONSULTATION
              </p>
              <h2 className="mt-3 font-serif text-3xl sm:text-4xl">
                Discuss Your Investment Horizon
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#A7A49B]">
                Outline your preferred asset class, capital allocation range, and timeline to
                arrange a private discussion with Sunil Gulihar and Satvik Gulihar.
              </p>
              <p className="mt-6 border border-[#B79A69]/35 bg-[#1F221F] px-5 py-4 text-xs leading-relaxed text-[#A7A49B]">
                Advisory Disclosure: Real estate markets are subject to regulatory, economic, and
                liquidity risks. Gulihar Estates provides property consultation and local market
                context and does not guarantee returns, rental yields, or future capital
                appreciation. Clients are encouraged to conduct independent legal, financial, and
                tax due diligence.
              </p>
            </div>
            <div className="lg:col-span-7">
              <EnquiryForm
                dark
                defaultEnquiryType="Investment Enquiry"
                ctaLabel="Request Investment Discussion"
              />
            </div>
          </div>
        </div>

        {/* Asset Classes */}
        <div className="mt-20 border-b border-[#171917]/12 pb-8">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
            ASSET PERSPECTIVES
          </p>
          <h2 className="mt-3 font-serif text-4xl text-[#171917]">
            Where Disciplined Capital Focuses
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-3">
          {INVESTMENT_PILLARS.map((item) => (
            <Reveal
              key={item.index}
              className="flex flex-col justify-between border border-[#171917]/12 bg-white p-8 lg:p-10"
            >
              <div>
                <span className="font-mono text-xs text-[#B79A69] tabular-nums">{item.index}.</span>
                <h3 className="mt-4 font-serif text-3xl text-[#171917]">{item.title}</h3>
                <p className="mt-4 text-sm leading-relaxed text-[#5A5952]">{item.summary}</p>
              </div>
              <div className="mt-8 pt-4">
                <Link
                  to={item.link}
                  className="editorial-link inline-flex items-center gap-2 text-xs font-medium tracking-[0.08em] text-[#171917]"
                >
                  <span>{item.linkLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}

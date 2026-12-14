import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { ARCHITECTURAL_MEDIA } from '../../data/media';
import { usePageSeo } from '../../hooks/usePageSeo';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ParallaxFrame, Reveal, SplitHeading } from '../../components/animations/Reveal';

export function AboutPage() {
  const { siteContent } = useEstate();

  usePageSeo({
    title: 'About Gulihar Estates: Built Around Spaces. Guided by People.',
    description:
      'Meet Gulihar Estates, led by Sunil Gulihar and Satvik Gulihar, offering personalized residential, commercial, industrial, agricultural land, and rental advisory across Delhi NCR.',
    ogImage: ARCHITECTURAL_MEDIA.courtyardEstate,
  });

  return (
    <div className="bg-[#F5F2EA]">
      {/* Opening Editorial Hero */}
      <section className="mx-auto max-w-[1440px] px-6 pb-20 pt-28 lg:px-12 lg:pt-36">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'About Us' }]} />
        <div className="grid grid-cols-1 items-end gap-10 border-b border-[#171917]/12 pb-14 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">ABOUT US</p>
            <SplitHeading
              as="h1"
              immediate
              text={siteContent.aboutHeadline}
              className="mt-4 font-serif text-4xl font-normal leading-[1.06] text-[#171917] sm:text-6xl lg:text-7xl"
            />
          </div>
          <div className="lg:col-span-4">
            <p className="text-base leading-relaxed text-[#5A5952]">{siteContent.aboutIntro}</p>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ParallaxFrame
              src={ARCHITECTURAL_MEDIA.heroVilla}
              alt="Contemporary residence architecture representing Gulihar Estates vision"
              aspectClassName="aspect-[16/9]"
              priority
            />
          </div>
          <div className="flex flex-col justify-between bg-[#171917] p-8 text-[#F5F2EA] lg:col-span-4 lg:p-10">
            <div>
              <BrandLogo size="md" surface="dark" className="mb-6" />
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                MARKETS WE SERVE
              </p>
              <h2 className="mt-3 font-serif text-3xl font-normal">
                Faridabad, Noida, Delhi &amp; NCR
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#A7A49B]">
                Serving discerning homebuyers, families, corporate occupiers, industrial operators,
                and land investors across Faridabad, Noida, Delhi, and key Delhi NCR corridors.
              </p>
            </div>
            <div className="mt-8 border-t border-[#F5F2EA]/15 pt-5 text-xs text-[#A7A49B]">
              Residential · Commercial · Industrial · Agricultural Land · Rentals
            </div>
          </div>
        </div>
      </section>

      {/* Philosophy & Approach */}
      <section className="border-y border-[#171917]/10 bg-[#ECE7DC] py-24">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
            <Reveal className="lg:col-span-6">
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                01. BUSINESS PHILOSOPHY
              </p>
              <h2 className="mt-3 font-serif text-3xl text-[#171917] sm:text-4xl">
                Clarity Over Noise. Counsel Over Urgency.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#46453F]">
                {siteContent.aboutPhilosophy}
              </p>
            </Reveal>

            <Reveal delay={0.1} className="lg:col-span-6">
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                02. OUR APPROACH TO REAL ESTATE
              </p>
              <h2 className="mt-3 font-serif text-3xl text-[#171917] sm:text-4xl">
                Direct Partner Involvement Across Every Mandate.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#46453F]">
                {siteContent.aboutApproach}
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Leadership: Sunil Gulihar & Satvik Gulihar */}
      <section className="mx-auto max-w-[1440px] px-6 py-24 lg:px-12 lg:py-32">
        <div className="border-b border-[#171917]/12 pb-8">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">LEADERSHIP</p>
          <h2 className="mt-3 font-serif text-4xl font-normal text-[#171917] sm:text-5xl">
            Guided by Our Principals
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-2">
          {siteContent.team.map((member, idx) => (
            <Reveal
              key={member.id}
              delay={idx * 0.1}
              className="flex flex-col justify-between border border-[#171917]/12 bg-white p-8 lg:p-12"
            >
              <div>
                <p className="font-mono text-xs text-[#B79A69] tabular-nums">
                  {String(idx + 1).padStart(2, '0')} · {member.role}
                </p>
                <h3 className="mt-3 font-serif text-3xl font-medium text-[#171917] sm:text-4xl">
                  {member.name}
                </h3>
                <p className="mt-5 text-base leading-relaxed text-[#46453F]">{member.bio}</p>
              </div>
              <div className="mt-8 border-t border-[#171917]/10 pt-5 text-xs tracking-wide text-[#5A5952]">
                {member.focusAreas.join(' · ')}
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Services Bridge & CTA */}
      <section className="bg-[#171917] py-24 text-[#F5F2EA]">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                BEGIN A CONVERSATION
              </p>
              <h2 className="mt-3 font-serif text-4xl font-normal sm:text-5xl">
                Your Property Journey, Across Delhi NCR.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#A7A49B]">
                Speak directly with Sunil Gulihar or Satvik Gulihar for a thoughtful, unhurried
                discussion tailored to your buying, selling, leasing, or land objectives.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 lg:col-span-5 lg:justify-end">
              <Link
                to="/contact"
                className="inline-flex min-h-12 items-center gap-3 bg-[#B79A69] px-7 py-3 text-xs font-medium tracking-[0.08em] text-[#171917] hover:bg-[#c9ae7f]"
              >
                <span>Speak With Our Team</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/services"
                className="inline-flex min-h-12 items-center gap-2 border border-[#F5F2EA]/35 px-6 py-3 text-xs font-medium tracking-[0.08em] text-[#F5F2EA] hover:border-[#F5F2EA]"
              >
                <span>Explore Services</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

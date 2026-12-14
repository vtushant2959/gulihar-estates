import { ARCHITECTURAL_MEDIA } from '../../data/media';
import { usePageSeo } from '../../hooks/usePageSeo';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ArchitecturalImage } from '../../components/common/ArchitecturalImage';
import { SplitHeading } from '../../components/animations/Reveal';
import { SellPropertyWizard } from './SellPropertyWizard';

const ACCEPTED_PROPERTY_TYPES = [
  {
    group: 'Residential',
    items: ['Independent Builder Floors', 'Flats', 'Residential Plots'],
  },
  {
    group: 'Commercial',
    items: ['SCO', 'Shops', 'Studio Apartments', 'Offices', 'Showrooms', 'Commercial Spaces'],
  },
  {
    group: 'Industrial',
    items: ['Industrial Plots', 'Warehouses', 'Industrial Buildings'],
  },
  {
    group: 'Land',
    items: ['Agricultural Land', 'Other Land & Plots'],
  },
];

const SELLING_PROCESS = [
  {
    index: '01',
    title: 'Submit Your Property Details.',
    body: 'Share your property category, location, size, expected price, and optional photographs through our confidential five-step form.',
  },
  {
    index: '02',
    title: 'Our Team Reviews Your Enquiry.',
    body: 'Sunil Gulihar and Satvik Gulihar review the asset profile, micro-market context, and key specifications internally.',
  },
  {
    index: '03',
    title: 'Discuss Property Requirements.',
    body: 'We connect directly with you to understand ownership status, positioning preferences, site inspection logistics, and timeline.',
  },
  {
    index: '04',
    title: 'Explore Potential Buyer Connections.',
    body: 'Your property is introduced selectively to relevant buyers, corporate occupiers, or investors aligned with the asset type.',
  },
  {
    index: '05',
    title: 'Proceed With Further Discussions.',
    body: 'When mutual interest aligns, we coordinate structured site viewings and transparent discussions toward next steps.',
  },
];

export function SellPropertyPage() {
  usePageSeo({
    title: "Have a Property to Sell? Sell Across Delhi NCR | Gulihar Estates",
    description:
      "Whether you're selling a home, commercial space, industrial property or land, connect with Gulihar Estates to discuss your property across Delhi NCR.",
    ogImage: ARCHITECTURAL_MEDIA.penthouseInterior,
  });

  return (
    <div className="bg-[#F5F2EA]">
      {/* Editorial Hero */}
      <section className="relative flex min-h-[54vh] items-end overflow-hidden bg-[#171917] pb-16 pt-32 text-[#F5F2EA]">
        <div className="absolute inset-0">
          <ArchitecturalImage
            src={ARCHITECTURAL_MEDIA.penthouseInterior}
            alt="Sunlit luxury residence prepared for private owner representation"
            priority
            className="h-full w-full"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#171917]/94 via-[#171917]/60 to-[#171917]/35"
        />
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 lg:px-12">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
            SELL YOUR PROPERTY · DELHI NCR
          </p>
          <SplitHeading
            as="h1"
            immediate
            text="Have a Property to Sell? Let's Find Its Next Owner."
            className="mt-3 max-w-4xl font-serif text-4xl font-normal leading-[1.06] text-[#F5F2EA] sm:text-6xl lg:text-[4.25rem]"
          />
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#F5F2EA]/85">
            Whether you&apos;re selling a home, commercial space, industrial property or land,
            connect with Gulihar Estates to discuss your property and explore potential
            opportunities across Delhi NCR.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-6 pb-24 pt-10 lg:px-12">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Sell Your Property' }]} />

        {/* Main Split: Accepted Types & Selling Process + Multi-Step Wizard */}
        <div className="mt-4 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="space-y-14 lg:col-span-5">
            {/* Property Types Accepted */}
            <section>
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                PROPERTY TYPES ACCEPTED
              </p>
              <h2 className="mt-2 font-serif text-3xl text-[#171917]">
                What You Can List With Us
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {ACCEPTED_PROPERTY_TYPES.map((group) => (
                  <div key={group.group} className="border border-[#171917]/12 bg-white p-5">
                    <h3 className="font-serif text-xl font-medium text-[#171917]">{group.group}</h3>
                    <ul className="mt-3 space-y-1.5 text-xs text-[#5A5952]">
                      {group.items.map((item) => (
                        <li key={item} className="border-b border-[#171917]/8 pb-1 last:border-b-0">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* 5-Step Selling Process */}
            <section className="border-t border-[#171917]/12 pt-10">
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                HOW IT WORKS
              </p>
              <h2 className="mt-2 font-serif text-3xl text-[#171917]">Our Selling Process</h2>
              <div className="mt-6 divide-y divide-[#171917]/12 border-y border-[#171917]/12">
                {SELLING_PROCESS.map((step) => (
                  <div key={step.index} className="py-5">
                    <p className="font-mono text-xs text-[#B79A69] tabular-nums">{step.index}.</p>
                    <h3 className="mt-1.5 font-serif text-2xl text-[#171917]">{step.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5A5952]">{step.body}</p>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-xs leading-relaxed text-[#7A7870]">
                Advisory Transparency: Every property transaction depends on prevailing market
                conditions, buyer demand, and mutually agreed terms. Gulihar Estates does not
                guarantee a sale, a fixed selling period, or a specific selling price.
              </p>
            </section>
          </div>

          {/* 5-Step Multi-Step Submission Form */}
          <div className="lg:col-span-7">
            <div className="border border-[#171917]/12 bg-white p-7 sm:p-10 lg:sticky lg:top-24">
              <p className="text-xs font-medium tracking-[0.14em] text-[#B79A69]">
                CONFIDENTIAL OWNER SUBMISSION
              </p>
              <h2 className="mt-2 font-serif text-3xl text-[#171917]">
                Submit Your Property Details
              </h2>
              <p className="mt-2 text-sm text-[#5A5952]">
                Complete the five steps below. Submitted owner contact information is stored
                privately for our advisory team and is never shown publicly.
              </p>
              <div className="mt-8">
                <SellPropertyWizard />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

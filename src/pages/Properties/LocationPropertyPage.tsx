import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { PRODUCTION_SITE_URL } from '../../services/seoService';
import type { LocationConfig } from '../../types';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ArchitecturalImage } from '../../components/common/ArchitecturalImage';
import { FaqAccordion } from '../../components/common/FaqAccordion';
import { PropertyCard } from '../../components/property/PropertyCard';
import { EnquiryForm } from '../../components/forms/EnquiryForm';
import { buildFaqPageJsonLd, LOCATION_FAQS } from '../../data/faqData';
import { PropertiesPage } from './PropertiesPage';

export function LocationPropertyPage({ location }: { location: LocationConfig }) {
  const { properties, locations, categories } = useEstate();

  const locationProperties = useMemo(
    () => properties.filter((p) => p.published && p.locationSlug === location.slug),
    [properties, location.slug]
  );

  const featuredInLocation = useMemo(() => {
    const feat = locationProperties.filter((p) => p.featured);
    return (feat.length > 0 ? feat : locationProperties).slice(0, 3);
  }, [locationProperties]);

  const relatedLocations = useMemo(
    () => locations.filter((l) => l.enabled && l.slug !== location.slug),
    [locations, location.slug]
  );

  const locationFaqs = useMemo(
    () => LOCATION_FAQS[location.slug] ?? LOCATION_FAQS['other-locations'] ?? [],
    [location.slug]
  );

  const structuredData = useMemo(() => {
    const faqSchema = buildFaqPageJsonLd(locationFaqs);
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
          { '@type': 'ListItem', position: 3, name: location.name },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: location.headline,
        description: location.seoDescription,
      },
      ...(faqSchema ? [faqSchema] : []),
    ];
  }, [location, locationFaqs]);

  usePageSeo({
    title: location.seoTitle,
    description: location.seoDescription,
    ogImage: location.heroImage,
    structuredData,
  });

  return (
    <div className="bg-[#F5F2EA]">
      {/* Location Hero */}
      <section className="relative flex min-h-[54vh] items-end overflow-hidden bg-[#171917] pb-16 pt-32 text-[#F5F2EA]">
        <div className="absolute inset-0">
          <ArchitecturalImage
            src={location.heroImage}
            alt={location.headline}
            priority
            className="h-full w-full"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#171917]/92 via-[#171917]/52 to-[#171917]/30"
        />
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 lg:px-12">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
            {location.eyebrow}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-normal text-[#F5F2EA] sm:text-6xl lg:text-7xl">
            {location.headline}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#F5F2EA]/85">
            {location.intro}
          </p>
        </div>
      </section>

      {/* Breadcrumbs & Editorial Location Overview */}
      <section className="mx-auto max-w-[1440px] px-6 pt-10 lg:px-12">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Properties', href: '/properties' },
            { label: location.name },
          ]}
        />

        <div className="grid grid-cols-1 gap-10 border-b border-[#171917]/12 pb-14 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
              MARKET PERSPECTIVE
            </p>
            <h2 className="mt-3 font-serif text-3xl text-[#171917] sm:text-4xl">
              Exploring Real Estate in {location.name}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#46453F]">{location.overview}</p>
            <p className="mt-4 text-xs leading-relaxed text-[#7A7870]">
              Advisory Note: Connect with our advisory desk for current availability, private
              mandates, and scheduled site visits across {location.name}.
            </p>
          </div>

          <div className="lg:col-span-6">
            <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
              KEY AREA ATTRIBUTES
            </p>
            <ul className="mt-4 divide-y divide-[#171917]/10 border-y border-[#171917]/10">
              {location.highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-4 py-3.5 text-sm text-[#46453F]">
                  <span className="font-mono text-xs text-[#B79A69] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Available Property Categories in This Location */}
      <section className="mx-auto max-w-[1440px] px-6 py-16 lg:px-12">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
              AVAILABLE CATEGORIES
            </p>
            <h2 className="mt-2 font-serif text-3xl text-[#171917] sm:text-4xl">
              Property Categories in {location.name}
            </h2>
          </div>
          <Link
            to={`/properties?location=${location.slug}`}
            className="editorial-link inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.08em] text-[#171917]"
          >
            <span>View Full {location.name} Directory</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const count = locationProperties.filter((p) => p.category === cat.category).length;
            return (
              <Link
                key={cat.id}
                to={`/properties?location=${location.slug}&category=${encodeURIComponent(cat.category)}`}
                className="group flex flex-col justify-between border border-[#171917]/12 bg-white p-7 transition-colors hover:border-[#B79A69]"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#7A7870]">
                    <span className="font-mono text-[#B79A69] tabular-nums">
                      {count} {count === 1 ? 'Listing' : 'Listings'}
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 text-[#B79A69] transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-3 font-serif text-2xl text-[#171917]">{cat.name}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#5A5952]">
                    {cat.subcategories.map((s) => s.name).join(' · ')}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Properties From This Location */}
      {featuredInLocation.length > 0 && (
        <section className="border-y border-[#171917]/10 bg-[#ECE7DC] py-16 lg:py-20">
          <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
            <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
              FEATURED IN {location.name.toUpperCase()}
            </p>
            <h2 className="mt-2 font-serif text-3xl text-[#171917] sm:text-4xl">
              Selected {location.name} Opportunities
            </h2>
            <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
              {featuredInLocation.map((prop, idx) => (
                <PropertyCard key={prop.id} property={prop} index={idx} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Location-Specific Search Filters & Listings */}
      <section aria-label={`Search Properties in ${location.name}`}>
        <div className="mx-auto max-w-[1440px] px-6 pt-16 lg:px-12">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
            FILTER BY CATEGORY &amp; CRITERIA
          </p>
          <h2 className="mt-2 font-serif text-3xl text-[#171917] sm:text-4xl">
            Search Properties in {location.name}
          </h2>
        </div>
        <PropertiesPage
          lockedLocationSlug={location.slug}
          pageTitle={location.headline}
          pageSubtitle={location.intro}
          embedded
          skipSeo
        />
      </section>

      {/* Location AEO FAQ Section */}
      {locationFaqs.length > 0 && (
        <section className="border-t border-[#171917]/10 bg-white py-16 lg:py-20">
          <div className="mx-auto max-w-4xl px-6 lg:px-12">
            <FaqAccordion
              items={locationFaqs}
              eyebrow={`${location.name.toUpperCase()} ADVISORY FAQ`}
              heading={`Frequently Asked Questions About ${location.name} Real Estate`}
            />
          </div>
        </section>
      )}

      {/* Location Enquiry CTA & Related Locations */}
      <section className="border-t border-[#171917]/12 bg-[#171917] py-20 text-[#F5F2EA]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-6 lg:grid-cols-12 lg:px-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
              PRIVATE CONSULTATION
            </p>
            <h2 className="mt-3 font-serif text-4xl font-normal text-[#F5F2EA]">
              Looking for a Specific Property in {location.name}?
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#A7A49B]">
              Share your residential, commercial, industrial, or land requirements for{' '}
              {location.name}. Sunil Gulihar and Satvik Gulihar will review your brief personally.
            </p>

            {relatedLocations.length > 0 && (
              <div className="mt-10 border-t border-[#F5F2EA]/12 pt-8">
                <p className="text-xs font-medium tracking-[0.14em] text-[#B79A69]">
                  EXPLORE RELATED LOCATIONS
                </p>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {relatedLocations.map((rel) => (
                    <Link
                      key={rel.id}
                      to={`/properties/${rel.slug}`}
                      className="flex items-center justify-between border border-[#F5F2EA]/18 px-4 py-3 text-sm text-[#F5F2EA] transition-colors hover:border-[#B79A69] hover:text-[#B79A69]"
                    >
                      <span>{rel.name}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border border-[#F5F2EA]/15 bg-[#1D201D] p-8 lg:col-span-7 lg:p-10">
            <EnquiryForm
              dark
              defaultLocation={location.name}
              ctaLabel={`Enquire for ${location.name}`}
            />
          </div>
        </div>
      </section>
    </div>
  );
}

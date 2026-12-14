import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Expand,
  MapPin,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { trackEvent } from '../../lib/analytics';
import { fetchPropertyBySlug } from '../../services/propertyService';
import { PRODUCTION_SITE_URL } from '../../services/seoService';
import type { Property } from '../../types';
import { buildWhatsAppUrl, formatArea, formatInrPrice } from '../../utils/propertyFilters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ArchitecturalImage } from '../../components/common/ArchitecturalImage';
import { BrandLogo } from '../../components/common/BrandLogo';
import { ShareBar } from '../../components/common/ShareBar';
import { PropertyCard } from '../../components/property/PropertyCard';
import { EnquiryForm } from '../../components/forms/EnquiryForm';
import { getCategoryRoutePath } from '../../data/seedTaxonomy';

export function PropertyDetailsPage({ slugOverride }: { slugOverride?: string } = {}) {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const slug = slugOverride ?? paramSlug;
  const { properties, propertiesLoading, siteContent } = useEstate();

  const cachedProperty = useMemo(
    () => properties.find((p) => p.slug === slug && p.published) ?? null,
    [properties, slug]
  );

  const [fetchedProperty, setFetchedProperty] = useState<Property | null>(null);
  const [lookupDone, setLookupDone] = useState(false);

  const property = cachedProperty ?? fetchedProperty;

  useEffect(() => {
    let active = true;
    if (!slug) {
      setFetchedProperty(null);
      setLookupDone(true);
      return;
    }
    if (cachedProperty) {
      setLookupDone(true);
      return;
    }
    setLookupDone(false);
    void fetchPropertyBySlug(slug, false).then((doc) => {
      if (!active) return;
      setFetchedProperty(doc);
      setLookupDone(true);
    });
    return () => {
      active = false;
    };
  }, [slug, cachedProperty]);

  useEffect(() => {
    if (!property) return;
    trackEvent('property_viewed', {
      property_id: property.id,
      property_slug: property.slug,
      category: property.category,
      location_slug: property.locationSlug,
    });
  }, [property]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeFloorPlan, setActiveFloorPlan] = useState(0);

  const images = useMemo(() => {
    if (!property) return [];
    const list = property.gallery.length > 0 ? property.gallery : [property.coverImage];
    return Array.from(new Set(list)).filter(Boolean);
  }, [property]);

  useEffect(() => {
    setActiveImageIndex(0);
    setActiveFloorPlan(0);
    setLightboxOpen(false);
  }, [slug]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setActiveImageIndex((i) => (i + 1) % images.length);
      if (e.key === 'ArrowLeft')
        setActiveImageIndex((i) => (i - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, images.length]);

  const similarProperties = useMemo(() => {
    if (!property) return [];
    const others = properties.filter((p) => p.published && p.id !== property.id);
    const sameCategory = others.filter((p) => p.category === property.category);
    const remaining = others.filter((p) => p.category !== property.category);
    return [...sameCategory, ...remaining].slice(0, 3);
  }, [properties, property]);

  const structuredData = useMemo(() => {
    if (!property) return undefined;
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
          {
            '@type': 'ListItem',
            position: 3,
            name: property.locationGroup,
            item: `${PRODUCTION_SITE_URL}/properties/${property.locationSlug}`,
          },
          { '@type': 'ListItem', position: 4, name: property.title },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'RealEstateListing',
        name: property.title,
        description: property.description,
        url: `${PRODUCTION_SITE_URL}/properties/${property.slug}`,
        image: property.coverImage,
      },
    ];
  }, [property]);

  const isLoadingProperty = !property && (propertiesLoading || !lookupDone);
  const isMissingProperty = !property && !isLoadingProperty;

  usePageSeo({
    title: property
      ? property.seoTitle || `${property.title}, ${property.location} | Gulihar Estates`
      : isLoadingProperty
        ? 'Loading Property | Gulihar Estates'
        : 'Property Not Found | Gulihar Estates',
    description: property
      ? property.seoDescription || property.description
      : isLoadingProperty
        ? 'Loading property details from Gulihar Estates.'
        : 'The requested property could not be located.',
    ogImage: property?.coverImage,
    noIndex: isMissingProperty,
    structuredData,
  });

  if (isLoadingProperty) {
    return (
      <div className="mx-auto flex max-w-[1440px] flex-col items-center px-6 pb-28 pt-36 text-center lg:px-12">
        <BrandLogo size="md" surface="light" priority />
        <p className="mt-5 font-serif text-3xl text-[#171917]">Loading property specification...</p>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="mx-auto max-w-[1440px] px-6 pb-28 pt-36 text-center lg:px-12">
        <h1 className="font-serif text-4xl text-[#171917]">Property Reference Not Found</h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-[#5A5952]">
          This listing may have been archived, sold, or updated. Explore our current portfolio or
          connect with an advisor directly.
        </p>
        <Link
          to="/properties"
          className="mt-8 inline-flex min-h-11 items-center gap-2 bg-[#171917] px-6 py-3 text-xs font-medium tracking-[0.08em] text-[#F5F2EA]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Portfolio</span>
        </Link>
      </div>
    );
  }

  const waUrl = buildWhatsAppUrl(
    siteContent.whatsappNumber,
    `Hello Gulihar Estates, I am enquiring regarding ${property.title} (${property.referenceId}) in ${property.location}. Could you share relevant available options?`
  );

  const specRows = [
    { label: 'Reference ID', value: property.referenceId },
    { label: 'Location Market', value: property.locationGroup },
    { label: 'Category', value: `${property.category} · ${property.subType}` },
    { label: 'Transaction', value: property.transactionType },
    { label: 'Property Status', value: property.propertyStatus },
    {
      label: property.specifications.landAreaDisplay ? 'Land Area' : 'Built-Up / Total Area',
      value:
        property.specifications.landAreaDisplay ||
        formatArea(property.specifications.builtUpAreaSqFt),
    },
    property.specifications.plotAreaSqYd
      ? { label: 'Plot Area', value: `${property.specifications.plotAreaSqYd} sq. yd.` }
      : null,
    property.bedrooms ? { label: 'Bedrooms', value: `${property.bedrooms}` } : null,
    property.bathrooms ? { label: 'Bathrooms', value: `${property.bathrooms}` } : null,
    { label: 'Furnishing', value: property.furnishing },
    property.specifications.facing
      ? { label: 'Orientation', value: property.specifications.facing }
      : null,
    property.specifications.floors
      ? { label: 'Levels', value: property.specifications.floors }
      : null,
    property.specifications.parking
      ? { label: 'Parking', value: property.specifications.parking }
      : null,
    property.specifications.roadWidth
      ? { label: 'Approach Road', value: property.specifications.roadWidth }
      : null,
    property.specifications.zoning
      ? { label: 'Classification', value: property.specifications.zoning }
      : null,
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <div className="bg-[#F5F2EA] pb-24 pt-28 lg:pt-32">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Properties', href: '/properties' },
            { label: property.locationGroup, href: `/properties/${property.locationSlug}` },
            { label: property.category, href: getCategoryRoutePath(property.category) },
            { label: property.title },
          ]}
        />

        {/* Editorial Title Header */}
        <div className="grid grid-cols-1 items-end gap-6 border-b border-[#171917]/12 pb-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2 text-xs tracking-wide text-[#5A5952]">
              <span className="font-mono text-[#B79A69] tabular-nums">{property.referenceId}</span>
              <span aria-hidden="true">·</span>
              <span>{property.category}</span>
              <span aria-hidden="true">·</span>
              <span>{property.transactionType}</span>
              <span aria-hidden="true">·</span>
              <span>{property.subType}</span>
            </div>
            <h1 className="mt-3 font-serif text-4xl font-normal leading-[1.08] text-[#171917] sm:text-5xl lg:text-6xl">
              {property.title}
            </h1>
            <p className="mt-3 flex items-center gap-2 text-sm text-[#5A5952]">
              <MapPin className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
              <span>{property.location}</span>
            </p>
            <div className="mt-5">
              <ShareBar
                path={`/properties/${property.slug}`}
                title={`${property.title}, ${property.location}`}
                label="Share Listing"
              />
            </div>
          </div>

          <div className="lg:col-span-4 lg:text-right">
            <p className="font-serif text-3xl font-medium text-[#171917] tabular-nums sm:text-4xl">
              {formatInrPrice(property.priceInr, property.priceUnit)}
            </p>
            <p className="mt-1 text-xs text-[#7A7870]">
              {property.priceDisplayNote || 'Illustrative portfolio specification (enquire for current market options)'}
            </p>
          </div>
        </div>

        {/* Large Image Gallery + Thumbnails */}
        <section aria-label="Property Gallery" className="mt-10">
          <div className="relative overflow-hidden bg-[#171917]">
            <ArchitecturalImage
              src={images[activeImageIndex]}
              alt={`${property.title}, Photograph ${activeImageIndex + 1}`}
              priority
              aspectClassName="aspect-[16/9] max-h-[680px] w-full"
            />
            <div className="absolute bottom-5 right-5 flex items-center gap-2">
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous property photograph"
                    onClick={() =>
                      setActiveImageIndex((i) => (i - 1 + images.length) % images.length)
                    }
                    className="flex h-11 w-11 items-center justify-center bg-[#171917]/85 text-[#F5F2EA] hover:bg-[#171917]"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next property photograph"
                    onClick={() => setActiveImageIndex((i) => (i + 1) % images.length)}
                    className="flex h-11 w-11 items-center justify-center bg-[#171917]/85 text-[#F5F2EA] hover:bg-[#171917]"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
              <button
                type="button"
                aria-label="Open full-screen image lightbox"
                onClick={() => setLightboxOpen(true)}
                className="inline-flex h-11 items-center gap-2 bg-[#171917]/85 px-4 text-xs font-medium text-[#F5F2EA] hover:bg-[#171917]"
              >
                <Expand className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                <span>Full View</span>
              </button>
            </div>
          </div>

          {images.length > 1 && (
            <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  aria-label={`Select photograph ${idx + 1}`}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`overflow-hidden border-2 transition-opacity ${
                    activeImageIndex === idx
                      ? 'border-[#B79A69] opacity-100'
                      : 'border-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <ArchitecturalImage
                    src={img}
                    alt={`${property.title} thumbnail ${idx + 1}`}
                    aspectClassName="aspect-[4/3]"
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Main Content + Advisory Sidebar */}
        <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="space-y-14 lg:col-span-8">
            {/* Overview & Architectural Notes */}
            <section>
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">OVERVIEW</p>
              <h2 className="mt-2 font-serif text-3xl text-[#171917]">{property.subtitle}</h2>
              <p className="mt-5 text-base leading-relaxed text-[#46453F]">
                {property.description}
              </p>
              {property.architecturalNotes && (
                <p className="mt-4 border-t border-[#171917]/12 pt-4 font-serif text-xl italic text-[#343A31]">
                  {property.architecturalNotes}
                </p>
              )}
              {property.isSampleInventory && (
                <p className="mt-6 border border-[#171917]/15 bg-[#ECE7DC] px-5 py-4 text-xs leading-relaxed text-[#5A5952]">
                  Portfolio Transparency Note: Specifications and indicative figures shown above
                  represent an illustrative property archetype in {property.location}. Please speak
                  directly with our advisory team for verified current market inventory and live
                  pricing.
                </p>
              )}
            </section>

            {/* Key Highlights */}
            {property.highlights.length > 0 && (
              <section className="border-t border-[#171917]/12 pt-10">
                <h2 className="font-serif text-3xl text-[#171917]">Key Architectural Features</h2>
                <ul className="mt-6 space-y-3.5 text-sm leading-relaxed text-[#46453F]">
                  {property.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-4">
                      <span className="font-mono text-xs text-[#B79A69] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Specifications Definition Grid */}
            <section className="border-t border-[#171917]/12 pt-10">
              <h2 className="font-serif text-3xl text-[#171917]">Specifications</h2>
              <dl className="mt-6 grid grid-cols-1 divide-y divide-[#171917]/10 border-y border-[#171917]/10 sm:grid-cols-2 sm:divide-y-0">
                {specRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-baseline justify-between gap-4 border-b border-[#171917]/10 py-3.5 sm:pr-8"
                  >
                    <dt className="text-xs text-[#5A5952]">{row.label}</dt>
                    <dd className="text-right text-sm font-medium text-[#171917] tabular-nums">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Amenities */}
            {property.amenities.length > 0 && (
              <section className="border-t border-[#171917]/12 pt-10">
                <h2 className="font-serif text-3xl text-[#171917]">Amenities &amp; Provisions</h2>
                <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-3 text-sm text-[#46453F] sm:grid-cols-3">
                  {property.amenities.map((amenity) => (
                    <div key={amenity} className="border-b border-[#171917]/10 pb-2.5">
                      {amenity}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Floor Plan Section (where available) */}
            {property.floorPlans && property.floorPlans.length > 0 && (
              <section className="border-t border-[#171917]/12 pt-10">
                <h2 className="font-serif text-3xl text-[#171917]">Spatial Level Breakdown</h2>
                <div className="mt-5 flex flex-wrap gap-2">
                  {property.floorPlans.map((plan, idx) => (
                    <button
                      key={plan.label}
                      type="button"
                      onClick={() => setActiveFloorPlan(idx)}
                      className={`px-4 py-2 text-xs font-medium transition-colors ${
                        activeFloorPlan === idx
                          ? 'bg-[#171917] text-[#F5F2EA]'
                          : 'border border-[#171917]/20 bg-white text-[#171917] hover:bg-[#171917]/5'
                      }`}
                    >
                      {plan.label}
                    </button>
                  ))}
                </div>

                {property.floorPlans[activeFloorPlan] && (
                  <div className="mt-6 border border-[#171917]/12 bg-white p-6 lg:p-8">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-serif text-2xl text-[#171917]">
                        {property.floorPlans[activeFloorPlan].label}
                      </h3>
                      <span className="font-mono text-xs text-[#B79A69] tabular-nums">
                        Approx. {formatArea(property.floorPlans[activeFloorPlan].areaSqFt)}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#5A5952]">
                      {property.floorPlans[activeFloorPlan].summary}
                    </p>
                    {/* Architectural Blueprint Wireframe Diagram */}
                    <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#171917]/10 pt-5 sm:grid-cols-3">
                      {property.floorPlans[activeFloorPlan].rooms.map((room, rIdx) => (
                        <div
                          key={room}
                          className="border border-dashed border-[#171917]/20 bg-[#F5F2EA] p-4"
                        >
                          <p className="font-mono text-[11px] text-[#7A7870] tabular-nums">
                            ZONE {String(rIdx + 1).padStart(2, '0')}
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#171917]">{room}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Location & Neighborhood Context */}
            <section className="border-t border-[#171917]/12 pt-10">
              <h2 className="font-serif text-3xl text-[#171917]">
                Location Context: {property.sector}, {property.city}
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-8 border border-[#171917]/12 bg-white p-6 md:grid-cols-12">
                <div className="md:col-span-6">
                  {/* Architectural Sector Schematic Diagram */}
                  <div className="relative flex h-60 flex-col justify-between overflow-hidden bg-[#1C201C] p-6 text-[#F5F2EA]">
                    <svg
                      viewBox="0 0 400 220"
                      className="absolute inset-0 h-full w-full opacity-25"
                      fill="none"
                      stroke="#B79A69"
                      strokeWidth="0.75"
                      aria-hidden="true"
                    >
                      <path d="M0 55 H400 M0 110 H400 M0 165 H400" />
                      <path d="M80 0 V220 M160 0 V220 M240 0 V220 M320 0 V220" />
                      <path d="M40 220 L280 0" strokeWidth="1.5" />
                      <circle cx="200" cy="110" r="38" />
                      <circle cx="200" cy="110" r="8" fill="#B79A69" />
                    </svg>
                    <p className="relative z-10 font-mono text-[11px] tracking-[0.12em] text-[#B79A69]">
                      {property.locationGroup.toUpperCase()} SECTOR ORIENTATION
                    </p>
                    <div className="relative z-10">
                      <p className="font-serif text-2xl">{property.location}</p>
                      <p className="mt-1 text-xs text-[#A7A49B]">
                        {property.city} · National Capital Region (NCR)
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col justify-center md:col-span-6">
                  <p className="text-xs font-medium tracking-[0.12em] text-[#B79A69]">
                    CONNECTIVITY &amp; SURROUNDINGS
                  </p>
                  <ul className="mt-4 space-y-3 text-sm text-[#46453F]">
                    {property.nearbyLandmarks.map((landmark) => (
                      <li key={landmark} className="border-b border-[#171917]/10 pb-2.5">
                        {landmark}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              {property.category === 'Agricultural Land' && (
                <div className="mt-6 border border-[#171917]/15 bg-[#ECE7DC] p-5 text-xs leading-relaxed text-[#46453F]">
                  <strong className="font-medium text-[#171917]">
                    Agricultural Land Advisory Notice:
                  </strong>{' '}
                  Land-use classification, revenue records, zoning norms, and any potential
                  conversion or development eligibility depend entirely on state laws and statutory
                  approvals. Gulihar Estates makes no legal, zoning, or conversion guarantees and
                  advises independent verification with qualified legal and revenue specialists.
                </div>
              )}
            </section>
          </div>

          {/* Right Advisory Sidebar */}
          <aside className="lg:col-span-4">
            <div className="space-y-6 lg:sticky lg:top-24">
              <div className="border border-[#171917]/15 bg-[#171917] p-7 text-[#F5F2EA]">
                <p className="text-xs font-medium tracking-[0.14em] text-[#B79A69]">
                  DIRECT ADVISORY
                </p>
                <h2 className="mt-2 font-serif text-2xl">Speak With Gulihar Estates</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#A7A49B]">
                  Connect directly with Sunil Gulihar or Satvik Gulihar regarding this specification
                  or similar live opportunities in {property.locationGroup}.
                </p>

                <div className="mt-6 space-y-3">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackEvent('whatsapp_clicked', {
                        placement: 'property_details',
                        property_id: property.id,
                      })
                    }
                    className="flex min-h-12 w-full items-center justify-center gap-2 bg-[#B79A69] px-5 py-3 text-xs font-medium tracking-[0.08em] text-[#171917] transition-opacity hover:opacity-90"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Enquire via WhatsApp</span>
                  </a>
                  <a
                    href={siteContent.phoneHref}
                    onClick={() =>
                      trackEvent('phone_clicked', {
                        placement: 'property_details',
                        property_id: property.id,
                      })
                    }
                    className="flex min-h-12 w-full items-center justify-center gap-2 border border-[#F5F2EA]/35 px-5 py-3 text-xs font-medium tracking-[0.08em] text-[#F5F2EA] transition-colors hover:border-[#F5F2EA]"
                  >
                    <Phone className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                    <span className="tabular-nums">Call {siteContent.phoneDisplay}</span>
                  </a>
                </div>
              </div>

              <div className="border border-[#171917]/12 bg-white p-7">
                <h3 className="font-serif text-2xl text-[#171917]">Request Information</h3>
                <p className="mt-1 text-xs text-[#5A5952]">
                  Reference: <span className="font-mono text-[#171917]">{property.referenceId}</span>
                </p>
                <div className="mt-6">
                  <EnquiryForm
                    mode={property.category === 'Agricultural Land' ? 'agricultural' : 'property'}
                    defaultEnquiryType={
                      property.category === 'Agricultural Land'
                        ? 'Agricultural Land Enquiry'
                        : property.transactionType === 'Rent'
                          ? 'Rent a Property'
                          : property.category === 'Commercial'
                            ? 'Commercial Property Enquiry'
                            : 'Buy a Property'
                    }
                    interestedProperty={property.title}
                    propertyId={property.id}
                    propertyRefId={property.referenceId}
                    defaultLocation={property.location}
                    ctaLabel="Send Property Enquiry"
                  />
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Similar Properties */}
        {similarProperties.length > 0 && (
          <section className="mt-24 border-t border-[#171917]/12 pt-16">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                  FURTHER EXPLORATION
                </p>
                <h2 className="mt-2 font-serif text-3xl text-[#171917] sm:text-4xl">
                  Similar Properties
                </h2>
              </div>
              <Link
                to="/properties"
                className="editorial-link text-xs font-medium tracking-[0.08em] text-[#171917]"
              >
                Explore All
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
              {similarProperties.map((item) => (
                <PropertyCard key={item.id} property={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Interactive Lightbox Dialog */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Property image lightbox"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#171917]/96 p-6 text-[#F5F2EA]"
        >
          <div className="flex items-center justify-between">
            <p className="font-mono text-xs text-[#A7A49B] tabular-nums">
              {activeImageIndex + 1} / {images.length} · {property.title}
            </p>
            <button
              type="button"
              aria-label="Close lightbox"
              onClick={() => setLightboxOpen(false)}
              className="flex h-11 w-11 items-center justify-center border border-[#F5F2EA]/25 text-[#F5F2EA] hover:border-[#B79A69]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative mx-auto flex max-h-[76vh] w-full max-w-6xl flex-1 items-center justify-center py-4">
            <img
              src={images[activeImageIndex]}
              alt={`${property.title} enlarged photograph ${activeImageIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain"
            />
          </div>

          {images.length > 1 && (
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                aria-label="Previous image in lightbox"
                onClick={() =>
                  setActiveImageIndex((i) => (i - 1 + images.length) % images.length)
                }
                className="inline-flex min-h-11 items-center gap-2 border border-[#F5F2EA]/25 px-5 py-2 text-xs hover:border-[#B79A69]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                aria-label="Next image in lightbox"
                onClick={() => setActiveImageIndex((i) => (i + 1) % images.length)}
                className="inline-flex min-h-11 items-center gap-2 border border-[#F5F2EA]/25 px-5 py-2 text-xs hover:border-[#B79A69]"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

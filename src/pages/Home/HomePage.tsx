import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, ArrowUpRight, RotateCcw, Search } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { ARCHITECTURAL_MEDIA } from '../../data/media';
import { usePageSeo } from '../../hooks/usePageSeo';
import { trackEvent } from '../../lib/analytics';
import type { HomeSectionId, PropertyCategory, TransactionType } from '../../types';
import { ParallaxFrame, Reveal, SplitHeading } from '../../components/animations/Reveal';
import { ArchitecturalImage } from '../../components/common/ArchitecturalImage';
import { BRAND_ASSETS, BrandLogo } from '../../components/common/BrandLogo';
import { PropertyCard } from '../../components/property/PropertyCard';
import { EnquiryForm } from '../../components/forms/EnquiryForm';

gsap.registerPlugin(ScrollTrigger);

const LazyPavilion3D = lazy(() =>
  import('../../components/three/ArchitecturalPavilion3D').then((m) => ({
    default: m.ArchitecturalPavilion3D,
  }))
);

const PHILOSOPHY_PILLARS = [
  {
    index: '01',
    title: 'Personalized Property Guidance',
    detail:
      'Every requirement begins with direct conversation with our principals, shaping a focused shortlist rather than overwhelming you with mismatched listings.',
  },
  {
    index: '02',
    title: 'Multi-Market Regional Reach',
    detail:
      'Access spans independent builder floors, residential plots, flats, SCO spaces, retail shops, studio apartments, industrial facilities, agricultural land, and rentals across Faridabad, Noida, Delhi, and adjoining markets.',
  },
  {
    index: '03',
    title: 'Residential & Commercial Expertise',
    detail:
      'We bridge private family living considerations with practical commercial, operational, and leasing fundamentals under one advisory roof.',
  },
  {
    index: '04',
    title: 'Investment-Oriented Consultation',
    detail:
      'Measured discussions focused on site fundamentals, neighborhood livability, connectivity, and realistic holding horizons without speculative promises.',
  },
  {
    index: '05',
    title: 'Client-Focused Assistance',
    detail:
      'From initial property discovery and site walkthroughs to valuation perspective and coordination, every stage is handled with discretion and clarity.',
  },
];

const RESIDENTIAL_SUBCATEGORY_IMAGES: Record<string, string> = {
  'independent-builder-floors': ARCHITECTURAL_MEDIA.courtyardEstate,
  'residential-plots': ARCHITECTURAL_MEDIA.aerialLand,
  flats: ARCHITECTURAL_MEDIA.penthouseInterior,
};

const COMMERCIAL_SUBCATEGORY_IMAGES: Record<string, string> = {
  sco: ARCHITECTURAL_MEDIA.commercialTower,
  shops: ARCHITECTURAL_MEDIA.heroVilla,
  'studio-apartments': ARCHITECTURAL_MEDIA.penthouseInterior,
};

export function HomePage() {
  const navigate = useNavigate();
  const {
    properties,
    propertiesLoading,
    locationCounts,
    articles,
    articlesLoading,
    siteContent,
    locations,
    categories,
  } = useEstate();
  const heroRef = useRef<HTMLElement>(null);

  usePageSeo({
    title: 'Gulihar Estates: Spaces That Define Living | Delhi NCR Real Estate',
    description:
      'From thoughtfully selected homes to commercial spaces and strategic land opportunities, discover real estate possibilities across Faridabad, Noida, Delhi, and Delhi NCR with Gulihar Estates.',
    ogImage: BRAND_ASSETS.ogCard,
  });

  const activeLocations = useMemo(() => locations.filter((l) => l.enabled), [locations]);
  const residentialCategory = useMemo(
    () => categories.find((c) => c.category === 'Residential'),
    [categories]
  );
  const commercialCategory = useMemo(
    () => categories.find((c) => c.category === 'Commercial'),
    [categories]
  );

  // Property discovery quick search state
  const [searchLocation, setSearchLocation] = useState('all');
  const [searchCategory, setSearchCategory] = useState<PropertyCategory | 'All'>('All');
  const [searchSubcategory, setSearchSubcategory] = useState('all');
  const [searchTransaction, setSearchTransaction] = useState<TransactionType | 'All'>('All');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');

  const availableSubcategories = useMemo(() => {
    if (searchCategory === 'All') return [];
    const match = categories.find((c) => c.category === searchCategory);
    return match ? match.subcategories : [];
  }, [categories, searchCategory]);

  // Hero GSAP subtle entrance & scroll scale
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-bg-img',
        { scale: 1.09 },
        { scale: 1.01, duration: 1.6, ease: 'power3.out' }
      );
      gsap.from('.hero-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        delay: 0.25,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
      gsap.to('.hero-bg-img', {
        yPercent: 10,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  const featuredProperties = useMemo(() => {
    const published = properties.filter((p) => p.published);
    const featured = published.filter((p) => p.featured);
    return (featured.length >= 4 ? featured : published).slice(0, 4);
  }, [properties]);

  const latestArticles = useMemo(
    () => articles.filter((a) => a.published).slice(0, 3),
    [articles]
  );

  const handleDiscoverySearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchLocation !== 'all') params.set('location', searchLocation);
    if (searchCategory !== 'All') params.set('category', searchCategory);
    if (searchSubcategory !== 'all') params.set('subcategory', searchSubcategory);
    if (searchTransaction !== 'All') params.set('transaction', searchTransaction);
    if (minBudget) params.set('minPrice', minBudget);
    if (maxBudget) params.set('maxPrice', maxBudget);
    navigate(`/properties${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleDiscoveryReset = () => {
    setSearchLocation('all');
    setSearchCategory('All');
    setSearchSubcategory('all');
    setSearchTransaction('All');
    setMinBudget('');
    setMaxBudget('');
  };

  const renderSection = (id: HomeSectionId) => {
    switch (id) {
      case 'hero':
        return (
          <section
            key="hero"
            ref={heroRef}
            className="relative flex min-h-[100svh] items-end overflow-hidden bg-[#171917] text-[#F5F2EA]"
          >
            <div className="hero-bg-img absolute inset-0 will-change-transform">
              {siteContent.heroVideoUrl?.trim() ? (
                <video
                  autoPlay
                  muted
                  loop
                  playsInline
                  poster={siteContent.heroImage}
                  src={siteContent.heroVideoUrl}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ArchitecturalImage
                  src={siteContent.heroImage}
                  alt="Contemporary limestone architectural residence at dusk"
                  priority
                  className="h-full w-full"
                />
              )}
            </div>

            {/* Measured contrast scrim */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#171917]/92 via-[#171917]/42 to-[#171917]/35"
            />

            <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 pb-24 pt-36 sm:pb-20 lg:px-12 lg:pb-24">
              <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
                <div className="lg:col-span-9">
                  <p className="hero-stagger text-xs font-medium tracking-[0.18em] text-[#B79A69]">
                    FARIDABAD · NOIDA · DELHI · DELHI NCR
                  </p>
                  <SplitHeading
                    as="h1"
                    immediate
                    text={siteContent.heroHeadline}
                    className="mt-4 font-serif text-5xl font-normal leading-[1.03] tracking-[-0.015em] text-[#F5F2EA] sm:text-6xl lg:text-[4.85rem]"
                  />
                  <p className="hero-stagger mt-6 max-w-2xl text-base leading-relaxed text-[#F5F2EA]/85 sm:text-lg">
                    {siteContent.heroSubtext}
                  </p>
                  <div className="hero-stagger mt-10 flex flex-wrap items-center gap-4">
                    <Link
                      to={siteContent.heroPrimaryCtaHref || '/properties'}
                      className="inline-flex min-h-12 items-center gap-3 bg-[#F5F2EA] px-7 py-3.5 text-xs font-medium tracking-[0.1em] text-[#171917] transition-colors hover:bg-[#B79A69]"
                    >
                      <span>{siteContent.heroPrimaryCtaLabel || 'Explore Properties'}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link
                      to={siteContent.heroSecondaryCtaHref || '/sell-your-property'}
                      className="inline-flex min-h-12 items-center gap-3 border border-[#B79A69]/80 bg-[#B79A69]/15 px-7 py-3.5 text-xs font-medium tracking-[0.1em] text-[#F5F2EA] transition-colors hover:bg-[#B79A69] hover:text-[#171917]"
                    >
                      <span>{siteContent.heroSecondaryCtaLabel || 'Sell Your Property'}</span>
                    </Link>
                    <Link
                      to="/contact#enquiry-form"
                      onClick={() =>
                        trackEvent('hero_cta_clicked', {
                          label: 'Enquire With Us',
                          target: '/contact#enquiry-form',
                        })
                      }
                      className="inline-flex min-h-12 items-center gap-3 border border-[#F5F2EA]/45 px-7 py-3.5 text-xs font-medium tracking-[0.1em] text-[#F5F2EA] transition-colors hover:border-[#F5F2EA] hover:bg-[#F5F2EA]/10"
                    >
                      <span>Enquire With Us</span>
                    </Link>
                  </div>
                </div>

                <div className="hero-stagger hidden justify-end lg:col-span-3 lg:flex">
                  <a
                    href="#brand-introduction"
                    className="group flex items-center gap-3 text-xs tracking-[0.14em] text-[#F5F2EA]/80 transition-colors hover:text-[#B79A69]"
                  >
                    <span>Scroll to discover</span>
                    <span className="flex h-10 w-10 items-center justify-center border border-[#F5F2EA]/35 transition-transform duration-300 group-hover:translate-y-1">
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </a>
                </div>
              </div>
            </div>
          </section>
        );

      case 'brandIntro':
        return (
          <section
            key="brandIntro"
            id="brand-introduction"
            className="mx-auto max-w-[1440px] px-6 py-24 lg:px-12 lg:py-36"
          >
            <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5 lg:pt-8">
                <Reveal>
                  <BrandLogo size="md" surface="light" className="mb-6" />
                  <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                    GULIHAR ESTATES · SPACES THAT DEFINE LIVING.
                  </p>
                  <SplitHeading
                    text={siteContent.brandIntroHeadline}
                    className="mt-4 font-serif text-4xl font-normal leading-[1.1] text-[#171917] sm:text-5xl lg:text-[3.5rem]"
                  />
                  <div className="mt-8 space-y-5 text-base leading-relaxed text-[#46453F]">
                    {siteContent.brandIntroCopy.map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>
                  <div className="mt-10 border-t border-[#171917]/12 pt-6">
                    <Link
                      to="/about"
                      className="editorial-link inline-flex items-center gap-2 text-xs font-medium tracking-[0.1em] text-[#171917]"
                    >
                      <span>Our Philosophy &amp; Leadership</span>
                      <ArrowUpRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                    </Link>
                  </div>
                </Reveal>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 lg:col-span-7">
                <div className="sm:col-span-7">
                  <ParallaxFrame
                    src={ARCHITECTURAL_MEDIA.courtyardEstate}
                    alt="Sandstone courtyard architecture with timber canopy"
                    aspectClassName="aspect-[3/4]"
                  />
                </div>
                <div className="flex flex-col justify-between gap-6 sm:col-span-5 sm:pt-16">
                  <ParallaxFrame
                    src={ARCHITECTURAL_MEDIA.penthouseInterior}
                    alt="Double-height residential living space"
                    aspectClassName="aspect-[4/3]"
                  />
                  <div className="border-t border-[#171917]/15 pt-5">
                    <p className="font-serif text-xl italic leading-snug text-[#171917]">
                      Architecture shapes how families gather, how enterprises grow, and how land
                      endures across generations.
                    </p>
                    <p className="mt-3 text-xs tracking-wide text-[#5A5952]">
                      Sunil Gulihar · Satvik Gulihar
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'discovery':
        return (
          <section
            key="discovery"
            aria-label="Property Discovery"
            className="border-y border-[#171917]/10 bg-[#ECE7DC] py-20 lg:py-24"
          >
            <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
              <Reveal>
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                  <div>
                    <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                      PROPERTY DISCOVERY
                    </p>
                    <h2 className="mt-3 font-serif text-3xl font-normal text-[#171917] sm:text-4xl lg:text-5xl">
                      Your Property Journey, Across Delhi NCR.
                    </h2>
                  </div>
                  <p className="max-w-md text-sm text-[#5A5952]">
                    Filter by location, property category, subcategory, transaction type, and
                    budget across our curated Delhi NCR portfolio.
                  </p>
                </div>

                <form
                  onSubmit={handleDiscoverySearch}
                  className="mt-10 border border-[#171917]/12 bg-[#F5F2EA] p-6 lg:p-8"
                >
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-6">
                    <div>
                      <label
                        htmlFor="home-search-location"
                        className="block text-xs font-medium text-[#5A5952]"
                      >
                        Location
                      </label>
                      <select
                        id="home-search-location"
                        value={searchLocation}
                        onChange={(e) => setSearchLocation(e.target.value)}
                        className="mt-2 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                      >
                        <option value="all">All Locations</option>
                        {activeLocations.map((loc) => (
                          <option key={loc.id} value={loc.slug}>
                            {loc.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="home-search-category"
                        className="block text-xs font-medium text-[#5A5952]"
                      >
                        Property Category
                      </label>
                      <select
                        id="home-search-category"
                        value={searchCategory}
                        onChange={(e) => {
                          setSearchCategory(e.target.value as PropertyCategory | 'All');
                          setSearchSubcategory('all');
                        }}
                        className="mt-2 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                      >
                        <option value="All">All Categories</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.category}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="home-search-subcategory"
                        className="block text-xs font-medium text-[#5A5952]"
                      >
                        Subcategory
                      </label>
                      <select
                        id="home-search-subcategory"
                        value={searchSubcategory}
                        disabled={availableSubcategories.length === 0}
                        onChange={(e) => setSearchSubcategory(e.target.value)}
                        className="mt-2 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none disabled:opacity-45"
                      >
                        <option value="all">
                          {availableSubcategories.length === 0
                            ? 'Select category first'
                            : 'All Subcategories'}
                        </option>
                        {availableSubcategories.map((sub) => (
                          <option key={sub.id} value={sub.slug}>
                            {sub.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="home-search-transaction"
                        className="block text-xs font-medium text-[#5A5952]"
                      >
                        Buy / Rent / Lease
                      </label>
                      <select
                        id="home-search-transaction"
                        value={searchTransaction}
                        onChange={(e) =>
                          setSearchTransaction(e.target.value as TransactionType | 'All')
                        }
                        className="mt-2 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                      >
                        <option value="All">Any Transaction</option>
                        <option value="Buy">Buy</option>
                        <option value="Rent">Rent</option>
                        <option value="Lease">Lease</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="home-search-min-budget"
                        className="block text-xs font-medium text-[#5A5952]"
                      >
                        Min Price
                      </label>
                      <select
                        id="home-search-min-budget"
                        value={minBudget}
                        onChange={(e) => setMinBudget(e.target.value)}
                        className="mt-2 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                      >
                        <option value="">No Minimum</option>
                        <option value="100000">INR 1 Lakh+</option>
                        <option value="10000000">INR 1 Cr+</option>
                        <option value="25000000">INR 2.5 Cr+</option>
                        <option value="50000000">INR 5 Cr+</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="home-search-max-budget"
                        className="block text-xs font-medium text-[#5A5952]"
                      >
                        Max Price
                      </label>
                      <select
                        id="home-search-max-budget"
                        value={maxBudget}
                        onChange={(e) => setMaxBudget(e.target.value)}
                        className="mt-2 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                      >
                        <option value="">No Maximum</option>
                        <option value="15000000">Up to INR 1.5 Cr</option>
                        <option value="50000000">Up to INR 5 Cr</option>
                        <option value="100000000">Up to INR 10 Cr</option>
                        <option value="200000000">Up to INR 20 Cr</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#171917]/10 pt-6">
                    <p className="text-xs text-[#7A7870]">
                      Published listings are updated directly by Gulihar Estates. Speak with an
                      advisor for live and off-market opportunities.
                    </p>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleDiscoveryReset}
                        className="inline-flex min-h-11 items-center gap-2 border border-[#171917]/25 px-5 py-2.5 text-xs font-medium text-[#171917] transition-colors hover:bg-[#171917]/5"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                      <button
                        type="submit"
                        className="inline-flex min-h-11 items-center gap-2 bg-[#171917] px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#F5F2EA] transition-colors hover:bg-[#343A31]"
                      >
                        <Search className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                        <span>Search Properties</span>
                      </button>
                    </div>
                  </div>
                </form>
              </Reveal>
            </div>
          </section>
        );

      case 'locations':
        return (
          <section
            key="locations"
            className="mx-auto max-w-[1440px] px-6 py-24 lg:px-12 lg:py-32"
          >
            <div className="flex flex-col justify-between gap-6 border-b border-[#171917]/12 pb-8 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                  BY LOCATION
                </p>
                <SplitHeading
                  text="Explore Properties Across Delhi NCR"
                  className="mt-3 font-serif text-4xl font-normal text-[#171917] sm:text-5xl"
                />
              </div>
              <p className="max-w-md text-sm text-[#5A5952]">
                Navigate regional opportunities across Faridabad, Noida, Delhi, and wider NCR
                corridors, each with dedicated category and price filters.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {activeLocations.map((loc, idx) => {
                const locCount =
                  typeof locationCounts[loc.slug] === 'number'
                    ? locationCounts[loc.slug]
                    : properties.filter((p) => p.published && p.locationSlug === loc.slug).length;
                return (
                  <Reveal key={loc.id} delay={(idx % 4) * 0.06}>
                    <Link
                      to={`/properties/${loc.slug}`}
                      className="group relative flex h-[380px] flex-col justify-end overflow-hidden bg-[#171917] p-7 text-[#F5F2EA]"
                    >
                      <div className="absolute inset-0">
                        <ArchitecturalImage
                          src={loc.heroImage}
                          alt={`Properties in ${loc.name}`}
                          className="h-full w-full"
                          imgClassName="group-hover:scale-[1.06]"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#171917]/92 via-[#171917]/35 to-transparent"
                        />
                      </div>
                      <div className="relative z-10">
                        <div className="flex items-center justify-between text-xs text-[#B79A69]">
                          <span className="font-mono tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-mono text-[11px] text-[#F5F2EA]/75 tabular-nums">
                            {locCount} {locCount === 1 ? 'Listing' : 'Listings'}
                          </span>
                        </div>
                        <h3 className="mt-2 font-serif text-3xl font-normal text-[#F5F2EA]">
                          {loc.name}
                        </h3>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#F5F2EA]/80">
                          {loc.intro}
                        </p>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.08em] text-[#B79A69] transition-transform group-hover:translate-x-1">
                          <span>Explore {loc.name}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          </section>
        );

      case 'featuredProperties':
        return (
          <section
            key="featuredProperties"
            className="border-t border-[#171917]/10 bg-[#ECE7DC]/45 py-24 lg:py-32"
          >
            <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
              <div className="flex flex-col justify-between gap-6 border-b border-[#171917]/12 pb-8 md:flex-row md:items-end">
                <div>
                  <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                    CURATED PORTFOLIO
                  </p>
                  <SplitHeading
                    text="Featured Properties"
                    className="mt-3 font-serif text-4xl font-normal text-[#171917] sm:text-5xl"
                  />
                </div>
                <Link
                  to="/properties"
                  className="editorial-link inline-flex items-center gap-2 self-start text-xs font-medium tracking-[0.1em] text-[#171917] md:self-auto"
                >
                  <span>View Complete Portfolio</span>
                  <ArrowUpRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                </Link>
              </div>

              {/* Staggered Asymmetric Editorial Showcase */}
              {propertiesLoading ? (
                <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2">
                  {[0, 1].map((i) => (
                    <div key={i} className="animate-pulse border border-[#171917]/10 bg-white p-6">
                      <div className="aspect-[16/10] w-full bg-[#ECE7DC]" />
                      <div className="mt-5 h-5 w-2/3 bg-[#ECE7DC]" />
                    </div>
                  ))}
                </div>
              ) : featuredProperties.length === 0 ? (
                <div className="mt-14 border border-[#171917]/12 bg-[#F5F2EA] p-10 lg:p-14">
                  <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                    <div className="lg:col-span-8">
                      <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                        PRIVATE INVENTORY &amp; BESPOKE SOURCING
                      </p>
                      <h3 className="mt-3 font-serif text-3xl text-[#171917]">
                        Curated Live Mandates Shared Directly by Advisory
                      </h3>
                      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5A5952]">
                        Published properties appear here as soon as our team releases them to the
                        public catalog. For immediate residential, commercial, industrial, or land
                        requirements across Faridabad, Noida, and Delhi, connect directly with Sunil
                        Gulihar or Satvik Gulihar.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
                      <Link
                        to="/contact"
                        className="inline-flex min-h-12 items-center gap-2 bg-[#171917] px-6 py-3 text-xs font-medium tracking-[0.08em] text-[#F5F2EA] hover:bg-[#343A31]"
                      >
                        <span>Request Curated Shortlist</span>
                        <ArrowRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-14 space-y-16 lg:space-y-24">
                  {featuredProperties.length === 1 && (
                    <Reveal className="max-w-3xl">
                      <PropertyCard
                        property={featuredProperties[0]}
                        variant="editorial-wide"
                        index={0}
                      />
                    </Reveal>
                  )}
                  {featuredProperties.length >= 2 && (
                    <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
                      <Reveal className="lg:col-span-7">
                        <PropertyCard
                          property={featuredProperties[0]}
                          variant="editorial-wide"
                          index={0}
                        />
                      </Reveal>
                      <Reveal delay={0.12} className="lg:col-span-5 lg:mt-20">
                        <PropertyCard
                          property={featuredProperties[1]}
                          variant="editorial-tall"
                          index={1}
                        />
                      </Reveal>
                    </div>
                  )}

                  {featuredProperties.length === 3 && (
                    <Reveal className="max-w-3xl">
                      <PropertyCard
                        property={featuredProperties[2]}
                        variant="editorial-wide"
                        index={2}
                      />
                    </Reveal>
                  )}

                  {featuredProperties.length >= 4 && (
                    <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
                      <Reveal className="lg:col-span-5">
                        <PropertyCard
                          property={featuredProperties[2]}
                          variant="editorial-tall"
                          index={2}
                        />
                      </Reveal>
                      <Reveal delay={0.12} className="lg:col-span-7 lg:mt-16">
                        <PropertyCard
                          property={featuredProperties[3]}
                          variant="editorial-wide"
                          index={3}
                        />
                      </Reveal>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        );

      case 'residentialShowcase':
        return (
          <section
            key="residentialShowcase"
            className="bg-[#171917] py-24 text-[#F5F2EA] lg:py-32"
          >
            <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
              <div className="flex flex-col justify-between gap-6 border-b border-[#F5F2EA]/12 pb-8 md:flex-row md:items-end">
                <div>
                  <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                    RESIDENTIAL PROPERTIES
                  </p>
                  <SplitHeading
                    text="Homes Built Around How You Live."
                    className="mt-3 font-serif text-4xl font-normal text-[#F5F2EA] sm:text-5xl"
                  />
                </div>
                <Link
                  to="/properties/residential"
                  className="editorial-link inline-flex items-center gap-2 self-start text-xs font-medium tracking-[0.1em] text-[#F5F2EA] md:self-auto"
                >
                  <span>Explore All Residential</span>
                  <ArrowUpRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
                {(residentialCategory?.subcategories ?? []).map((sub, idx) => (
                  <Reveal key={sub.id} delay={idx * 0.08}>
                    <Link
                      to={`/properties/residential/${sub.slug}`}
                      className="group relative flex h-[400px] flex-col justify-end overflow-hidden bg-[#222521] p-7"
                    >
                      <div className="absolute inset-0">
                        <ArchitecturalImage
                          src={
                            RESIDENTIAL_SUBCATEGORY_IMAGES[sub.slug] ||
                            ARCHITECTURAL_MEDIA.courtyardEstate
                          }
                          alt={sub.name}
                          className="h-full w-full"
                          imgClassName="group-hover:scale-[1.05]"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#171917]/92 via-[#171917]/35 to-transparent"
                        />
                      </div>
                      <div className="relative z-10 flex items-end justify-between gap-4">
                        <div>
                          <p className="font-mono text-xs text-[#B79A69] tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </p>
                          <h3 className="mt-1 font-serif text-3xl font-normal text-[#F5F2EA]">
                            {sub.name}
                          </h3>
                          <p className="mt-2 text-xs leading-relaxed text-[#F5F2EA]/80">
                            {sub.description}
                          </p>
                        </div>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#F5F2EA]/35 text-[#F5F2EA] transition-colors group-hover:border-[#B79A69] group-hover:bg-[#B79A69] group-hover:text-[#171917]">
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'commercialShowcase':
        return (
          <section
            key="commercialShowcase"
            className="mx-auto max-w-[1440px] px-6 py-24 lg:px-12 lg:py-32"
          >
            <div className="flex flex-col justify-between gap-6 border-b border-[#171917]/12 pb-8 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                  COMMERCIAL &amp; SPECIALIZED SECTORS
                </p>
                <SplitHeading
                  text="Commercial Spaces That Command Presence."
                  className="mt-3 font-serif text-4xl font-normal text-[#171917] sm:text-5xl"
                />
              </div>
              <Link
                to="/properties/commercial"
                className="editorial-link inline-flex items-center gap-2 self-start text-xs font-medium tracking-[0.1em] text-[#171917] md:self-auto"
              >
                <span>Explore All Commercial</span>
                <ArrowUpRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
              {(commercialCategory?.subcategories ?? []).map((sub, idx) => (
                <Reveal key={sub.id} delay={idx * 0.08}>
                  <Link
                    to={`/properties/commercial/${sub.slug}`}
                    className="group block border border-[#171917]/12 bg-white transition-colors hover:border-[#B79A69]"
                  >
                    <ArchitecturalImage
                      src={
                        COMMERCIAL_SUBCATEGORY_IMAGES[sub.slug] ||
                        ARCHITECTURAL_MEDIA.commercialTower
                      }
                      alt={sub.name}
                      aspectClassName="aspect-[4/3]"
                      imgClassName="group-hover:scale-[1.04]"
                    />
                    <div className="p-7">
                      <p className="font-mono text-xs text-[#B79A69] tabular-nums">
                        {String(idx + 1).padStart(2, '0')} · COMMERCIAL
                      </p>
                      <h3 className="mt-2 font-serif text-3xl font-normal text-[#171917]">
                        {sub.name}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-[#5A5952]">
                        {sub.description}
                      </p>
                      <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.08em] text-[#171917]">
                        <span>View {sub.name}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>

            {/* Companion Sector Links: Industrial, Other Land & Plots, Rentals */}
            <div className="mt-10 grid grid-cols-1 gap-px bg-[#171917]/12 md:grid-cols-3">
              {[
                {
                  label: 'Industrial',
                  sub: 'Industrial Properties, Industrial Plots & Warehouses',
                  href: '/properties/industrial',
                },
                {
                  label: 'Other Land & Plots',
                  sub: 'Freehold Development & Investment Land Parcels',
                  href: '/properties/land',
                },
                {
                  label: 'Rental Properties',
                  sub: 'Residential, Commercial & Industrial Rentals',
                  href: '/properties/rentals',
                },
              ].map((sector) => (
                <Link
                  key={sector.href}
                  to={sector.href}
                  className="group flex items-center justify-between bg-[#ECE7DC] px-7 py-6 transition-colors hover:bg-[#171917] hover:text-[#F5F2EA]"
                >
                  <div>
                    <h4 className="font-serif text-2xl font-normal">{sector.label}</h4>
                    <p className="mt-1 text-xs opacity-75">{sector.sub}</p>
                  </div>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-[#B79A69]" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        );

      case 'agriculturalLand':
        return (
          <section
            key="agriculturalLand"
            className="relative overflow-hidden bg-[#232922] py-24 text-[#F5F2EA] lg:py-32"
          >
            <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
              <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
                <div className="lg:col-span-6">
                  <Reveal>
                    <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                      DEDICATED LAND VERTICAL
                    </p>
                    <SplitHeading
                      text="Agricultural Land Opportunities."
                      className="mt-4 font-serif text-4xl font-normal leading-[1.08] text-[#F5F2EA] sm:text-5xl lg:text-6xl"
                    />
                    <p className="mt-6 text-base leading-relaxed text-[#F5F2EA]/85">
                      Explore curated agricultural land parcels across regional corridors around
                      Faridabad, Noida, and adjoining peripheral belts, supported by transparent
                      preliminary orientation on access roads, parcel scale, and ownership context.
                    </p>
                    <p className="mt-4 text-xs leading-relaxed text-[#A7A49B]">
                      All agricultural land engagements emphasize independent legal, revenue, and
                      zoning due diligence; Gulihar Estates makes no legal, land-use, or conversion
                      guarantees.
                    </p>
                    <div className="mt-9 flex flex-wrap items-center gap-4">
                      <Link
                        to="/properties/agricultural-land"
                        className="inline-flex min-h-12 items-center gap-3 bg-[#B79A69] px-7 py-3 text-xs font-medium tracking-[0.08em] text-[#171917] transition-colors hover:bg-[#c9ae7f]"
                      >
                        <span>Explore Agricultural Land</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Link
                        to="/agricultural-land-in-delhi-ncr"
                        className="editorial-link text-xs font-medium tracking-[0.08em] text-[#F5F2EA]"
                      >
                        Regional Land Overview
                      </Link>
                    </div>
                  </Reveal>
                </div>
                <div className="lg:col-span-6">
                  <ParallaxFrame
                    src={ARCHITECTURAL_MEDIA.aerialLand}
                    alt="Aerial landscape of agricultural land parcels and tree-lined rural roads"
                    aspectClassName="aspect-[16/10]"
                  />
                </div>
              </div>
            </div>
          </section>
        );

      case 'cinematicStatement':
        return (
          <section
            key="cinematicStatement"
            className="relative flex min-h-[70vh] items-center overflow-hidden bg-[#171917] py-28 text-[#F5F2EA]"
          >
            <div className="absolute inset-0">
              <ParallaxFrame
                src={siteContent.statementImage}
                alt="Aerial view of manicured green avenues at golden hour"
                aspectClassName="h-full w-full"
                className="h-full w-full"
              />
            </div>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#171917]/85 via-[#171917]/55 to-[#171917]/40"
            />
            <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 lg:px-12">
              <div className="max-w-3xl">
                <p className="text-xs font-medium tracking-[0.18em] text-[#B79A69]">
                  ARCHITECTURAL PERSPECTIVE
                </p>
                <SplitHeading
                  text={siteContent.statementHeadline}
                  className="mt-5 font-serif text-4xl font-normal leading-[1.08] text-[#F5F2EA] sm:text-6xl lg:text-7xl"
                />
                <p className="mt-6 max-w-xl text-base leading-relaxed text-[#F5F2EA]/85">
                  Whether acquiring a generational family residence, commissioning a commercial
                  space, or selecting a strategic land parcel, the right address transforms
                  everyday life.
                </p>
              </div>
            </div>
          </section>
        );

      case 'architecturalStudy3D':
        return (
          <section
            key="architecturalStudy3D"
            className="border-b border-[#F5F2EA]/10 bg-[#171917] py-24 text-[#F5F2EA] lg:py-28"
          >
            <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
              <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div className="max-w-2xl">
                  <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                    INTERACTIVE ARCHITECTURAL STUDY
                  </p>
                  <h2 className="mt-3 font-serif text-3xl font-normal text-[#F5F2EA] sm:text-5xl">
                    Proportion, Light &amp; Materiality.
                  </h2>
                </div>
                <p className="max-w-md text-sm leading-relaxed text-[#A7A49B]">
                  Explore our interactive 3D courtyard pavilion massing study: orbit the architecture,
                  switch camera perspectives, and inspect limestone and bronze finishes between dusk
                  and daylight.
                </p>
              </div>

              <Suspense
                fallback={
                  <div className="flex h-[520px] items-center justify-center border border-[#F5F2EA]/12 bg-[#1E211E] text-sm text-[#A7A49B]">
                    Loading architectural pavilion study...
                  </div>
                }
              >
                <LazyPavilion3D />
              </Suspense>
            </div>
          </section>
        );

      case 'whyGulihar':
        return (
          <section
            key="whyGulihar"
            className="mx-auto max-w-[1440px] px-6 py-24 lg:px-12 lg:py-32"
          >
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <div className="lg:sticky lg:top-28">
                  <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                    OUR PHILOSOPHY
                  </p>
                  <SplitHeading
                    text="Why Gulihar Estates"
                    className="mt-3 font-serif text-4xl font-normal text-[#171917] sm:text-5xl"
                  />
                  <p className="mt-5 text-sm leading-relaxed text-[#5A5952]">
                    Led directly by Sunil Gulihar and Satvik Gulihar, our advisory is built on calm
                    preparation, honest market perspective, and enduring client relationships across
                    Faridabad, Noida, Delhi, and wider NCR.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#171917]/12 border-t border-[#171917]/12 lg:col-span-8">
                {PHILOSOPHY_PILLARS.map((item) => (
                  <Reveal key={item.index} className="grid grid-cols-1 gap-4 py-8 sm:grid-cols-12">
                    <span className="font-mono text-sm text-[#B79A69] tabular-nums sm:col-span-2">
                      {item.index}.
                    </span>
                    <div className="sm:col-span-10">
                      <h3 className="font-serif text-2xl font-medium text-[#171917] sm:text-3xl">
                        {item.title}
                      </h3>
                      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5A5952]">
                        {item.detail}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'services':
        return (
          <section
            key="services"
            className="border-y border-[#171917]/10 bg-[#ECE7DC] py-24 lg:py-32"
          >
            <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
              <div className="flex flex-col justify-between gap-6 border-b border-[#171917]/12 pb-8 md:flex-row md:items-end">
                <div>
                  <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                    ADVISORY CAPABILITIES
                  </p>
                  <SplitHeading
                    text="Property Services"
                    className="mt-3 font-serif text-4xl font-normal text-[#171917] sm:text-5xl"
                  />
                </div>
                <Link
                  to="/services"
                  className="editorial-link inline-flex items-center gap-2 self-start text-xs font-medium tracking-[0.1em] text-[#171917] md:self-auto"
                >
                  <span>All Advisory Services</span>
                  <ArrowUpRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-12 grid grid-cols-1 gap-px bg-[#171917]/12 md:grid-cols-2 lg:grid-cols-3">
                {siteContent.services.map((srv) => (
                  <Reveal
                    key={srv.id}
                    className="flex flex-col justify-between bg-[#F5F2EA] p-8 lg:p-10"
                  >
                    <div>
                      <span className="font-mono text-xs text-[#B79A69] tabular-nums">
                        {srv.index}.
                      </span>
                      <h3 className="mt-4 font-serif text-2xl font-medium text-[#171917] lg:text-3xl">
                        {srv.title}
                      </h3>
                      <p className="mt-4 text-sm leading-relaxed text-[#5A5952]">{srv.summary}</p>
                    </div>
                    <div className="mt-8 pt-4">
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
            </div>
          </section>
        );

      case 'sellProperty':
        return (
          <section
            key="sellProperty"
            className="mx-auto max-w-[1440px] px-6 py-24 lg:px-12 lg:py-32"
          >
            <div className="border border-[#171917]/15 bg-[#171917] p-8 text-[#F5F2EA] lg:p-16">
              <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <Reveal>
                    <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                      SELL YOUR PROPERTY
                    </p>
                    <SplitHeading
                      text="Have a Property to Sell? Let's Find Its Next Owner."
                      className="mt-3 font-serif text-4xl font-normal leading-[1.08] text-[#F5F2EA] sm:text-5xl"
                    />
                    <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#F5F2EA]/80">
                      Whether you own a residential plot, builder floor, flat, commercial shop,
                      SCO, industrial property, or agricultural land, share your property details
                      with Gulihar Estates. Our team will review your requirement and connect with
                      you to discuss the right approach.
                    </p>
                    <div className="mt-8 flex flex-wrap items-center gap-4">
                      <Link
                        to="/sell-your-property"
                        className="inline-flex min-h-12 items-center gap-3 bg-[#B79A69] px-7 py-3.5 text-xs font-medium tracking-[0.1em] text-[#171917] transition-colors hover:bg-[#c9ae7f]"
                      >
                        <span>Submit Your Property Details</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <a
                        href={siteContent.phoneHref}
                        className="inline-flex min-h-12 items-center gap-2 border border-[#F5F2EA]/35 px-6 py-3 text-xs font-medium tracking-[0.08em] text-[#F5F2EA] hover:border-[#F5F2EA]"
                      >
                        <span className="tabular-nums">Call {siteContent.phoneDisplay}</span>
                      </a>
                    </div>
                  </Reveal>
                </div>

                <div className="border-t border-[#F5F2EA]/12 pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                  <p className="font-mono text-xs text-[#B79A69]">HOW WE ASSIST OWNERS</p>
                  <ol className="mt-5 space-y-3.5 text-sm text-[#F5F2EA]/85">
                    {[
                      '01. Share Your Property Details',
                      '02. Initial Review by Our Team',
                      '03. Direct Discussion & Assessment',
                      '04. Strategic Positioning & Buyer Outreach',
                      '05. Guided Coordination Toward Closure',
                    ].map((step) => (
                      <li
                        key={step}
                        className="border-b border-[#F5F2EA]/10 pb-3 last:border-b-0 last:pb-0"
                      >
                        {step}
                      </li>
                    ))}
                  </ol>
                  <p className="mt-5 text-[11px] leading-relaxed text-[#A7A49B]">
                    Owner submissions are reviewed privately by Sunil Gulihar and Satvik Gulihar and
                    are never published publicly without your consent.
                  </p>
                </div>
              </div>
            </div>
          </section>
        );

      case 'investment':
        return (
          <section
            key="investment"
            className="bg-[#343A31] py-24 text-[#F5F2EA] lg:py-32"
          >
            <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
              <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
                <div className="lg:col-span-6">
                  <ParallaxFrame
                    src={ARCHITECTURAL_MEDIA.commercialTower}
                    alt="Contemporary commercial architecture representing long-term real estate investment"
                    aspectClassName="aspect-[4/3]"
                  />
                </div>
                <div className="lg:col-span-6">
                  <Reveal>
                    <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                      REAL ESTATE INVESTMENT ADVISORY
                    </p>
                    <SplitHeading
                      text="Real Estate. Considered Differently."
                      className="mt-4 font-serif text-4xl font-normal leading-[1.1] text-[#F5F2EA] sm:text-5xl lg:text-6xl"
                    />
                    <p className="mt-6 text-base leading-relaxed text-[#F5F2EA]/85">
                      Sound real estate investment begins with physical fundamentals: neighborhood
                      demand, urban connectivity, architectural durability, and realistic holding
                      horizons across residential plots, commercial assets, and strategic land.
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-[#F5F2EA]/75">
                      We provide clear, non-speculative consultation tailored to your capital goals
                      and risk comfort, never promising guaranteed returns or artificial timelines.
                    </p>
                    <div className="mt-9 flex flex-wrap items-center gap-5">
                      <Link
                        to="/investment"
                        className="inline-flex min-h-12 items-center gap-3 bg-[#F5F2EA] px-7 py-3 text-xs font-medium tracking-[0.08em] text-[#171917] transition-colors hover:bg-[#B79A69]"
                      >
                        <span>Explore Investment Advisory</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Link
                        to="/contact"
                        className="editorial-link text-xs font-medium tracking-[0.08em] text-[#F5F2EA]"
                      >
                        Request Private Consultation
                      </Link>
                    </div>
                  </Reveal>
                </div>
              </div>
            </div>
          </section>
        );

      case 'insights':
        return (
          <section
            key="insights"
            className="mx-auto max-w-[1440px] px-6 py-24 lg:px-12 lg:py-32"
          >
            <div className="flex flex-col justify-between gap-6 border-b border-[#171917]/12 pb-8 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                  EDITORIAL JOURNAL
                </p>
                <SplitHeading
                  text="Insights & Perspectives"
                  className="mt-3 font-serif text-4xl font-normal text-[#171917] sm:text-5xl"
                />
              </div>
              <Link
                to="/insights"
                className="editorial-link inline-flex items-center gap-2 self-start text-xs font-medium tracking-[0.1em] text-[#171917] md:self-auto"
              >
                <span>Read All Insights</span>
                <ArrowUpRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
              </Link>
            </div>

            {articlesLoading ? (
              <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="animate-pulse border border-[#171917]/10 bg-white p-5">
                    <div className="aspect-[4/3] w-full bg-[#ECE7DC]" />
                    <div className="mt-4 h-5 w-3/4 bg-[#ECE7DC]" />
                  </div>
                ))}
              </div>
            ) : latestArticles.length === 0 ? (
              <div className="mt-12 border border-[#171917]/12 bg-white p-10 text-center">
                <h3 className="font-serif text-2xl text-[#171917]">
                  Advisory Perspectives Updated Regularly
                </h3>
                <p className="mx-auto mt-2 max-w-xl text-sm text-[#5A5952]">
                  Published market notes, residential guides, and land diligence commentary from our
                  principals appear here.
                </p>
                <Link
                  to="/contact"
                  className="mt-6 inline-flex min-h-11 items-center gap-2 border border-[#171917] px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#171917] hover:bg-[#171917] hover:text-[#F5F2EA]"
                >
                  <span>Speak With Our Advisory Team</span>
                </Link>
              </div>
            ) : (
              <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-3">
                {latestArticles.map((article, idx) => (
                  <Reveal key={article.id} delay={idx * 0.08}>
                    <article className="group flex h-full flex-col justify-between border-b border-[#171917]/12 pb-8">
                      <div>
                        <Link to={`/insights/${article.slug}`} className="block overflow-hidden">
                          <ArchitecturalImage
                            src={article.coverImage}
                            alt={article.title}
                            aspectClassName="aspect-[4/3]"
                            imgClassName="group-hover:scale-[1.04]"
                          />
                        </Link>
                        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-[#5A5952]">
                          <span>{article.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{article.readTimeMinutes} min read</span>
                        </div>
                        <Link to={`/insights/${article.slug}`} className="mt-2.5 block">
                          <h3 className="font-serif text-2xl font-medium leading-snug text-[#171917] transition-colors group-hover:text-[#343A31]">
                            {article.title}
                          </h3>
                        </Link>
                        <p className="mt-3 text-sm leading-relaxed text-[#5A5952]">
                          {article.excerpt}
                        </p>
                      </div>
                      <div className="mt-6">
                        <Link
                          to={`/insights/${article.slug}`}
                          className="editorial-link inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.08em] text-[#171917]"
                        >
                          <span>Read Article</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  </Reveal>
                ))}
              </div>
            )}

            {/* Published Client Testimonials: rendered ONLY when real testimonials are published by Admin */}
            {(siteContent.testimonials ?? []).filter((t) => t.published).length > 0 && (
              <div className="mt-20 border-t border-[#171917]/12 pt-16">
                <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                  CLIENT PERSPECTIVES
                </p>
                <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
                  {(siteContent.testimonials ?? [])
                    .filter((t) => t.published)
                    .map((item) => (
                      <blockquote
                        key={item.id}
                        className="flex flex-col justify-between border border-[#171917]/12 bg-white p-7"
                      >
                        <p className="font-serif text-xl leading-relaxed text-[#171917]">
                          “{item.quote}”
                        </p>
                        <footer className="mt-6 border-t border-[#171917]/10 pt-4 text-xs">
                          <p className="font-medium text-[#171917]">{item.authorName}</p>
                          {item.roleOrContext && (
                            <p className="mt-0.5 text-[#5A5952]">{item.roleOrContext}</p>
                          )}
                        </footer>
                      </blockquote>
                    ))}
                </div>
              </div>
            )}
          </section>
        );

      case 'finalEnquiry':
        return (
          <section
            key="finalEnquiry"
            id="final-enquiry"
            className="bg-[#171917] py-24 text-[#F5F2EA] lg:py-32"
          >
            <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
                <div className="lg:col-span-5">
                  <Reveal>
                    <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                      PRIVATE CONSULTATION
                    </p>
                    <SplitHeading
                      text="Let's Find Your Next Address."
                      className="mt-4 font-serif text-4xl font-normal leading-[1.08] text-[#F5F2EA] sm:text-5xl lg:text-6xl"
                    />
                    <p className="mt-6 text-base leading-relaxed text-[#A7A49B]">
                      Share your requirements for residential, commercial, industrial, agricultural
                      land, or rental properties across Faridabad, Noida, Delhi, and adjoining
                      locations. Our team responds personally with relevant guidance.
                    </p>
                    <div className="mt-10 space-y-3 border-t border-[#F5F2EA]/12 pt-6 text-sm text-[#F5F2EA]/85">
                      <p>
                        Phone &amp; WhatsApp:{' '}
                        <a
                          href={siteContent.phoneHref}
                          onClick={() => trackEvent('phone_click', { placement: 'home_enquiry' })}
                          className="text-[#B79A69] underline underline-offset-4 tabular-nums"
                        >
                          {siteContent.phoneDisplay}
                        </a>
                      </p>
                      <p className="text-[#A7A49B]">Principals: Sunil Gulihar · Satvik Gulihar</p>
                      <p className="text-[#A7A49B]">Markets: {siteContent.primaryMarket}</p>
                    </div>
                  </Reveal>
                </div>

                <div className="border border-[#F5F2EA]/12 bg-[#1D201D] p-8 lg:col-span-7 lg:p-12">
                  <EnquiryForm dark ctaLabel="Start a Conversation" />
                </div>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="bg-[#F5F2EA]">
      {siteContent.homeSections.filter((s) => s.enabled).map((s) => renderSection(s.id))}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { useProperties } from '../../hooks/useProperties';
import { trackEvent } from '../../lib/analytics';
import type {
  AvailabilityStatus,
  FurnishingStatus,
  PropertyCategory,
  PropertyFilterState,
  PropertyLifecycleStatus,
  PropertySortOption,
  TransactionType,
} from '../../types';
import { DEFAULT_PROPERTY_FILTERS } from '../../utils/propertyFilters';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { PropertyCard } from '../../components/property/PropertyCard';

interface PropertiesPageProps {
  lockedLocationSlug?: string;
  lockedCategory?: PropertyCategory;
  lockedSubCategorySlug?: string;
  pageTitle?: string;
  pageSubtitle?: string;
  eyebrow?: string;
  embedded?: boolean;
  skipSeo?: boolean;
}

const PAGE_SIZE = 9;

const PROPERTY_STATUS_OPTIONS: PropertyLifecycleStatus[] = [
  'Ready to Move',
  'Under Construction',
  'New Launch',
  'Freehold Land',
  'Leased / Operational',
];

export function PropertiesPage({
  lockedLocationSlug,
  lockedCategory,
  lockedSubCategorySlug,
  pageTitle = 'Property Portfolio',
  pageSubtitle = 'Explore residential, commercial, industrial, agricultural land, and rental opportunities across Faridabad, Noida, Delhi, and wider NCR.',
  eyebrow = 'DELHI NCR PORTFOLIO',
  embedded = false,
  skipSeo = false,
}: PropertiesPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { locations, categories, siteContent } = useEstate();

  const activeLocations = useMemo(() => locations.filter((l) => l.enabled), [locations]);

  usePageSeo(
    skipSeo
      ? {}
      : {
          title: `${pageTitle} | Gulihar Estates`,
          description: pageSubtitle,
        }
  );

  const [filters, setFilters] = useState<PropertyFilterState>(() => ({
    ...DEFAULT_PROPERTY_FILTERS,
    search: searchParams.get('q') ?? '',
    locationSlug: lockedLocationSlug ?? (searchParams.get('location') || 'all'),
    locationQuery: searchParams.get('sector') ?? '',
    category: lockedCategory ?? ((searchParams.get('category') as PropertyCategory) || 'All'),
    subCategorySlug: lockedSubCategorySlug ?? (searchParams.get('subcategory') || 'all'),
    transactionType: (searchParams.get('transaction') as TransactionType) || 'All',
    minPrice: searchParams.get('minPrice') ?? '',
    maxPrice: searchParams.get('maxPrice') ?? '',
    bedrooms: searchParams.get('bedrooms') ?? '',
    bathrooms: searchParams.get('bathrooms') ?? '',
    minArea: searchParams.get('minArea') ?? '',
    maxArea: searchParams.get('maxArea') ?? '',
    furnishing: (searchParams.get('furnishing') as FurnishingStatus) || 'All',
    propertyStatus: (searchParams.get('status') as PropertyLifecycleStatus) || 'All',
    availability: (searchParams.get('availability') as AvailabilityStatus) || 'All',
    featuredOnly: searchParams.get('featured') === 'true',
  }));

  const [sortBy, setSortBy] = useState<PropertySortOption>('newest');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const searchParamsKey = searchParams.toString();

  // Sync filters whenever route props or URL query string change (e.g. /properties?location=faridabad -> /properties)
  useEffect(() => {
    if (embedded) {
      setFilters((prev) => ({
        ...prev,
        locationSlug: lockedLocationSlug ?? prev.locationSlug,
        category: lockedCategory ?? prev.category,
        subCategorySlug: lockedSubCategorySlug ?? (lockedCategory ? 'all' : prev.subCategorySlug),
      }));
      return;
    }

    const params = new URLSearchParams(searchParamsKey);
    setFilters({
      ...DEFAULT_PROPERTY_FILTERS,
      search: params.get('q') ?? '',
      locationSlug: lockedLocationSlug ?? (params.get('location') || 'all'),
      locationQuery: params.get('sector') ?? '',
      category: lockedCategory ?? ((params.get('category') as PropertyCategory) || 'All'),
      subCategorySlug: lockedSubCategorySlug ?? (params.get('subcategory') || 'all'),
      transactionType: (params.get('transaction') as TransactionType) || 'All',
      minPrice: params.get('minPrice') ?? '',
      maxPrice: params.get('maxPrice') ?? '',
      bedrooms: params.get('bedrooms') ?? '',
      bathrooms: params.get('bathrooms') ?? '',
      minArea: params.get('minArea') ?? '',
      maxArea: params.get('maxArea') ?? '',
      furnishing: (params.get('furnishing') as FurnishingStatus) || 'All',
      propertyStatus: (params.get('status') as PropertyLifecycleStatus) || 'All',
      availability: (params.get('availability') as AvailabilityStatus) || 'All',
      featuredOnly: params.get('featured') === 'true',
    });
  }, [embedded, lockedLocationSlug, lockedCategory, lockedSubCategorySlug, searchParamsKey]);

  const effectiveFilters = useMemo<PropertyFilterState>(
    () => ({
      ...filters,
      locationSlug: lockedLocationSlug ?? filters.locationSlug,
      category: lockedCategory ?? filters.category,
      subCategorySlug: lockedSubCategorySlug ?? filters.subCategorySlug,
    }),
    [filters, lockedLocationSlug, lockedCategory, lockedSubCategorySlug]
  );

  const {
    properties: displayed,
    loading,
    loadingMore,
    error,
    hasMore,
    loadMore,
    refresh,
  } = useProperties({
    filters: effectiveFilters,
    sortBy,
    pageSize: PAGE_SIZE,
  });

  // Dynamic subcategories based on active category
  const activeCategory = lockedCategory ?? filters.category;
  const availableSubcategories = useMemo(() => {
    if (activeCategory === 'All') {
      return categories.flatMap((c) =>
        c.subcategories.map((s) => ({ ...s, parentName: c.category }))
      );
    }
    const found = categories.find((c) => c.category === activeCategory);
    return found ? found.subcategories.map((s) => ({ ...s, parentName: found.category })) : [];
  }, [categories, activeCategory]);

  const updateFilter = <K extends keyof PropertyFilterState>(
    key: K,
    value: PropertyFilterState[K]
  ) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'category' && !lockedSubCategorySlug) {
        next.subCategorySlug = 'all';
      }
      return next;
    });
    if (key === 'search' && typeof value === 'string' && value.trim().length >= 3) {
      trackEvent('property_search', { query_length: value.trim().length });
    } else if (key !== 'search') {
      trackEvent('filter_applied', { filter_key: String(key), filter_value: String(value) });
    }
  };

  const resetAll = () => {
    setFilters({
      ...DEFAULT_PROPERTY_FILTERS,
      locationSlug: lockedLocationSlug ?? 'all',
      category: lockedCategory ?? 'All',
      subCategorySlug: lockedSubCategorySlug ?? 'all',
      featuredOnly: false,
    });
    setSortBy('newest');
    if (!embedded) {
      setSearchParams({});
    }
  };

  return (
    <div className={embedded ? 'bg-[#F5F2EA] py-16 lg:py-20' : 'bg-[#F5F2EA] pb-24 pt-28 lg:pt-36'}>
      <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
        {!embedded && (
          <>
            <Breadcrumbs
              items={[
                { label: 'Home', href: '/' },
                { label: 'Properties' },
              ]}
            />

            <div className="border-b border-[#171917]/12 pb-10">
              <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">{eyebrow}</p>
              <h1 className="mt-3 font-serif text-4xl font-normal text-[#171917] sm:text-5xl lg:text-6xl">
                {pageTitle}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#5A5952]">
                {pageSubtitle}
              </p>

              {/* Quick Independent Location Filter Bar */}
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#171917]/10 pt-5 text-xs">
                <span className="font-medium tracking-[0.1em] text-[#7A7870]">LOCATIONS:</span>
                {activeLocations.map((loc) => (
                  <Link
                    key={loc.id}
                    to={`/properties/${loc.slug}`}
                    className="editorial-link font-medium text-[#171917]"
                  >
                    {loc.name}
                  </Link>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Filter Toolbar */}
        <section
          aria-label="Property Filters"
          className={`${embedded ? '' : 'mt-8'} border border-[#171917]/12 bg-white p-6`}
        >
          {!embedded && <h2 className="sr-only">Filter Published Properties</h2>}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6">
            <div>
              <label htmlFor="prop-search" className="block text-xs font-medium text-[#5A5952]">
                Keyword or Reference
              </label>
              <input
                id="prop-search"
                type="text"
                placeholder="Sector, SCO, Flats, GE-RES..."
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
              />
            </div>

            {!lockedLocationSlug && (
              <div>
                <label htmlFor="prop-location" className="block text-xs font-medium text-[#5A5952]">
                  Location
                </label>
                <select
                  id="prop-location"
                  value={filters.locationSlug}
                  onChange={(e) => updateFilter('locationSlug', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                >
                  <option value="all">All NCR Locations</option>
                  {activeLocations.map((loc) => (
                    <option key={loc.id} value={loc.slug}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!lockedCategory && (
              <div>
                <label htmlFor="prop-category" className="block text-xs font-medium text-[#5A5952]">
                  Property Category
                </label>
                <select
                  id="prop-category"
                  value={filters.category}
                  onChange={(e) =>
                    updateFilter('category', e.target.value as PropertyCategory | 'All')
                  }
                  className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.category}>
                      {c.category}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!lockedSubCategorySlug && availableSubcategories.length > 0 && (
              <div>
                <label
                  htmlFor="prop-subcategory"
                  className="block text-xs font-medium text-[#5A5952]"
                >
                  Subcategory
                </label>
                <select
                  id="prop-subcategory"
                  value={filters.subCategorySlug}
                  onChange={(e) => updateFilter('subCategorySlug', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                >
                  <option value="all">All Subcategories</option>
                  {availableSubcategories.map((sub) => (
                    <option key={`${sub.parentName}-${sub.id}`} value={sub.slug}>
                      {activeCategory === 'All' ? `${sub.name} (${sub.parentName})` : sub.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="prop-transaction" className="block text-xs font-medium text-[#5A5952]">
                Buy / Rent / Lease
              </label>
              <select
                id="prop-transaction"
                value={filters.transactionType}
                onChange={(e) =>
                  updateFilter('transactionType', e.target.value as TransactionType | 'All')
                }
                className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
              >
                <option value="All">All Transactions</option>
                <option value="Buy">Buy</option>
                <option value="Rent">Rent</option>
                <option value="Lease">Lease</option>
              </select>
            </div>

            <div>
              <label htmlFor="prop-sort" className="block text-xs font-medium text-[#5A5952]">
                Sort By
              </label>
              <select
                id="prop-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as PropertySortOption)}
                className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
              >
                <option value="newest">Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="area-desc">Largest Area</option>
              </select>
            </div>
          </div>

          {showAdvanced && (
            <div className="mt-6 grid grid-cols-1 gap-5 border-t border-[#171917]/10 pt-6 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="prop-min-price" className="block text-xs font-medium text-[#5A5952]">
                  Minimum Price (INR)
                </label>
                <input
                  id="prop-min-price"
                  type="number"
                  min={0}
                  step={500000}
                  placeholder="e.g. 20000000"
                  value={filters.minPrice}
                  onChange={(e) => updateFilter('minPrice', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] tabular-nums focus:border-[#171917] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prop-max-price" className="block text-xs font-medium text-[#5A5952]">
                  Maximum Price (INR)
                </label>
                <input
                  id="prop-max-price"
                  type="number"
                  min={0}
                  step={500000}
                  placeholder="e.g. 120000000"
                  value={filters.maxPrice}
                  onChange={(e) => updateFilter('maxPrice', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] tabular-nums focus:border-[#171917] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prop-min-area" className="block text-xs font-medium text-[#5A5952]">
                  Minimum Area (sq. ft.)
                </label>
                <input
                  id="prop-min-area"
                  type="number"
                  min={0}
                  step={500}
                  placeholder="e.g. 1500"
                  value={filters.minArea}
                  onChange={(e) => updateFilter('minArea', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] tabular-nums focus:border-[#171917] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prop-max-area" className="block text-xs font-medium text-[#5A5952]">
                  Maximum Area (sq. ft.)
                </label>
                <input
                  id="prop-max-area"
                  type="number"
                  min={0}
                  step={500}
                  placeholder="e.g. 40000"
                  value={filters.maxArea}
                  onChange={(e) => updateFilter('maxArea', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] tabular-nums focus:border-[#171917] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prop-status" className="block text-xs font-medium text-[#5A5952]">
                  Property Status
                </label>
                <select
                  id="prop-status"
                  value={filters.propertyStatus}
                  onChange={(e) =>
                    updateFilter(
                      'propertyStatus',
                      e.target.value as PropertyLifecycleStatus | 'All'
                    )
                  }
                  className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                >
                  <option value="All">Any Status</option>
                  {PROPERTY_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prop-sector" className="block text-xs font-medium text-[#5A5952]">
                  Sector / Locality
                </label>
                <input
                  id="prop-sector"
                  type="text"
                  placeholder="e.g. Sector 150, Sector 79"
                  value={filters.locationQuery}
                  onChange={(e) => updateFilter('locationQuery', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prop-beds" className="block text-xs font-medium text-[#5A5952]">
                  Min Bedrooms
                </label>
                <select
                  id="prop-beds"
                  value={filters.bedrooms}
                  onChange={(e) => updateFilter('bedrooms', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                >
                  <option value="">Any</option>
                  <option value="1">1+ Bedroom / Studio</option>
                  <option value="2">2+ Bedrooms</option>
                  <option value="3">3+ Bedrooms</option>
                  <option value="4">4+ Bedrooms</option>
                </select>
              </div>

              <div>
                <label htmlFor="prop-furnishing" className="block text-xs font-medium text-[#5A5952]">
                  Furnishing
                </label>
                <select
                  id="prop-furnishing"
                  value={filters.furnishing}
                  onChange={(e) =>
                    updateFilter('furnishing', e.target.value as FurnishingStatus | 'All')
                  }
                  className="mt-1.5 min-h-11 w-full border-b border-[#171917]/25 bg-transparent py-2 text-sm text-[#171917] focus:border-[#171917] focus:outline-none"
                >
                  <option value="All">Any Furnishing</option>
                  <option value="Unfurnished">Unfurnished</option>
                  <option value="Semi-Furnished">Semi-Furnished</option>
                  <option value="Fully Furnished">Fully Furnished</option>
                  <option value="Not Applicable">Not Applicable (Land)</option>
                </select>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#171917]/10 pt-4">
            <p className="text-xs text-[#5A5952] tabular-nums" data-testid="property-results-count">
              {loading ? (
                'Loading published properties...'
              ) : (
                <>
                  Showing <strong className="text-[#171917]">{displayed.length}</strong> published{' '}
                  {displayed.length === 1 ? 'property' : 'properties'}
                  {hasMore ? ' (more available)' : ''}
                </>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 border border-[#171917]/20 px-3.5 py-2 text-xs font-medium text-[#171917]">
                <input
                  type="checkbox"
                  checked={Boolean(filters.featuredOnly)}
                  onChange={(e) => updateFilter('featuredOnly', e.target.checked)}
                  className="accent-[#171917]"
                />
                <span>Featured Only</span>
              </label>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                aria-expanded={showAdvanced}
                className="inline-flex min-h-11 items-center gap-2 border border-[#171917]/20 px-4 py-2 text-xs font-medium text-[#171917] hover:bg-[#171917]/5"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showAdvanced ? 'Fewer Filters' : 'Price, Area & Status Filters'}</span>
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex min-h-11 items-center gap-2 border border-[#171917]/20 px-4 py-2 text-xs font-medium text-[#171917] hover:bg-[#171917]/5"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            </div>
          </div>
        </section>

        {/* Results Grid with Loading, Error, and Honest Empty States */}
        {loading ? (
          <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="animate-pulse border border-[#171917]/10 bg-white p-5"
              >
                <div className="aspect-[4/3] w-full bg-[#ECE7DC]" />
                <div className="mt-5 h-3 w-1/3 bg-[#ECE7DC]" />
                <div className="mt-3 h-6 w-3/4 bg-[#ECE7DC]" />
                <div className="mt-3 h-4 w-1/2 bg-[#ECE7DC]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-14 border border-red-900/20 bg-white px-8 py-14 text-center"
          >
            <h2 className="font-serif text-3xl text-[#171917]">Unable to Load Listings</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#5A5952]">{error}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => void refresh()}
                className="inline-flex min-h-11 items-center gap-2 bg-[#171917] px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#F5F2EA]"
              >
                Retry Loading
              </button>
              <a
                href={siteContent.phoneHref}
                className="inline-flex min-h-11 items-center border border-[#171917]/25 px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#171917] tabular-nums"
              >
                Call {siteContent.phoneDisplay}
              </a>
            </div>
          </div>
        ) : displayed.length === 0 ? (
          <div
            data-testid="property-empty-state"
            className="mt-14 border border-[#171917]/12 bg-white px-8 py-16 text-center"
          >
            <h2 className="font-serif text-3xl text-[#171917]">No Published Properties Found</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#5A5952]">
              No published listings match your current criteria right now. Many mandates are shared
              privately; adjust your filters or speak directly with Sunil Gulihar or Satvik Gulihar
              for curated off-market and upcoming opportunities across Delhi NCR.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex min-h-11 items-center gap-2 bg-[#171917] px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#F5F2EA]"
              >
                Reset All Filters
              </button>
              <Link
                to="/contact"
                className="inline-flex min-h-11 items-center border border-[#171917]/25 px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#171917] hover:bg-[#171917]/5"
              >
                Speak With an Advisor
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {displayed.map((property, index) => (
                <PropertyCard key={property.id} property={property} index={index} />
              ))}
            </div>

            {hasMore && (
              <div className="mt-14 text-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void loadMore()}
                  className="inline-flex min-h-12 items-center border border-[#171917] px-8 py-3 text-xs font-medium tracking-[0.1em] text-[#171917] transition-colors hover:bg-[#171917] hover:text-[#F5F2EA] disabled:opacity-50"
                >
                  {loadingMore ? 'Loading More...' : 'Load More Properties'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

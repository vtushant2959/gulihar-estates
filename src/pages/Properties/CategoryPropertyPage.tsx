import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { PRODUCTION_SITE_URL } from '../../services/seoService';
import { getCategoryRoutePath } from '../../data/seedTaxonomy';
import type { PropertyCategory } from '../../types';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ArchitecturalImage } from '../../components/common/ArchitecturalImage';
import { FaqAccordion } from '../../components/common/FaqAccordion';
import { PropertyCard } from '../../components/property/PropertyCard';
import { EnquiryForm } from '../../components/forms/EnquiryForm';
import { buildFaqPageJsonLd, CATEGORY_FAQS } from '../../data/faqData';
import { PropertiesPage } from './PropertiesPage';

interface CategoryPropertyPageProps {
  category: PropertyCategory;
  subCategorySlug?: string;
}

export function CategoryPropertyPage({ category, subCategorySlug }: CategoryPropertyPageProps) {
  const { categories, properties } = useEstate();

  const catConfig = useMemo(
    () => categories.find((c) => c.category === category) ?? categories[0],
    [categories, category]
  );

  const activeSub = useMemo(
    () =>
      subCategorySlug
        ? catConfig.subcategories.find((s) => s.slug === subCategorySlug)
        : undefined,
    [catConfig, subCategorySlug]
  );

  const baseRoute = getCategoryRoutePath(catConfig.category);
  const pageTitle = activeSub ? activeSub.name : catConfig.name;
  const pageIntro = activeSub ? activeSub.description : catConfig.editorialOverview;

  const similarProperties = useMemo(() => {
    const others = properties.filter((p) => {
      if (!p.published) return false;
      if (activeSub) {
        return p.category === catConfig.category && p.subCategorySlug !== activeSub.slug;
      }
      return p.category !== catConfig.category;
    });
    return others.slice(0, 3);
  }, [properties, catConfig.category, activeSub]);

  const faqs = useMemo(() => CATEGORY_FAQS[catConfig.category] ?? [], [catConfig.category]);

  const structuredData = useMemo(() => {
    const faqSchema = buildFaqPageJsonLd(faqs);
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
            name: catConfig.name,
            item: `${PRODUCTION_SITE_URL}${baseRoute}`,
          },
          ...(activeSub ? [{ '@type': 'ListItem', position: 4, name: activeSub.name }] : []),
        ],
      },
      ...(faqSchema ? [faqSchema] : []),
    ];
  }, [catConfig.name, baseRoute, activeSub, faqs]);

  usePageSeo({
    title: activeSub
      ? `${activeSub.name} in Delhi NCR: ${catConfig.name} | Gulihar Estates`
      : catConfig.seoTitle,
    description: activeSub
      ? `Explore ${activeSub.name.toLowerCase()} across Faridabad, Noida, Delhi, and wider NCR with Gulihar Estates.`
      : catConfig.seoDescription,
    ogImage: catConfig.heroImage,
    structuredData,
  });

  return (
    <div className="bg-[#F5F2EA]">
      {/* Editorial Category Banner */}
      <section className="relative flex min-h-[48vh] items-end overflow-hidden bg-[#171917] pb-14 pt-32 text-[#F5F2EA]">
        <div className="absolute inset-0">
          <ArchitecturalImage
            src={catConfig.heroImage}
            alt={pageTitle}
            priority
            className="h-full w-full"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#171917]/92 via-[#171917]/55 to-[#171917]/30"
        />
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 lg:px-12">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
            {activeSub ? `${catConfig.name.toUpperCase()} · DELHI NCR` : 'GULIHAR ESTATES · DELHI NCR'}
          </p>
          <h1 className="mt-3 font-serif text-4xl font-normal text-[#F5F2EA] sm:text-6xl">
            {pageTitle}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#F5F2EA]/85">{pageIntro}</p>
        </div>
      </section>

      {/* Breadcrumbs + Subcategory Selector Bar */}
      <div className="mx-auto max-w-[1440px] px-6 pt-10 lg:px-12">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Properties', href: '/properties' },
            ...(activeSub
              ? [{ label: catConfig.name, href: baseRoute }, { label: activeSub.name }]
              : [{ label: catConfig.name }]),
          ]}
        />

        {catConfig.subcategories.length > 1 && (
          <nav
            aria-label={`${catConfig.name} Subcategories`}
            className="flex flex-wrap items-center gap-2 border-y border-[#171917]/12 py-4"
          >
            <Link
              to={baseRoute}
              className={`px-4 py-2 text-xs font-medium transition-colors ${
                !activeSub
                  ? 'bg-[#171917] text-[#F5F2EA]'
                  : 'border border-[#171917]/15 bg-white text-[#171917] hover:bg-[#171917]/5'
              }`}
            >
              All {catConfig.name}
            </Link>
            {catConfig.subcategories.map((sub) => {
              const isCurrent = activeSub?.slug === sub.slug;
              return (
                <Link
                  key={sub.id}
                  to={`${baseRoute}/${sub.slug}`}
                  className={`px-4 py-2 text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'bg-[#171917] text-[#F5F2EA]'
                      : 'border border-[#171917]/15 bg-white text-[#171917] hover:bg-[#171917]/5'
                  }`}
                >
                  {sub.name}
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      {/* Filtered Property Discovery */}
      <PropertiesPage
        lockedCategory={catConfig.category}
        lockedSubCategorySlug={activeSub?.slug}
        pageTitle={pageTitle}
        pageSubtitle={catConfig.subtitle}
        embedded
        skipSeo
      />

      {/* Similar Properties */}
      {similarProperties.length > 0 && (
        <section className="border-t border-[#171917]/10 bg-white py-20">
          <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
                  RELATED EXPLORATION
                </p>
                <h2 className="mt-2 font-serif text-3xl text-[#171917] sm:text-4xl">
                  Similar Properties Across Delhi NCR
                </h2>
              </div>
              <Link
                to="/properties"
                className="editorial-link text-xs font-medium tracking-[0.08em] text-[#171917]"
              >
                Explore Full Portfolio
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
              {similarProperties.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Category Consultation & FAQs */}
      <section className="border-t border-[#171917]/10 bg-[#ECE7DC] py-20">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <FaqAccordion
                items={faqs}
                eyebrow="ADVISORY PERSPECTIVE"
                heading={`Guidance on ${pageTitle}`}
              />
              <Link
                to="/sell-your-property"
                className="mt-8 inline-flex min-h-11 items-center gap-2 border border-[#171917] px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-[#171917] hover:bg-[#171917] hover:text-[#F5F2EA]"
              >
                <span>Have a Property to Sell?</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
              </Link>
            </div>

            <div className="border border-[#171917]/12 bg-white p-8 lg:col-span-7 lg:p-10">
              <p className="text-xs font-medium tracking-[0.14em] text-[#B79A69]">
                DIRECT ENQUIRY
              </p>
              <h3 className="mt-2 font-serif text-3xl text-[#171917]">
                Discuss {pageTitle} Requirements
              </h3>
              <p className="mt-2 text-sm text-[#5A5952]">
                Share your preferred Delhi NCR location, space format, and indicative budget.
              </p>
              <div className="mt-6">
                <EnquiryForm
                  defaultEnquiryType={
                    catConfig.category === 'Commercial'
                      ? 'Commercial Property Enquiry'
                      : catConfig.category === 'Rental'
                        ? 'Rent a Property'
                        : 'Buy a Property'
                  }
                  ctaLabel="Request Curated Shortlist"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

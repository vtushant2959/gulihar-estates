import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { SeoComboLandingConfig } from '../../data/seedTaxonomy';
import type { EnquiryType, PropertyCategory } from '../../types';
import { usePageSeo } from '../../hooks/usePageSeo';
import { PRODUCTION_SITE_URL } from '../../services/seoService';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { ArchitecturalImage } from '../../components/common/ArchitecturalImage';
import { EnquiryForm } from '../../components/forms/EnquiryForm';
import { PropertiesPage } from './PropertiesPage';

function mapComboEnquiryType(category?: PropertyCategory): EnquiryType {
  switch (category) {
    case 'Commercial':
      return 'Commercial Property Enquiry';
    case 'Industrial':
      return 'Industrial Property Enquiry';
    case 'Rental':
      return 'Rent a Property';
    case 'Agricultural Land':
      return 'Agricultural Land Enquiry';
    default:
      return 'Buy a Property';
  }
}

function mapComboDefaultLocation(locationSlug?: string): string {
  switch (locationSlug) {
    case 'faridabad':
      return 'Faridabad';
    case 'noida':
      return 'Noida';
    case 'delhi':
      return 'Delhi';
    default:
      return '';
  }
}

export function SeoComboLandingPage({ config }: { config: SeoComboLandingConfig }) {
  const structuredData = useMemo(
    () => [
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
          { '@type': 'ListItem', position: 3, name: config.h1 },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: config.h1,
        description: config.seoDescription,
      },
    ],
    [config]
  );

  usePageSeo({
    title: config.seoTitle,
    description: config.seoDescription,
    ogImage: config.heroImage,
    structuredData,
  });

  const defaultEnquiryType = mapComboEnquiryType(config.category);
  const defaultLocation = mapComboDefaultLocation(config.locationSlug);

  return (
    <div className="bg-[#F5F2EA]">
      {/* Hero */}
      <section className="relative flex min-h-[46vh] items-end overflow-hidden bg-[#171917] pb-14 pt-32 text-[#F5F2EA]">
        <div className="absolute inset-0">
          <ArchitecturalImage
            src={config.heroImage}
            alt={config.h1}
            priority
            className="h-full w-full"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#171917]/92 via-[#171917]/55 to-[#171917]/30"
        />
        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-6 lg:px-12">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">{config.eyebrow}</p>
          <h1 className="mt-3 font-serif text-4xl font-normal text-[#F5F2EA] sm:text-6xl">
            {config.h1}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#F5F2EA]/85">
            {config.intro}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-6 pt-10 lg:px-12">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Properties', href: '/properties' },
            { label: config.h1 },
          ]}
        />

        {/* Enquiry-First Direct Advisory Card */}
        <section
          aria-label={`Enquire for ${config.h1}`}
          className="mt-6 grid grid-cols-1 gap-8 border border-[#171917]/12 bg-white p-7 lg:grid-cols-12 lg:p-10"
        >
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
              ENQUIRY-FIRST BRIEFING
            </p>
            <h2 className="mt-2 font-serif text-3xl text-[#171917]">
              Speak With Our Advisory Team
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5A5952]">
              Request live market options and private mandates tailored to your{' '}
              {config.h1.toLowerCase()} requirements directly from Sunil Gulihar and Satvik Gulihar.
            </p>
          </div>
          <div className="lg:col-span-7">
            <EnquiryForm
              mode={config.category === 'Agricultural Land' ? 'agricultural' : 'general'}
              defaultEnquiryType={defaultEnquiryType}
              defaultLocation={defaultLocation}
              ctaLabel="Request Property Consultation"
            />
          </div>
        </section>
      </div>

      <PropertiesPage
        lockedLocationSlug={config.locationSlug}
        lockedCategory={config.category}
        lockedSubCategorySlug={config.subCategorySlug}
        pageTitle={config.h1}
        pageSubtitle={config.intro}
        embedded
        skipSeo
      />

      {/* Internal Cross-Links */}
      <section className="border-t border-[#171917]/12 bg-[#ECE7DC] py-16">
        <div className="mx-auto max-w-4xl px-6 lg:px-12">
          <p className="text-xs font-medium tracking-[0.16em] text-[#B79A69]">
            RELATED GUIDES &amp; COLLECTIONS
          </p>
          <h2 className="mt-2 font-serif text-3xl text-[#171917]">Continue Exploring</h2>
          <ul className="mt-6 divide-y divide-[#171917]/12 border-y border-[#171917]/12">
            {config.relatedLinks.map((link) => (
              <li key={link.href}>
                <Link
                  to={link.href}
                  className="flex items-center justify-between py-4 text-sm font-medium text-[#171917] transition-colors hover:text-[#B79A69]"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

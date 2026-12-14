import { Link } from 'react-router-dom';
import { ArrowRight, Home, Phone, Search } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { BrandLogo } from '../../components/common/BrandLogo';

export function NotFoundPage() {
  const { siteContent } = useEstate();

  usePageSeo({
    title: 'Page Not Found | Gulihar Estates',
    description:
      'The requested page could not be located. Continue exploring residential, commercial, industrial, and land opportunities across Delhi NCR with Gulihar Estates.',
    noIndex: true,
  });

  return (
    <section className="bg-[#F5F2EA] pb-24 pt-32 lg:pt-40">
      <div className="mx-auto max-w-3xl px-6 text-center lg:px-12">
        <div className="flex justify-center">
          <BrandLogo size="md" surface="light" priority />
        </div>
        <p className="mt-8 font-mono text-xs tracking-[0.22em] text-[#B79A69]">ERROR 404</p>
        <h1 className="mt-3 font-serif text-4xl font-normal text-[#171917] sm:text-5xl lg:text-6xl">
          This Page Could Not Be Located
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#5A5952] sm:text-base">
          The link you followed may have moved, expired, or been mistyped. Explore our current
          Delhi NCR property discovery directory or connect directly with our advisory desk.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex min-h-12 items-center gap-2 bg-[#171917] px-6 py-3 text-xs font-medium tracking-[0.08em] text-[#F5F2EA] transition-colors hover:bg-[#343A31]"
          >
            <Home className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
            <span>Return Home</span>
          </Link>
          <Link
            to="/properties"
            className="inline-flex min-h-12 items-center gap-2 border border-[#171917] px-6 py-3 text-xs font-medium tracking-[0.08em] text-[#171917] transition-colors hover:bg-[#171917] hover:text-[#F5F2EA]"
          >
            <Search className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
            <span>Explore Properties</span>
          </Link>
          <Link
            to="/sell-your-property"
            className="inline-flex min-h-12 items-center gap-2 border border-[#171917]/25 bg-white px-6 py-3 text-xs font-medium tracking-[0.08em] text-[#171917] transition-colors hover:border-[#B79A69]"
          >
            <span>Sell Your Property</span>
            <ArrowRight className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-12 border-t border-[#171917]/12 pt-8 text-xs text-[#5A5952]">
          <p>
            Need direct assistance across Faridabad, Noida, Delhi, or wider NCR?{' '}
            <a
              href={siteContent.phoneHref}
              className="inline-flex items-center gap-1 font-medium text-[#171917] underline underline-offset-4 tabular-nums"
            >
              <Phone className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
              <span>{siteContent.phoneDisplay}</span>
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

import { Link } from 'react-router-dom';
import { ArrowUpRight, MessageCircle, Phone } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { getCategoryRoutePath } from '../../data/seedTaxonomy';
import { trackEvent } from '../../lib/analytics';
import { buildWhatsAppUrl } from '../../utils/propertyFilters';
import { BrandLogo } from '../common/BrandLogo';

function isVerifiedSocialProfileUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const path = parsed.pathname.replace(/\/+$/, '');
    // Reject bare homepage placeholders like https://instagram.com or https://linkedin.com/
    return path.length > 1;
  } catch {
    return false;
  }
}

export function Footer() {
  const { siteContent, locations, categories } = useEstate();
  const year = new Date().getFullYear();
  const activeLocations = locations.filter((l) => l.enabled);

  const whatsappUrl = buildWhatsAppUrl(
    siteContent.whatsappNumber,
    'Hello Gulihar Estates, I would like to discuss a property requirement across Delhi NCR.'
  );

  const verifiedSocials = [
    { label: 'Instagram', url: siteContent.socialLinks?.instagram },
    { label: 'LinkedIn', url: siteContent.socialLinks?.linkedin },
    { label: 'Facebook', url: siteContent.socialLinks?.facebook },
    { label: 'YouTube', url: siteContent.socialLinks?.youtube },
  ].filter((item) => isVerifiedSocialProfileUrl(item.url));

  return (
    <footer className="border-t border-[#F5F2EA]/10 bg-[#171917] text-[#F5F2EA]">
      <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-12 lg:py-24">
        {/* Top Editorial Row */}
        <div className="grid grid-cols-1 gap-12 border-b border-[#F5F2EA]/12 pb-16 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link
              to="/"
              aria-label={`${siteContent.brandName} Home`}
              className="inline-flex items-center transition-opacity hover:opacity-90"
            >
              <BrandLogo size="lg" surface="dark" alt={siteContent.brandName} />
            </Link>
            <p className="mt-4 font-serif text-xl italic text-[#B79A69]">
              {siteContent.tagline}
            </p>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#A7A49B]">
              {siteContent.footerSummary}
            </p>
            <p className="mt-4 text-xs tracking-wide text-[#A7A49B]">
              {siteContent.primaryMarket}
            </p>
            {siteContent.businessAddress?.trim() && (
              <p className="mt-2 text-xs leading-relaxed text-[#A7A49B]/85">
                {siteContent.businessAddress}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:col-span-8">
            <div>
              <h2 className="font-sans text-xs font-medium tracking-[0.12em] text-[#B79A69]">
                Locations
              </h2>
              <ul className="mt-5 space-y-3 text-sm text-[#F5F2EA]/80">
                {activeLocations.map((loc) => (
                  <li key={loc.id}>
                    <Link
                      to={`/properties/${loc.slug}`}
                      className="transition-colors hover:text-[#F5F2EA]"
                    >
                      {loc.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    to="/properties"
                    className="transition-colors hover:text-[#F5F2EA]"
                  >
                    All Properties
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-xs font-medium tracking-[0.12em] text-[#B79A69]">
                Categories
              </h2>
              <ul className="mt-5 space-y-3 text-sm text-[#F5F2EA]/80">
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      to={getCategoryRoutePath(cat.category)}
                      className="transition-colors hover:text-[#F5F2EA]"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-xs font-medium tracking-[0.12em] text-[#B79A69]">
                Advisory
              </h2>
              <ul className="mt-5 space-y-3 text-sm text-[#F5F2EA]/80">
                <li>
                  <Link to="/sell-your-property" className="transition-colors hover:text-[#F5F2EA]">
                    Sell Your Property
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="transition-colors hover:text-[#F5F2EA]">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/services" className="transition-colors hover:text-[#F5F2EA]">
                    Services
                  </Link>
                </li>
                <li>
                  <Link to="/investment" className="transition-colors hover:text-[#F5F2EA]">
                    Property Investment
                  </Link>
                </li>
                <li>
                  <Link to="/insights" className="transition-colors hover:text-[#F5F2EA]">
                    Insights
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="transition-colors hover:text-[#F5F2EA]">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-xs font-medium tracking-[0.12em] text-[#B79A69]">
                Direct Advisory
              </h2>
              <div className="mt-5 space-y-4 text-sm">
                <a
                  href={siteContent.phoneHref}
                  onClick={() => trackEvent('phone_clicked', { placement: 'footer' })}
                  className="flex items-center gap-2.5 text-[#F5F2EA] transition-colors hover:text-[#B79A69]"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[#B79A69]" aria-hidden="true" />
                  <span className="tabular-nums">{siteContent.phoneDisplay}</span>
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('whatsapp_clicked', { placement: 'footer' })}
                  className="flex items-center gap-2.5 text-[#F5F2EA] transition-colors hover:text-[#B79A69]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#B79A69]" aria-hidden="true" />
                  <span>WhatsApp Advisory</span>
                </a>
                <div className="pt-2">
                  <p className="text-xs text-[#A7A49B]">Principals</p>
                  <p className="mt-1 text-sm text-[#F5F2EA]/90">
                    Sunil Gulihar · Satvik Gulihar
                  </p>
                </div>
                {verifiedSocials.length > 0 && (
                  <div className="flex flex-wrap gap-4 pt-2 text-xs text-[#A7A49B]">
                    {verifiedSocials.map((social) => (
                      <a
                        key={social.label}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-[#F5F2EA]"
                      >
                        {social.label} <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Popular Search Guides Strip (Clean Internal SEO Architecture) */}
        <div className="border-b border-[#F5F2EA]/10 py-6">
          <p className="text-[11px] font-medium tracking-[0.14em] text-[#B79A69]">
            CURATED DISCOVERY GUIDES
          </p>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#A7A49B]">
            <Link to="/residential-properties-in-faridabad" className="hover:text-[#F5F2EA]">
              Residential Properties in Faridabad
            </Link>
            <Link to="/builder-floors-in-faridabad" className="hover:text-[#F5F2EA]">
              Builder Floors in Faridabad
            </Link>
            <Link to="/flats-in-noida" className="hover:text-[#F5F2EA]">
              Flats in Noida
            </Link>
            <Link to="/residential-plots-in-delhi-ncr" className="hover:text-[#F5F2EA]">
              Residential Plots in Delhi NCR
            </Link>
            <Link to="/sco-properties-in-faridabad" className="hover:text-[#F5F2EA]">
              SCO Properties in Faridabad
            </Link>
            <Link to="/shops-in-noida" className="hover:text-[#F5F2EA]">
              Shops in Noida
            </Link>
            <Link to="/agricultural-land-in-delhi-ncr" className="hover:text-[#F5F2EA]">
              Agricultural Land in Delhi NCR
            </Link>
            <Link to="/industrial-properties-in-delhi-ncr" className="hover:text-[#F5F2EA]">
              Industrial Properties in Delhi NCR
            </Link>
          </div>
        </div>

        {/* Bottom Legal & Governance Strip */}
        <div className="mt-8 flex flex-col gap-4 text-xs text-[#A7A49B] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {siteContent.brandName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link to="/privacy-policy" className="hover:text-[#F5F2EA]">
              Privacy Policy
            </Link>
            <Link to="/terms-and-conditions" className="hover:text-[#F5F2EA]">
              Terms &amp; Conditions
            </Link>
            <Link to="/property-disclaimer" className="hover:text-[#F5F2EA]">
              Property Disclaimer
            </Link>
            <Link to="/cookie-policy" className="hover:text-[#F5F2EA]">
              Cookie Policy
            </Link>
            <Link to="/admin" className="hover:text-[#B79A69]">
              Management Console
            </Link>
          </div>
        </div>

        {/* Subtle Developer Credit */}
        <div className="mt-5 border-t border-[#F5F2EA]/8 pt-4 text-[11px] tracking-wide text-[#A7A49B]/75">
          <p>
            Developed by{' '}
            <a
              href="https://www.tushantverma.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#A7A49B] underline-offset-4 transition-colors hover:text-[#B79A69] hover:underline"
            >
              Tushant Verma
            </a>
            <span className="mx-2 text-[#F5F2EA]/25" aria-hidden="true">
              |
            </span>
            <a
              href="https://www.lokalynk.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#A7A49B] underline-offset-4 transition-colors hover:text-[#B79A69] hover:underline"
            >
              Lokalynk
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

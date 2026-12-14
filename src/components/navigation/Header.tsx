import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Menu, Phone, X } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { getCategoryRoutePath } from '../../data/seedTaxonomy';
import { trackEvent } from '../../lib/analytics';
import { buildWhatsAppUrl } from '../../utils/propertyFilters';
import { BrandLogo } from '../common/BrandLogo';

export function Header() {
  const { pathname } = useLocation();
  const { siteContent, locations, categories } = useEstate();
  const isHome = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const megaRef = useRef<HTMLDivElement>(null);

  const activeLocations = locations.filter((l) => l.enabled);
  const navVis = {
    agriculturalLand: true,
    sellProperty: true,
    about: true,
    insights: true,
    contact: true,
    ...(siteContent.navVisibility || {}),
  };

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 48);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const transparent = isHome && !scrolled && !mobileOpen && !megaOpen;

  const whatsappHref = buildWhatsAppUrl(
    siteContent.whatsappNumber,
    'Hello Gulihar Estates, I would like to speak with an advisor regarding real estate opportunities across Delhi NCR.'
  );

  return (
    <>
      <header
        ref={megaRef}
        className={`fixed inset-x-0 top-0 z-[60] transition-colors duration-300 ${
          transparent
            ? 'bg-gradient-to-b from-[#171917]/65 to-transparent text-[#F5F2EA]'
            : 'border-b border-[#171917]/10 bg-[#F5F2EA]/97 text-[#171917] backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-18 max-w-[1440px] items-center justify-between gap-6 px-6 lg:px-12">
          {/* Zone 1: Official Brand Logo */}
          <Link
            to="/"
            aria-label={`${siteContent.brandName} Home`}
            className="inline-flex shrink-0 items-center transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B79A69]"
          >
            <BrandLogo
              size="md"
              surface={transparent ? 'dark' : 'light'}
              priority
              alt={siteContent.brandName}
            />
          </Link>

          {/* Zone 2: Clean Single-Line Navigation */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-sm font-medium lg:flex"
          >
            <button
              type="button"
              aria-expanded={megaOpen}
              aria-controls="properties-mega-menu"
              onClick={() => setMegaOpen((v) => !v)}
              className="editorial-link flex shrink-0 items-center gap-1 whitespace-nowrap py-1"
            >
              <span>Properties</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  megaOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {navVis.agriculturalLand && (
              <Link
                to="/properties/agricultural-land"
                className="editorial-link shrink-0 whitespace-nowrap py-1"
              >
                Agricultural Land
              </Link>
            )}

            {navVis.sellProperty && (
              <Link
                to="/sell-your-property"
                className="editorial-link shrink-0 whitespace-nowrap py-1"
              >
                Sell Your Property
              </Link>
            )}

            {navVis.about && (
              <Link
                to="/about"
                className="editorial-link shrink-0 whitespace-nowrap py-1"
              >
                About
              </Link>
            )}

            {navVis.insights && (
              <Link
                to="/insights"
                className="editorial-link shrink-0 whitespace-nowrap py-1"
              >
                Insights
              </Link>
            )}

            {navVis.contact && (
              <Link
                to="/contact"
                className="editorial-link shrink-0 whitespace-nowrap py-1"
              >
                Contact
              </Link>
            )}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex shrink-0 items-center gap-3">
            <Link
              to="/contact"
              className={`hidden shrink-0 whitespace-nowrap border px-5 py-2.5 text-xs font-medium tracking-[0.08em] transition-colors lg:inline-flex ${
                transparent
                  ? 'border-[#F5F2EA]/70 text-[#F5F2EA] hover:border-[#B79A69] hover:bg-[#B79A69] hover:text-[#171917]'
                  : 'border-[#171917] bg-[#171917] text-[#F5F2EA] hover:border-[#B79A69] hover:bg-[#B79A69] hover:text-[#171917]'
              }`}
            >
              Enquire Now
            </Link>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-11 w-11 items-center justify-center lg:hidden"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Architectural Properties Mega Menu: Independent Location & Category Systems */}
        {megaOpen && (
          <div
            id="properties-mega-menu"
            role="region"
            aria-label="Properties Navigation"
            className="hidden border-t border-[#171917]/10 bg-[#F5F2EA] text-[#171917] shadow-xl lg:block"
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-10 px-12 py-10">
              {/* Column A: By Location */}
              <div className="col-span-3 border-r border-[#171917]/10 pr-8">
                <p className="text-[11px] font-medium tracking-[0.16em] text-[#B79A69]">
                  BY LOCATION
                </p>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {activeLocations.map((loc) => (
                    <li key={loc.id}>
                      <Link
                        to={`/properties/${loc.slug}`}
                        className="group flex items-center justify-between py-1 text-[#171917]/85 transition-colors hover:text-[#171917]"
                      >
                        <span className="font-serif text-xl">{loc.name}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-[#B79A69] opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 border-t border-[#171917]/10 pt-5">
                  <Link
                    to="/properties"
                    className="editorial-link inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.08em] text-[#171917]"
                  >
                    <span>Explore All Properties</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Column B: By Property Category & Subcategories */}
              <div className="col-span-9">
                <p className="text-[11px] font-medium tracking-[0.16em] text-[#B79A69]">
                  BY PROPERTY CATEGORY
                </p>
                <div className="mt-4 grid grid-cols-3 gap-x-8 gap-y-7">
                  {categories.map((cat) => {
                    const baseRoute = getCategoryRoutePath(cat.category);
                    return (
                      <div key={cat.id}>
                        <Link
                          to={baseRoute}
                          className="font-serif text-xl font-medium text-[#171917] transition-colors hover:text-[#B79A69]"
                        >
                          {cat.name}
                        </Link>
                        <ul className="mt-2.5 space-y-1.5 text-xs text-[#5A5952]">
                          {cat.subcategories.map((sub) => (
                            <li key={sub.id}>
                              <Link
                                to={
                                  cat.category === 'Agricultural Land'
                                    ? '/properties/agricultural-land'
                                    : `${baseRoute}/${sub.slug}`
                                }
                                className="inline-block py-0.5 transition-colors hover:text-[#171917]"
                              >
                                {sub.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Full-Screen Mobile Navigation Overlay (sits cleanly above floating action bar) */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          data-testid="mobile-nav-overlay"
          className="fixed inset-0 z-[55] flex flex-col justify-between overflow-y-auto bg-[#171917] px-6 pb-10 pt-24 text-[#F5F2EA] lg:hidden"
        >
          <div className="space-y-8">
            <nav aria-label="Mobile Primary" className="flex flex-col space-y-3.5">
              {[
                { label: 'Home', href: '/', visible: true },
                { label: 'All Properties', href: '/properties', visible: true },
                {
                  label: 'Agricultural Land',
                  href: '/properties/agricultural-land',
                  visible: navVis.agriculturalLand,
                },
                {
                  label: 'Sell Your Property',
                  href: '/sell-your-property',
                  visible: navVis.sellProperty,
                },
                { label: 'About Us', href: '/about', visible: navVis.about },
                { label: 'Services', href: '/services', visible: true },
                { label: 'Property Investment', href: '/investment', visible: true },
                { label: 'Insights', href: '/insights', visible: navVis.insights },
                { label: 'Contact', href: '/contact', visible: navVis.contact },
              ]
                .filter((link) => link.visible)
                .map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    className="font-serif text-3xl font-normal tracking-tight text-[#F5F2EA] transition-colors hover:text-[#B79A69]"
                  >
                    {link.label}
                  </Link>
                ))}
            </nav>

            <div className="border-t border-[#F5F2EA]/15 pt-6">
              <p className="mb-3 text-xs tracking-wider text-[#B79A69]">Explore By Location</p>
              <div className="grid grid-cols-2 gap-2.5 text-sm">
                {activeLocations.map((loc) => (
                  <Link
                    key={loc.id}
                    to={`/properties/${loc.slug}`}
                    className="py-1 text-[#F5F2EA]/85 hover:text-[#B79A69]"
                  >
                    {loc.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="border-t border-[#F5F2EA]/15 pt-6">
              <p className="mb-3 text-xs tracking-wider text-[#B79A69]">Property Categories</p>
              <div className="grid grid-cols-2 gap-2.5 text-sm">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={getCategoryRoutePath(cat.category)}
                    className="py-1 text-[#F5F2EA]/85 hover:text-[#B79A69]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 space-y-3 border-t border-[#F5F2EA]/15 pt-6">
            <a
              href={siteContent.phoneHref}
              onClick={() => trackEvent('phone_clicked', { placement: 'mobile_header' })}
              className="flex min-h-12 w-full items-center justify-center gap-2 border border-[#F5F2EA]/30 px-4 py-3 text-sm font-medium text-[#F5F2EA]"
            >
              <Phone className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
              <span>Call {siteContent.phoneDisplay}</span>
            </a>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_clicked', { placement: 'mobile_header' })}
              className="flex min-h-12 w-full items-center justify-center bg-[#B79A69] px-4 py-3 text-sm font-medium text-[#171917]"
            >
              Message on WhatsApp
            </a>
          </div>
        </div>
      )}
    </>
  );
}

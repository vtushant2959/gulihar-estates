import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Menu, Phone, X } from 'lucide-react';
import { useEstate } from '../../context/EstateContext';
import { getCategoryRoutePath } from '../../data/seedTaxonomy';
import { trackEvent } from '../../lib/analytics';
import { buildWhatsAppUrl } from '../../utils/propertyFilters';
import { BrandLogo } from '../common/BrandLogo';

const PROPERTY_MENU_PILLARS = [
  {
    label: 'Residential',
    desc: 'Independent builder floors, flats & freehold plots',
    href: '/properties/residential',
  },
  {
    label: 'Commercial',
    desc: 'SCO plazas, retail shops & studio apartments',
    href: '/properties/commercial',
  },
  {
    label: 'Rental',
    desc: 'Residential, commercial & industrial leasing',
    href: '/properties/rental',
  },
  {
    label: 'Investment',
    desc: 'Disciplined capital advisory & opportunity evaluation',
    href: '/properties/investment',
  },
  {
    label: 'Industrial',
    desc: 'Industrial units, plots & logistics warehouses',
    href: '/properties/industrial',
  },
  {
    label: 'Agricultural Land',
    desc: 'Peripheral NCR acreage & landholdings',
    href: '/properties/agricultural-land',
  },
] as const;

export function Header() {
  const { pathname } = useLocation();
  const { siteContent, locations, categories } = useEstate();
  const isHome = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobilePropsOpen, setMobilePropsOpen] = useState(true);
  const megaRef = useRef<HTMLDivElement>(null);
  const closeHoverTimeoutRef = useRef<number | null>(null);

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

  const openMegaMenu = () => {
    if (closeHoverTimeoutRef.current) {
      window.clearTimeout(closeHoverTimeoutRef.current);
      closeHoverTimeoutRef.current = null;
    }
    setMegaOpen(true);
  };

  const scheduleCloseMegaMenu = () => {
    if (closeHoverTimeoutRef.current) {
      window.clearTimeout(closeHoverTimeoutRef.current);
    }
    closeHoverTimeoutRef.current = window.setTimeout(() => {
      setMegaOpen(false);
    }, 150);
  };

  const transparent = isHome && !scrolled && !mobileOpen && !megaOpen;

  const whatsappHref = buildWhatsAppUrl(
    siteContent.whatsappNumber,
    'Hello Gulihar Estates, I would like to speak with an advisor regarding real estate opportunities across Delhi NCR.'
  );

  return (
    <>
      <header
        ref={megaRef}
        onMouseLeave={scheduleCloseMegaMenu}
        className={`fixed inset-x-0 top-0 z-[60] transition-colors duration-300 ${
          transparent
            ? 'bg-gradient-to-b from-[#171917]/65 to-transparent text-[#F5F2EA]'
            : 'border-b border-[#171917]/10 bg-[#F5F2EA]/97 text-[#171917] backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-18 max-w-[1440px] items-center justify-between gap-4 px-5 lg:px-12">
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
            className="hidden items-center gap-6 text-sm font-medium xl:gap-7 lg:flex"
          >
            <Link
              to="/"
              className="editorial-link shrink-0 whitespace-nowrap py-1"
            >
              Home
            </Link>

            {navVis.about && (
              <Link
                to="/about"
                className="editorial-link shrink-0 whitespace-nowrap py-1"
              >
                About Us
              </Link>
            )}

            <div
              className="relative"
              onMouseEnter={openMegaMenu}
            >
              <button
                type="button"
                aria-expanded={megaOpen}
                aria-controls="properties-mega-menu"
                onClick={() => setMegaOpen((v) => !v)}
                className="editorial-link flex shrink-0 items-center gap-1 whitespace-nowrap py-1"
              >
                <span>All Properties</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    megaOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {navVis.sellProperty && (
              <Link
                to="/sell-your-property"
                className="editorial-link shrink-0 whitespace-nowrap py-1"
              >
                Sell Your Property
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

          {/* Zone 3: Primary Action + Mobile Menu Trigger */}
          <div className="flex shrink-0 items-center gap-3">
            <Link
              to="/contact#enquiry-form"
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

        {/* All Properties Architectural Dropdown Menu */}
        {megaOpen && (
          <div
            id="properties-mega-menu"
            role="region"
            aria-label="All Properties Menu"
            onMouseEnter={openMegaMenu}
            onMouseLeave={scheduleCloseMegaMenu}
            className="hidden border-t border-[#171917]/10 bg-[#F5F2EA] text-[#171917] shadow-xl lg:block"
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-10 px-12 py-10">
              {/* Column A: Core Real Estate Verticals */}
              <div className="col-span-7 border-r border-[#171917]/10 pr-8">
                <p className="text-[11px] font-medium tracking-[0.16em] text-[#B79A69]">
                  ALL PROPERTY CATEGORIES
                </p>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  {PROPERTY_MENU_PILLARS.map((item) => (
                    <Link
                      key={item.href}
                      to={item.href}
                      className="group border border-[#171917]/10 bg-white p-4 transition-colors hover:border-[#B79A69]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-xl text-[#171917] group-hover:text-[#B79A69]">
                          {item.label}
                        </span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-[#B79A69] opacity-70 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-1 text-xs text-[#5A5952]">{item.desc}</p>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Column B: Locations & Subcategories */}
              <div className="col-span-5 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] font-medium tracking-[0.16em] text-[#B79A69]">
                    EXPLORE BY LOCATION
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                    {activeLocations.map((loc) => (
                      <Link
                        key={loc.id}
                        to={`/properties/${loc.slug}`}
                        className="group flex items-center justify-between border-b border-[#171917]/10 py-2 text-[#171917]/85 transition-colors hover:text-[#171917]"
                      >
                        <span className="font-serif text-lg">{loc.name}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-[#B79A69] opacity-60 group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </Link>
                    ))}
                  </div>

                  <p className="mt-6 text-[11px] font-medium tracking-[0.16em] text-[#B79A69]">
                    DIRECT SUBCATEGORIES
                  </p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#5A5952]">
                    {categories.flatMap((cat) =>
                      cat.subcategories.slice(0, 3).map((sub) => (
                        <Link
                          key={sub.id}
                          to={
                            cat.category === 'Agricultural Land'
                              ? '/properties/agricultural-land'
                              : `${getCategoryRoutePath(cat.category)}/${sub.slug}`
                          }
                          className="underline-offset-4 hover:text-[#171917] hover:underline"
                        >
                          {sub.name}
                        </Link>
                      ))
                    )}
                  </div>
                </div>

                <div className="mt-6 border-t border-[#171917]/10 pt-4">
                  <Link
                    to="/properties"
                    className="editorial-link inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.08em] text-[#171917]"
                  >
                    <span>Browse Complete Property Directory</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Full-Screen Mobile Navigation Overlay */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          data-testid="mobile-nav-overlay"
          className="fixed inset-0 z-[55] flex flex-col justify-between overflow-y-auto bg-[#171917] px-6 pb-10 pt-24 text-[#F5F2EA] lg:hidden"
        >
          <div className="space-y-6">
            <nav aria-label="Mobile Primary" className="flex flex-col space-y-3">
              <Link
                to="/"
                className="font-serif text-3xl font-normal tracking-tight text-[#F5F2EA] hover:text-[#B79A69]"
              >
                Home
              </Link>
              {navVis.about && (
                <Link
                  to="/about"
                  className="font-serif text-3xl font-normal tracking-tight text-[#F5F2EA] hover:text-[#B79A69]"
                >
                  About Us
                </Link>
              )}

              {/* Mobile Accordion: All Properties */}
              <div className="border-y border-[#F5F2EA]/12 py-3">
                <button
                  type="button"
                  aria-expanded={mobilePropsOpen}
                  onClick={() => setMobilePropsOpen((v) => !v)}
                  className="flex w-full items-center justify-between font-serif text-3xl font-normal tracking-tight text-[#F5F2EA]"
                >
                  <span>All Properties</span>
                  <ChevronDown
                    className={`h-5 w-5 text-[#B79A69] transition-transform ${
                      mobilePropsOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {mobilePropsOpen && (
                  <div className="mt-3 grid grid-cols-2 gap-2.5 pl-1 text-sm">
                    {PROPERTY_MENU_PILLARS.map((item) => (
                      <Link
                        key={item.href}
                        to={item.href}
                        className="border border-[#F5F2EA]/12 bg-[#1D201D] px-3 py-2 text-[#F5F2EA]/90 hover:border-[#B79A69] hover:text-[#B79A69]"
                      >
                        {item.label}
                      </Link>
                    ))}
                    <Link
                      to="/properties"
                      className="col-span-2 py-1 text-xs font-medium text-[#B79A69] underline underline-offset-4"
                    >
                      View All Properties Directory
                    </Link>
                  </div>
                )}
              </div>

              {navVis.sellProperty && (
                <Link
                  to="/sell-your-property"
                  className="font-serif text-3xl font-normal tracking-tight text-[#F5F2EA] hover:text-[#B79A69]"
                >
                  Sell Your Property
                </Link>
              )}
              <Link
                to="/services"
                className="font-serif text-3xl font-normal tracking-tight text-[#F5F2EA] hover:text-[#B79A69]"
              >
                Services
              </Link>
              {navVis.insights && (
                <Link
                  to="/insights"
                  className="font-serif text-3xl font-normal tracking-tight text-[#F5F2EA] hover:text-[#B79A69]"
                >
                  Insights
                </Link>
              )}
              {navVis.contact && (
                <Link
                  to="/contact#enquiry-form"
                  className="font-serif text-3xl font-normal tracking-tight text-[#F5F2EA] hover:text-[#B79A69]"
                >
                  Contact
                </Link>
              )}
            </nav>

            <div className="border-t border-[#F5F2EA]/15 pt-5">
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
          </div>

          <div className="mt-8 space-y-3 border-t border-[#F5F2EA]/15 pt-6">
            <a
              href={siteContent.phoneHref}
              onClick={() => trackEvent('phone_click', { placement: 'mobile_header' })}
              className="flex min-h-12 w-full items-center justify-center gap-2 border border-[#F5F2EA]/30 px-4 py-3 text-sm font-medium text-[#F5F2EA]"
            >
              <Phone className="h-4 w-4 text-[#B79A69]" aria-hidden="true" />
              <span>Call {siteContent.phoneDisplay}</span>
            </a>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_click', { placement: 'mobile_header' })}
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

import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { EstateProvider } from './context/EstateContext';
import { SEO_COMBO_LANDING_PAGES } from './data/seedTaxonomy';
import { trackPageView } from './lib/analytics';
import { SmoothScrollProvider } from './components/animations/SmoothScrollProvider';
import { PublicLayout } from './components/layout/PublicLayout';
import { BrandLogo } from './components/common/BrandLogo';
import { HomePage } from './pages/Home/HomePage';

// Route-level code splitting for secondary public pages and admin console
const LazyAboutPage = lazy(() =>
  import('./pages/About/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const LazyPropertiesPage = lazy(() =>
  import('./pages/Properties/PropertiesPage').then((m) => ({ default: m.PropertiesPage }))
);
const LazyPropertySegmentResolver = lazy(() =>
  import('./pages/Properties/PropertyRouteResolver').then((m) => ({
    default: m.PropertySegmentResolver,
  }))
);
const LazyPropertySubcategoryResolver = lazy(() =>
  import('./pages/Properties/PropertyRouteResolver').then((m) => ({
    default: m.PropertySubcategoryResolver,
  }))
);
const LazySeoComboLandingPage = lazy(() =>
  import('./pages/Properties/SeoComboLandingPage').then((m) => ({
    default: m.SeoComboLandingPage,
  }))
);
const LazyServicesPage = lazy(() =>
  import('./pages/Services/ServicesPage').then((m) => ({ default: m.ServicesPage }))
);
const LazySellPropertyPage = lazy(() =>
  import('./pages/SellProperty/SellPropertyPage').then((m) => ({ default: m.SellPropertyPage }))
);
const LazyInvestmentPage = lazy(() =>
  import('./pages/Investment/InvestmentPage').then((m) => ({ default: m.InvestmentPage }))
);
const LazyInsightsPage = lazy(() =>
  import('./pages/Blog/InsightsPage').then((m) => ({ default: m.InsightsPage }))
);
const LazyArticlePage = lazy(() =>
  import('./pages/Blog/ArticlePage').then((m) => ({ default: m.ArticlePage }))
);
const LazyContactPage = lazy(() =>
  import('./pages/Contact/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const LazyThankYouPage = lazy(() =>
  import('./pages/ThankYou/ThankYouPage').then((m) => ({ default: m.ThankYouPage }))
);
const LazyPrivacyPolicyPage = lazy(() =>
  import('./pages/Legal/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const LazyTermsConditionsPage = lazy(() =>
  import('./pages/Legal/LegalPages').then((m) => ({ default: m.TermsConditionsPage }))
);
const LazyPropertyDisclaimerPage = lazy(() =>
  import('./pages/Legal/LegalPages').then((m) => ({ default: m.PropertyDisclaimerPage }))
);
const LazyCookiePolicyPage = lazy(() =>
  import('./pages/Legal/LegalPages').then((m) => ({ default: m.CookiePolicyPage }))
);
const LazyNotFoundPage = lazy(() =>
  import('./pages/NotFound/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const LazyAdminPage = lazy(() =>
  import('./pages/Admin/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function PublicRouteFallback() {
  return (
    <div
      aria-busy="true"
      className="flex min-h-[65vh] flex-col items-center justify-center gap-5 bg-[#F5F2EA] pt-24 text-xs tracking-[0.18em] text-[#5A5952]"
    >
      <BrandLogo size="lg" surface="light" priority />
      <span className="block h-px w-24 bg-[#B79A69]/60 animate-pulse" aria-hidden="true" />
      <span>LOADING GULIHAR ESTATES...</span>
    </div>
  );
}

function RouteAnalyticsTracker() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    trackPageView(pathname, search, document.title);
  }, [pathname, search]);

  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <EstateProvider>
          <BrowserRouter>
            <RouteAnalyticsTracker />
            <SmoothScrollProvider>
              <Routes>
                {/* Dedicated Admin CMS Route (Code-split) */}
                <Route
                  path="/admin"
                  element={
                    <Suspense
                      fallback={
                        <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#171917] text-xs tracking-[0.18em] text-[#F5F2EA]">
                          <BrandLogo size="lg" surface="dark" priority />
                          <span className="block h-px w-24 bg-[#B79A69]/60 animate-pulse" aria-hidden="true" />
                          <span>Loading Gulihar Estates Console...</span>
                        </div>
                      }
                    >
                      <LazyAdminPage />
                    </Suspense>
                  }
                />

                {/* Primary Home Route (Eager for fast LCP) */}
                <Route
                  path="/"
                  element={
                    <PublicLayout>
                      <HomePage />
                    </PublicLayout>
                  }
                />

                {/* Secondary Public Routes (Lazy code-split) */}
                <Route
                  path="/about"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyAboutPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />

                {/* Properties Discovery Architecture:
                    - /properties (all)
                    - /properties/:segment (Location OR Category OR Agricultural Land OR Property Details)
                    - /properties/:categorySlug/:subSlug (Subcategory pages) */}
                <Route
                  path="/properties"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyPropertiesPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/properties/investment"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyInvestmentPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/properties/:categorySlug/:subSlug"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyPropertySubcategoryResolver />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/properties/:segment"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyPropertySegmentResolver />
                      </Suspense>
                    </PublicLayout>
                  }
                />

                {/* Dedicated Sell Your Property Route (+ legacy redirect) */}
                <Route
                  path="/sell-your-property"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazySellPropertyPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/sell-property"
                  element={<Navigate to="/sell-your-property" replace />}
                />

                {/* Legacy Category Redirects (Luxury category removed cleanly) */}
                <Route
                  path="/residential"
                  element={<Navigate to="/properties/residential" replace />}
                />
                <Route
                  path="/commercial"
                  element={<Navigate to="/properties/commercial" replace />}
                />
                <Route
                  path="/industrial"
                  element={<Navigate to="/properties/industrial" replace />}
                />
                <Route path="/land" element={<Navigate to="/properties/land" replace />} />
                <Route
                  path="/agricultural-land"
                  element={<Navigate to="/properties/agricultural-land" replace />}
                />
                <Route path="/rentals" element={<Navigate to="/properties/rentals" replace />} />
                <Route path="/luxury" element={<Navigate to="/properties" replace />} />

                {/* Dedicated Location + Category SEO Discovery Routes */}
                {SEO_COMBO_LANDING_PAGES.map((cfg) => (
                  <Route
                    key={cfg.path}
                    path={cfg.path}
                    element={
                      <PublicLayout>
                        <Suspense fallback={<PublicRouteFallback />}>
                          <LazySeoComboLandingPage config={cfg} />
                        </Suspense>
                      </PublicLayout>
                    }
                  />
                ))}

                <Route
                  path="/services"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyServicesPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/investment"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyInvestmentPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/insights"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyInsightsPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/insights/:slug"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyArticlePage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/contact"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyContactPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/thank-you"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyThankYouPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/privacy-policy"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyPrivacyPolicyPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/terms-and-conditions"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyTermsConditionsPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/property-disclaimer"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyPropertyDisclaimerPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
                <Route
                  path="/cookie-policy"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyCookiePolicyPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />

                {/* Dedicated 404 Not Found Page */}
                <Route
                  path="*"
                  element={
                    <PublicLayout>
                      <Suspense fallback={<PublicRouteFallback />}>
                        <LazyNotFoundPage />
                      </Suspense>
                    </PublicLayout>
                  }
                />
              </Routes>
            </SmoothScrollProvider>
          </BrowserRouter>
        </EstateProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

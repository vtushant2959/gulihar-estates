import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useEstate } from '../context/EstateContext';
import { buildCanonicalUrl, PRODUCTION_SITE_URL } from '../services/seoService';

interface PageSeoOptions {
  path?: string;
  title?: string;
  description?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  noIndex?: boolean;
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function resolveAbsoluteUrl(urlOrPath: string): string {
  if (!urlOrPath) return `${PRODUCTION_SITE_URL}/assets/aistudio/gulihar_bb1aa85c.png`;
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  const normalized = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return `${PRODUCTION_SITE_URL}${normalized}`;
}

export function usePageSeo(options: PageSeoOptions = {}) {
  const { pathname } = useLocation();
  const { seoConfigs } = useEstate();

  const targetPath = options.path || pathname;
  const matchedConfig = seoConfigs.find((c) => c.path === targetPath);

  const finalTitle =
    matchedConfig?.title || options.title || 'Gulihar Estates: Spaces That Define Living';
  const finalDescription =
    matchedConfig?.description ||
    options.description ||
    'Gulihar Estates: Residential, commercial, industrial, agricultural land, and rental real estate advisory across Faridabad, Noida, Delhi, and Delhi NCR.';
  const finalOgTitle = matchedConfig?.ogTitle || finalTitle;
  const finalOgDescription = matchedConfig?.ogDescription || finalDescription;
  const finalOgImage = resolveAbsoluteUrl(
    matchedConfig?.ogImage || options.ogImage || '/assets/aistudio/gulihar_bb1aa85c.png'
  );
  const finalOgType = options.ogType || 'website';
  const isAdminRoute = targetPath.startsWith('/admin');
  const finalNoIndex = isAdminRoute || (matchedConfig ? matchedConfig.noIndex : Boolean(options.noIndex));
  const canonicalUrl =
    matchedConfig?.canonicalUrl && /^https?:\/\//i.test(matchedConfig.canonicalUrl)
      ? matchedConfig.canonicalUrl
      : buildCanonicalUrl(matchedConfig?.canonicalUrl || targetPath);

  useEffect(() => {
    document.title = finalTitle;
    setMetaTag('name', 'description', finalDescription);
    setMetaTag('name', 'robots', finalNoIndex ? 'noindex, nofollow' : 'index, follow');
    setMetaTag('property', 'og:type', finalOgType);
    setMetaTag('property', 'og:title', finalOgTitle);
    setMetaTag('property', 'og:description', finalOgDescription);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:image', finalOgImage);
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', finalOgTitle);
    setMetaTag('name', 'twitter:description', finalOgDescription);
    setMetaTag('name', 'twitter:image', finalOgImage);

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [
    finalTitle,
    finalDescription,
    finalOgTitle,
    finalOgDescription,
    finalOgImage,
    finalOgType,
    finalNoIndex,
    canonicalUrl,
  ]);

  useEffect(() => {
    const scriptId = 'gulihar-dynamic-jsonld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();

    if (!options.structuredData) return;

    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(options.structuredData);
    document.head.appendChild(script);

    return () => {
      script.remove();
    };
  }, [options.structuredData]);
}

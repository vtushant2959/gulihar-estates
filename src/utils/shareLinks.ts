import { PRODUCTION_SITE_URL } from '../services/seoService.ts';

export interface ShareUrls {
  canonicalUrl: string;
  whatsapp: string;
  linkedin: string;
  twitter: string;
}

/**
 * Builds canonical social media sharing URLs anchored on https://www.guliharestates.in
 * so shared property listings and editorial articles always preserve brand attribution.
 */
export function buildSocialShareUrls(pathOrUrl: string, title: string): ShareUrls {
  const canonicalUrl = pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')
    ? pathOrUrl
    : `${PRODUCTION_SITE_URL}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`;

  const cleanTitle = title.trim();
  const encodedUrl = encodeURIComponent(canonicalUrl);
  const encodedText = encodeURIComponent(`${cleanTitle} | Gulihar Estates`);
  const whatsappPayload = encodeURIComponent(`${cleanTitle} | Gulihar Estates\n${canonicalUrl}`);

  return {
    canonicalUrl,
    whatsapp: `https://wa.me/?text=${whatsappPayload}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
  };
}

export const BRAND_IDENTITY = {
  brandName: 'Gulihar Estates',
  tagline: 'Spaces That Define Living.',
  canonicalOrigin: 'https://www.guliharestates.in',
  adminUrl: 'https://www.guliharestates.in/admin',
  phoneDisplay: '+91 9220123800',
  phoneHref: 'tel:+919220123800',
  whatsappDigits: '919220123800',
  advisoryEmail: 'guliharestates9@gmail.com',
  principals: ['Sunil Gulihar', 'Satvik Gulihar'],
} as const;

export const BRAND_ASSETS = {
  /** Official transparent master artwork supplied by Gulihar Estates (1000x1000 RGBA) */
  masterArtwork: '/assets/aistudio/gulihar_logo_bg_b979a1c2.png',
  /** Lossless trimmed horizontal transparent lockup preserving exact monogram & typography (653x330 RGBA) */
  lockup: '/images/brand/gulihar-logo-lockup.png',
  /** Lossless WebP version of the official transparent horizontal lockup (653x330 RGBA) */
  lockupWebp: '/images/brand/gulihar-logo-lockup.webp',
  /** Lossless transparent GE monogram emblem derived cleanly from the official mark (192x192 RGBA) */
  emblem: '/images/brand/favicon-192x192.png',
  /** Social sharing card with official lockup centered on brand navy #002042 (1200x630) */
  ogCard: '/images/brand/og-brand-card.png',
  /** PWA 512x512 transparent icon */
  icon512: '/images/brand/icon-512x512.png',
  /** PWA 512x512 maskable safe-zone icon on brand navy #002042 */
  iconMaskable512: '/images/brand/icon-maskable-512x512.png',
  /** Apple touch icon on brand navy #002042 (180x180) */
  appleTouchIcon: '/images/brand/apple-touch-icon.png',
} as const;

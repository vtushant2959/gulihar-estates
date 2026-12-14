export interface ResponsiveImageVariant {
  avifSrcSet: string;
  webpSrcSet: string;
  fallbackSrc: string;
}

export const ARCHITECTURAL_MEDIA = {
  heroVilla: '/images/editorial/hero-villa-1280.jpg',
  penthouseInterior: '/images/editorial/penthouse-interior-1280.jpg',
  courtyardEstate: '/images/editorial/courtyard-estate-1280.jpg',
  commercialTower: '/images/editorial/commercial-tower-1280.jpg',
  industrialPark: '/images/editorial/industrial-park-1280.jpg',
  aerialLand: '/images/editorial/aerial-land-1280.jpg',
} as const;

function buildEditorialVariant(slug: string): ResponsiveImageVariant {
  return {
    avifSrcSet: `/images/editorial/${slug}-768.avif 768w, /images/editorial/${slug}-1280.avif 1280w`,
    webpSrcSet: `/images/editorial/${slug}-768.webp 768w, /images/editorial/${slug}-1280.webp 1280w`,
    fallbackSrc: `/images/editorial/${slug}-1280.jpg`,
  };
}

const VARIANT_HERO = buildEditorialVariant('hero-villa');
const VARIANT_PENTHOUSE = buildEditorialVariant('penthouse-interior');
const VARIANT_COURTYARD = buildEditorialVariant('courtyard-estate');
const VARIANT_COMMERCIAL = buildEditorialVariant('commercial-tower');
const VARIANT_INDUSTRIAL = buildEditorialVariant('industrial-park');
const VARIANT_AERIAL = buildEditorialVariant('aerial-land');

/**
 * Maps both current /images/editorial/* URLs and legacy /src/assets/images/* URLs
 * (in case stored in existing Firestore records) to responsive AVIF + WebP + JPEG variants.
 */
export const EDITORIAL_IMAGE_VARIANTS: Record<string, ResponsiveImageVariant> = {
  [ARCHITECTURAL_MEDIA.heroVilla]: VARIANT_HERO,
  '/src/assets/images/hero_luxury_villa_1796637102533.jpg': VARIANT_HERO,

  [ARCHITECTURAL_MEDIA.penthouseInterior]: VARIANT_PENTHOUSE,
  '/src/assets/images/interior_penthouse_living_1796637103489.jpg': VARIANT_PENTHOUSE,

  [ARCHITECTURAL_MEDIA.courtyardEstate]: VARIANT_COURTYARD,
  '/src/assets/images/architecture_courtyard_estate_1796637103630.jpg': VARIANT_COURTYARD,

  [ARCHITECTURAL_MEDIA.commercialTower]: VARIANT_COMMERCIAL,
  '/src/assets/images/commercial_glass_tower_1796637106170.jpg': VARIANT_COMMERCIAL,

  [ARCHITECTURAL_MEDIA.industrialPark]: VARIANT_INDUSTRIAL,
  '/src/assets/images/industrial_logistics_park_1796637105737.jpg': VARIANT_INDUSTRIAL,

  [ARCHITECTURAL_MEDIA.aerialLand]: VARIANT_AERIAL,
  '/src/assets/images/aerial_green_estate_land_1796637106963.jpg': VARIANT_AERIAL,
};

export const MEDIA_PRESETS = [
  { label: 'Limestone Dusk Residence', url: ARCHITECTURAL_MEDIA.heroVilla },
  { label: 'Double-Height Penthouse Living', url: ARCHITECTURAL_MEDIA.penthouseInterior },
  { label: 'Sandstone Courtyard Estate', url: ARCHITECTURAL_MEDIA.courtyardEstate },
  { label: 'Travertine & Glass Commercial Tower', url: ARCHITECTURAL_MEDIA.commercialTower },
  { label: 'Contemporary Industrial Campus', url: ARCHITECTURAL_MEDIA.industrialPark },
  { label: 'Master-Planned Green Estate Aerial', url: ARCHITECTURAL_MEDIA.aerialLand },
];

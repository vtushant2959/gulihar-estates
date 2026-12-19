import { ARCHITECTURAL_MEDIA } from './media.ts';
import type { CategoryConfig, LocationConfig, PropertyCategory } from '../types/index.ts';

export const SEED_LOCATIONS: LocationConfig[] = [
  {
    id: 'loc-faridabad',
    name: 'Faridabad',
    slug: 'faridabad',
    eyebrow: 'DELHI NCR · HARYANA',
    headline: 'Properties in Faridabad',
    intro:
      'Established residential sectors, low-density builder floors, emerging commercial hubs, and major industrial corridors connected directly to South Delhi.',
    overview:
      'From tree-lined avenues in Sectors 14, 15, and 21C to Greater Faridabad’s planned sectors, SCO markets, and IMT industrial zones, Faridabad combines mature livability with regional expressway connectivity.',
    heroImage: ARCHITECTURAL_MEDIA.courtyardEstate,
    highlights: [
      'Established freehold residential sectors alongside Greater Faridabad master-planned pockets',
      'Active commercial SCO plazas, retail frontage along NH-19, and studio formats',
      'Major industrial manufacturing and logistics footprint across IMT and Sectors 58–59',
      'Direct access to South Delhi, Gurugram-Faridabad Road, and regional expressways',
    ],
    seoTitle: 'Properties in Faridabad: Residential, Commercial & Land | Gulihar Estates',
    seoDescription:
      'Explore independent builder floors, residential plots, flats, SCO spaces, industrial properties, and land across Faridabad with Gulihar Estates.',
    enabled: true,
  },
  {
    id: 'loc-noida',
    name: 'Noida',
    slug: 'noida',
    eyebrow: 'DELHI NCR · UTTAR PRADESH',
    headline: 'Properties in Noida',
    intro:
      'Planned urban sectors, expressway residential flats, high-street commercial shops, studio apartments, and modern business corridors.',
    overview:
      'Noida’s wide sector grids, green expressway belts, and structured commercial districts draw families, entrepreneurs, and long-term investors seeking organized infrastructure and metro connectivity across the NCR.',
    heroImage: ARCHITECTURAL_MEDIA.commercialTower,
    highlights: [
      'Contemporary high-rise flats and green-belt residential sectors along Noida Expressway',
      'Commercial shops, studio apartments, and office formats near major metro corridors',
      'Planned residential plots across central and southern sectors',
      'Strong regional access to Delhi, Greater Noida, and the Yamuna Expressway corridor',
    ],
    seoTitle: 'Properties in Noida: Flats, Plots, Shops & Studio Apartments | Gulihar Estates',
    seoDescription:
      'Discover residential flats, plots, commercial shops, studio apartments, and investment opportunities across Noida with Gulihar Estates.',
    enabled: true,
  },
  {
    id: 'loc-delhi',
    name: 'Delhi',
    slug: 'delhi',
    eyebrow: 'NATIONAL CAPITAL TERRITORY',
    headline: 'Properties in Delhi',
    intro:
      'Timeless neighborhood addresses, independent builder floors, prime commercial shops, and bespoke leasing opportunities across key Delhi pockets.',
    overview:
      'Real estate in Delhi is defined by neighborhood heritage, walkability, and enduring address value. Gulihar Estates assists buyers, sellers, and occupiers navigating independent floors, retail spaces, and select leasing briefs.',
    heroImage: ARCHITECTURAL_MEDIA.heroVilla,
    highlights: [
      'Independent builder floors in established residential colonies with park proximity',
      'High-visibility neighborhood shops and commercial leasing spaces',
      'Enduring address appeal anchored by metro transit and civic amenities',
      'Personalized advisory for families upgrading or divesting legacy assets',
    ],
    seoTitle: 'Properties in Delhi: Builder Floors, Shops & Rentals | Gulihar Estates',
    seoDescription:
      'Explore independent builder floors, commercial shops, and curated property advisory in Delhi with Gulihar Estates.',
    enabled: true,
  },
  {
    id: 'loc-other',
    name: 'Other Locations',
    slug: 'other-locations',
    eyebrow: 'WIDER DELHI NCR & GROWTH CORRIDORS',
    headline: 'Properties Across Other NCR Locations',
    intro:
      'Strategic SCO opportunities, industrial warehouses, agricultural land, and investment plots across emerging Delhi NCR growth corridors.',
    overview:
      'Beyond core city centers, the wider NCR corridor (spanning Greater Noida, Yamuna Expressway belts, Sohna, and Gurugram peripheral zones) offers larger landholdings, logistics hubs, and long-horizon real estate possibilities.',
    heroImage: ARCHITECTURAL_MEDIA.aerialLand,
    highlights: [
      'Agricultural landholdings and large contiguous parcels along NCR growth belts',
      'Modern logistics warehouses and industrial spaces near expressway interchanges',
      'Emerging SCO commercial formats and investment land plots',
      'Structured advisory prioritizing site verification and realistic holding horizons',
    ],
    seoTitle: 'Other Delhi NCR Property Locations: Land, Warehouses & SCO | Gulihar Estates',
    seoDescription:
      'Discover agricultural land, warehouses, SCO plots, and investment parcels across wider Delhi NCR corridors with Gulihar Estates.',
    enabled: true,
  },
];

export const SEED_CATEGORIES: CategoryConfig[] = [
  {
    id: 'cat-residential',
    category: 'Residential',
    name: 'Residential Properties',
    slug: 'residential',
    subtitle:
      'Independent builder floors, freehold residential plots, and thoughtfully planned flats across Delhi NCR.',
    editorialOverview:
      'From low-density stilt-plus-four independent builder floors in established sectors to freehold residential plots and contemporary flats, our residential advisory centers on daylight, proportion, neighborhood calm, and everyday livability.',
    heroImage: ARCHITECTURAL_MEDIA.courtyardEstate,
    subcategories: [
      {
        id: 'sub-builder-floors',
        name: 'Independent Builder Floors',
        slug: 'independent-builder-floors',
        description:
          'Single-family full-floor residences combining elevator convenience, dedicated stilt parking, and established neighborhood character.',
      },
      {
        id: 'sub-residential-plots',
        name: 'Residential Plots',
        slug: 'residential-plots',
        description:
          'Freehold residential land parcels suited for bespoke home construction and long-term generational ownership.',
      },
      {
        id: 'sub-flats',
        name: 'Flats',
        slug: 'flats',
        description:
          'Contemporary multi-bedroom residences within gated communities featuring landscaped grounds and modern amenities.',
      },
    ],
    seoTitle: 'Residential Properties in Delhi NCR: Builder Floors, Plots & Flats | Gulihar Estates',
    seoDescription:
      'Explore independent builder floors, residential plots, and flats across Faridabad, Noida, Delhi, and wider NCR with Gulihar Estates.',
  },
  {
    id: 'cat-commercial',
    category: 'Commercial',
    name: 'Commercial Properties',
    slug: 'commercial',
    subtitle:
      'SCO (Shop-Cum-Office) developments, high-visibility shops, and commercial studio apartments across key business hubs.',
    editorialOverview:
      'Commercial spaces succeed where catchment strength, street visibility, parking infrastructure, and architectural upkeep converge. We advise business owners, occupiers, and investors across SCO markets, retail shops, and commercial studio apartments.',
    heroImage: ARCHITECTURAL_MEDIA.commercialTower,
    subcategories: [
      {
        id: 'sub-sco',
        name: 'SCO',
        slug: 'sco',
        description:
          'Shop-Cum-Office multi-level commercial plots and built-up bays blending ground-level retail presence with upper-level office flexibility.',
      },
      {
        id: 'sub-shops',
        name: 'Shops',
        slug: 'shops',
        description:
          'High-street storefronts, neighborhood market shops, and double-height retail showrooms across active consumer corridors.',
      },
      {
        id: 'sub-studio-apartments',
        name: 'Studio Apartments',
        slug: 'studio-apartments',
        description:
          'Compact commercial studio suites positioned near corporate hubs, expressways, and mixed-use business districts.',
      },
    ],
    seoTitle: 'Commercial Properties in Delhi NCR: SCO, Shops & Studio Apartments | Gulihar Estates',
    seoDescription:
      'Discover SCO spaces, retail shops, and commercial studio apartments to buy, rent, or lease across Faridabad, Noida, and Delhi.',
  },
  {
    id: 'cat-industrial',
    category: 'Industrial',
    name: 'Industrial Properties',
    slug: 'industrial',
    subtitle:
      'Industrial properties, approved industrial plots, and modern logistics warehouses across key NCR manufacturing belts.',
    editorialOverview:
      'Industrial and logistics operations require clear-span utility, reliable power infrastructure, wide freight roads, and expressway connectivity. We advise manufacturers and supply-chain operators across IMT Faridabad, Noida, and regional industrial parks.',
    heroImage: ARCHITECTURAL_MEDIA.industrialPark,
    subcategories: [
      {
        id: 'sub-ind-properties',
        name: 'Industrial Properties',
        slug: 'industrial-properties',
        description:
          'Ready-to-operate factory units, assembly facilities, and integrated production-plus-office buildings.',
      },
      {
        id: 'sub-ind-plots',
        name: 'Industrial Plots',
        slug: 'industrial-plots',
        description:
          'Approved industrial land parcels suited for custom factory construction and build-to-suit facilities.',
      },
      {
        id: 'sub-warehouses',
        name: 'Warehouses',
        slug: 'warehouses',
        description:
          'High-eave storage and distribution warehouses with dock levellers and heavy-vehicle access aprons.',
      },
    ],
    seoTitle: 'Industrial Properties, Plots & Warehouses in Delhi NCR | Gulihar Estates',
    seoDescription:
      'Explore industrial buildings, approved industrial plots, and logistics warehouses across Faridabad, Noida, and NCR corridors.',
  },
  {
    id: 'cat-agricultural',
    category: 'Agricultural Land',
    name: 'Agricultural Land',
    slug: 'agricultural-land',
    subtitle:
      'Contiguous agricultural acreage and green-belt landholdings across Faridabad, wider NCR corridors, and peripheral belts.',
    editorialOverview:
      'Agricultural land carries distinct ownership considerations, revenue documentation, road-access nuances, and long-horizon stewardship requirements. Gulihar Estates offers calm, structured consultation without making legal, zoning, or conversion guarantees.',
    heroImage: ARCHITECTURAL_MEDIA.aerialLand,
    subcategories: [
      {
        id: 'sub-agricultural-land',
        name: 'Agricultural Land',
        slug: 'agricultural-land',
        description:
          'Open agricultural acreage and rural landholdings evaluated for approach road, boundary clarity, and long-term holding objectives.',
      },
    ],
    seoTitle: 'Agricultural Land in Delhi NCR | Gulihar Estates',
    seoDescription:
      'Explore agricultural land opportunities across Faridabad and wider Delhi NCR corridors with transparent consultation from Gulihar Estates.',
  },
  {
    id: 'cat-other-land',
    category: 'Other Land & Plots',
    name: 'Other Land & Plots',
    slug: 'land',
    subtitle:
      'Commercial land, strategic investment plots, and non-agricultural land opportunities across NCR growth corridors.',
    editorialOverview:
      'Evaluating land parcels requires discipline around site orientation, road widths, surrounding infrastructure, and independent title verification. We help buyers and landowners explore non-agricultural land opportunities clearly.',
    heroImage: ARCHITECTURAL_MEDIA.aerialLand,
    subcategories: [
      {
        id: 'sub-other-land-plots',
        name: 'Other Land & Plots',
        slug: 'other-land-and-plots',
        description:
          'Strategic freehold landholdings and investment plots positioned along emerging infrastructure corridors.',
      },
    ],
    seoTitle: 'Land & Investment Plots in Delhi NCR | Gulihar Estates',
    seoDescription:
      'Discover freehold investment plots and commercial land opportunities across Faridabad, Noida, and Delhi NCR with Gulihar Estates.',
  },
  {
    id: 'cat-rental',
    category: 'Rental',
    name: 'Rental Properties',
    slug: 'rentals',
    subtitle:
      'Residential rentals, commercial office & shop leases, and industrial warehousing rentals across Delhi NCR.',
    editorialOverview:
      'Whether relocating a family, establishing a storefront, or securing a distribution facility, our leasing advisory focuses on space readiness, transparent terms, and well-maintained premises.',
    heroImage: ARCHITECTURAL_MEDIA.penthouseInterior,
    subcategories: [
      {
        id: 'sub-res-rentals',
        name: 'Residential Rentals',
        slug: 'residential-rentals',
        description:
          'Furnished and semi-furnished independent builder floors and apartments for families and corporate leadership.',
      },
      {
        id: 'sub-com-rentals',
        name: 'Commercial Rentals',
        slug: 'commercial-rentals',
        description:
          'Leasable SCO floors, retail shops, offices, and studio suites across active NCR commercial nodes.',
      },
      {
        id: 'sub-ind-rentals',
        name: 'Industrial Rentals',
        slug: 'industrial-rentals',
        description:
          'Operational warehouses, logistics sheds, and industrial production units available for structured lease.',
      },
    ],
    seoTitle: 'Rental & Leasing Properties in Delhi NCR | Gulihar Estates',
    seoDescription:
      'Explore residential rentals, commercial leasing, and industrial warehouses for rent across Faridabad, Noida, and Delhi.',
  },
];

export function getCategoryRoutePath(category: PropertyCategory): string {
  const map: Record<PropertyCategory, string> = {
    Residential: '/properties/residential',
    Commercial: '/properties/commercial',
    Industrial: '/properties/industrial',
    'Agricultural Land': '/properties/agricultural-land',
    'Other Land & Plots': '/properties/land',
    Rental: '/properties/rentals',
  };
  return map[category];
}

export interface SeoComboLandingConfig {
  path: string;
  h1: string;
  eyebrow: string;
  intro: string;
  seoTitle: string;
  seoDescription: string;
  locationSlug?: string;
  category?: PropertyCategory;
  subCategorySlug?: string;
  heroImage: string;
  relatedLinks: { label: string; href: string }[];
}

export const SEO_COMBO_LANDING_PAGES: SeoComboLandingConfig[] = [
  {
    path: '/residential-properties-in-faridabad',
    h1: 'Residential Properties in Faridabad',
    eyebrow: 'FARIDABAD · RESIDENTIAL PORTFOLIO',
    intro:
      'Explore independent builder floors, freehold residential plots, and family flats across established and emerging sectors of Faridabad.',
    seoTitle: 'Residential Properties in Faridabad | Gulihar Estates',
    seoDescription:
      'Browse independent builder floors, residential plots, and flats in Faridabad with personalized advisory from Gulihar Estates.',
    locationSlug: 'faridabad',
    category: 'Residential',
    heroImage: ARCHITECTURAL_MEDIA.courtyardEstate,
    relatedLinks: [
      { label: 'Builder Floors in Faridabad', href: '/builder-floors-in-faridabad' },
      { label: 'SCO Properties in Faridabad', href: '/sco-properties-in-faridabad' },
      { label: 'All Properties in Faridabad', href: '/properties/faridabad' },
      { label: 'Residential Plots in Delhi NCR', href: '/residential-plots-in-delhi-ncr' },
    ],
  },
  {
    path: '/builder-floors-in-faridabad',
    h1: 'Independent Builder Floors in Faridabad',
    eyebrow: 'FARIDABAD · INDEPENDENT LIVING',
    intro:
      'Discover park-facing and contemporary stilt-plus-four independent builder floors across Sectors 14, 15, 21C, and Greenfields in Faridabad.',
    seoTitle: 'Independent Builder Floors in Faridabad | Gulihar Estates',
    seoDescription:
      'Explore independent builder floors in Faridabad with dedicated parking, elevator access, and established sector neighborhoods.',
    locationSlug: 'faridabad',
    category: 'Residential',
    subCategorySlug: 'independent-builder-floors',
    heroImage: ARCHITECTURAL_MEDIA.heroVilla,
    relatedLinks: [
      { label: 'Residential Properties in Faridabad', href: '/residential-properties-in-faridabad' },
      { label: 'All Independent Builder Floors', href: '/properties/residential/independent-builder-floors' },
      { label: 'Flats in Noida', href: '/flats-in-noida' },
      { label: 'Sell Your Property', href: '/sell-your-property' },
    ],
  },
  {
    path: '/flats-in-noida',
    h1: 'Flats in Noida',
    eyebrow: 'NOIDA · CONTEMPORARY RESIDENCES',
    intro:
      'Explore sunlit multi-bedroom flats across Noida’s planned green sectors and expressway residential communities.',
    seoTitle: 'Flats in Noida: Curated Residential Portfolio | Gulihar Estates',
    seoDescription:
      'Discover spacious residential flats in Noida with modern amenities, green surroundings, and metro connectivity via Gulihar Estates.',
    locationSlug: 'noida',
    category: 'Residential',
    subCategorySlug: 'flats',
    heroImage: ARCHITECTURAL_MEDIA.penthouseInterior,
    relatedLinks: [
      { label: 'All Properties in Noida', href: '/properties/noida' },
      { label: 'Shops in Noida', href: '/shops-in-noida' },
      { label: 'All Flats Across NCR', href: '/properties/residential/flats' },
      { label: 'Residential Plots in Delhi NCR', href: '/residential-plots-in-delhi-ncr' },
    ],
  },
  {
    path: '/residential-plots-in-delhi-ncr',
    h1: 'Residential Plots in Delhi NCR',
    eyebrow: 'DELHI NCR · FREEHOLD PLOTS',
    intro:
      'Browse freehold residential plots across Faridabad, Noida, and emerging NCR neighborhoods suited for bespoke residential construction.',
    seoTitle: 'Residential Plots in Delhi NCR | Gulihar Estates',
    seoDescription:
      'Explore freehold residential plots across Faridabad, Noida, and wider Delhi NCR with structured consultation from Gulihar Estates.',
    category: 'Residential',
    subCategorySlug: 'residential-plots',
    heroImage: ARCHITECTURAL_MEDIA.aerialLand,
    relatedLinks: [
      { label: 'Residential Properties in Faridabad', href: '/residential-properties-in-faridabad' },
      { label: 'Agricultural Land in Delhi NCR', href: '/agricultural-land-in-delhi-ncr' },
      { label: 'All Properties in Noida', href: '/properties/noida' },
      { label: 'Property Investment Advisory', href: '/investment' },
    ],
  },
  {
    path: '/sco-properties-in-faridabad',
    h1: 'SCO Properties in Faridabad',
    eyebrow: 'FARIDABAD · SHOP-CUM-OFFICE',
    intro:
      'Examine Shop-Cum-Office (SCO) commercial opportunities across Greater Faridabad and established civic corridors designed for retail and office use.',
    seoTitle: 'SCO Properties in Faridabad: Shop-Cum-Office | Gulihar Estates',
    seoDescription:
      'Discover SCO (Shop-Cum-Office) commercial spaces in Faridabad for buying or leasing with Gulihar Estates.',
    locationSlug: 'faridabad',
    category: 'Commercial',
    subCategorySlug: 'sco',
    heroImage: ARCHITECTURAL_MEDIA.commercialTower,
    relatedLinks: [
      { label: 'All SCO Properties', href: '/properties/commercial/sco' },
      { label: 'Shops in Noida', href: '/shops-in-noida' },
      { label: 'Commercial Studio Apartments', href: '/properties/commercial/studio-apartments' },
      { label: 'All Properties in Faridabad', href: '/properties/faridabad' },
    ],
  },
  {
    path: '/shops-in-noida',
    h1: 'Commercial Shops in Noida',
    eyebrow: 'NOIDA · RETAIL & HIGH STREET',
    intro:
      'Explore high-visibility commercial shops and retail storefronts across Noida’s established consumer sectors and expressway markets.',
    seoTitle: 'Commercial Shops in Noida: Buy or Lease | Gulihar Estates',
    seoDescription:
      'Browse commercial shops and high-street retail spaces in Noida with advisory guidance from Gulihar Estates.',
    locationSlug: 'noida',
    category: 'Commercial',
    subCategorySlug: 'shops',
    heroImage: ARCHITECTURAL_MEDIA.commercialTower,
    relatedLinks: [
      { label: 'All Commercial Shops', href: '/properties/commercial/shops' },
      { label: 'Flats in Noida', href: '/flats-in-noida' },
      { label: 'All Properties in Noida', href: '/properties/noida' },
      { label: 'SCO Properties in Faridabad', href: '/sco-properties-in-faridabad' },
    ],
  },
  {
    path: '/agricultural-land-in-delhi-ncr',
    h1: 'Agricultural Land in Delhi NCR',
    eyebrow: 'DELHI NCR · AGRICULTURAL ACREAGE',
    intro:
      'Explore agricultural landholdings across Faridabad’s green fringes and wider NCR belts with transparent, measured advisory.',
    seoTitle: 'Agricultural Land in Delhi NCR | Gulihar Estates',
    seoDescription:
      'Discover agricultural land opportunities across Faridabad and wider Delhi NCR with dedicated consultation from Gulihar Estates.',
    category: 'Agricultural Land',
    heroImage: ARCHITECTURAL_MEDIA.aerialLand,
    relatedLinks: [
      { label: 'Dedicated Agricultural Land Section', href: '/properties/agricultural-land' },
      { label: 'Other NCR Locations', href: '/properties/other-locations' },
      { label: 'Residential Plots in Delhi NCR', href: '/residential-plots-in-delhi-ncr' },
      { label: 'Sell Your Land or Property', href: '/sell-your-property' },
    ],
  },
  {
    path: '/industrial-properties-in-delhi-ncr',
    h1: 'Industrial Properties in Delhi NCR',
    eyebrow: 'DELHI NCR · INDUSTRIAL & LOGISTICS',
    intro:
      'Browse industrial units, approved industrial plots, and modern logistics warehouses across IMT Faridabad, Noida, and NCR expressway hubs.',
    seoTitle: 'Industrial Properties, Plots & Warehouses in Delhi NCR | Gulihar Estates',
    seoDescription:
      'Explore industrial properties, approved plots, and logistics warehouses across Faridabad, Noida, and Delhi NCR with Gulihar Estates.',
    category: 'Industrial',
    heroImage: ARCHITECTURAL_MEDIA.industrialPark,
    relatedLinks: [
      { label: 'All Industrial Properties', href: '/properties/industrial' },
      { label: 'Warehouses', href: '/properties/industrial/warehouses' },
      { label: 'Industrial Plots', href: '/properties/industrial/industrial-plots' },
      { label: 'SCO Properties in Faridabad', href: '/sco-properties-in-faridabad' },
    ],
  },
];

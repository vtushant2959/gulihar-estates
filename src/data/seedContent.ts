import { ARCHITECTURAL_MEDIA } from './media.ts';
import type { BlogArticle, Lead, SeoPageConfig, SiteContent } from '../types/index.ts';

export const SEED_SITE_CONTENT: SiteContent = {
  brandName: 'Gulihar Estates',
  tagline: 'Spaces That Define Living.',
  phoneDisplay: '+91 9220123800',
  phoneHref: 'tel:+919220123800',
  whatsappNumber: '919220123800',
  email: 'advisory@guliharestates.in',
  businessAddress: '',
  primaryMarket: 'Faridabad · Noida · Delhi · Wider Delhi NCR',
  heroHeadline: 'Discover Spaces. Explore Possibilities. Find Your Place.',
  heroSubtext:
    'From thoughtfully selected homes to commercial spaces and strategic land opportunities, discover real estate possibilities across Delhi NCR with Gulihar Estates.',
  heroImage: ARCHITECTURAL_MEDIA.heroVilla,
  heroVideoUrl: '',
  heroPrimaryCtaLabel: 'Explore Properties',
  heroPrimaryCtaHref: '/properties',
  heroSecondaryCtaLabel: 'Sell Your Property',
  heroSecondaryCtaHref: '/sell-your-property',
  brandIntroHeadline: 'Your Property Journey, Across Delhi NCR.',
  brandIntroCopy: [
    'At Gulihar Estates, real estate begins with listening, understanding how architecture, neighborhood fabric, connectivity, and long-term purpose come together for every client.',
    'From independent builder floors, residential plots, and contemporary flats to commercial SCO plazas, retail shops, industrial warehouses, and agricultural land across Faridabad, Noida, Delhi, and surrounding growth corridors, we advise with clarity and discretion.',
  ],
  statementHeadline: 'Every Space Has a Story. Find Yours.',
  statementImage: ARCHITECTURAL_MEDIA.aerialLand,
  aboutHeadline: 'Built Around Spaces. Guided by People.',
  aboutIntro:
    'Gulihar Estates is a real estate advisory serving buyers, property owners, tenants, and investors across Faridabad, Noida, Delhi, and wider Delhi NCR.',
  aboutPhilosophy:
    'We believe property decisions deserve unhurried counsel rather than transactional haste. Every recommendation is weighed against architectural merit, neighborhood livability, connectivity, and individual objectives.',
  aboutApproach:
    'Whether evaluating an independent builder floor, sourcing a high-visibility commercial SCO or retail shop, positioning an industrial warehouse, reviewing agricultural acreage, or preparing an asset for sale, our process prioritizes transparency, responsiveness, and direct partner involvement.',
  footerSummary:
    'Residential, commercial, industrial, agricultural land, and rental real estate advisory across Faridabad, Noida, Delhi, and wider NCR.',
  socialLinks: {
    instagram: '',
    linkedin: '',
    facebook: '',
    youtube: '',
  },
  navVisibility: {
    agriculturalLand: true,
    sellProperty: true,
    about: true,
    insights: true,
    contact: true,
  },
  testimonials: [],
  team: [
    {
      id: 'team-sunil',
      name: 'Sunil Gulihar',
      role: 'Co-Founder & Principal',
      bio: 'Leads strategic property advisory, client relationships, and complex residential, commercial, industrial, and land mandates across Faridabad, Noida, Delhi, and wider NCR with a focus on clear guidance and enduring trust.',
      focusAreas: ['Strategic Advisory', 'Commercial & Industrial', 'Agricultural & Land'],
    },
    {
      id: 'team-satvik',
      name: 'Satvik Gulihar',
      role: 'Co-Founder & Principal',
      bio: 'Oversees residential curation, modern property discovery, investor consultation, and personalized client journeys built around contemporary living and long-term asset value across the capital region.',
      focusAreas: ['Residential Advisory', 'Commercial SCO & Retail', 'Client Experience'],
    },
  ],
  services: [
    {
      id: 'srv-buy',
      index: '01',
      title: 'Buy a Property',
      summary:
        'Curated discovery across independent builder floors, residential plots, flats, commercial SCO spaces, shops, industrial units, and agricultural land.',
      ctaLabel: 'Explore Properties',
      href: '/properties?transaction=Buy',
    },
    {
      id: 'srv-sell',
      index: '02',
      title: 'Sell Your Property',
      summary:
        'Structured owner representation, property review, and qualified buyer outreach for homes, commercial spaces, industrial assets, and land.',
      ctaLabel: 'Sell With Us',
      href: '/sell-your-property',
    },
    {
      id: 'srv-rent',
      index: '03',
      title: 'Rent a Property',
      summary:
        'Move-in-ready residential floors and flats selected for families and relocating executives across Faridabad, Noida, and Delhi.',
      ctaLabel: 'View Rentals',
      href: '/properties/rentals',
    },
    {
      id: 'srv-lease',
      index: '04',
      title: 'Lease a Property',
      summary:
        'Structured leasing support for commercial SCO bays, retail shops, studio apartments, corporate offices, and industrial warehouses.',
      ctaLabel: 'Commercial Spaces',
      href: '/properties/commercial',
    },
    {
      id: 'srv-invest',
      index: '05',
      title: 'Invest in Real Estate',
      summary:
        'Measured, research-oriented consultation examining residential plots, commercial formats, agricultural acreage, and infrastructure corridors without speculative promises.',
      ctaLabel: 'Investment Advisory',
      href: '/investment',
    },
    {
      id: 'srv-consult',
      index: '06',
      title: 'Property Consultation',
      summary:
        'One-on-one guidance covering valuation perspective, micro-market comparisons, portfolio transitions, and practical due-diligence preparation.',
      ctaLabel: 'Schedule Consultation',
      href: '/contact',
    },
  ],
  homeSections: [
    { id: 'hero', label: '01. Cinematic Hero', enabled: true },
    { id: 'brandIntro', label: '02. Brand Introduction', enabled: true },
    { id: 'discovery', label: '03. Property Discovery Search', enabled: true },
    { id: 'locations', label: '04. Explore Properties Across Delhi NCR', enabled: true },
    { id: 'featuredProperties', label: '05. Featured Properties', enabled: true },
    { id: 'residentialShowcase', label: '06. Residential Categories', enabled: true },
    { id: 'commercialShowcase', label: '07. Commercial Categories', enabled: true },
    { id: 'agriculturalLand', label: '08. Agricultural Land Section', enabled: true },
    { id: 'cinematicStatement', label: '09. Cinematic Brand Statement', enabled: true },
    { id: 'architecturalStudy3D', label: '10. Interactive 3D Pavilion Study', enabled: true },
    { id: 'whyGulihar', label: '11. Why Gulihar Estates', enabled: true },
    { id: 'services', label: '12. Property Services', enabled: true },
    { id: 'sellProperty', label: '13. Sell Your Property Banner', enabled: true },
    { id: 'investment', label: '14. Investment Section', enabled: true },
    { id: 'insights', label: '15. Editorial Insights', enabled: true },
    { id: 'finalEnquiry', label: '16. Final Enquiry', enabled: true },
  ],
};

export const SEED_ARTICLES: BlogArticle[] = [
  {
    id: 'art-01',
    slug: 'independent-builder-floors-vs-flats-delhi-ncr',
    title: 'Independent Builder Floors vs. Gated Flats: Choosing Your Residential Format Across Delhi NCR',
    excerpt:
      'A practical architectural and lifestyle perspective on plot share, privacy, amenities, and everyday convenience across Faridabad, Noida, and Delhi.',
    category: 'Architecture & Design',
    author: 'Satvik Gulihar',
    publishedAt: '2026-11-24',
    readTimeMinutes: 5,
    coverImage: ARCHITECTURAL_MEDIA.courtyardEstate,
    published: true,
    featured: true,
    sections: [
      {
        heading: 'Balancing Privacy, Sunlight, and Community Amenities',
        paragraphs: [
          'Families comparing established neighborhoods in Faridabad and South Delhi with planned green sectors in Noida frequently weigh an independent stilt-plus-four builder floor against a multi-bedroom flat inside a gated residential development.',
          'Independent builder floors provide generous single-level footprints, lower neighbor density, and immediate access to established neighborhood parks and markets. Contemporary flats appeal to buyers seeking managed clubhouse facilities, landscaped podiums, and integrated security.',
        ],
      },
      {
        heading: 'Key Criteria Before Making a Decision',
        paragraphs: [
          'Review natural cross-ventilation, orientation, parking ratios, and daily commute links. A north-east facing home with shaded sit-out balconies performs markedly better across North Indian summers than a larger layout lacking airflow.',
          'Equally important is matching ownership horizon to lifestyle stage, whether prioritizing multi-generational space, lock-and-leave convenience, or proximity to expressways and metro lines.',
        ],
      },
    ],
  },
  {
    id: 'art-02',
    slug: 'understanding-sco-shops-and-studio-apartments-ncr',
    title: 'Evaluating SCO Formats, Retail Shops, and Commercial Studio Apartments',
    excerpt:
      'How footfall catchments, frontage ratios, parking infrastructure, and occupier utility shape commercial real estate decisions across Faridabad, Noida, and Delhi.',
    category: 'Commercial Insights',
    author: 'Sunil Gulihar',
    publishedAt: '2026-11-16',
    readTimeMinutes: 6,
    coverImage: ARCHITECTURAL_MEDIA.commercialTower,
    published: true,
    featured: true,
    sections: [
      {
        heading: 'Matching Commercial Format to Business Purpose',
        paragraphs: [
          'Commercial real estate across the capital region has diversified well beyond conventional office blocks. Shop-Cum-Office (SCO) developments allow retail presence at ground level with independent office or clinic floors above, while high-street shops rely on direct pedestrian visibility and residential density.',
          'Commercial studio apartments near corporate corridors such as Noida Expressway and NH-19 serve visiting executives, boutique studios, and compact workspace needs. Auditing real surrounding occupancy, road width, and parking access remains essential before any commitment.',
        ],
      },
    ],
  },
  {
    id: 'art-03',
    slug: 'due-diligence-for-agricultural-land-and-residential-plots',
    title: 'A Disciplined Checklist for Evaluating Agricultural Land & Freehold Plots',
    excerpt:
      'Essential documentation, road-access, boundary, and independent legal verification principles for land buyers across Delhi NCR.',
    category: 'Investment Advisory',
    author: 'Sunil Gulihar',
    publishedAt: '2026-11-05',
    readTimeMinutes: 5,
    coverImage: ARCHITECTURAL_MEDIA.aerialLand,
    published: true,
    featured: true,
    sections: [
      {
        heading: 'Clarity Before Commitment',
        paragraphs: [
          'Whether examining a freehold residential plot in Sector 88 Faridabad or Sector 44 Noida, or reviewing agricultural acreage along peripheral NCR corridors, land demands the highest discipline in independent verification.',
          'Always verify ownership continuity, revenue records, physical boundary demarcation, paved road access, and applicable regional land-use rules through qualified independent legal counsel. Never rely on informal assumptions regarding future zoning changes or conversion permissions.',
        ],
      },
    ],
  },
  {
    id: 'art-04',
    slug: 'preparing-property-for-a-discreet-well-positioned-sale',
    title: 'Preparing Your Property for a Well-Positioned Sale Across NCR',
    excerpt:
      'How clear documentation, realistic pricing perspective, and structured buyer discussions help property owners navigate the selling journey.',
    category: 'Market Perspective',
    author: 'Satvik Gulihar',
    publishedAt: '2026-10-22',
    readTimeMinutes: 4,
    coverImage: ARCHITECTURAL_MEDIA.penthouseInterior,
    published: true,
    featured: false,
    sections: [
      {
        heading: 'Preparation Builds Serious Buyer Confidence',
        paragraphs: [
          'Serious buyers respond to accurate area measurements, orderly ownership documents, and spaces presented with natural light and clarity. Grounding price expectations in comparable neighborhood context helps generate focused discussions without unnecessary market fatigue.',
        ],
      },
    ],
  },
  {
    id: 'art-05',
    slug: 'modern-warehousing-and-industrial-standards-ncr',
    title: 'What Industrial Occupiers Evaluate in Warehouses & Production Facilities',
    excerpt:
      'Clear height, floor loading tolerances, dock ergonomics, and expressway freight corridors across IMT Faridabad and Greater Noida.',
    category: 'Delhi NCR Guide',
    author: 'Sunil Gulihar',
    publishedAt: '2026-10-10',
    readTimeMinutes: 5,
    coverImage: ARCHITECTURAL_MEDIA.industrialPark,
    published: true,
    featured: false,
    sections: [
      {
        heading: 'Operational Efficiency Starts With Building Geometry',
        paragraphs: [
          'Modern manufacturing and logistics teams prioritize 11–12 meter clear eave heights, high-tolerance flat flooring, sufficient truck turning aprons, and direct links to NH-19, Eastern Peripheral Expressway, and regional freight arteries.',
        ],
      },
    ],
  },
];

/**
 * Production note: CRM leads are stored exclusively in Firestore `enquiries` and
 * `sellPropertyLeads`. No synthetic/demo leads are ever shipped to runtime.
 */
export const SEED_LEADS: Lead[] = [];

export const SEED_SEO_CONFIGS: SeoPageConfig[] = [
  {
    path: '/',
    label: 'Home',
    title: 'Gulihar Estates: Spaces That Define Living | Real Estate Across Delhi NCR',
    description:
      'Discover residential homes, commercial SCO spaces, shops, studio apartments, industrial facilities, and agricultural land across Faridabad, Noida, Delhi, and wider NCR.',
    canonicalUrl: 'https://www.guliharestates.in/',
    ogTitle: 'Gulihar Estates: Spaces That Define Living',
    ogDescription:
      'Your property journey across Delhi NCR: residential, commercial, industrial, agricultural land, and owner representation.',
    ogImage: '/images/brand/og-brand-card.png',
    noIndex: false,
  },
  {
    path: '/properties',
    label: 'All Properties',
    title: 'Explore Properties Across Delhi NCR | Gulihar Estates',
    description:
      'Filter independent builder floors, residential plots, flats, SCO spaces, shops, studio apartments, warehouses, and agricultural land across Faridabad, Noida, and Delhi.',
    canonicalUrl: 'https://www.guliharestates.in/properties',
    ogTitle: 'Property Discovery | Gulihar Estates',
    ogDescription: 'Search properties by location and category across Delhi NCR.',
    ogImage: ARCHITECTURAL_MEDIA.penthouseInterior,
    noIndex: false,
  },
  {
    path: '/properties/faridabad',
    label: 'Properties in Faridabad',
    title: 'Properties in Faridabad: Residential, Commercial & Land | Gulihar Estates',
    description:
      'Browse independent builder floors, residential plots, flats, SCO spaces, industrial properties, and land in Faridabad.',
    canonicalUrl: 'https://www.guliharestates.in/properties/faridabad',
    ogTitle: 'Properties in Faridabad | Gulihar Estates',
    ogDescription: 'Explore curated real estate categories across Faridabad.',
    ogImage: ARCHITECTURAL_MEDIA.courtyardEstate,
    noIndex: false,
  },
  {
    path: '/properties/noida',
    label: 'Properties in Noida',
    title: 'Properties in Noida: Flats, Plots, Shops & Studio Apartments | Gulihar Estates',
    description:
      'Explore flats, residential plots, commercial shops, studio apartments, and leasing options across Noida with Gulihar Estates.',
    canonicalUrl: 'https://www.guliharestates.in/properties/noida',
    ogTitle: 'Properties in Noida | Gulihar Estates',
    ogDescription: 'Discover residential and commercial real estate possibilities in Noida.',
    ogImage: ARCHITECTURAL_MEDIA.commercialTower,
    noIndex: false,
  },
  {
    path: '/properties/delhi',
    label: 'Properties in Delhi',
    title: 'Properties in Delhi: Builder Floors & Commercial Shops | Gulihar Estates',
    description:
      'Explore independent builder floors, neighborhood shops, and bespoke advisory across key Delhi localities.',
    canonicalUrl: 'https://www.guliharestates.in/properties/delhi',
    ogTitle: 'Properties in Delhi | Gulihar Estates',
    ogDescription: 'Independent floors, commercial shops, and private advisory in Delhi.',
    ogImage: ARCHITECTURAL_MEDIA.heroVilla,
    noIndex: false,
  },
  {
    path: '/properties/agricultural-land',
    label: 'Agricultural Land',
    title: 'Agricultural Land in Delhi NCR | Gulihar Estates',
    description:
      'Explore contiguous agricultural land opportunities across Faridabad and wider NCR corridors with transparent advisory.',
    canonicalUrl: 'https://www.guliharestates.in/properties/agricultural-land',
    ogTitle: 'Agricultural Land | Gulihar Estates',
    ogDescription: 'Dedicated consultation for agricultural landholdings across NCR corridors.',
    ogImage: ARCHITECTURAL_MEDIA.aerialLand,
    noIndex: false,
  },
  {
    path: '/sell-your-property',
    label: 'Sell Your Property',
    title: 'Sell Your Property Across Delhi NCR | Gulihar Estates',
    description:
      'Have a property to sell? Submit your residential, commercial, industrial, or land property details to connect with Gulihar Estates.',
    canonicalUrl: 'https://www.guliharestates.in/sell-your-property',
    ogTitle: "Have a Property to Sell? Let's Find Its Next Owner.",
    ogDescription:
      'Submit your property details across Faridabad, Noida, Delhi, and wider NCR for discreet advisory.',
    ogImage: ARCHITECTURAL_MEDIA.penthouseInterior,
    noIndex: false,
  },
  {
    path: '/about',
    label: 'About Us',
    title: 'About Gulihar Estates: Built Around Spaces. Guided by People.',
    description:
      'Meet Sunil Gulihar and Satvik Gulihar of Gulihar Estates, offering personalized real estate advisory across Faridabad, Noida, Delhi, and wider NCR.',
    canonicalUrl: 'https://www.guliharestates.in/about',
    ogTitle: 'About Gulihar Estates',
    ogDescription: 'Built Around Spaces. Guided by People. Real estate advisory across Delhi NCR.',
    ogImage: '/images/brand/og-brand-card.png',
    noIndex: false,
  },
  {
    path: '/services',
    label: 'Services',
    title: 'Real Estate Advisory & Property Services | Gulihar Estates',
    description:
      'Property buying, selling, rentals, leasing, investment consultation, and valuation assistance across Delhi NCR.',
    canonicalUrl: 'https://www.guliharestates.in/services',
    ogTitle: 'Property Services | Gulihar Estates',
    ogDescription: 'Comprehensive residential, commercial, industrial, and land advisory services.',
    ogImage: ARCHITECTURAL_MEDIA.commercialTower,
    noIndex: false,
  },
  {
    path: '/investment',
    label: 'Property Investment',
    title: 'Real Estate Investment Consultation | Gulihar Estates',
    description:
      'Measured consultation across residential plots, commercial SCOs, industrial spaces, and land opportunities in Delhi NCR.',
    canonicalUrl: 'https://www.guliharestates.in/investment',
    ogTitle: 'Real Estate. Considered Differently. | Gulihar Estates',
    ogDescription: 'Measured investment advisory across residential, commercial, and land opportunities.',
    ogImage: ARCHITECTURAL_MEDIA.aerialLand,
    noIndex: false,
  },
  {
    path: '/insights',
    label: 'Blog & Insights',
    title: 'Insights & Market Perspectives | Gulihar Estates',
    description:
      'Editorial perspectives on architecture, residential formats, SCO commercial trends, and land diligence across Delhi NCR.',
    canonicalUrl: 'https://www.guliharestates.in/insights',
    ogTitle: 'Insights | Gulihar Estates',
    ogDescription: 'Editorial perspectives on residential, commercial, industrial, and land real estate.',
    ogImage: ARCHITECTURAL_MEDIA.courtyardEstate,
    noIndex: false,
  },
  {
    path: '/contact',
    label: 'Contact Us',
    title: 'Contact Gulihar Estates | Speak With Our Advisors',
    description:
      'Connect with Sunil Gulihar and Satvik Gulihar via phone, WhatsApp, or private enquiry for property guidance across Delhi NCR.',
    canonicalUrl: 'https://www.guliharestates.in/contact',
    ogTitle: 'Contact Gulihar Estates',
    ogDescription: 'Start a conversation about your residential, commercial, industrial, or land requirements.',
    ogImage: '/images/brand/og-brand-card.png',
    noIndex: false,
  },
];

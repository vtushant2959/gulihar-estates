export type PropertyCategory =
  | 'Residential'
  | 'Commercial'
  | 'Industrial'
  | 'Agricultural Land'
  | 'Other Land & Plots'
  | 'Rental';

export type TransactionType = 'Buy' | 'Rent' | 'Lease';

export type FurnishingStatus =
  | 'Unfurnished'
  | 'Semi-Furnished'
  | 'Fully Furnished'
  | 'Not Applicable';

export type PropertyLifecycleStatus =
  | 'Ready to Move'
  | 'Under Construction'
  | 'New Launch'
  | 'Freehold Land'
  | 'Leased / Operational';

export type PropertyPublishStatus =
  | 'Draft'
  | 'Published'
  | 'Unpublished'
  | 'Sold'
  | 'Rented'
  | 'Leased';

export type AvailabilityStatus =
  | 'Available'
  | 'Enquiry Only'
  | 'Sold'
  | 'Rented'
  | 'Leased'
  | 'Draft'
  | 'Archived'
  | 'Sample Reference';

export type AdminRole = 'SUPER_ADMIN' | 'ADMIN' | 'CONTENT_MANAGER' | 'SALES_MANAGER';

export type AdminAccountStatus = 'active' | 'disabled' | 'pending';

export interface AdminUser {
  uid: string;
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: AdminAccountStatus;
  emailVerified?: boolean;
  createdAt: string;
  updatedAt: string;
  lastLogin?: string;
}

export interface LocationConfig {
  id: string;
  name: string;
  slug: string;
  eyebrow: string;
  headline: string;
  intro: string;
  overview: string;
  heroImage: string;
  highlights: string[];
  seoTitle: string;
  seoDescription: string;
  enabled: boolean;
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubcategoryConfig {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface CategoryConfig {
  id: string;
  category: PropertyCategory;
  name: string;
  slug: string;
  subtitle: string;
  editorialOverview: string;
  heroImage: string;
  subcategories: SubcategoryConfig[];
  seoTitle: string;
  seoDescription: string;
  updatedAt?: string;
}

export interface PropertyImageAsset {
  id: string;
  url: string;
  storagePath: string;
  alt?: string;
  order: number;
  contentType?: string;
  sizeBytes?: number;
}

export interface PrivateDocumentAsset {
  id: string;
  name: string;
  storagePath: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface PropertySpecifications {
  plotAreaSqYd?: number;
  builtUpAreaSqFt: number;
  landAreaDisplay?: string;
  facing?: string;
  floors?: string;
  parking?: string;
  possession?: string;
  roadWidth?: string;
  zoning?: string;
  ownershipNote?: string;
}

export interface FloorPlanSpec {
  label: string;
  areaSqFt: number;
  summary: string;
  rooms: string[];
}

export interface Property {
  id: string;
  referenceId: string;
  slug: string;
  title: string;
  subtitle: string;
  categoryId?: string;
  category: PropertyCategory;
  subcategoryId?: string;
  subType: string;
  subCategorySlug: string;
  transactionType: TransactionType;
  locationId?: string;
  locationGroup: string;
  locationSlug: string;
  location: string;
  address?: string;
  sector: string;
  city: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  priceInr: number;
  priceUnit: 'Total' | 'Per Month';
  priceLabel?: string;
  priceDisplayNote?: string;
  areaSqFt: number;
  areaUnit?: string;
  bedrooms?: number;
  bathrooms?: number;
  furnishing: FurnishingStatus;
  propertyStatus: PropertyLifecycleStatus;
  status?: PropertyPublishStatus;
  availability: AvailabilityStatus;
  published: boolean;
  featured: boolean;
  isSampleInventory: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
  coverImage: string;
  gallery: string[];
  imageAssets?: PropertyImageAsset[];
  description: string;
  architecturalNotes: string;
  highlights: string[];
  amenities: string[];
  specifications: PropertySpecifications;
  floorPlans?: FloorPlanSpec[];
  nearbyLandmarks: string[];
  seoTitle?: string;
  seoDescription?: string;
}

export type BlogStatus = 'Draft' | 'Published' | 'Scheduled';

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content?: string;
  category:
    | 'Market Perspective'
    | 'Architecture & Design'
    | 'Investment Advisory'
    | 'Delhi NCR Guide'
    | 'Commercial Insights';
  author: string;
  status?: BlogStatus;
  publishedAt: string;
  scheduledAt?: string;
  readTimeMinutes: number;
  coverImage: string;
  coverStoragePath?: string;
  published: boolean;
  featured: boolean;
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
  seoTitle?: string;
  seoDescription?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type EnquiryType =
  | 'General Enquiry'
  | 'Buy a Property'
  | 'SELL PROPERTY LEAD'
  | 'Rent a Property'
  | 'Commercial Property Enquiry'
  | 'Agricultural Land Enquiry'
  | 'Investment Enquiry'
  | 'Property Consultation';

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Site Visit Scheduled'
  | 'Negotiation'
  | 'Converted'
  | 'Lost';

export interface SellPropertyLeadDetails {
  whatsappNumber?: string;
  propertyCategory: string;
  propertySubcategory: string;
  locationGroup: string;
  completeAddress: string;
  areaValue: string;
  areaUnit: string;
  expectedPrice: string;
  ownershipType: string;
  currentStatus: string;
  imageNames: string[];
  imagePreviews?: string[];
  uploadedImages?: PrivateDocumentAsset[];
  documentNames: string[];
  privateDocuments?: PrivateDocumentAsset[];
  consentAccepted: boolean;
}

export interface Lead {
  id: string;
  referenceNumber?: string;
  leadCollection?: 'enquiries' | 'sellPropertyLeads';
  fullName: string;
  phone: string;
  email: string;
  enquiryType: EnquiryType;
  interestedProperty?: string;
  propertyId?: string;
  propertyRefId?: string;
  propertyType?: string;
  location: string;
  budget: string;
  message: string;
  source?: string;
  sellDetails?: SellPropertyLeadDetails;
  status: LeadStatus;
  assignedTo: string;
  followUpDate?: string;
  notes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface LeadActivity {
  id: string;
  leadId: string;
  leadCollection: 'enquiries' | 'sellPropertyLeads';
  action: 'CREATED' | 'STATUS_CHANGED' | 'ASSIGNED' | 'NOTE_ADDED' | 'FOLLOW_UP_SET';
  summary: string;
  actorUid: string;
  actorName: string;
  actorRole: AdminRole;
  createdAt: string;
}

export type HomeSectionId =
  | 'hero'
  | 'brandIntro'
  | 'discovery'
  | 'locations'
  | 'featuredProperties'
  | 'residentialShowcase'
  | 'commercialShowcase'
  | 'agriculturalLand'
  | 'cinematicStatement'
  | 'architecturalStudy3D'
  | 'whyGulihar'
  | 'services'
  | 'sellProperty'
  | 'investment'
  | 'insights'
  | 'finalEnquiry';

export interface HomeSectionConfig {
  id: HomeSectionId;
  label: string;
  enabled: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  focusAreas: string[];
  imageUrl?: string;
}

export interface ServiceItem {
  id: string;
  index: string;
  title: string;
  summary: string;
  ctaLabel: string;
  href: string;
}

export interface TestimonialItem {
  id: string;
  authorName: string;
  roleOrContext: string;
  quote: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NavigationVisibility {
  agriculturalLand: boolean;
  sellProperty: boolean;
  about: boolean;
  insights: boolean;
  contact: boolean;
}

export interface SiteContent {
  brandName: string;
  tagline: string;
  phoneDisplay: string;
  phoneHref: string;
  whatsappNumber: string;
  email: string;
  businessAddress?: string;
  primaryMarket: string;
  heroHeadline: string;
  heroSubtext: string;
  heroImage: string;
  heroVideoUrl?: string;
  heroPrimaryCtaLabel?: string;
  heroPrimaryCtaHref?: string;
  heroSecondaryCtaLabel?: string;
  heroSecondaryCtaHref?: string;
  brandIntroHeadline: string;
  brandIntroCopy: string[];
  statementHeadline: string;
  statementImage: string;
  aboutHeadline: string;
  aboutIntro: string;
  aboutPhilosophy: string;
  aboutApproach: string;
  footerSummary: string;
  socialLinks: {
    instagram: string;
    linkedin: string;
    facebook: string;
    youtube: string;
  };
  navVisibility?: NavigationVisibility;
  team: TeamMember[];
  services: ServiceItem[];
  testimonials?: TestimonialItem[];
  homeSections: HomeSectionConfig[];
  updatedAt?: string;
}

export interface SeoPageConfig {
  id?: string;
  path: string;
  label: string;
  title: string;
  description: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  noIndex: boolean;
  updatedAt?: string;
}

export interface MediaAssetRecord {
  id: string;
  fileName: string;
  storagePath: string;
  downloadUrl?: string;
  visibility: 'public' | 'private';
  scope: 'property' | 'sell-property' | 'blog' | 'site-content';
  ownerEntityId: string;
  contentType: string;
  sizeBytes: number;
  uploadedByUid?: string;
  createdAt: string;
}

export interface SiteSettings {
  siteUrl: string;
  gtmContainerId?: string;
  gscVerificationToken?: string;
  appCheckEnabled: boolean;
  maintenanceMode: boolean;
  updatedAt?: string;
}

export interface PropertyFilterState {
  search: string;
  locationSlug: string;
  locationQuery: string;
  category: PropertyCategory | 'All';
  subCategorySlug: string;
  transactionType: TransactionType | 'All';
  minPrice: string;
  maxPrice: string;
  bedrooms: string;
  bathrooms: string;
  minArea: string;
  maxArea: string;
  furnishing: FurnishingStatus | 'All';
  propertyStatus: PropertyLifecycleStatus | 'All';
  availability: AvailabilityStatus | 'All';
  featuredOnly?: boolean;
}

export type PropertySortOption = 'newest' | 'price-asc' | 'price-desc' | 'area-desc';

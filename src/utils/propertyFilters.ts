import type {
  Lead,
  Property,
  PropertyFilterState,
  PropertySortOption,
} from '../types/index.ts';

export const DEFAULT_PROPERTY_FILTERS: PropertyFilterState = {
  search: '',
  locationSlug: 'all',
  locationQuery: '',
  category: 'All',
  subCategorySlug: 'all',
  transactionType: 'All',
  minPrice: '',
  maxPrice: '',
  bedrooms: '',
  bathrooms: '',
  minArea: '',
  maxArea: '',
  furnishing: 'All',
  propertyStatus: 'All',
  availability: 'All',
};

export function formatInrPrice(amount: number, unit: 'Total' | 'Per Month' = 'Total'): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Price on Request';
  }
  const suffix = unit === 'Per Month' ? ' / month' : '';
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    const formatted = Number.isInteger(cr) ? cr.toFixed(0) : cr.toFixed(2).replace(/0$/, '');
    return `INR ${formatted} Cr${suffix}`;
  }
  if (amount >= 100000) {
    const lakh = amount / 100000;
    const formatted = Number.isInteger(lakh) ? lakh.toFixed(0) : lakh.toFixed(1).replace(/\.0$/, '');
    return `INR ${formatted} Lakh${suffix}`;
  }
  return `INR ${amount.toLocaleString('en-IN')}${suffix}`;
}

export function formatArea(sqFt: number): string {
  if (!Number.isFinite(sqFt) || sqFt <= 0) return 'On Request';
  return `${sqFt.toLocaleString('en-IN')} sq. ft.`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function filterProperties(
  properties: Property[],
  filters: PropertyFilterState,
  includeUnpublished = false
): Property[] {
  const searchLower = filters.search.trim().toLowerCase();
  const locationSlugFilter = (filters.locationSlug || 'all').trim().toLowerCase();
  const locationQueryLower = filters.locationQuery.trim().toLowerCase();
  const subCatSlugFilter = (filters.subCategorySlug || 'all').trim().toLowerCase();
  const minPriceNum = filters.minPrice ? Number(filters.minPrice) : null;
  const maxPriceNum = filters.maxPrice ? Number(filters.maxPrice) : null;
  const minBedrooms = filters.bedrooms ? Number(filters.bedrooms) : null;
  const minBathrooms = filters.bathrooms ? Number(filters.bathrooms) : null;
  const minAreaNum = filters.minArea ? Number(filters.minArea) : null;
  const maxAreaNum = filters.maxArea ? Number(filters.maxArea) : null;

  return properties.filter((p) => {
    if (!includeUnpublished && !p.published) return false;

    if (searchLower) {
      const haystack =
        `${p.title} ${p.subtitle} ${p.location} ${p.locationGroup} ${p.sector} ${p.city} ${p.category} ${p.subType} ${p.referenceId} ${p.description}`.toLowerCase();
      if (!haystack.includes(searchLower)) return false;
    }

    if (locationSlugFilter && locationSlugFilter !== 'all') {
      if (p.locationSlug.toLowerCase() !== locationSlugFilter) return false;
    }

    if (locationQueryLower) {
      const locHaystack = `${p.location} ${p.locationGroup} ${p.sector} ${p.city}`.toLowerCase();
      if (!locHaystack.includes(locationQueryLower)) return false;
    }

    if (filters.category !== 'All' && p.category !== filters.category) {
      return false;
    }

    if (subCatSlugFilter && subCatSlugFilter !== 'all') {
      const matchesSlug = p.subCategorySlug.toLowerCase() === subCatSlugFilter;
      const matchesName = slugify(p.subType) === subCatSlugFilter;
      if (!matchesSlug && !matchesName) return false;
    }

    if (filters.transactionType !== 'All' && p.transactionType !== filters.transactionType) {
      return false;
    }

    if (minPriceNum !== null && Number.isFinite(minPriceNum) && p.priceInr < minPriceNum) {
      return false;
    }

    if (maxPriceNum !== null && Number.isFinite(maxPriceNum) && p.priceInr > maxPriceNum) {
      return false;
    }

    if (minBedrooms !== null && Number.isFinite(minBedrooms)) {
      if ((p.bedrooms ?? 0) < minBedrooms) return false;
    }

    if (minBathrooms !== null && Number.isFinite(minBathrooms)) {
      if ((p.bathrooms ?? 0) < minBathrooms) return false;
    }

    if (minAreaNum !== null && Number.isFinite(minAreaNum) && p.areaSqFt < minAreaNum) {
      return false;
    }

    if (maxAreaNum !== null && Number.isFinite(maxAreaNum) && p.areaSqFt > maxAreaNum) {
      return false;
    }

    if (filters.furnishing !== 'All' && p.furnishing !== filters.furnishing) {
      return false;
    }

    if (filters.propertyStatus !== 'All' && p.propertyStatus !== filters.propertyStatus) {
      return false;
    }

    if (filters.availability !== 'All' && p.availability !== filters.availability) {
      return false;
    }

    return true;
  });
}

export function sortProperties(
  properties: Property[],
  sortBy: PropertySortOption
): Property[] {
  const copy = [...properties];
  switch (sortBy) {
    case 'price-asc':
      return copy.sort((a, b) => a.priceInr - b.priceInr);
    case 'price-desc':
      return copy.sort((a, b) => b.priceInr - a.priceInr);
    case 'area-desc':
      return copy.sort((a, b) => b.areaSqFt - a.areaSqFt);
    case 'newest':
    default:
      return copy.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }
}

export interface ValidationErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  location?: string;
  privacyAccepted?: string;
  message?: string;
}

export function validateEnquiryInput(input: {
  fullName: string;
  phone: string;
  email: string;
  location?: string;
  requireLocation?: boolean;
  privacyAccepted?: boolean;
  requirePrivacyConsent?: boolean;
}): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!input.fullName || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  const digits = (input.phone || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) {
    errors.phone = 'Please enter a valid 10-digit phone number.';
  }

  const emailTrimmed = (input.email || '').trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(emailTrimmed)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (input.requireLocation && (!input.location || input.location.trim().length < 2)) {
    errors.location = 'Please specify the property location.';
  }

  if (input.requirePrivacyConsent && !input.privacyAccepted) {
    errors.privacyAccepted = 'Please accept the Privacy Policy before submitting.';
  }

  return errors;
}

export interface SellWizardFormState {
  fullName: string;
  mobile: string;
  whatsapp: string;
  email: string;
  propertyCategory: string;
  propertySubcategory: string;
  locationGroup: string;
  completeAddress: string;
  areaValue: string;
  areaUnit: string;
  expectedPrice: string;
  propertyDescription: string;
  ownershipType: string;
  currentStatus: string;
  consentAccepted: boolean;
}

export function validateSellWizardStep(
  step: 1 | 2 | 3 | 4 | 5,
  data: SellWizardFormState
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (step === 1) {
    if (!data.fullName.trim() || data.fullName.trim().length < 2) {
      errors.fullName = 'Please enter your full name.';
    }
    const mobileDigits = data.mobile.replace(/\D/g, '');
    if (mobileDigits.length < 10 || mobileDigits.length > 13) {
      errors.mobile = 'Please enter a valid 10-digit mobile number.';
    }
    if (data.whatsapp.trim()) {
      const waDigits = data.whatsapp.replace(/\D/g, '');
      if (waDigits.length < 10 || waDigits.length > 13) {
        errors.whatsapp = 'Please enter a valid 10-digit WhatsApp number.';
      }
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(data.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
  }

  if (step === 2) {
    if (!data.propertyCategory.trim()) {
      errors.propertyCategory = 'Please select a property category.';
    }
    if (!data.propertySubcategory.trim()) {
      errors.propertySubcategory = 'Please select a property subcategory.';
    }
    if (!data.locationGroup.trim()) {
      errors.locationGroup = 'Please select a location.';
    }
    if (!data.completeAddress.trim() || data.completeAddress.trim().length < 5) {
      errors.completeAddress = 'Please enter the sector, locality, or address.';
    }
    const areaNum = Number(data.areaValue);
    if (!data.areaValue.trim() || !Number.isFinite(areaNum) || areaNum <= 0) {
      errors.areaValue = 'Please enter a valid property size / area.';
    }
  }

  if (step === 3) {
    if (!data.expectedPrice.trim()) {
      errors.expectedPrice = 'Please indicate your expected selling price.';
    }
    if (!data.propertyDescription.trim() || data.propertyDescription.trim().length < 10) {
      errors.propertyDescription = 'Please share a brief description (at least 10 characters).';
    }
    if (!data.ownershipType.trim()) {
      errors.ownershipType = 'Please select an ownership type.';
    }
    if (!data.currentStatus.trim()) {
      errors.currentStatus = 'Please select the current property status.';
    }
  }

  if (step === 5) {
    if (!data.consentAccepted) {
      errors.consentAccepted =
        'Please confirm your consent for Gulihar Estates to contact you regarding this submission.';
    }
  }

  return errors;
}

export function buildWhatsAppUrl(phoneDigits: string, text: string): string {
  const cleaned = phoneDigits.replace(/\D/g, '');
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(text)}`;
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function leadsToCsv(leads: Lead[]): string {
  const headers = [
    'ID',
    'Date',
    'Full Name',
    'Phone',
    'Email',
    'Enquiry Type',
    'Interested Property',
    'Property Category / Type',
    'Location',
    'Budget / Expected Price',
    'Priority',
    'Status',
    'Assigned To',
    'Follow-up Date',
    'Source / UTM',
    'Email Delivery',
    'Message',
    'Notes',
  ];

  const rows = leads.map((lead) =>
    [
      lead.id,
      lead.createdAt,
      lead.fullName,
      lead.phone,
      lead.email,
      lead.enquiryType,
      lead.interestedProperty ?? '',
      lead.sellDetails
        ? `${lead.sellDetails.propertyCategory} / ${lead.sellDetails.propertySubcategory}`
        : (lead.propertyType ?? ''),
      lead.location,
      lead.budget,
      lead.priority ?? 'Normal',
      lead.status,
      lead.assignedTo,
      lead.followUpDate ?? '',
      lead.attribution?.utm_source || lead.source || 'direct',
      lead.emailNotification?.overallStatus ?? 'pending',
      lead.message,
      lead.notes.join(' | '),
    ]
      .map((cell) => escapeCsvCell(String(cell)))
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

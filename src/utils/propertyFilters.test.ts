import test from 'node:test';
import assert from 'node:assert/strict';
import type { Lead, Property } from '../types/index.ts';
import {
  DEFAULT_PROPERTY_FILTERS,
  buildWhatsAppUrl,
  filterProperties,
  formatArea,
  formatInrPrice,
  leadsToCsv,
  slugify,
  sortProperties,
  validateEnquiryInput,
  validateSellWizardStep,
} from './propertyFilters.ts';

const sampleProps: Property[] = [
  {
    id: 'p1',
    referenceId: 'GE-RES-101',
    slug: 'builder-floor-sector-15-faridabad',
    title: 'Limestone Independent Builder Floor',
    subtitle: 'Four-bedroom floor',
    category: 'Residential',
    subType: 'Independent Builder Floors',
    subCategorySlug: 'independent-builder-floors',
    transactionType: 'Buy',
    locationGroup: 'Faridabad',
    locationSlug: 'faridabad',
    location: 'Sector 15, Faridabad',
    sector: 'Sector 15',
    city: 'Faridabad',
    priceInr: 45000000,
    priceUnit: 'Total',
    areaSqFt: 3400,
    bedrooms: 4,
    bathrooms: 4,
    furnishing: 'Semi-Furnished',
    propertyStatus: 'Ready to Move',
    availability: 'Sample Reference',
    published: true,
    featured: true,
    isSampleInventory: true,
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
    coverImage: '/a.jpg',
    gallery: ['/a.jpg'],
    description: 'Park facing independent builder floor in Sector 15',
    architecturalNotes: '',
    highlights: [],
    amenities: [],
    specifications: { builtUpAreaSqFt: 3400 },
    nearbyLandmarks: [],
  },
  {
    id: 'p2',
    referenceId: 'GE-RES-102',
    slug: 'green-flats-sector-150-noida',
    title: 'Parkway Residence Flat',
    subtitle: 'Three-bedroom flat',
    category: 'Residential',
    subType: 'Flats',
    subCategorySlug: 'flats',
    transactionType: 'Buy',
    locationGroup: 'Noida',
    locationSlug: 'noida',
    location: 'Sector 150, Noida',
    sector: 'Sector 150',
    city: 'Noida',
    priceInr: 28000000,
    priceUnit: 'Total',
    areaSqFt: 2450,
    bedrooms: 3,
    bathrooms: 3,
    furnishing: 'Semi-Furnished',
    propertyStatus: 'Under Construction',
    availability: 'Sample Reference',
    published: true,
    featured: true,
    isSampleInventory: true,
    createdAt: '2026-11-25T00:00:00.000Z',
    updatedAt: '2026-11-25T00:00:00.000Z',
    coverImage: '/b.jpg',
    gallery: ['/b.jpg'],
    description: 'Modern flat in Sector 150 Noida',
    architecturalNotes: '',
    highlights: [],
    amenities: [],
    specifications: { builtUpAreaSqFt: 2450 },
    nearbyLandmarks: [],
  },
  {
    id: 'p3',
    referenceId: 'GE-COM-201',
    slug: 'sco-sector-79-faridabad',
    title: 'Sector 79 Corner SCO Bay',
    subtitle: 'Shop-Cum-Office',
    category: 'Commercial',
    subType: 'SCO',
    subCategorySlug: 'sco',
    transactionType: 'Lease',
    locationGroup: 'Faridabad',
    locationSlug: 'faridabad',
    location: 'Sector 79, Faridabad',
    sector: 'Sector 79',
    city: 'Faridabad',
    priceInr: 360000,
    priceUnit: 'Per Month',
    areaSqFt: 4200,
    furnishing: 'Unfurnished',
    propertyStatus: 'Ready to Move',
    availability: 'Sample Reference',
    published: true,
    featured: false,
    isSampleInventory: true,
    createdAt: '2026-11-22T00:00:00.000Z',
    updatedAt: '2026-11-22T00:00:00.000Z',
    coverImage: '/c.jpg',
    gallery: ['/c.jpg'],
    description: 'SCO building for lease in Faridabad',
    architecturalNotes: '',
    highlights: [],
    amenities: [],
    specifications: { builtUpAreaSqFt: 4200 },
    nearbyLandmarks: [],
  },
  {
    id: 'p4',
    referenceId: 'GE-AGR-301',
    slug: 'agricultural-acreage-other-ncr',
    title: 'Green Belt Agricultural Acreage',
    subtitle: 'Agricultural landholding',
    category: 'Agricultural Land',
    subType: 'Agricultural Land',
    subCategorySlug: 'agricultural-land',
    transactionType: 'Buy',
    locationGroup: 'Other Locations',
    locationSlug: 'other-locations',
    location: 'Yamuna Expressway Belt, NCR',
    sector: 'Yamuna Corridor',
    city: 'Greater Noida Belt',
    priceInr: 95000000,
    priceUnit: 'Total',
    areaSqFt: 87120,
    furnishing: 'Not Applicable',
    propertyStatus: 'Freehold Land',
    availability: 'Sample Reference',
    published: true,
    featured: false,
    isSampleInventory: true,
    createdAt: '2026-11-18T00:00:00.000Z',
    updatedAt: '2026-11-18T00:00:00.000Z',
    coverImage: '/d.jpg',
    gallery: ['/d.jpg'],
    description: 'Agricultural land parcel in wider NCR',
    architecturalNotes: '',
    highlights: [],
    amenities: [],
    specifications: { builtUpAreaSqFt: 87120 },
    nearbyLandmarks: [],
  },
  {
    id: 'p5',
    referenceId: 'GE-DRF-999',
    slug: 'draft-shop-delhi',
    title: 'Draft Retail Shop',
    subtitle: 'Unpublished',
    category: 'Commercial',
    subType: 'Shops',
    subCategorySlug: 'shops',
    transactionType: 'Buy',
    locationGroup: 'Delhi',
    locationSlug: 'delhi',
    location: 'South Delhi',
    sector: 'South Delhi',
    city: 'Delhi',
    priceInr: 55000000,
    priceUnit: 'Total',
    areaSqFt: 1200,
    furnishing: 'Unfurnished',
    propertyStatus: 'Ready to Move',
    availability: 'Draft',
    published: false,
    featured: false,
    isSampleInventory: true,
    createdAt: '2026-11-10T00:00:00.000Z',
    updatedAt: '2026-11-10T00:00:00.000Z',
    coverImage: '/e.jpg',
    gallery: ['/e.jpg'],
    description: 'Draft shop record',
    architecturalNotes: '',
    highlights: [],
    amenities: [],
    specifications: { builtUpAreaSqFt: 1200 },
    nearbyLandmarks: [],
  },
];

test('formatInrPrice formats crores, lakhs, and monthly rentals accurately', () => {
  assert.equal(formatInrPrice(115000000, 'Total'), 'INR 11.5 Cr');
  assert.equal(formatInrPrice(42000000, 'Total'), 'INR 4.2 Cr');
  assert.equal(formatInrPrice(6500000, 'Total'), 'INR 65 Lakh');
  assert.equal(formatInrPrice(360000, 'Per Month'), 'INR 3.6 Lakh / month');
  assert.equal(formatInrPrice(0, 'Total'), 'Price on Request');
});

test('formatArea and slugify format values deterministically', () => {
  assert.equal(formatArea(3400), '3,400 sq. ft.');
  assert.equal(formatArea(0), 'On Request');
  assert.equal(slugify('Independent Builder Floors - Noida!'), 'independent-builder-floors-noida');
});

test('filterProperties supports independent and combined location, category, subcategory, and status filters', () => {
  const publishedOnly = filterProperties(sampleProps, DEFAULT_PROPERTY_FILTERS);
  assert.equal(publishedOnly.length, 4);

  // Location only: Faridabad
  const faridabadAll = filterProperties(sampleProps, {
    ...DEFAULT_PROPERTY_FILTERS,
    locationSlug: 'faridabad',
  });
  assert.equal(faridabadAll.length, 2);

  // Combined: Flats in Noida
  const noidaFlats = filterProperties(sampleProps, {
    ...DEFAULT_PROPERTY_FILTERS,
    locationSlug: 'noida',
    category: 'Residential',
    subCategorySlug: 'flats',
  });
  assert.equal(noidaFlats.length, 1);
  assert.equal(noidaFlats[0].id, 'p2');

  // Combined: SCO in Faridabad for Lease
  const faridabadScoLease = filterProperties(sampleProps, {
    ...DEFAULT_PROPERTY_FILTERS,
    locationSlug: 'faridabad',
    category: 'Commercial',
    subCategorySlug: 'sco',
    transactionType: 'Lease',
  });
  assert.equal(faridabadScoLease.length, 1);
  assert.equal(faridabadScoLease[0].id, 'p3');

  // Combined: Agricultural Land in Other Locations
  const agriOther = filterProperties(sampleProps, {
    ...DEFAULT_PROPERTY_FILTERS,
    locationSlug: 'other-locations',
    category: 'Agricultural Land',
  });
  assert.equal(agriOther.length, 1);
  assert.equal(agriOther[0].id, 'p4');

  // Status filter + empty state check
  const noMatch = filterProperties(sampleProps, {
    ...DEFAULT_PROPERTY_FILTERS,
    locationSlug: 'delhi',
    category: 'Commercial',
  });
  assert.equal(noMatch.length, 0);
});

test('sortProperties orders by newest, price ascending/descending, and largest area', () => {
  const pub = filterProperties(sampleProps, DEFAULT_PROPERTY_FILTERS);
  assert.equal(sortProperties(pub, 'newest')[0].id, 'p2');
  assert.equal(sortProperties(pub, 'price-asc')[0].id, 'p3');
  assert.equal(sortProperties(pub, 'price-desc')[0].id, 'p4');
  assert.equal(sortProperties(pub, 'area-desc')[0].id, 'p4');
});

test('validateEnquiryInput and validateSellWizardStep catch invalid fields and pass valid data', () => {
  const invalid = validateEnquiryInput({ fullName: 'A', phone: '123', email: 'bad' });
  assert.ok(invalid.fullName);
  assert.ok(invalid.phone);
  assert.ok(invalid.email);

  const valid = validateEnquiryInput({
    fullName: 'Aarav Sharma',
    phone: '+91 9220123800',
    email: 'aarav@example.com',
  });
  assert.deepEqual(valid, {});

  const missingConsentAndLoc = validateEnquiryInput({
    fullName: 'Aarav Sharma',
    phone: '+91 9220123800',
    email: 'aarav@example.com',
    location: '',
    requireLocation: true,
    privacyAccepted: false,
    requirePrivacyConsent: true,
  });
  assert.ok(missingConsentAndLoc.location);
  assert.ok(missingConsentAndLoc.privacyAccepted);

  const emptySell = {
    fullName: '',
    mobile: '123',
    whatsapp: '',
    email: 'not-an-email',
    propertyCategory: '',
    propertySubcategory: '',
    locationGroup: '',
    completeAddress: '',
    areaValue: '',
    areaUnit: 'sq. ft.',
    expectedPrice: '',
    propertyDescription: 'short',
    ownershipType: '',
    currentStatus: '',
    consentAccepted: false,
  };
  const step1Errs = validateSellWizardStep(1, emptySell);
  assert.ok(step1Errs.fullName && step1Errs.mobile && step1Errs.email);
  const step2Errs = validateSellWizardStep(2, emptySell);
  assert.ok(step2Errs.propertyCategory && step2Errs.completeAddress && step2Errs.areaValue);
  const step3Errs = validateSellWizardStep(3, emptySell);
  assert.ok(step3Errs.expectedPrice && step3Errs.propertyDescription);
  const step5Errs = validateSellWizardStep(5, emptySell);
  assert.ok(step5Errs.consentAccepted);

  const validSell = {
    ...emptySell,
    fullName: 'Rohan Mehta',
    mobile: '9811002233',
    whatsapp: '9811002233',
    email: 'rohan@example.com',
    propertyCategory: 'Residential',
    propertySubcategory: 'Independent Builder Floors',
    locationGroup: 'Noida',
    completeAddress: 'Sector 44, Noida',
    areaValue: '3200',
    expectedPrice: 'INR 4.2 Cr',
    propertyDescription: 'Corner independent builder floor with lift and stilt parking.',
    ownershipType: 'Freehold',
    currentStatus: 'Ready to Move',
    consentAccepted: true,
  };
  assert.deepEqual(validateSellWizardStep(1, validSell), {});
  assert.deepEqual(validateSellWizardStep(2, validSell), {});
  assert.deepEqual(validateSellWizardStep(3, validSell), {});
  assert.deepEqual(validateSellWizardStep(5, validSell), {});
});

test('buildWhatsAppUrl encodes text cleanly and leadsToCsv handles SELL PROPERTY LEAD rows safely', () => {
  const wa = buildWhatsAppUrl('+91 9220123800', 'Hello Gulihar Estates');
  assert.equal(wa, 'https://wa.me/919220123800?text=Hello%20Gulihar%20Estates');

  const leads: Lead[] = [
    {
      id: 'lead-1',
      fullName: 'Test "Client"',
      phone: '+91 9811111111',
      email: 'test@example.com',
      enquiryType: 'SELL PROPERTY LEAD',
      location: 'Noida',
      budget: 'INR 3.5 Cr',
      message: '=SUM(A1:A2)',
      sellDetails: {
        propertyCategory: 'Commercial',
        propertySubcategory: 'SCO',
        locationGroup: 'Noida',
        completeAddress: 'Sector 18, Noida',
        areaValue: '2400',
        areaUnit: 'sq. ft.',
        expectedPrice: 'INR 3.5 Cr',
        ownershipType: 'Freehold',
        currentStatus: 'Ready to Move',
        imageNames: [],
        documentNames: [],
        consentAccepted: true,
      },
      status: 'New',
      assignedTo: 'Satvik Gulihar',
      notes: ['Initial call done'],
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  const csv = leadsToCsv(leads);
  assert.ok(csv.includes('""Client""'));
  assert.ok(csv.includes("'=SUM(A1:A2)"));
  assert.ok(csv.includes('Commercial / SCO'));
});

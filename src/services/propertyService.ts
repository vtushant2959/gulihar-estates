import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  startAfter,
  where,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import {
  COLLECTIONS,
  handleFirestoreError,
  nowServerTimestamp,
  OperationType,
  stripUndefined,
  toIsoString,
} from '../lib/firestore.ts';
import { deleteStorageObject } from '../lib/storage.ts';
import type {
  CategoryConfig,
  LocationConfig,
  Property,
  PropertyFilterState,
  PropertyPublishStatus,
  PropertySortOption,
} from '../types/index.ts';
import { filterProperties, slugify, sortProperties } from '../utils/propertyFilters.ts';
import { sanitizePlainText } from '../utils/rbac.ts';

function mapPropertyDoc(id: string, data: DocumentData): Property {
  const status: PropertyPublishStatus =
    data.status || (data.published ? 'Published' : 'Draft');
  const published = Boolean(data.published && status === 'Published');

  return {
    id,
    referenceId: String(data.referenceId || `GE-${id.slice(0, 6).toUpperCase()}`),
    slug: String(data.slug || id),
    title: String(data.title || 'Untitled Property'),
    subtitle: String(data.subtitle || ''),
    categoryId: data.categoryId ? String(data.categoryId) : undefined,
    category: data.category || 'Residential',
    subcategoryId: data.subcategoryId ? String(data.subcategoryId) : undefined,
    subType: String(data.subType || ''),
    subCategorySlug: String(data.subCategorySlug || slugify(String(data.subType || ''))),
    transactionType: data.transactionType || 'Buy',
    locationId: data.locationId ? String(data.locationId) : undefined,
    locationGroup: String(data.locationGroup || 'Faridabad'),
    locationSlug: String(data.locationSlug || slugify(String(data.locationGroup || 'faridabad'))),
    location: String(data.location || ''),
    address: data.address ? String(data.address) : undefined,
    sector: String(data.sector || ''),
    city: String(data.city || data.locationGroup || ''),
    coordinates:
      data.coordinates &&
      typeof data.coordinates.lat === 'number' &&
      typeof data.coordinates.lng === 'number'
        ? { lat: data.coordinates.lat, lng: data.coordinates.lng }
        : undefined,
    priceInr: Number(data.priceInr || 0),
    priceUnit: data.priceUnit === 'Per Month' ? 'Per Month' : 'Total',
    priceLabel: data.priceLabel ? String(data.priceLabel) : undefined,
    priceDisplayNote: data.priceDisplayNote ? String(data.priceDisplayNote) : undefined,
    areaSqFt: Number(data.areaSqFt || 0),
    areaUnit: data.areaUnit ? String(data.areaUnit) : undefined,
    bedrooms: typeof data.bedrooms === 'number' ? data.bedrooms : undefined,
    bathrooms: typeof data.bathrooms === 'number' ? data.bathrooms : undefined,
    furnishing: data.furnishing || 'Not Applicable',
    propertyStatus: data.propertyStatus || 'Ready to Move',
    status,
    availability: data.availability || 'Available',
    published,
    featured: Boolean(data.featured),
    isSampleInventory: Boolean(data.isSampleInventory),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
    publishedAt: data.publishedAt ? toIsoString(data.publishedAt) : null,
    coverImage: String(data.coverImage || ''),
    gallery: Array.isArray(data.gallery) ? data.gallery.map(String) : [],
    imageAssets: Array.isArray(data.imageAssets) ? data.imageAssets : undefined,
    description: String(data.description || ''),
    architecturalNotes: String(data.architecturalNotes || ''),
    highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
    amenities: Array.isArray(data.amenities) ? data.amenities.map(String) : [],
    specifications:
      data.specifications && typeof data.specifications === 'object'
        ? data.specifications
        : { builtUpAreaSqFt: Number(data.areaSqFt || 0) },
    floorPlans: Array.isArray(data.floorPlans) ? data.floorPlans : undefined,
    nearbyLandmarks: Array.isArray(data.nearbyLandmarks)
      ? data.nearbyLandmarks.map(String)
      : [],
    seoTitle: data.seoTitle ? String(data.seoTitle) : undefined,
    seoDescription: data.seoDescription ? String(data.seoDescription) : undefined,
  };
}

export interface PaginatedPropertiesResult {
  items: Property[];
  lastCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

/**
 * Paginated Firestore query for public published properties.
 * Applies indexed equality filters server-side and refines range/text criteria client-side.
 * Falls back gracefully to a base published query if composite indexes are not yet deployed.
 */
export async function queryPublishedProperties(options: {
  filters?: Partial<PropertyFilterState>;
  sortBy?: PropertySortOption;
  pageSize?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
}): Promise<PaginatedPropertiesResult> {
  const pageSize = Math.min(Math.max(options.pageSize ?? 12, 1), 48);
  const filters: PropertyFilterState = {
    search: options.filters?.search ?? '',
    locationSlug: options.filters?.locationSlug ?? 'all',
    locationQuery: options.filters?.locationQuery ?? '',
    category: options.filters?.category ?? 'All',
    subCategorySlug: options.filters?.subCategorySlug ?? 'all',
    transactionType: options.filters?.transactionType ?? 'All',
    minPrice: options.filters?.minPrice ?? '',
    maxPrice: options.filters?.maxPrice ?? '',
    bedrooms: options.filters?.bedrooms ?? '',
    bathrooms: options.filters?.bathrooms ?? '',
    minArea: options.filters?.minArea ?? '',
    maxArea: options.filters?.maxArea ?? '',
    furnishing: options.filters?.furnishing ?? 'All',
    propertyStatus: options.filters?.propertyStatus ?? 'All',
    availability: options.filters?.availability ?? 'All',
    featuredOnly: options.filters?.featuredOnly ?? false,
  };
  const sortBy = options.sortBy ?? 'newest';

  const constraints: QueryConstraint[] = [where('published', '==', true)];

  if (filters.locationSlug && filters.locationSlug !== 'all') {
    constraints.push(where('locationSlug', '==', filters.locationSlug.toLowerCase()));
  }
  if (filters.category && filters.category !== 'All') {
    constraints.push(where('category', '==', filters.category));
  }
  if (filters.subCategorySlug && filters.subCategorySlug !== 'all') {
    constraints.push(where('subCategorySlug', '==', filters.subCategorySlug.toLowerCase()));
  }
  if (filters.transactionType && filters.transactionType !== 'All') {
    constraints.push(where('transactionType', '==', filters.transactionType));
  }
  if (filters.featuredOnly) {
    constraints.push(where('featured', '==', true));
  }

  switch (sortBy) {
    case 'price-asc':
      constraints.push(orderBy('priceInr', 'asc'));
      break;
    case 'price-desc':
      constraints.push(orderBy('priceInr', 'desc'));
      break;
    case 'area-desc':
      constraints.push(orderBy('areaSqFt', 'desc'));
      break;
    case 'newest':
    default:
      constraints.push(orderBy('createdAt', 'desc'));
      break;
  }

  if (options.cursor) {
    constraints.push(startAfter(options.cursor));
  }
  constraints.push(limit(pageSize + 1));

  try {
    const snap = await getDocs(query(collection(db, COLLECTIONS.properties), ...constraints));
    const docs = snap.docs;
    const hasMore = docs.length > pageSize;
    const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
    const rawItems = pageDocs.map((d) => mapPropertyDoc(d.id, d.data()));
    const refined = filterProperties(rawItems, filters, false);

    return {
      items: refined,
      lastCursor: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
      hasMore,
    };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'failed-precondition') {
      console.warn(
        'Firestore composite index missing for filtered property query. Deploy firestore.indexes.json for indexed sorting/filtering. Falling back to base published query.'
      );
      const fallbackSnap = await getDocs(
        query(collection(db, COLLECTIONS.properties), where('published', '==', true), limit(100))
      );
      const all = fallbackSnap.docs.map((d) => mapPropertyDoc(d.id, d.data()));
      const filtered = sortProperties(filterProperties(all, filters, false), sortBy);
      return {
        items: filtered.slice(0, pageSize),
        lastCursor: null,
        hasMore: false,
      };
    }
    throw err;
  }
}

/**
 * Fetches featured published properties for homepage & category showcases.
 */
export async function fetchPublishedProperties(maxCount = 48): Promise<Property[]> {
  try {
    const q = query(
      collection(db, COLLECTIONS.properties),
      where('published', '==', true),
      orderBy('createdAt', 'desc'),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapPropertyDoc(d.id, d.data()));
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'failed-precondition') {
      const snap = await getDocs(
        query(collection(db, COLLECTIONS.properties), where('published', '==', true), limit(maxCount))
      );
      return sortProperties(
        snap.docs.map((d) => mapPropertyDoc(d.id, d.data())),
        'newest'
      );
    }
    throw err;
  }
}

/**
 * Computes exact published listing counts per location via Firestore server-side aggregation
 * (avoids capping counts at the 48-listing showcase query limit).
 */
export async function fetchPublishedLocationCounts(
  locationSlugs: string[]
): Promise<Record<string, number>> {
  const uniqueSlugs = Array.from(new Set(locationSlugs.filter(Boolean)));
  if (uniqueSlugs.length === 0) return {};

  const settled = await Promise.allSettled(
    uniqueSlugs.map(async (slug) => {
      const q = query(
        collection(db, COLLECTIONS.properties),
        where('published', '==', true),
        where('locationSlug', '==', slug)
      );
      const snap = await getCountFromServer(q);
      return [slug, snap.data().count] as const;
    })
  );

  const counts: Record<string, number> = {};
  for (const res of settled) {
    if (res.status === 'fulfilled') {
      const [slug, count] = res.value;
      counts[slug] = count;
    }
  }
  return counts;
}

/**
 * Admin-only: Fetches all properties including Draft, Unpublished, Sold, Rented, and Leased.
 */
export async function fetchAllPropertiesAdmin(): Promise<Property[]> {
  try {
    const q = query(collection(db, COLLECTIONS.properties), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapPropertyDoc(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, COLLECTIONS.properties);
  }
}

/**
 * Fetches a single published property by its SEO slug (or document ID fallback).
 */
export async function fetchPropertyBySlug(
  slug: string,
  includeUnpublished = false
): Promise<Property | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;

  const constraints: QueryConstraint[] = [where('slug', '==', normalized), limit(1)];
  if (!includeUnpublished) {
    constraints.push(where('published', '==', true));
  }

  try {
    const snap = await getDocs(query(collection(db, COLLECTIONS.properties), ...constraints));
    if (!snap.empty) {
      const first = snap.docs[0];
      return mapPropertyDoc(first.id, first.data());
    }

    // Direct doc ID fallback
    const direct = await getDoc(doc(db, COLLECTIONS.properties, slug));
    if (direct.exists()) {
      const mapped = mapPropertyDoc(direct.id, direct.data());
      if (includeUnpublished || mapped.published) {
        return mapped;
      }
    }
    return null;
  } catch (err) {
    console.error('Failed to fetch property by slug:', err);
    return null;
  }
}

/**
 * Generates a unique slug in Firestore `properties` collection.
 */
export async function ensureUniquePropertySlug(
  desiredSlug: string,
  currentId?: string
): Promise<string> {
  const base = slugify(desiredSlug) || `property-${Date.now().toString().slice(-6)}`;
  const snap = await getDocs(
    query(collection(db, COLLECTIONS.properties), where('slug', '==', base), limit(2))
  );
  const conflict = snap.docs.some((d) => d.id !== currentId);
  if (!conflict) return base;
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Admin: Creates or updates a property in Firestore.
 */
export async function savePropertyAdmin(
  property: Property,
  isNew: boolean
): Promise<Property> {
  const docId = property.id?.trim() || doc(collection(db, COLLECTIONS.properties)).id;
  const uniqueSlug = await ensureUniquePropertySlug(property.slug || property.title, docId);
  const status: PropertyPublishStatus =
    property.status || (property.published ? 'Published' : 'Draft');
  const published = status === 'Published';

  const sanitized: Property = {
    ...property,
    id: docId,
    slug: uniqueSlug,
    title: sanitizePlainText(property.title, 180),
    subtitle: sanitizePlainText(property.subtitle, 220),
    location: sanitizePlainText(property.location, 180),
    address: property.address ? sanitizePlainText(property.address, 260) : undefined,
    sector: sanitizePlainText(property.sector, 120),
    city: sanitizePlainText(property.city, 120),
    description: sanitizePlainText(property.description, 4000),
    architecturalNotes: sanitizePlainText(property.architecturalNotes, 2000),
    status,
    published,
    isSampleInventory: false,
    publishedAt: published ? property.publishedAt || new Date().toISOString() : null,
    updatedAt: new Date().toISOString(),
  };

  const payload = stripUndefined({
    ...sanitized,
    createdAt: isNew ? nowServerTimestamp() : property.createdAt || nowServerTimestamp(),
    updatedAt: nowServerTimestamp(),
    publishedAt: published ? property.publishedAt || nowServerTimestamp() : null,
  });

  try {
    await setDoc(doc(db, COLLECTIONS.properties, docId), payload, { merge: !isNew });
    return sanitized;
  } catch (err) {
    handleFirestoreError(
      err,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `${COLLECTIONS.properties}/${docId}`
    );
  }
}

/**
 * Admin: Deletes a property document and removes its Cloud Storage images.
 */
export async function deletePropertyAdmin(property: Property): Promise<void> {
  try {
    if (Array.isArray(property.imageAssets)) {
      await Promise.allSettled(
        property.imageAssets
          .filter((img) => img.storagePath)
          .map((img) => deleteStorageObject(img.storagePath))
      );
    }
    await deleteDoc(doc(db, COLLECTIONS.properties, property.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${COLLECTIONS.properties}/${property.id}`);
  }
}

// ============================================================================
// LOCATIONS & CATEGORIES (TAXONOMY)
// ============================================================================

export async function fetchLocations(): Promise<LocationConfig[]> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.locations));
    const list = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        slug: String(data.slug || d.id),
        eyebrow: String(data.eyebrow || ''),
        headline: String(data.headline || ''),
        intro: String(data.intro || ''),
        overview: String(data.overview || ''),
        heroImage: String(data.heroImage || ''),
        highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
        seoTitle: String(data.seoTitle || ''),
        seoDescription: String(data.seoDescription || ''),
        enabled: data.enabled !== false,
        displayOrder: typeof data.displayOrder === 'number' ? data.displayOrder : 99,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      } satisfies LocationConfig;
    });
    return list.sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));
  } catch (err) {
    console.warn('Unable to fetch locations from Firestore:', err);
    return [];
  }
}

export async function saveLocationAdmin(location: LocationConfig, isNew: boolean): Promise<void> {
  const docId = location.id?.trim() || `loc-${slugify(location.name)}`;
  const payload = stripUndefined({
    ...location,
    id: docId,
    slug: slugify(location.slug || location.name),
    name: sanitizePlainText(location.name, 80),
    createdAt: isNew ? nowServerTimestamp() : location.createdAt || nowServerTimestamp(),
    updatedAt: nowServerTimestamp(),
  });
  try {
    await setDoc(doc(db, COLLECTIONS.locations, docId), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${COLLECTIONS.locations}/${docId}`);
  }
}

export async function deleteLocationAdmin(locationId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, COLLECTIONS.locations, locationId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${COLLECTIONS.locations}/${locationId}`);
  }
}

export async function fetchCategories(): Promise<CategoryConfig[]> {
  try {
    const snap = await getDocs(collection(db, COLLECTIONS.categories));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        category: data.category,
        name: String(data.name || ''),
        slug: String(data.slug || d.id),
        subtitle: String(data.subtitle || ''),
        editorialOverview: String(data.editorialOverview || ''),
        heroImage: String(data.heroImage || ''),
        subcategories: Array.isArray(data.subcategories) ? data.subcategories : [],
        seoTitle: String(data.seoTitle || ''),
        seoDescription: String(data.seoDescription || ''),
        updatedAt: toIsoString(data.updatedAt),
      } satisfies CategoryConfig;
    });
  } catch (err) {
    console.warn('Unable to fetch categories from Firestore:', err);
    return [];
  }
}

export async function saveCategoryAdmin(category: CategoryConfig): Promise<void> {
  const payload = stripUndefined({
    ...category,
    updatedAt: nowServerTimestamp(),
  });
  try {
    await setDoc(doc(db, COLLECTIONS.categories, category.id), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${COLLECTIONS.categories}/${category.id}`);
  }
}

/**
 * Super Admin utility: seeds baseline structural NCR locations & approved categories
 * into Firestore (does NOT seed sample properties or fake leads).
 */
export async function seedStructuralTaxonomyAdmin(
  locations: LocationConfig[],
  categories: CategoryConfig[]
): Promise<void> {
  const batch = writeBatch(db);
  locations.forEach((loc, idx) => {
    batch.set(
      doc(db, COLLECTIONS.locations, loc.id),
      stripUndefined({
        ...loc,
        displayOrder: idx + 1,
        createdAt: nowServerTimestamp(),
        updatedAt: nowServerTimestamp(),
      }),
      { merge: true }
    );
  });
  categories.forEach((cat) => {
    batch.set(
      doc(db, COLLECTIONS.categories, cat.id),
      stripUndefined({
        ...cat,
        updatedAt: nowServerTimestamp(),
      }),
      { merge: true }
    );
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'taxonomy-seed-batch');
  }
}

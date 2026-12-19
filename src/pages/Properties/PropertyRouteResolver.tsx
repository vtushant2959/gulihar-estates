import { Navigate, useParams } from 'react-router-dom';
import { useEstate } from '../../context/EstateContext';
import type { PropertyCategory } from '../../types';
import { LocationPropertyPage } from './LocationPropertyPage';
import { CategoryPropertyPage } from './CategoryPropertyPage';
import { AgriculturalLandPage } from './AgriculturalLandPage';
import { PropertyDetailsPage } from '../PropertyDetails/PropertyDetailsPage';

const CATEGORY_SLUG_MAP: Record<string, PropertyCategory> = {
  residential: 'Residential',
  commercial: 'Commercial',
  industrial: 'Industrial',
  'agricultural-land': 'Agricultural Land',
  land: 'Other Land & Plots',
  rental: 'Rental',
  rentals: 'Rental',
};

/**
 * Resolves `/properties/:segment` dynamically:
 * 1. Matches any active Location slug (Faridabad, Noida, Delhi, Other Locations, or Admin-added locations).
 * 2. Matches any Property Category slug (residential, commercial, industrial, agricultural-land, land, rentals).
 * 3. Otherwise resolves as a Property Details page (`/properties/:slug`).
 */
export function PropertySegmentResolver() {
  const { segment } = useParams<{ segment: string }>();
  const { locations } = useEstate();

  if (!segment) return <Navigate to="/properties" replace />;

  const normalized = segment.toLowerCase();

  // Check Admin-managed Locations first (so newly created locations work automatically without code changes)
  const matchedLocation = locations.find((l) => l.enabled && l.slug.toLowerCase() === normalized);
  if (matchedLocation) {
    return <LocationPropertyPage location={matchedLocation} />;
  }

  // Dedicated top-level Agricultural Land page
  if (normalized === 'agricultural-land') {
    return <AgriculturalLandPage />;
  }

  // Category landing pages
  const matchedCategory = CATEGORY_SLUG_MAP[normalized];
  if (matchedCategory) {
    return <CategoryPropertyPage category={matchedCategory} />;
  }

  // Fallback to individual Property Details page
  return <PropertyDetailsPage slugOverride={segment} />;
}

/**
 * Resolves `/properties/:categorySlug/:subSlug` for subcategory pages such as:
 * - /properties/residential/independent-builder-floors
 * - /properties/residential/residential-plots
 * - /properties/residential/flats
 * - /properties/commercial/sco
 * - /properties/commercial/shops
 * - /properties/commercial/studio-apartments
 */
export function PropertySubcategoryResolver() {
  const { categorySlug, subSlug } = useParams<{ categorySlug: string; subSlug: string }>();
  if (!categorySlug) return <Navigate to="/properties" replace />;

  const normalized = categorySlug.toLowerCase();
  if (normalized === 'agricultural-land') {
    return <AgriculturalLandPage />;
  }

  const matchedCategory = CATEGORY_SLUG_MAP[normalized];
  if (!matchedCategory) {
    return <Navigate to="/properties" replace />;
  }

  return <CategoryPropertyPage category={matchedCategory} subCategorySlug={subSlug} />;
}

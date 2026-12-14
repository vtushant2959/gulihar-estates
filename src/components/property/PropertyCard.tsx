import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Property } from '../../types';
import { formatArea, formatInrPrice } from '../../utils/propertyFilters';
import { ArchitecturalImage } from '../common/ArchitecturalImage';

interface PropertyCardProps {
  property: Property;
  variant?: 'standard' | 'editorial-wide' | 'editorial-tall';
  index?: number;
}

export function PropertyCard({
  property,
  variant = 'standard',
  index,
}: PropertyCardProps) {
  const aspectClass =
    variant === 'editorial-wide'
      ? 'aspect-[16/10]'
      : variant === 'editorial-tall'
        ? 'aspect-[4/5]'
        : 'aspect-[4/3]';

  const specsLine = [
    formatArea(property.areaSqFt),
    property.bedrooms ? `${property.bedrooms} Bed` : null,
    property.bathrooms ? `${property.bathrooms} Bath` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <article className="group flex flex-col border-b border-[#171917]/12 pb-8">
      <Link
        to={`/properties/${property.slug}`}
        className="block overflow-hidden"
        aria-label={`View ${property.title}`}
      >
        <ArchitecturalImage
          src={property.coverImage}
          alt={`${property.title}, ${property.location}`}
          aspectClassName={aspectClass}
          imgClassName="group-hover:scale-[1.04]"
        />
      </Link>

      <div className="mt-5 flex flex-1 flex-col justify-between">
        <div>
          {/* Clean Unboxed Metadata: Zero Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tracking-wide text-[#5A5952]">
            <div className="flex flex-wrap items-center gap-2">
              {typeof index === 'number' && (
                <span className="font-mono text-[#B79A69] tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
              )}
              <span>{property.category}</span>
              <span aria-hidden="true">·</span>
              <span>{property.transactionType}</span>
              <span aria-hidden="true">·</span>
              <span>{property.subType}</span>
            </div>
            <span className="font-mono text-[11px] text-[#7A7870] tabular-nums">
              {property.referenceId}
            </span>
          </div>

          <Link to={`/properties/${property.slug}`} className="mt-2.5 block">
            <h3 className="font-serif text-2xl font-medium leading-snug text-[#171917] transition-colors group-hover:text-[#343A31] lg:text-[1.75rem]">
              {property.title}
            </h3>
          </Link>

          <p className="mt-1.5 text-sm text-[#5A5952]">{property.location}</p>
        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-[#171917]/10 pt-4">
          <div>
            <p className="font-serif text-xl font-medium text-[#171917] tabular-nums">
              {formatInrPrice(property.priceInr, property.priceUnit)}
            </p>
            <p className="mt-0.5 text-xs text-[#5A5952] tabular-nums">{specsLine}</p>
          </div>

          <Link
            to={`/properties/${property.slug}`}
            className="editorial-link inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium tracking-[0.08em] text-[#171917]"
          >
            <span>View Property</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#B79A69]" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

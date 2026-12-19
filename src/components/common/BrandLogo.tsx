import React from 'react';
import { BRAND_ASSETS } from '../../config/brand';

export { BRAND_ASSETS };

export type BrandLogoVariant = 'lockup' | 'emblem' | 'card';
export type BrandLogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type BrandLogoSurface = 'dark' | 'light';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  size?: BrandLogoSize;
  surface?: BrandLogoSurface;
  priority?: boolean;
  alt?: string;
  className?: string;
}

const SIZE_CLASSES: Record<BrandLogoVariant, Record<BrandLogoSize, string>> = {
  lockup: {
    xs: 'h-9 w-auto',
    sm: 'h-10 w-auto',
    md: 'h-11 sm:h-12 w-auto',
    lg: 'h-14 sm:h-16 w-auto',
    xl: 'h-18 sm:h-20 w-auto',
  },
  emblem: {
    xs: 'h-8 w-8',
    sm: 'h-10 w-10',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
    xl: 'h-20 w-20',
  },
  card: {
    xs: 'h-12 w-auto',
    sm: 'h-16 w-auto',
    md: 'h-20 w-auto',
    lg: 'h-28 w-auto',
    xl: 'h-36 w-auto',
  },
};

const INTRINSIC_DIMENSIONS: Record<
  BrandLogoVariant,
  { width: number; height: number; src: string; webpSrc?: string }
> = {
  lockup: {
    width: 653,
    height: 330,
    src: BRAND_ASSETS.lockup,
    webpSrc: BRAND_ASSETS.lockupWebp,
  },
  emblem: {
    width: 192,
    height: 192,
    src: BRAND_ASSETS.emblem,
  },
  card: {
    width: 1200,
    height: 630,
    src: BRAND_ASSETS.ogCard,
  },
};

/**
 * Official Gulihar Estates logo component.
 * Renders the transparent lockup cleanly on dark surfaces and preserves legibility
 * for the white wordmark on light editorial surfaces without distorting or recoloring.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'lockup',
  size = 'md',
  surface = 'dark',
  priority = false,
  alt = 'Gulihar Estates',
  className = '',
}) => {
  const asset = INTRINSIC_DIMENSIONS[variant];
  const needsBacking = surface === 'light' && variant === 'lockup';
  const frameClass = needsBacking
    ? 'bg-[#002042] px-2.5 py-1 shadow-xs'
    : 'bg-transparent';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center select-none ${frameClass} ${className}`}
    >
      <picture>
        {asset.webpSrc && <source srcSet={asset.webpSrc} type="image/webp" />}
        <img
          src={asset.src}
          alt={alt}
          width={asset.width}
          height={asset.height}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          className={`block object-contain ${SIZE_CLASSES[variant][size]}`}
        />
      </picture>
    </span>
  );
};

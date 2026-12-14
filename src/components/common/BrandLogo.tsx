import React from 'react';

export const BRAND_ASSETS = {
  /** Original uploaded high-resolution official brand lockup (1050x600) */
  originalCard: '/assets/aistudio/gulihar_bb1aa85c.png',
  /** Lossless trimmed horizontal lockup preserving exact logo pixels and safe-zone padding (364x188) */
  lockup: '/images/brand/gulihar-logo-lockup.png',
  /** Lossless GE monogram emblem derivative on original navy brand background (192x192) */
  emblem: '/images/brand/favicon-192x192.png',
} as const;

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

const INTRINSIC_DIMENSIONS: Record<BrandLogoVariant, { width: number; height: number; src: string }> = {
  lockup: { width: 364, height: 188, src: BRAND_ASSETS.lockup },
  emblem: { width: 192, height: 192, src: BRAND_ASSETS.emblem },
  card: { width: 1050, height: 600, src: BRAND_ASSETS.originalCard },
};

/**
 * Official Gulihar Estates logo component.
 * Preserves the exact original design, proportions, typography, and colors across
 * light and dark surfaces without distortion, recoloring, or text replacement.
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
  const frameClass =
    surface === 'dark'
      ? 'border border-[#B79A69]/35 bg-[#002042] shadow-sm'
      : 'border border-[#002042]/15 bg-[#002042] shadow-xs';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden select-none ${frameClass} ${className}`}
    >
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
    </span>
  );
};

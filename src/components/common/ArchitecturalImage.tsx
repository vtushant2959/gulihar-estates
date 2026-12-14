import { useEffect, useState } from 'react';
import { EDITORIAL_IMAGE_VARIANTS } from '../../data/media';

interface ArchitecturalImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  aspectClassName?: string;
  sizes?: string;
}

export function ArchitecturalImage({
  src,
  alt,
  className = '',
  imgClassName = '',
  priority = false,
  aspectClassName = '',
  sizes = '(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 1280px',
}: ArchitecturalImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const variant = src ? EDITORIAL_IMAGE_VARIANTS[src] : undefined;

  return (
    <div className={`relative overflow-hidden bg-[#222521] ${aspectClassName} ${className}`}>
      {!failed && src ? (
        variant ? (
          <picture className="block h-full w-full">
            <source type="image/avif" srcSet={variant.avifSrcSet} sizes={sizes} />
            <source type="image/webp" srcSet={variant.webpSrcSet} sizes={sizes} />
            <img
              src={variant.fallbackSrc}
              alt={alt}
              sizes={sizes}
              loading={priority ? 'eager' : 'lazy'}
              decoding={priority ? 'sync' : 'async'}
              fetchPriority={priority ? 'high' : 'auto'}
              referrerPolicy="no-referrer"
              onError={() => setFailed(true)}
              className={`h-full w-full object-cover transition-transform duration-700 ease-out ${imgClassName}`}
            />
          </picture>
        ) : (
          <img
            src={src}
            alt={alt}
            sizes={sizes}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            fetchPriority={priority ? 'high' : 'auto'}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`h-full w-full object-cover transition-transform duration-700 ease-out ${imgClassName}`}
          />
        )
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full w-full flex-col items-center justify-center bg-[#232622] px-6 text-center text-[#F5F2EA]"
        >
          <svg
            viewBox="0 0 120 80"
            className="mb-3 h-12 w-20 text-[#B79A69]/70"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            aria-hidden="true"
          >
            <path d="M10 68 H110" />
            <path d="M22 68 V28 L60 12 L98 28 V68" />
            <path d="M40 68 V42 H80 V68" />
            <path d="M60 12 V68" strokeDasharray="2 3" />
          </svg>
          <span className="font-serif text-sm tracking-wide text-[#F5F2EA]/80">{alt}</span>
        </div>
      )}
    </div>
  );
}

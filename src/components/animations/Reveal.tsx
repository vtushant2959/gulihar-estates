import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArchitecturalImage } from '../common/ArchitecturalImage';

gsap.registerPlugin(ScrollTrigger);

export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 26,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from(el, {
        y,
        opacity: 0,
        duration: 0.85,
        delay,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 90%',
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [delay, y]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function SplitHeading({
  text,
  as = 'h2',
  className = '',
  immediate = false,
}: {
  text: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const words = text.split(' ');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const spans = el.querySelectorAll('.split-word');
      gsap.from(spans, {
        yPercent: 105,
        opacity: 0,
        duration: 0.85,
        stagger: 0.045,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        ...(immediate
          ? { delay: 0.1 }
          : {
              scrollTrigger: {
                trigger: el,
                start: 'top 90%',
                once: true,
              },
            }),
      });
    }, el);

    return () => ctx.revert();
  }, [text, immediate]);

  const Tag = as;
  return (
    <Tag ref={ref} className={className}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom">
          <span className="split-word inline-block">
            {word}
            {idx < words.length - 1 ? '\u00A0' : ''}
          </span>
        </span>
      ))}
    </Tag>
  );
}

export function ParallaxFrame({
  src,
  alt,
  className = '',
  aspectClassName = 'aspect-[4/3]',
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
  priority?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const mm = gsap.matchMedia();
    mm.add(
      {
        isDesktop: '(min-width: 768px)',
        isMobile: '(max-width: 767px)',
      },
      (context) => {
        const inner = el.querySelector('.parallax-target');
        if (!inner) return;
        const travel = context.conditions?.isDesktop ? 6 : 3;
        gsap.fromTo(
          inner,
          { yPercent: -travel, scale: context.conditions?.isDesktop ? 1.12 : 1.06 },
          {
            yPercent: travel,
            scale: 1.03,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      },
      el
    );

    return () => mm.revert();
  }, []);

  return (
    <div ref={wrapRef} className={`overflow-hidden bg-[#222521] ${aspectClassName} ${className}`}>
      <div className="parallax-target h-full w-full will-change-transform">
        <ArchitecturalImage
          src={src}
          alt={alt}
          priority={priority}
          className="h-full w-full"
        />
      </div>
    </div>
  );
}

/**
 * Subtle editorial reading/scroll progress hairline pinned at top of viewport.
 * GPU-composited scaleX transform; automatically disabled when prefers-reduced-motion is set.
 */
export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.15,
          },
        }
      );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-[60] h-[2px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left scale-x-0 bg-[#B79A69]/85 will-change-transform"
      />
    </div>
  );
}


import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import type {
  AiAnimationIntensity,
  AiContextKey,
  AiMascotState,
} from '../../types';

interface GuliharMascotProps {
  state?: AiMascotState;
  contextKey?: AiContextKey;
  intensity?: AiAnimationIntensity;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function GuliharMascot({
  state = 'idle',
  contextKey = 'general',
  intensity = 'standard',
  size = 'md',
  className = '',
}: GuliharMascotProps) {
  const rootRef = useRef<SVGSVGElement | null>(null);
  const bodyRef = useRef<SVGGElement | null>(null);
  const eyesRef = useRef<SVGGElement | null>(null);
  const sparkleRef = useRef<SVGGElement | null>(null);
  const contextPropRef = useRef<SVGGElement | null>(null);

  const dims = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';

  useEffect(() => {
    const svgEl = rootRef.current;
    if (!svgEl || intensity === 'minimal') return;

    let idleTl: gsap.core.Timeline | null = null;
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        const amplitude = intensity === 'subtle' ? 1.5 : 3;

        if (bodyRef.current) {
          if (state === 'idle' || state === 'welcome') {
            idleTl = gsap.timeline({ repeat: -1, yoyo: true });
            idleTl.to(bodyRef.current, {
              y: -amplitude,
              duration: 1.8,
              ease: 'sine.inOut',
            });
          } else if (state === 'hover' || state === 'opening') {
            gsap.fromTo(
              bodyRef.current,
              { scale: 0.96, y: 0 },
              { scale: 1.05, y: -2, duration: 0.32, ease: 'back.out(1.7)' }
            );
          } else if (state === 'thinking') {
            idleTl = gsap.timeline({ repeat: -1, yoyo: true });
            idleTl.to(bodyRef.current, {
              rotation: 3.5,
              transformOrigin: '32px 44px',
              duration: 0.55,
              ease: 'sine.inOut',
            });
          } else if (state === 'property_found' || state === 'submitted') {
            gsap.fromTo(
              bodyRef.current,
              { y: 2, scale: 0.94 },
              { y: -4, scale: 1.06, duration: 0.38, yoyo: true, repeat: 1, ease: 'power2.out' }
            );
          } else if (state === 'error') {
            gsap.fromTo(
              bodyRef.current,
              { x: -3 },
              { x: 3, duration: 0.08, repeat: 3, yoyo: true, ease: 'none' }
            );
          }
        }

        if (eyesRef.current && (state === 'idle' || state === 'welcome')) {
          gsap.to(eyesRef.current, {
            scaleY: 0.15,
            transformOrigin: '32px 34px',
            duration: 0.12,
            repeat: -1,
            repeatDelay: 3.8,
            yoyo: true,
            ease: 'power1.inOut',
          });
        }

        if (sparkleRef.current) {
          gsap.to(sparkleRef.current, {
            rotation: state === 'thinking' ? 180 : 25,
            scale: state === 'property_found' || state === 'submitted' ? 1.25 : 1,
            transformOrigin: '49px 14px',
            duration: state === 'thinking' ? 0.9 : 2.2,
            repeat: state === 'thinking' ? -1 : 0,
            yoyo: state !== 'thinking',
            ease: 'sine.inOut',
          });
        }

        if (contextPropRef.current) {
          gsap.fromTo(
            contextPropRef.current,
            { opacity: 0.6, y: 2 },
            { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }
          );
        }
      }, svgEl);

      const handleVisibility = () => {
        if (!idleTl) return;
        if (document.hidden) idleTl.pause();
        else idleTl.resume();
      };
      document.addEventListener('visibilitychange', handleVisibility);

      return () => {
        document.removeEventListener('visibilitychange', handleVisibility);
        ctx.revert();
      };
    });

    return () => {
      mm.revert();
    };
  }, [state, contextKey, intensity]);

  return (
    <svg
      ref={rootRef}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dims} shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      {/* Subtle architectural plinth shadow */}
      <ellipse cx="32" cy="56" rx="16" ry="2.8" fill="#171917" fillOpacity="0.18" />

      <g ref={bodyRef}>
        {/* Architectural Pitched Roof (Gulihar Heritage Crest) */}
        <path
          d="M12 29L32 13L52 29"
          stroke="#B79A69"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Facade Chassis */}
        <rect
          x="17"
          y="26"
          width="30"
          height="24"
          rx="4"
          fill="#171917"
          stroke="#B79A69"
          strokeWidth="2.1"
        />

        {/* Expressive Minimalist Eyes */}
        <g ref={eyesRef}>
          {state === 'submitted' ? (
            <>
              <path
                d="M23.5 34.5L25.5 32.5L27.5 34.5"
                stroke="#F5F2EA"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M36.5 34.5L38.5 32.5L40.5 34.5"
                stroke="#F5F2EA"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          ) : (
            <>
              <circle cx="25.5" cy="34" r="2.2" fill="#F5F2EA" />
              <circle cx="38.5" cy="34" r="2.2" fill="#F5F2EA" />
            </>
          )}
        </g>

        {/* Warm architectural smile / indicator */}
        <path
          d={
            state === 'error'
              ? 'M28 42.5Q32 40.5 36 42.5'
              : 'M27.5 41Q32 44.2 36.5 41'
          }
          stroke="#B79A69"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Context-Aware Micro Architectural Props */}
        <g ref={contextPropRef}>
          {contextKey === 'commercial' && (
            <g>
              <rect x="42" y="39" width="7" height="11" rx="1" fill="#343A31" stroke="#B79A69" strokeWidth="1.4" />
              <line x1="44.2" y1="42" x2="46.8" y2="42" stroke="#F5F2EA" strokeWidth="1" />
              <line x1="44.2" y1="45" x2="46.8" y2="45" stroke="#F5F2EA" strokeWidth="1" />
            </g>
          )}
          {contextKey === 'rental' && (
            <g>
              <circle cx="48" cy="44" r="3" fill="#171917" stroke="#B79A69" strokeWidth="1.5" />
              <line x1="51" y1="44" x2="55.5" y2="44" stroke="#B79A69" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          )}
          {contextKey === 'investment' && (
            <polyline
              points="42,47 45.5,43.5 48.5,45 53,40"
              stroke="#B79A69"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {contextKey === 'industrial' && (
            <path
              d="M42 49V42L45.5 44L49 42V49H42Z"
              fill="#343A31"
              stroke="#B79A69"
              strokeWidth="1.4"
            />
          )}
          {contextKey === 'agricultural' && (
            <g>
              <path d="M47 49V43" stroke="#B79A69" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M47 44C47 41.5 50.5 41 51.5 43.5C50 45 48 45 47 44Z" fill="#B79A69" />
            </g>
          )}
          {(contextKey === 'sell_property' || contextKey === 'property_detail') && (
            <rect x="43" y="40" width="7" height="9" rx="1" fill="#F5F2EA" stroke="#B79A69" strokeWidth="1.4" />
          )}
        </g>

        {/* Subtle 4-Point AI Sparkle Star */}
        <g ref={sparkleRef}>
          <path
            d="M49 9L50.4 12.6L54 14L50.4 15.4L49 19L47.6 15.4L44 14L47.6 12.6L49 9Z"
            fill="#B79A69"
          />
        </g>
      </g>
    </svg>
  );
}

import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { captureSessionAttribution } from '../../utils/attribution';

gsap.registerPlugin(ScrollTrigger);

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  const { pathname, hash } = useLocation();
  const isAdmin = pathname.startsWith('/admin');
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      captureSessionAttribution();
    }
  }, [isAdmin, pathname]);

  useEffect(() => {
    if (hash) {
      const targetId = hash.replace(/^#/, '');
      const scrollToTarget = () => {
        const el = document.getElementById(targetId);
        if (!el) return false;
        const headerOffset = 96;
        const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerOffset);
        if (lenisRef.current) {
          lenisRef.current.scrollTo(top, { immediate: false });
        } else {
          window.scrollTo({ top, behavior: 'smooth' });
        }
        return true;
      };

      let timerId: number | undefined;
      if (!scrollToTarget()) {
        timerId = window.setTimeout(() => {
          scrollToTarget();
        }, 180);
      }

      const refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 260);

      return () => {
        if (timerId) window.clearTimeout(timerId);
        window.clearTimeout(refreshTimer);
      };
    }

    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }

    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [pathname, hash]);

  useEffect(() => {
    if (isAdmin) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tickerCb = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCb);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tickerCb);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isAdmin]);

  return <>{children}</>;
}

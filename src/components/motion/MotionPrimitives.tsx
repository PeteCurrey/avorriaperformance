"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;
function ensureGsap() {
  if (!registered && typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
}

/**
 * Staggered entrance choreography for hero sections and subtle desktop parallax.
 * Elements marked with [data-hero-item] animate cleanly on mount;
 * [data-hero-bg] receives subtle scroll parallax on desktop.
 */
export function HeroEntrance({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ensureGsap();
    const root = ref.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const items = root.querySelectorAll("[data-hero-item]");
      if (items.length > 0) {
        gsap.from(items, {
          y: 18,
          opacity: 0,
          duration: 0.8,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      }

      const bg = root.querySelector("[data-hero-bg]");
      if (bg && window.innerWidth >= 1024) {
        gsap.to(bg, {
          yPercent: 8,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom top",
            scrub: 1.1,
          },
        });
      }
    });

    return () => mm.revert();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/**
 * Scroll-triggered reveal container for editorial sections and staggered cards.
 * Children or descendants marked with [data-reveal] reveal once on scroll.
 */
export function RevealSection({
  children,
  className = "",
  stagger = 0.08,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ensureGsap();
    const root = ref.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const targets = root.querySelectorAll("[data-reveal]");
      if (targets.length === 0) return;

      gsap.from(targets, {
        y: 20,
        opacity: 0,
        duration: 0.75,
        stagger,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: root,
          start: "top 86%",
          once: true,
        },
      });
    });

    return () => mm.revert();
  }, [stagger]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/**
 * Subtle desktop-only scroll parallax wrapper for editorial photography.
 */
export function ParallaxMedia({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ensureGsap();
    const el = ref.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const inner = el.querySelector("[data-parallax-inner]");
      if (!inner) return;
      gsap.fromTo(
        inner,
        { yPercent: -5 },
        {
          yPercent: 5,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.15,
          },
        },
      );
    });

    return () => mm.revert();
  }, []);

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <div data-parallax-inner className="h-[112%] w-full -mt-[6%] relative">
        {children}
      </div>
    </div>
  );
}

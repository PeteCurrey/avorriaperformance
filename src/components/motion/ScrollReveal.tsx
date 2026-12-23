"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const RISE = "#main h2, #main [data-rise], #main ol > li, #main ul.grid > li, #main dl.grid > div";
const PHOTO = "#main .rounded-card.relative.overflow-hidden:has(> img)";

/**
 * Brings headings, list items and photos in as they scroll into view.
 * Only things still below the screen are hidden, so nothing flashes and nothing depends on this running.
 */
export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = [...document.querySelectorAll<HTMLElement>(`${RISE}, ${PHOTO}`)].filter(
      (el) => el.getBoundingClientRect().top > innerHeight && !el.closest("form, [data-still]"),
    );
    const observer = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.style.setProperty("--reveal-delay", `${Math.min(order++, 5) * 70}ms`);
          el.dataset.reveal = "in";
          observer.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const el of targets) {
      el.dataset.reveal = "wait";
      observer.observe(el);
    }
    return () => {
      observer.disconnect();
      for (const el of targets) delete el.dataset.reveal;
    };
  }, [pathname]);

  return null;
}

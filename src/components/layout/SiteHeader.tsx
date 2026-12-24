"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";
import { ExploreMenu } from "@/components/layout/ExploreMenu";
import type { MegaMenuSection } from "@/data/mega-menu";

/** Only these open without a photo. Everywhere else the header is clear until you scroll. */
const PLAIN_TOP = /^\/(visit|events\/[^/]+|passport\/[^/]+)(\/|$)/;

export function SiteHeader({ menu }: { menu: MegaMenuSection[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  /** The menu and its photos load the first time it is opened. */
  const [loaded, setLoaded] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const behind = document.querySelectorAll<HTMLElement>("[data-behind-menu]");
    behind.forEach((el) => (el.inert = true));
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      behind.forEach((el) => (el.inert = false));
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const surface = open
    ? "theme-dark border-line bg-panel"
    : scrolled
      ? "border-line bg-page"
      : PLAIN_TOP.test(pathname)
        ? "border-transparent bg-page"
        : "theme-dark border-transparent bg-transparent";

  return (
    <header className={`sticky top-0 z-50 border-b transition-colors duration-200 ${surface}`}>
      <div className="mx-auto flex h-[68px] max-w-[1360px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
        <Link href="/" onClick={() => setOpen(false)} aria-label="Avorria Performance home" className="shrink-0">
          <AvorriaWordmark className="h-[18px] sm:h-5" />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            ref={toggleRef}
            type="button"
            onClick={() => {
              setLoaded(true);
              setOpen((v) => !v);
            }}
            aria-expanded={open}
            aria-controls={loaded ? "site-menu" : undefined}
            aria-label={open ? "Close menu" : "Explore menu"}
            className="explore-btn btn btn-outline min-h-11 px-3 text-[15px] sm:px-5"
          >
            <span className="hidden min-w-[3.6rem] text-left sm:inline">{open ? "Close" : "Explore"}</span>
            <span className="explore-bars" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
          <Link href="/login" onClick={() => setOpen(false)} className="hidden min-h-11 items-center px-3 text-[15px] hover:text-accent md:inline-flex">Sign in</Link>
          <Link
            href="/book"
            onClick={() => setOpen(false)}
            className="btn btn-primary min-h-11 whitespace-nowrap px-4 text-[15px] sm:px-5"
          >
            Book a visit
          </Link>
        </div>
      </div>

      {loaded && <ExploreMenu key={pathname} open={open} pathname={pathname} sections={menu} onNavigate={() => setOpen(false)} />}
    </header>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";
import { ExploreNavigation } from "@/components/layout/ExploreNavigation";

const NAV_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/performance", label: "Performance" },
  { href: "/mobile-workshop", label: "Mobile Workshop" },
  { href: "/memberships", label: "Avorria Care" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setExploreOpen(false);
  }, [pathname]);

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b transition-all duration-300 ${
          scrolled
            ? "border-[#3A3E40] bg-[#161819]/95 backdrop-blur-md shadow-[0_12px_36px_rgba(0,0,0,0.4)]"
            : "border-[#3A3E40]/60 bg-[#202324]/90 backdrop-blur-sm"
        }`}
      >
        <div
          className={`mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12 transition-all duration-300 ${
            scrolled ? "h-16" : "h-[74px]"
          }`}
        >
          <Link
            href="/"
            className="flex items-center focus:outline-none"
            aria-label="AVORRIA Performance Engineering Home"
          >
            <AvorriaWordmark size="sm" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-8">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group relative inline-flex items-center py-1.5 text-[11.5px] tracking-[0.14em] uppercase transition-colors ${
                    active ? "text-[#F4F4F0] font-medium" : "text-[#A7AAA5] hover:text-[#F4F4F0]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-0 h-[1.5px] w-full bg-[#89917A] origin-left transition-transform duration-300 ease-out ${
                      active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setExploreOpen((v) => !v)}
              aria-expanded={exploreOpen}
              aria-controls="avorria-mega-menu"
              aria-label="Open full-screen navigation menu"
              className="explore-btn inline-flex h-10 items-center gap-2.5 border border-[#3A3E40] bg-[#161819]/80 px-3.5 sm:px-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4F4F0] transition-colors hover:border-[#89917A] hover:bg-[#292C2D]"
            >
              <span>Explore</span>
              <span className="flex w-3.5 flex-col gap-[3.5px]" aria-hidden="true">
                <span className="burger-bar-1 block h-px origin-left bg-[#89917A]" />
                <span className="burger-bar-2 block h-px origin-left bg-[#F4F4F0]" />
                <span className="burger-bar-3 block h-px origin-left bg-[#F4F4F0]" />
              </span>
            </button>

            <Link
              href="/account"
              className={`hidden sm:inline-flex h-10 items-center border border-[#3A3E40] bg-[#161819]/60 px-3.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors hover:border-[#89917A] ${
                pathname.startsWith("/account")
                  ? "text-[#89917A]"
                  : "text-[#A7AAA5] hover:text-[#F4F4F0]"
              }`}
            >
              Account
            </Link>

            <Link
              href="/book"
              className="group inline-flex h-10 items-center justify-center gap-2 bg-[#89917A] px-4 sm:px-5 text-[11px] font-medium tracking-[0.14em] uppercase text-[#161819] transition-colors duration-300 hover:bg-[#F4F4F0]"
            >
              <span>Book Service</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </header>

      <ExploreNavigation open={exploreOpen} onClose={() => setExploreOpen(false)} />
    </>
  );
}

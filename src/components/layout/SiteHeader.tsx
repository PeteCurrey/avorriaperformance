"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";

const NAV_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/performance", label: "Performance" },
  { href: "/mobile-workshop", label: "Workshop" },
  { href: "/memberships", label: "Plans" },
  { href: "/ai-bike-doctor", label: "AI Doctor" },
  { href: "/events", label: "Events" },
  { href: "/business", label: "Business" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-all duration-300 ${
        scrolled
          ? "border-[#3A3E40] bg-[#161819]/95 backdrop-blur-md shadow-[0_12px_36px_rgba(0,0,0,0.4)]"
          : "border-[#3A3E40]/60 bg-[#202324]/90 backdrop-blur-sm"
      }`}
    >
      <div
        className={`mx-auto flex max-w-[1360px] items-center justify-between px-5 sm:px-8 lg:px-12 transition-all duration-300 ${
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

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((item) => {
            const active =
              pathname === item.href ||
              pathname.startsWith(`${item.href}/`) ||
              (item.href === "/memberships" && pathname.startsWith("/service-plans"));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group relative py-1 text-[11.5px] tracking-[0.13em] uppercase transition-colors ${
                  active ? "text-[#F4F4F0] font-medium" : "text-[#A7AAA5] hover:text-[#F4F4F0]"
                }`}
              >
                {item.label}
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

        <div className="hidden lg:flex items-center gap-5">
          <Link
            href="/account"
            className="mono-label text-[#A7AAA5] hover:text-[#F4F4F0] transition-colors"
          >
            Account
          </Link>
          <Link
            href="/book"
            className="group inline-flex items-center justify-center gap-2 bg-[#89917A] px-5 py-2.5 text-[11.5px] font-medium tracking-[0.14em] uppercase text-[#161819] transition-colors duration-300 hover:bg-[#F4F4F0]"
          >
            Book Service
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex items-center justify-center p-2 text-[#F4F4F0] lg:hidden focus:outline-none"
          aria-expanded={open}
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#3A3E40] bg-[#161819] px-5 py-6 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between text-xs tracking-[0.14em] uppercase py-3 border-b border-[#3A3E40]/70 transition-colors ${
                    active ? "text-[#89917A] font-medium" : "text-[#F4F4F0]"
                  }`}
                >
                  <span>{item.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#89917A]" aria-hidden="true" />
                </Link>
              );
            })}
            <Link
              href="/passport"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between text-xs tracking-[0.14em] uppercase text-[#A7AAA5] py-3 border-b border-[#3A3E40]/70"
            >
              <span>Digital Bike Passport</span>
            </Link>
            <Link
              href="/areas"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between text-xs tracking-[0.14em] uppercase text-[#A7AAA5] py-3 border-b border-[#3A3E40]/70"
            >
              <span>Coverage Areas</span>
            </Link>
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="flex items-center justify-between text-xs tracking-[0.14em] uppercase text-[#A7AAA5] py-3 border-b border-[#3A3E40]/70"
            >
              <span>Customer Account</span>
            </Link>
            <Link
              href="/book"
              onClick={() => setOpen(false)}
              className="mt-4 inline-flex items-center justify-center gap-2 bg-[#89917A] px-5 py-3.5 text-[12px] font-medium tracking-[0.14em] uppercase text-[#161819]"
            >
              Book Your Service
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

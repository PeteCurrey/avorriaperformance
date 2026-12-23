"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";

const NAV = [
  { href: "/services", label: "Services" },
  { href: "/memberships", label: "Care plans" },
  { href: "/mobile-workshop", label: "The workshop" },
  { href: "/ai-bike-doctor", label: "Ask the desk" },
  { href: "/business", label: "Business" },
];

const MORE = [
  { href: "/performance", label: "Suspension, set-up and builds" },
  { href: "/passport", label: "Bike Passport" },
  { href: "/areas", label: "Areas we cover" },
  { href: "/events", label: "Events" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "Questions" },
  { href: "/contact", label: "Contact" },
];

/** Pages that open on a dark section. Before scrolling, the header takes that section's colour. */
const DARK_TOP = ["/memberships", "/mobile-workshop", "/ai-bike-doctor", "/business", "/performance"];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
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
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isCurrent = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const atTop = !scrolled && !open;
  const surface = !atTop
    ? "border-line bg-page"
    : pathname === "/"
      ? "theme-dark border-transparent bg-transparent"
      : DARK_TOP.includes(pathname)
        ? "theme-dark border-transparent bg-panel"
        : "border-transparent bg-page";

  return (
    <header className={`sticky top-0 z-50 border-b transition-colors duration-200 ${surface}`}>
      <div className="mx-auto flex h-[68px] max-w-[1360px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Avorria Performance home" className="shrink-0">
          <AvorriaWordmark className="h-[18px] sm:h-5" />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isCurrent(item.href) ? "page" : undefined}
                  className="border-b-2 border-transparent py-2 text-[15px] font-medium hover:border-current aria-[current=page]:border-livery"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/book" className="btn btn-primary min-h-11 whitespace-nowrap px-4 text-[15px] sm:px-5">
            Book a visit
          </Link>
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="inline-flex h-11 w-11 items-center justify-center lg:hidden"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="site-menu"
          aria-label="Menu"
          className="fixed inset-x-0 bottom-0 top-[68px] overflow-y-auto bg-page px-5 py-6 sm:px-8 lg:hidden"
        >
          <ul>
            {NAV.map((item) => (
              <li key={item.href} className="border-b border-line">
                <Link href={item.href} className="font-display block py-4 text-2xl">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-6">
            {MORE.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block py-2.5 text-muted">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

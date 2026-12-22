"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";

const NAV_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/performance", label: "Performance" },
  { href: "/service-plans", label: "Plans" },
  { href: "/ai-bike-doctor", label: "AI Doctor" },
  { href: "/events", label: "Events" },
  { href: "/business", label: "Business" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#3A3E40] bg-[#202324]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-18 max-w-[1360px] items-center justify-between px-5 sm:px-8 lg:px-12">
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
                className={`text-[12px] tracking-[0.12em] uppercase transition-colors ${
                  active
                    ? "text-[#F4F4F0] font-medium border-b border-[#89917A] pb-0.5"
                    : "text-[#A7AAA5] hover:text-[#F4F4F0]"
                }`}
              >
                {item.label}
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
            className="inline-flex items-center justify-center bg-[#89917A] px-5 py-2.5 text-[12px] font-medium tracking-[0.14em] uppercase text-[#161819] transition-colors hover:bg-[#F4F4F0]"
          >
            Book Service
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex items-center justify-center p-2 text-[#F4F4F0] lg:hidden"
          aria-expanded={open}
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#3A3E40] bg-[#292C2D] px-5 py-6 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-4">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="text-sm tracking-[0.1em] uppercase text-[#F4F4F0] py-1.5 border-b border-[#3A3E40]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/passport"
              onClick={() => setOpen(false)}
              className="text-sm tracking-[0.1em] uppercase text-[#A7AAA5] py-1.5 border-b border-[#3A3E40]"
            >
              Digital Bike Passport
            </Link>
            <Link
              href="/about"
              onClick={() => setOpen(false)}
              className="text-sm tracking-[0.1em] uppercase text-[#A7AAA5] py-1.5 border-b border-[#3A3E40]"
            >
              About Avorria
            </Link>
            <Link
              href="/book"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex items-center justify-center bg-[#89917A] px-5 py-3 text-[12px] font-medium tracking-[0.14em] uppercase text-[#161819]"
            >
              Book Your Service
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

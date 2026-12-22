"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, X } from "lucide-react";
import { AVORRIA_MEGA_MENU } from "@/data/mega-menu";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";

interface ExploreNavigationProps {
  open: boolean;
  onClose: () => void;
}

export function ExploreNavigation({ open, onClose }: ExploreNavigationProps) {
  const [activeId, setActiveId] = useState<string>(AVORRIA_MEGA_MENU[0].id);
  const [mobileExpandedId, setMobileExpandedId] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const handleClose = React.useCallback(() => {
    setActiveId(AVORRIA_MEGA_MENU[0].id);
    setMobileExpandedId(null);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => closeBtnRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, handleClose]);

  return (
    <div
      id="avorria-mega-menu"
      role="dialog"
      aria-modal="true"
      aria-label="AVORRIA Full-Screen Navigation"
      aria-hidden={!open}
      className={`fixed inset-0 z-[60] bg-[#161819]/96 backdrop-blur-2xl transition-all duration-300 ${
        open
          ? "visible pointer-events-auto opacity-100"
          : "invisible pointer-events-none opacity-0"
      }`}
      style={{ height: "100dvh" }}
    >
      {/* Subtle Avorria Graphite & Sage Ambient Depth */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 left-1/4 h-[480px] w-[520px] rounded-full bg-[#292C2D]/60 blur-[130px]" />
        <div className="absolute bottom-0 right-10 h-[360px] w-[420px] rounded-full bg-[#89917A]/10 blur-[140px]" />
      </div>

      {/* Top Bar inside Mega Menu */}
      <div className="relative z-10 flex h-[74px] items-center justify-between border-b border-[#3A3E40] bg-[#161819]/90 px-5 sm:px-8 lg:px-12">
        <Link href="/" onClick={handleClose} tabIndex={open ? 0 : -1}>
          <AvorriaWordmark size="sm" />
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/book"
            onClick={handleClose}
            tabIndex={open ? 0 : -1}
            className="hidden border border-[#89917A]/70 bg-[#89917A]/10 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#F4F4F0] transition-colors hover:bg-[#89917A] hover:text-[#161819] sm:inline-flex"
          >
            Book Service
          </Link>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={handleClose}
            tabIndex={open ? 0 : -1}
            aria-label="Close navigation"
            className="group flex items-center gap-2.5 border border-[#3A3E40] bg-[#202324] px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#F4F4F0] transition-colors hover:border-[#89917A] hover:bg-[#292C2D]"
          >
            <span className="hidden sm:inline">Close</span>
            <X className="h-4 w-4 text-[#89917A]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile Accordion (< lg) */}
      <div className="absolute inset-0 overflow-y-auto pt-[74px] lg:hidden">
        <div className="space-y-2 px-5 pb-24 pt-6">
          <div className="divide-y divide-[#3A3E40] border-y border-[#3A3E40]">
            {AVORRIA_MEGA_MENU.map((cat) => {
              const expanded = mobileExpandedId === cat.id;
              return (
                <div key={cat.id} className="py-1">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setMobileExpandedId(expanded ? null : cat.id)}
                    tabIndex={open ? 0 : -1}
                    className="flex w-full items-center justify-between py-3.5 text-left"
                  >
                    <span className="text-lg font-light text-[#F4F4F0]">{cat.label}</span>
                    <ArrowRight
                      className={`h-4 w-4 text-[#89917A] transition-transform duration-200 ${
                        expanded ? "rotate-90" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {expanded && (
                    <div className="space-y-5 pb-5 pl-2">
                      <Link
                        href={cat.href}
                        onClick={handleClose}
                        tabIndex={open ? 0 : -1}
                        className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-[#89917A]"
                      >
                        {cat.ctaLabel}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {cat.columns.map((col) => (
                        <div key={col.heading}>
                          <p className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#A7AAA5]">
                            {col.heading}
                          </p>
                          <ul className="space-y-2">
                            {col.links.map((link) => (
                              <li key={`${link.href}-${link.label}`}>
                                <Link
                                  href={link.href}
                                  onClick={handleClose}
                                  tabIndex={open ? 0 : -1}
                                  className="block border border-[#3A3E40]/70 bg-[#202324] px-3 py-2.5 text-sm font-light text-[#F4F4F0] hover:border-[#89917A]"
                                >
                                  <span className="flex items-center justify-between">
                                    <span>{link.label}</span>
                                    <ArrowUpRight className="h-3.5 w-3.5 text-[#89917A]" aria-hidden="true" />
                                  </span>
                                  {link.detail && (
                                    <span className="mt-0.5 block text-xs text-[#A7AAA5]">
                                      {link.detail}
                                    </span>
                                  )}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop Full-Screen Layout (>= lg) */}
      <div className="hidden h-[calc(100dvh-74px)] lg:flex">
        {/* Left Category Rail */}
        <aside className="flex w-[300px] shrink-0 flex-col justify-between border-r border-[#3A3E40] bg-[#202324]/70 px-6 py-10 xl:w-[340px] xl:px-8">
          <nav aria-label="Avorria navigation categories" className="space-y-1.5">
            {AVORRIA_MEGA_MENU.map((cat) => {
              const isActive = cat.id === activeId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onMouseEnter={() => setActiveId(cat.id)}
                  onFocus={() => setActiveId(cat.id)}
                  onClick={() => setActiveId(cat.id)}
                  tabIndex={open ? 0 : -1}
                  className={`group flex w-full items-center justify-between px-4 py-3.5 text-left transition-all duration-200 ${
                    isActive
                      ? "border-l-2 border-[#89917A] bg-[#292C2D] text-[#F4F4F0]"
                      : "border-l-2 border-transparent text-[#A7AAA5] hover:bg-[#292C2D]/50 hover:text-[#F4F4F0]"
                  }`}
                >
                  <span className="text-lg font-light tracking-tight">{cat.label}</span>
                  <ArrowRight
                    className={`h-4 w-4 transition-all duration-200 ${
                      isActive
                        ? "translate-x-0 text-[#89917A] opacity-100"
                        : "-translate-x-1 text-[#A7AAA5] opacity-0 group-hover:translate-x-0 group-hover:opacity-60"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </nav>

          <div className="border-t border-[#3A3E40] pt-6">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#89917A]">
              AVORRIA Performance Engineering
            </p>
            <p className="mt-1.5 text-xs font-light text-[#A7AAA5]">
              Precision in every ride. South Yorkshire &amp; East Midlands.
            </p>
          </div>
        </aside>

        {/* Right Panel: Multi-Column Links + Feature Image Plate */}
        <div className="relative flex-1 overflow-hidden">
          {AVORRIA_MEGA_MENU.map((cat) => {
            const isActive = cat.id === activeId;
            return (
              <div
                key={cat.id}
                role="region"
                aria-label={cat.label}
                className={`absolute inset-0 flex overflow-y-auto transition-all duration-300 ${
                  isActive
                    ? "pointer-events-auto translate-x-0 opacity-100"
                    : "pointer-events-none translate-x-3 opacity-0"
                }`}
              >
                <div className="flex-1 px-10 py-10 xl:px-14">
                  <div className="mb-8">
                    <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#89917A]">
                      {cat.label}
                    </span>
                    <div className="mt-2">
                      <Link
                        href={cat.href}
                        onClick={handleClose}
                        tabIndex={isActive && open ? 0 : -1}
                        className="group inline-flex items-center gap-2.5 text-2xl font-extralight text-[#F4F4F0] transition-colors hover:text-[#89917A] xl:text-3xl"
                      >
                        <span>{cat.ctaLabel}</span>
                        <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  <div
                    className={`grid gap-8 ${
                      cat.columns.length >= 2 ? "grid-cols-2" : "grid-cols-1 max-w-md"
                    }`}
                  >
                    {cat.columns.map((col) => (
                      <div key={col.heading}>
                        <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#A7AAA5]">
                          {col.heading}
                        </p>
                        <ul className="space-y-1.5">
                          {col.links.map((link) => (
                            <li key={`${link.href}-${link.label}`}>
                              <Link
                                href={link.href}
                                onClick={handleClose}
                                tabIndex={isActive && open ? 0 : -1}
                                className="group/item -mx-3 block border border-transparent px-3 py-2.5 transition-colors hover:border-[#3A3E40] hover:bg-[#202324]"
                              >
                                <span className="flex items-center justify-between gap-2 text-sm font-light text-[#F4F4F0] group-hover/item:text-[#89917A]">
                                  <span>{link.label}</span>
                                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover/item:opacity-100" aria-hidden="true" />
                                </span>
                                {link.detail && (
                                  <span className="mt-0.5 block text-xs font-light leading-snug text-[#A7AAA5]">
                                    {link.detail}
                                  </span>
                                )}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right-hand Feature Image Plate */}
                <div className="relative hidden w-[320px] shrink-0 border-l border-[#3A3E40] xl:block 2xl:w-[370px]">
                  <img
                    src={cat.feature.image}
                    alt={cat.feature.imageAlt}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#161819] via-[#161819]/80 to-[#161819]/25" />
                  <div className="absolute inset-x-0 bottom-0 p-8">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#89917A]">
                      {cat.feature.eyebrow}
                    </span>
                    <p className="mt-2 text-lg font-light text-[#F4F4F0]">{cat.feature.title}</p>
                    <p className="mt-2.5 text-xs font-light leading-relaxed text-[#A7AAA5]">
                      {cat.feature.body}
                    </p>
                    <Link
                      href={cat.feature.href}
                      onClick={handleClose}
                      tabIndex={isActive && open ? 0 : -1}
                      className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.14em] text-[#89917A] hover:underline"
                    >
                      {cat.feature.cta}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

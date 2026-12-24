"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import type { MegaMenuSection } from "@/data/mega-menu";

interface ExploreMenuProps {
  open: boolean;
  pathname: string;
  sections: MegaMenuSection[];
  onNavigate: () => void;
}

function SectionLinks({ section, pathname, onNavigate }: { section: MegaMenuSection } & Pick<ExploreMenuProps, "pathname" | "onNavigate">) {
  return (
    <>
      <Link
        href={section.lead.href}
        onClick={onNavigate}
        aria-current={pathname === section.lead.href ? "page" : undefined}
        className="group inline-flex items-center gap-3 py-1 text-lg text-accent hover:text-ink lg:text-xl"
      >
        {section.lead.label}
        <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
      </Link>
      <ul className="mt-3 grid gap-x-10 border-t border-line lg:mt-6 lg:grid-cols-2">
        {section.links.map((link) => (
          <li key={link.href} className="border-b border-line">
            <Link
              href={link.href}
              onClick={onNavigate}
              aria-current={pathname === link.href ? "page" : undefined}
              className="group grid grid-cols-[1fr_auto] items-baseline gap-x-4 py-3 aria-[current=page]:text-accent"
            >
              <span className="underline-offset-4 group-hover:underline">{link.label}</span>
              {link.price && <span className="text-[15px]">{link.price}</span>}
              <span className="col-span-2 text-[15px] text-muted">{link.detail}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Full-screen menu under the header bar. Tabs and a photo on wide screens, an accordion on small ones. */
export function ExploreMenu({ open, pathname, sections, onNavigate }: ExploreMenuProps) {
  const here = sections.find((s) => s.lead.href === pathname || s.links.some((l) => l.href === pathname)) ?? sections[0];
  const [activeId, setActiveId] = useState(here.id);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const active = sections.find((s) => s.id === activeId)!;

  function onTabKey(e: KeyboardEvent, index: number) {
    const last = sections.length - 1;
    const next = { ArrowDown: index === last ? 0 : index + 1, ArrowUp: index === 0 ? last : index - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActiveId(sections[next].id);
    tabs.current[next]?.focus();
  }

  return (
    <div
      id="site-menu"
      className={`theme-dark fixed inset-x-0 bottom-0 top-[68px] overflow-y-auto overscroll-contain bg-panel transition-[opacity,visibility] duration-300 motion-reduce:transition-none starting:opacity-0 ${
        open ? "visible opacity-100" : "invisible opacity-0"
      }`}
    >
      {/* Small screens */}
      <nav aria-label="Menu" className="px-5 pb-16 pt-4 sm:px-8 lg:hidden">
        {sections.map((section) => {
          const expanded = expandedId === section.id;
          return (
            <div key={section.id} className="border-b border-line">
              <h2>
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={`menu-${section.id}`}
                  onClick={() => setExpandedId(expanded ? null : section.id)}
                  className="font-display flex w-full items-center justify-between gap-4 py-5 text-left text-2xl"
                >
                  {section.label}
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-accent transition-transform duration-200 motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
              </h2>
              <div id={`menu-${section.id}`} hidden={!expanded} className="pb-6">
                <SectionLinks section={section} pathname={pathname} onNavigate={onNavigate} />
              </div>
            </div>
          );
        })}
        <Link href="/login" onClick={onNavigate} className="mt-6 inline-flex min-h-11 items-center text-lg underline underline-offset-4">Sign in to your account</Link>
      </nav>

      {/* Wide screens */}
      <nav aria-label="Menu" className="mx-auto hidden min-h-full max-w-[1360px] grid-cols-[minmax(0,5fr)_minmax(0,8fr)] gap-12 px-12 lg:grid xl:grid-cols-[minmax(0,4fr)_minmax(0,6fr)_minmax(0,3fr)]">
        <div role="tablist" aria-orientation="vertical" aria-label="Sections" className="self-start py-12">
          {sections.map((section, i) => {
            const selected = section.id === activeId;
            return (
              <button
                key={section.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${section.id}`}
                aria-selected={selected}
                aria-controls="menu-panel"
                tabIndex={selected ? 0 : -1}
                onMouseEnter={() => setActiveId(section.id)}
                onClick={() => setActiveId(section.id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`font-display flex w-full items-center py-3 text-left text-4xl transition-colors duration-200 ${
                  selected ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`livery-stripe h-7 shrink-0 transition-[width,margin] duration-300 motion-reduce:transition-none ${selected ? "mr-4 w-7" : "mr-0 w-0"}`}
                />
                {section.label}
              </button>
            );
          })}
        </div>

        <div
          key={active.id}
          role="tabpanel"
          id="menu-panel"
          aria-labelledby={`tab-${active.id}`}
          className="menu-panel py-12"
        >
          <SectionLinks section={active} pathname={pathname} onNavigate={onNavigate} />
        </div>

        <figure className="rounded-card relative my-12 hidden min-h-[420px] overflow-hidden xl:block">
          {sections.map((section) => (
            <Image
              key={section.id}
              src={section.image.src}
              alt={section.image.alt}
              style={{ objectPosition: section.image.focus }}
              fill
              sizes="1200px"
              className={`object-cover transition-opacity duration-500 motion-reduce:transition-none ${section.id === activeId ? "opacity-100" : "opacity-0"}`}
            />
          ))}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-panel to-transparent px-6 pb-6 pt-28">
            <figcaption className="text-lg">{active.image.caption}</figcaption>
          </div>
        </figure>
      </nav>
    </div>
  );
}

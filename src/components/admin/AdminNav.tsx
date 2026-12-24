"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function AdminNav({ label, links }: { label: string; links: Array<{ href: string; label: string; count?: number }> }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    // On a phone the tabs scroll sideways, so bring the current one into view.
    const tab = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (nav.current && tab) nav.current.scrollLeft = tab.offsetLeft - (nav.current.clientWidth - tab.offsetWidth) / 2;
  }, [pathname]);
  return (
    <nav ref={nav} aria-label={label} className="relative -mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0">
      <ul className="flex gap-1 lg:flex-col">
        {links.map((l) => {
          const here = l.href === links[0].href ? pathname === l.href : (pathname === l.href || pathname.startsWith(`${l.href}/`));
          return (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={here ? "page" : undefined}
                className={`flex min-h-11 items-center justify-between gap-3 border-b-2 px-3 transition-colors lg:border-b-0 lg:border-l-2 ${here ? "border-livery bg-raised text-ink" : "border-transparent text-muted hover:text-ink"}`}
              >
                {l.label}
                {l.count ? <span className="rounded-full bg-accent-fill px-2 text-sm text-on-fill">{l.count}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface NavLink { href: string; label: string; count?: number; group?: string }

export function AdminNav({ label, links }: { label: string; links: NavLink[] }) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  // Too many to swipe through, so on a phone they fold into a menu.
  const grouped = links.some((l) => l.group);
  const isHere = (l: NavLink) => (l.href === links[0].href ? pathname === l.href : pathname === l.href || pathname.startsWith(`${l.href}/`));
  useEffect(() => {
    setOpen(false);
    // The short menus scroll sideways on a phone, so bring the current one into view.
    const tab = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (nav.current && tab) nav.current.scrollLeft = tab.offsetLeft - (nav.current.clientWidth - tab.offsetWidth) / 2;
  }, [pathname]);

  const item = (l: NavLink) => {
    const here = isHere(l);
    return (
      <li key={l.href} className="shrink-0">
        <Link
          href={l.href}
          aria-current={here ? "page" : undefined}
          className={`flex items-center justify-between gap-3 px-3 transition-colors lg:border-b-0 lg:border-l-2 ${grouped ? "min-h-11 border-l-2 lg:min-h-10" : "min-h-11 border-b-2"} ${here ? "border-livery bg-raised text-ink" : "border-transparent text-muted hover:text-ink"}`}
        >
          {l.label}
          {l.count ? <span className="rounded-full bg-accent-fill px-2 text-sm text-on-fill">{l.count}</span> : null}
        </Link>
      </li>
    );
  };

  if (grouped) {
    const groups = [...new Set(links.map((l) => l.group ?? ""))];
    const waiting = links.reduce((n, l) => n + (l.count ?? 0), 0);
    return (
      <nav ref={nav} aria-label={label}>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="admin-menu" className="rounded-card flex min-h-12 w-full items-center gap-3 border border-line bg-raised px-4 lg:hidden">
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          <span>{links.find(isHere)?.label ?? "Menu"}</span>
          {!open && waiting > 0 && <span className="ml-auto rounded-full bg-accent-fill px-2 text-sm text-on-fill"><span className="sr-only">Waiting: </span>{waiting}</span>}
        </button>
        <div id="admin-menu" className={`${open ? "grid" : "hidden"} mt-4 gap-x-4 gap-y-5 sm:grid-cols-2 lg:mt-0 lg:block lg:space-y-5`}>
          {groups.map((g) => (
            <div key={g}>
              {g && <h2 className="px-3 pb-1 text-sm text-muted">{g}</h2>}
              <ul>{links.filter((l) => (l.group ?? "") === g).map(item)}</ul>
            </div>
          ))}
        </div>
      </nav>
    );
  }
  return (
    <nav ref={nav} aria-label={label} className="relative -mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0">
      <ul className="flex gap-1 lg:flex-col">{links.map(item)}</ul>
    </nav>
  );
}

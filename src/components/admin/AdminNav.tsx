"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({ links }: { links: Array<{ href: string; label: string; count?: number }> }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="-mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0">
      <ul className="flex gap-1 lg:flex-col">
        {links.map((l) => {
          const here = l.href === "/admin" ? pathname === l.href : pathname.startsWith(l.href);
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

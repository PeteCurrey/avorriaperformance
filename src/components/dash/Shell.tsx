import Link from "next/link";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";

export type NavLink = { href: string; label: string; count?: number; group?: string };

/** The frame around the client, engineer and admin dashboards. The first link is the area's home. */
export function Shell({ name, person, detail, links, also, signOut, children }: {
  name: string;
  person: string;
  detail: string;
  links: NavLink[];
  /** A way across to somewhere else, such as the website. */
  also: Array<{ href: string; label: string }>;
  signOut: () => Promise<void>;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[232px_1fr] print:block">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:bg-invert focus:px-4 focus:py-2 focus:text-page">Skip to content</a>
      <aside className="theme-dark print:hidden bg-panel px-5 py-5 lg:min-h-screen">
        <div className="lg:sticky lg:top-6">
          <div className="mb-5 flex items-center justify-between gap-4 lg:mb-8 lg:block">
            <Link href={links[0].href} aria-label={`${name} home`}><AvorriaWordmark className="h-[18px]" /></Link>
            <div className="flex gap-4 text-sm text-muted lg:mt-3 lg:flex-col lg:gap-1">{also.map((l) => <Link key={l.href} href={l.href} className="hover:text-ink">{l.label}</Link>)}</div>
          </div>
          <AdminNav label={name} links={links} />
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 text-sm lg:mt-8 lg:block">
            <p className="min-w-0 break-words">{person}<span className="block text-muted">{detail}</span></p>
            <form action={signOut}><button type="submit" className="min-h-11 whitespace-nowrap text-muted underline underline-offset-4 hover:text-ink">Sign out</button></form>
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 px-5 py-8 sm:px-8 lg:px-10 lg:py-10 print:p-0">{children}</main>
    </div>
  );
}

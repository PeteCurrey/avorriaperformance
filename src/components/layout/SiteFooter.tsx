import Link from "next/link";
import type { SiteSettings } from "@/lib/control/settings";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";

const GROUPS = [
  {
    heading: "Look after a bike",
    links: [
      { href: "/services", label: "Services and prices" },
      { href: "/performance/suspension", label: "Suspension" },
      { href: "/performance/e-bike", label: "E-bikes" },
      { href: "/performance/custom-builds", label: "Builds" },
      { href: "/performance/bike-setup", label: "Bike set-up" },
    ],
  },
  {
    heading: "Ownership",
    links: [
      { href: "/memberships", label: "Care plans" },
      { href: "/passport", label: "Bike Passport" },
      { href: "/ai-bike-doctor", label: "Ask the desk" },
      { href: "/gift-cards", label: "Gift cards" },
      { href: "/faq", label: "Questions" },
    ],
  },
  {
    heading: "Business",
    links: [
      { href: "/workplace", label: "Workplace days" },
      { href: "/fleet-maintenance", label: "Fleets" },
      { href: "/business", label: "Clubs and retailers" },
      { href: "/events", label: "Events" },
    ],
  },
  {
    heading: "Avorria",
    links: [
      { href: "/mobile-workshop", label: "The workshop" },
      { href: "/van-shop", label: "The van shop" },
      { href: "/areas", label: "Areas we cover" },
      { href: "/street-days", label: "Street Days" },
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
    ],
  },
];

export function SiteFooter({ business }: { business: SiteSettings["business"] }) {
  const registered = [business.legalName, business.companyNumber && `Company number ${business.companyNumber}`, business.address].filter(Boolean).join(". ");
  return (
    <footer data-behind-menu className="theme-dark bg-panel">
      <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12">
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div>
            <AvorriaWordmark variant="full" className="h-12" />
            <p className="mt-6 max-w-xs text-muted">
              Mobile bike workshop for South Yorkshire and the East Midlands. Precision in every ride.
            </p>
            {(business.phone || business.email) && (
              <p className="mt-5 flex flex-col items-start gap-1">
                {business.phone && <a href={`tel:${business.phone.replace(/[^+\d]/g, "")}`} className="hover:text-accent">{business.phone}</a>}
                {business.email && <a href={`mailto:${business.email}`} className="hover:text-accent">{business.email}</a>}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {GROUPS.map((group) => (
              <div key={group.heading}>
                <h2 className="text-xl">{group.heading}</h2>
                <ul className="mt-3 text-[15px] text-muted">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="inline-block py-1.5 hover:text-ink">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 flex flex-wrap justify-between gap-4 border-t border-line pt-6 text-sm text-muted">
          <p className="max-w-2xl">© {new Date().getFullYear()} Avorria Performance{registered && `. ${registered}`}</p>
          <div className="flex gap-6">
            <Link href="/login" className="hover:text-ink">Sign in</Link>
            <Link href="/terms" className="hover:text-ink">Booking terms</Link>
            <Link href="/privacy" className="hover:text-ink">Privacy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

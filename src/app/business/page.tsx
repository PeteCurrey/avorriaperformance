import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CommercialEnquiryForm } from "@/components/forms/CommercialEnquiryForm";

export const metadata: Metadata = {
  title: "For business",
  description: "Bike service days at work, fleet maintenance, bike shop overflow and event support across South Yorkshire and the East Midlands.",
  alternates: { canonical: "/business" },
};

const WORK = [
  { title: "Workplace days", body: "We spend a day in your car park and staff book a slot.", href: "/workplace" },
  { title: "Fleets", body: "Regular visits for hire, pool, delivery and cargo bikes.", href: "/fleet-maintenance" },
  { title: "Bike shops", body: "Boxed bikes built and checked when your workshop is full." },
  { title: "Clubs and events", body: "Pre-ride checks and trackside repairs." },
];

export default function BusinessPage() {
  return (
    <>
      <section className="theme-dark bg-panel">
        <div className="mx-auto grid max-w-[1360px] gap-10 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-12 lg:py-20">
          <div>
            <h1 className="font-display text-4xl sm:text-6xl">Twenty bikes, one parking space</h1>
            <p className="mt-5 max-w-lg text-lg text-muted">
              We bring the workshop to your site and work through the list. Every bike gets its own
              record, and you get one summary.
            </p>
            <Link href="#enquiry" className="btn btn-primary mt-8">Get a price</Link>
          </div>
          <div className="relative aspect-[3/2] overflow-hidden">
            <Image src="/images/van-race-paddock.jpg" alt="The Avorria van in an event field with its side door open and riders warming up behind" fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <ul className="grid gap-x-12 sm:grid-cols-2">
          {WORK.map((w) => (
            <li key={w.title} className="border-t border-ink pb-8 pt-5">
              <h2 className="font-display text-2xl">{w.title}</h2>
              <p className="mt-2 text-lg text-muted">{w.body}</p>
              {w.href && <Link href={w.href} className="mt-3 inline-block font-semibold underline underline-offset-4">How it works</Link>}
            </li>
          ))}
        </ul>
      </section>
      <section id="enquiry" className="scroll-mt-20 border-t border-line bg-panel">
        <div className="mx-auto grid max-w-[1360px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:px-12 lg:py-20">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">Tell us about the bikes</h2>
            <p className="mt-4 text-lg text-muted">The price depends on how many there are, what state they're in and where they live. A rough guess is fine.</p>
          </div>
          <CommercialEnquiryForm />
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import { SampleSummary } from "@/components/content/SampleSummary";
import { Photo, Points, Steps, WRAP } from "@/components/content/Blocks";
import type { PhotoId } from "@/data/photos";
import Image from "next/image";
import Link from "next/link";
import { CommercialEnquiryForm } from "@/components/forms/CommercialEnquiryForm";

export const metadata: Metadata = {
  title: "For business",
  description: "Bike service days at work, fleet maintenance, bike shop overflow and event support across South Yorkshire and the East Midlands.",
  alternates: { canonical: "/business" },
};

const WORK: Array<{ title: string; body: string; photo: PhotoId; href?: string }> = [
  { title: "Workplace days", photo: "vanDriveway", body: "We spend a day in your car park and staff book a slot. Useful for travel plans and Cycle to Work schemes, because bikes only get ridden if they work.", href: "/workplace" },
  { title: "Fleets", photo: "ebike", body: "Regular visits for hire, pool, delivery and cargo bikes, with a record for every bike.", href: "/fleet-maintenance" },
  { title: "Bike shops", photo: "frame", body: "Boxed bikes built and checked when your workshop is full, at your shop or your store room." },
  { title: "Clubs and events", photo: "riders", body: "Pre-ride checks, quick repairs and set-up help at a start line, a club night or a trail day." },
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
          <div className="rounded-card relative aspect-[3/2] overflow-hidden">
            <Image src="/images/van-race-paddock.jpg" alt="The Avorria van in an event field with its side door open and riders warming up behind" fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <h2 className="font-display mb-8 text-3xl sm:text-4xl">Who we work with</h2>
        <ul className="grid gap-x-10 gap-y-12 sm:grid-cols-2">
          {WORK.map((w) => (
            <li key={w.title}>
              <Photo id={w.photo} className="aspect-[16/9]" />
              <h3 className="font-display mt-5 text-2xl">{w.title}</h3>
              <p className="mt-2 max-w-lg text-lg text-muted">{w.body}</p>
              {w.href && <Link href={w.href} className="mt-3 inline-block font-semibold underline underline-offset-4">How it works</Link>}
            </li>
          ))}
        </ul>
      </section>
      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-20`}>
          <div>
            <h2 className="font-display mb-6 text-3xl sm:text-4xl">From first message to finished bikes</h2>
            <Steps
              items={[
                { title: "Tell us what you have", body: "How many bikes, what kind and where. A guess is fine." },
                { title: "We send a price", body: "It says what's included, what parts are likely, and how long we'd be on site." },
                { title: "We come and do it", body: "Parts are priced and approved by you before we fit them, so there are no surprises on the invoice." },
                { title: "You get one summary", body: "Every bike listed, with its condition, what was done and what's due next." },
              ]}
            />
          </div>
          <SampleSummary />
        </div>
      </section>
      <section>
        <div className={`${WRAP} py-16 lg:py-20`}>
          <h2 className="font-display mb-8 text-3xl sm:text-4xl">What we need from you</h2>
          <Points
            items={[
              { title: "A parking space", body: "Level if possible, with room to open the side door. We don't need power or water." },
              { title: "One contact", body: "Someone who knows which bikes are which and can approve parts." },
              { title: "A place to queue bikes", body: "A rack, a wall or a corner of the car park. It keeps the day moving." },
            ]}
          />
        </div>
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

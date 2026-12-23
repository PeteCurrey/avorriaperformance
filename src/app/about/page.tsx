import type { Metadata } from "next";
import { Photo, PhotoBand, Steps, WRAP } from "@/components/content/Blocks";
import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/layout/PageHead";

export const metadata: Metadata = {
  title: "About",
  description: "Avorria Performance is a mobile bike workshop starting in South Yorkshire and the East Midlands.",
  alternates: { canonical: "/about" },
};

const PROMISES = [
  { title: "You know the price first", body: "Labour prices are on the site. Parts are priced before they're fitted, and you can say no." },
  { title: "We measure", body: "Chains, pads and rotors get a reading, so you can see how much life is left and decide for yourself." },
  { title: "It's written down", body: "Each visit goes in the bike's Passport: what we measured, what we fitted and what's due next." },
];

export default function AboutPage() {
  return (
    <>
      <PageHead
        title="A good bike shop shouldn't need you to come to it"
        intro="Getting a bike serviced usually means two trips and a few days without it. We put the workshop in a van so you lose neither."
      />
      <div className="relative mx-auto aspect-[4/3] max-w-[1600px] sm:aspect-[5/2]">
        <Image src="/images/workshop-interior.jpg" alt="Inside the van: steel worktop, tool wall and a bike in the stand" fill priority sizes="100vw" className="object-cover" />
      </div>
      <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid gap-10 md:grid-cols-3">
          {PROMISES.map((p) => (
            <div key={p.title} className="border-t border-ink pt-5">
              <h2 className="font-display text-2xl">{p.title}</h2>
              <p className="mt-3 text-lg text-muted">{p.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-14 max-w-2xl text-lg">
          We're starting in South Yorkshire and the East Midlands. The plan is to cover the rest of
          the country, one area at a time, once each one works properly.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/book" className="btn btn-primary">Book a visit</Link>
          <Link href="/areas" className="btn btn-outline">See where we go</Link>
        </div>
      </div>
      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-2 lg:items-center lg:gap-20 lg:py-20`}>
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">Why a van?</h2>
            <p className="mt-4 text-lg text-muted">
              Most bikes that need work don't get it. Not because people don't care, but because the shop is across town,
              shut when they finish work, and booked up for a fortnight.
            </p>
            <p className="mt-4 text-lg text-muted">
              So the bike gets ridden on a worn chain, and a small job turns into a big one. Bringing the workshop to the bike
              takes away the reason to put it off.
            </p>
          </div>
          <Photo id="vanDriveway" className="aspect-[3/2]" />
        </div>
      </section>
      <section>
        <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-20`}>
          <Photo id="wheel" className="aspect-[4/3] self-start" />
          <div>
            <h2 className="font-display mb-6 text-3xl sm:text-4xl">How we make decisions</h2>
            <Steps
              items={[
                { title: "Smallest job first", body: "If a clean and an adjustment will do it, we don't sell you a new part." },
                { title: "Show, then ask", body: "You see the reading or the damage before we quote for it." },
                { title: "Say when it's not for us", body: "Batteries, frame repairs and damper rebuilds need a specialist. We'd rather say so than have a go." },
                { title: "Come back if it's wrong", body: "Our work is guaranteed for 30 days. Tell us and we'll put it right." },
              ]}
            />
          </div>
        </div>
      </section>
      <PhotoBand id="roadRider" title="We're new, and starting small on purpose">
        <p>Eight towns and cities first. If you're one of our early customers, tell us what we got right and what we didn't.</p>
        <Link href="/contact" className="btn btn-primary mt-6">Talk to us</Link>
      </PhotoBand>
    </>
  );
}

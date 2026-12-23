import type { Metadata } from "next";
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
    </>
  );
}

import type { Metadata } from "next";
import { PhotoBand, Points, WRAP } from "@/components/content/Blocks";
import Image from "next/image";
import Link from "next/link";
import { PostcodeCheck } from "@/components/booking/PostcodeCheck";

export const metadata: Metadata = {
  title: "The mobile workshop",
  description:
    "Inside the Avorria Performance van: a full bike workshop with stand, bench, tool wall, brake bleed kits and wheel truing, brought to your home or work.",
  alternates: { canonical: "/mobile-workshop" },
};

const STATIONS = [
  {
    image: "/images/workshop-tools.jpg",
    alt: "Torque wrenches and hex keys on the van's steel worktop, with the side door open",
    title: "Torque tools for every bolt",
    body: "Carbon bars and seatposts are easy to over-tighten. We set each bolt with a torque wrench and check the derailleur hanger with a gauge.",
  },
  {
    image: "/images/service-brakes.jpg",
    alt: "A mechanic bleeding a hydraulic brake lever inside the van",
    title: "Separate brake bleed kits",
    body: "Mineral oil and DOT fluid must never mix, so each has its own kit. That covers Shimano, SRAM, Campagnolo and Magura.",
  },
  {
    image: "/images/service-wheelbuilding.jpg",
    alt: "A wheel in the truing stand on the van's worktop",
    title: "A proper truing stand",
    body: "Wheels come off the bike and into a stand with gauges. There's a compressor on board to seat tubeless tyres.",
  },
  {
    image: "/images/service-ebike.jpg",
    alt: "An electric mountain bike in the stand inside the van",
    title: "Room for an e-bike",
    body: "The high roof and floor-mounted stand take the weight of an e-bike, so nobody is lifting 25 kg over a wheel arch.",
  },
];

const ON_SITE = [
  { title: "Space", body: "A normal parking space, with room to open the side door." },
  { title: "Power and water", body: "Nothing from you. The van carries what it needs." },
  { title: "You", body: "Be there to hand over the bike and approve any parts. In between, get on with your day." },
];

export default function MobileWorkshopPage() {
  return (
    <>
      <section className="theme-dark bg-panel">
        <div className="mx-auto grid max-w-[1360px] gap-10 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-12 lg:py-20">
          <div>
            <h1 className="font-display text-4xl sm:text-6xl lg:text-5xl xl:text-6xl">Everything a good workshop has, plus an engine</h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Our vans are Mercedes Sprinters fitted out as bike workshops. Your bike is worked on
              in good light, with the right tool within reach.
            </p>
          </div>
          <div className="rounded-card relative aspect-[16/9] overflow-hidden">
            <Image
              src="/images/van-interior.jpg"
              alt="Inside the van from the rear doors: a bike in the stand, steel worktop, tool wall and drawers"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <h2 className="font-display text-3xl sm:text-4xl">What's on board</h2>
          <div className="mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2">
            {STATIONS.map((s) => (
              <div key={s.title}>
                <div className="rounded-card relative aspect-[4/3] overflow-hidden">
                  <Image src={s.image} alt={s.alt} fill sizes="(max-width: 640px) 100vw, 50vw" className="object-cover" />
                </div>
                <h3 className="font-display mt-5 text-xl">{s.title}</h3>
                <p className="mt-2 max-w-lg text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PhotoBand id="vanSunrise" title="It arrives ready to work">
        <p>Open the side door and the stand, lights and tools are already set up. Nothing has to be carried into your house or garage.</p>
      </PhotoBand>

      <section>
        <div className={`${WRAP} py-16 lg:py-20`}>
          <h2 className="font-display mb-8 text-3xl sm:text-4xl">Good reasons to work in a van</h2>
          <Points
            items={[
              { title: "You don't lose the bike", body: "No dropping off, no waiting days and no second trip to collect it." },
              { title: "You can see the work", body: "Come and look. We'll show you the worn part next to a new one." },
              { title: "One bike at a time", body: "Your bike is the only one in the stand, so parts and notes don't get mixed up." },
              { title: "Weather doesn't matter", body: "Rain, wind and dark evenings stay outside." },
              { title: "It suits big bikes", body: "Cargo bikes and e-bikes are awkward to transport. We come to where they already are." },
              { title: "It suits several bikes", body: "A family's or a club's bikes can be done in one stop, with one call-out at most." },
            ]}
          />
          <p className="mt-10 max-w-2xl border-l-4 border-livery pl-4 text-lg">
            Some jobs don't belong in a van. Frame repairs, paint and damper rebuilds go to a specialist, and we say so before you book.
          </p>
        </div>
      </section>

      <section className="border-t border-line bg-raised">
        <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:px-12 lg:py-20">
          <div>
            <h2 className="font-display text-3xl">What we need from you</h2>
            <dl className="mt-6">
              {ON_SITE.map((n) => (
                <div key={n.title} className="border-t border-line py-4">
                  <dt className="text-lg font-semibold">{n.title}</dt>
                  <dd className="text-muted">{n.body}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-card self-start bg-page p-6 sm:p-8">
            <h2 className="font-display mb-5 text-3xl">Bring it to your street</h2>
            <PostcodeCheck />
            <Link href="/book" className="mt-4 inline-block font-semibold underline underline-offset-4">
              Go straight to booking
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

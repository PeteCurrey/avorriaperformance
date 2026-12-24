import { PageHero } from "@/components/layout/PageHero";
import type { Metadata } from "next";
import { PhotoBand, Points, WRAP } from "@/components/content/Blocks";
import { TagDemo } from "@/components/fleet/TagDemo";
import { SampleSummary } from "@/components/content/SampleSummary";
import { WearGuide } from "@/components/content/WearGuide";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Fleet maintenance",
  description: "On-site servicing for hire, pool, delivery and cargo bikes. Riders scan a tag to report a fault, and you see which bikes are off the road.",
  alternates: { canonical: "/fleet-maintenance" },
};

const TAGS = [
  { title: "See the whole fleet", body: "Which bikes are off the road, which need attention, and which have nothing reported." },
  { title: "Book them in together", body: "Faults join the bike's next visit. You approve the parts in one place and get one invoice." },
  { title: "Keep a safety record", body: "Every report, who closed it and what was done, for each bike. Download it when someone asks." },
];

const STEPS = [
  { title: "We check everything once", body: "Each bike is inspected, tagged and measured, so you know what you have." },
  { title: "You agree a schedule", body: "How often we come depends on how hard the bikes work." },
  { title: "We work on site", body: "Bikes stay with you and go back out the same day where parts allow." },
  { title: "You see the history", body: "Every bike has its own record of readings, parts and cost." },
];

export default function FleetMaintenancePage() {
  return (
    <>
      <PageHero photo="vanFleet" size="half" title="Keep the whole fleet on the road" intro="Delivery, hire and pool bikes wear out fast and get missed. We service them on site, on a schedule, before they fail.">
        <Link href="/business#enquiry" className="btn btn-primary">Get a fleet price</Link>
        <Link href="#tags" className="btn btn-outline">How tags work</Link>
      </PageHero>
      <section id="tags" className="scroll-mt-20">
        <div className={`${WRAP} grid items-center gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-24`}>
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">A rider scans it. You know about it.</h2>
            <p className="mt-4 max-w-lg text-lg text-muted">Faults get missed because nobody knows who to tell. Put a QR tag on each bike and anyone can report one in under a minute, with no app and no login.</p>
            <dl className="mt-8">
              {TAGS.map((t) => <div key={t.title} className="border-t border-line py-4"><dt className="font-display text-xl">{t.title}</dt><dd className="mt-1 text-muted">{t.body}</dd></div>)}
            </dl>
            <p className="mt-6 text-muted">Free with an account. Print the tags yourself on weatherproof labels.</p>
            <Link href="/login?as=client&new=1" className="btn btn-primary mt-5">Open an account</Link>
          </div>
          <TagDemo />
        </div>
      </section>
      <section className="border-t border-line bg-raised">
        <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:px-12 lg:py-20">
          <div className="rounded-card relative aspect-[4/3] self-start overflow-hidden">
            <Image src="/images/service-brakes.jpg" alt="A mechanic bleeding a hydraulic brake lever" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
          <dl>
            {STEPS.map((s) => (
              <div key={s.title} className="border-t border-line py-5">
                <dt className="font-display text-xl">{s.title}</dt>
                <dd className="mt-1 text-lg text-muted">{s.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section>
        <div className={`${WRAP} py-16 lg:py-20`}>
          <h2 className="font-display text-3xl sm:text-4xl">What wears first</h2>
          <p className="mb-8 mt-3 max-w-2xl text-lg text-muted">Shared bikes get braked harder, shifted under load and left out in the rain. These three readings tell you most of what you need to know.</p>
          <WearGuide />
        </div>
      </section>
      <section className="border-t border-line bg-panel">
        <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-20`}>
          <div>
            <h2 className="font-display mb-8 text-3xl sm:text-4xl">Which fleets it suits</h2>
            <Points
              columns={2}
              items={[
                { title: "Delivery and cargo", body: "High miles and heavy loads. Brakes and chains need looking at often." },
                { title: "Hire bikes", body: "Quick turnarounds, mixed riders, and no room for a bike that isn't safe." },
                { title: "Pool bikes", body: "Low miles but long gaps, so tyres, cables and batteries get forgotten." },
                { title: "Schools and charities", body: "Mixed bikes of mixed ages. We tell you which are worth keeping." },
              ]}
            />
          </div>
          <SampleSummary />
        </div>
      </section>
      <PhotoBand id="ebikeCheck" title="Not sure how many are roadworthy?">
        <p>We can start with one visit to check and tag everything. Then you'll know what you have.</p>
        <Link href="/business#enquiry" className="btn btn-primary mt-6">Get a fleet price</Link>
      </PhotoBand>
    </>
  );
}

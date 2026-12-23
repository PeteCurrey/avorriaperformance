import { PageHero } from "@/components/layout/PageHero";
import type { Metadata } from "next";
import { PhotoBand, Points, WRAP } from "@/components/content/Blocks";
import { SampleSummary } from "@/components/content/SampleSummary";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Workplace bike days",
  description: "A day of bike servicing in your car park. Staff book a slot, and every bike gets a check or a service.",
  alternates: { canonical: "/workplace" },
};

const STEPS = [
  { title: "Pick the length", body: "A half day or a full day, one-off or regular." },
  { title: "Staff book a slot", body: "They choose a check or an Essential Service and leave the bike with us." },
  { title: "You choose who pays", body: "Cover all of it, part of it, or let staff pay their own way." },
  { title: "Everyone gets a record", body: "Each rider sees what we found. You get a summary of how many bikes we saw and what they needed." },
];

const DAY = [
  ["08:30", "We park and set up. The first bikes arrive with their riders."],
  ["09:00", "Work starts, in booked order. Riders get a message if a part needs a yes."],
  ["12:30", "A gap for anything urgent, like a puncture before the ride home."],
  ["16:30", "Bikes go back to their owners, with what we found."],
  ["17:30", "We send you the summary and clear the space."],
] as const;

export default function WorkplacePage() {
  return (
    <>
      <PageHero photo="vanOffice" size="half" title="Fix everyone's bike while they work" intro="A bike service day gets staff riding in on bikes that stop properly. You give us a parking space, and we do the rest.">
        <Link href="/business#enquiry" className="btn btn-primary">Plan a day</Link>
      </PageHero>
      <section className="border-t border-line bg-raised">
        <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:px-12 lg:py-20">
          <div className="rounded-card relative aspect-[4/3] self-start overflow-hidden">
            <Image src="/images/service-safety-check.jpg" alt="A mechanic using a torque wrench on a front axle" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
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
        <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-20`}>
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">How a day could run</h2>
            <p className="mt-3 text-lg text-muted">As a guide, one technician can do about eight checks in a full day, or six Essential Services. It depends on what we find.</p>
            <dl className="mt-6">
              {DAY.map(([time, what]) => (
                <div key={time} className="grid grid-cols-[5rem_1fr] border-t border-line py-4">
                  <dt className="font-mono">{time}</dt>
                  <dd className="text-muted">{what}</dd>
                </div>
              ))}
            </dl>
          </div>
          <SampleSummary />
        </div>
      </section>
      <section className="border-t border-line bg-panel">
        <div className={`${WRAP} py-16 lg:py-20`}>
          <h2 className="font-display mb-8 text-3xl sm:text-4xl">Why employers do it</h2>
          <Points
            items={[
              { title: "Bikes get used", body: "A flat tyre or a bad brake is often all that keeps someone in the car." },
              { title: "It's safer", body: "Worn pads and loose bolts are found in your car park, not on the ring road." },
              { title: "It's easy to run", body: "Staff leave the bike and go to work. You don't organise anything beyond a space and an email." },
            ]}
          />
        </div>
      </section>
      <PhotoBand id="vanRideDay" title="Tell us the date and the headcount">
        <p>We'll come back with a price and a plan for the day.</p>
        <Link href="/business#enquiry" className="btn btn-primary mt-6">Plan a day</Link>
      </PhotoBand>
    </>
  );
}

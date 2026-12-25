import { PageHero } from "@/components/layout/PageHero";
import type { Metadata } from "next";
import { Photo, PhotoBand, Points, QuestionList, WRAP } from "@/components/content/Blocks";
import { WearGuide } from "@/components/content/WearGuide";
import Link from "next/link";
import { SampleRecord } from "@/components/passport/SampleRecord";

export const metadata: Metadata = {
  title: "The Bike Passport",
  description: "A free service history for every bike Avorria Performance works on: wear readings, parts fitted and what's due next.",
  alternates: { canonical: "/passport" },
};

const USES = [
  { title: "Spend less on parts", body: "A chain changed on time costs far less than the cassette it would have worn out." },
  { title: "Let it book itself in", body: "When something's due, we offer you a day we're already nearby, at a set price. One tap books it." },
  { title: "Prove its history", body: "When you sell the bike, the buyer can see how it's been looked after." },
];

const RECORDED = [
  { title: "Wear readings", body: "Chain stretch, pad and rotor thickness, tyre condition and wheel straightness." },
  { title: "Work done", body: "The service, the date, and anything adjusted along the way." },
  { title: "Parts fitted", body: "Make and model, so you can match it or claim on a warranty." },
  { title: "Your settings", body: "Saddle height, tyre pressures, sag and rebound, ready to copy to another bike." },
  { title: "What's next", body: "What's due, roughly when, and what can safely wait." },
  { title: "Frame details", body: "Useful for insurance, and for proving the bike is yours." },
];

const QUESTIONS = [
  { q: "What does it cost?", a: "Nothing. It comes with any visit, and you don't need a Care plan." },
  { q: "Who can see it?", a: "You and your technician. It's private unless you choose to share it." },
  { q: "How do the reminders work?", a: "Your technician notes when the bike should be seen again. Nearer the time, we email you a day, a time and a price. You can say yes, pick another day or stop the emails. Nothing is booked unless you say so." },
  { q: "I'm selling the bike. Can the record go with it?", a: "Yes. Ask us, and we'll help you pass it to the new owner." },
  { q: "Can I add work done somewhere else?", a: "Bring the receipts to your visit. We'll note the work, marked as done by someone else, so the record stays honest." },
];

export default function PassportPage() {
  return (
    <>
      <PageHero
        photo="roadRider"
        size="full"
        title="Your bike's service history, kept for you"
        intro="Every bike we work on gets a Passport. It's free, it's private, and it stays with the bike."
        aside={<div className="theme-light rounded-card text-ink"><SampleRecord /></div>}
      >
        <Link href="/book" className="btn btn-primary">Book a visit to start one</Link>
      </PageHero>
      <section className="mx-auto grid max-w-[1360px] gap-10 px-5 py-16 sm:px-8 md:grid-cols-3 lg:px-12 lg:py-20">
        {USES.map((u) => (
          <div key={u.title} className="border-t border-ink pt-5">
            <h2 className="font-display text-2xl">{u.title}</h2>
            <p className="mt-3 text-lg text-muted">{u.body}</p>
          </div>
        ))}
      </section>
      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-[1fr_1.3fr] lg:gap-20 lg:py-20`}>
          <Photo id="chain" className="aspect-[4/3] self-start" />
          <div>
            <h2 className="font-display mb-8 text-3xl sm:text-4xl">What goes in it</h2>
            <Points columns={2} items={RECORDED} />
          </div>
        </div>
      </section>
      <section className="bg-panel">
        <div className={`${WRAP} py-16 lg:py-20`}>
          <h2 className="font-display text-3xl sm:text-4xl">How to read the numbers</h2>
          <p className="mb-8 mt-3 max-w-2xl text-lg text-muted">These are the three readings that save the most money. Dark means it's time.</p>
          <WearGuide />
        </div>
      </section>
      <section>
        <div className={`${WRAP} grid gap-10 py-16 lg:grid-cols-[1fr_1.6fr] lg:gap-20 lg:py-20`}>
          <h2 className="font-display text-3xl sm:text-4xl">Questions</h2>
          <QuestionList items={QUESTIONS} />
        </div>
      </section>
      <PhotoBand id="trailRider" title="It starts with the first visit">
        <p>Any service creates one, even a single repair.</p>
        <Link href="/book" className="btn btn-primary mt-6">Book a visit</Link>
      </PhotoBand>
    </>
  );
}

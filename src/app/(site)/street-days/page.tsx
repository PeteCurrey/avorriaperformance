import type { Metadata } from "next";
import Link from "next/link";
import { Photo, PhotoBand, QuestionList, Steps, WRAP } from "@/components/content/Blocks";
import { PageHero } from "@/components/layout/PageHero";
import { CALL_OUT_FREE_FROM_PENCE, CALL_OUT_PENCE, formatGBP } from "@/data/services";

export const metadata: Metadata = {
  title: "Street Days",
  description: "Have your bike serviced the same day as a neighbour and neither of you pays a call-out charge.",
  alternates: { canonical: "/street-days" },
};

const callOut = formatGBP(CALL_OUT_PENCE);

export default function StreetDaysPage() {
  return (
    <>
      <PageHero
        photo="vanDriveway"
        size="full"
        title="Share the van with your street"
        intro="Have your bike done the same day as a neighbour, and neither of you pays a call-out."
        aside={
          <form action="/book" className="rounded-card bg-raised p-6 sm:p-8">
            <label htmlFor="near" className="mono-label">Are we near you soon?</label>
            <input id="near" name="postcode" required placeholder="S10 3AB" autoComplete="postal-code" maxLength={8} className="field mt-2" />
            <button className="btn btn-primary mt-4 w-full">Check my postcode</button>
            <p className="mt-4 text-muted">If we are, you'll see the days when you book.</p>
          </form>
        }
      />
      <section className={`${WRAP} grid gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-20`}>
        <div>
          <h2 className="font-display mb-6 text-3xl sm:text-4xl">How it works</h2>
          <Steps
            items={[
              { title: "You book a visit", body: "Pick a day and tell us what the bike needs, as usual." },
              { title: "Share your link", body: "Once we've confirmed it, your visit page has a link for WhatsApp and a card to print." },
              { title: "A neighbour joins", body: "They book the same day and pay no call-out or travel." },
              { title: "Your call-out comes off", body: "As soon as we confirm their visit, we take it off yours too." },
            ]}
          />
        </div>
        <Photo id="riders" className="aspect-[4/3] self-start" />
      </section>
      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} grid gap-10 py-16 lg:grid-cols-[1fr_1.6fr] lg:gap-20 lg:py-20`}>
          <h2 className="font-display text-3xl sm:text-4xl">Good to know</h2>
          <QuestionList
            items={[
              { q: "What do I save?", a: `The ${callOut} call-out on visits under ${formatGBP(CALL_OUT_FREE_FROM_PENCE)} of labour. Whoever joins also skips any travel charge for the area.` },
              { q: "Who counts as a neighbour?", a: "Anyone whose postcode starts the same as yours, up to the first number of the second half. S10 3AB and S10 3QT do. S10 4AB doesn't." },
              { q: "What do people see about me?", a: "The day and your part of the postcode. Never your name, address or what you've booked." },
              { q: "What if someone cancels?", a: "Once we've taken a call-out off, it stays off." },
              { q: "Can I do this at work?", a: "Yes. Book a visit to your workplace and share the link with colleagues. For more than a few bikes, a workplace day suits better." },
            ]}
          />
        </div>
      </section>
      <PhotoBand id="vanRideDay" title="Start one on your street">
        <p>Book your visit first. The link appears once we've confirmed the day.</p>
        <Link href="/book" className="btn btn-primary mt-6">Book a visit</Link>
      </PhotoBand>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Photo, QuestionList, Steps, WRAP } from "@/components/content/Blocks";
import { GiftForm } from "@/components/gifts/GiftForm";
import { PageHero } from "@/components/layout/PageHero";
import { CALL_OUT_FREE_FROM_PENCE, CALL_OUT_PENCE, formatGBP, getServiceBySlug } from "@/data/services";
import { GIFT_MAX, GIFT_MIN, GIFT_MONTHS } from "@/lib/control/gifts";
import { canPayOnline } from "@/lib/control/payments";

export const metadata: Metadata = {
  title: "Gift cards",
  description: "Give someone a proper bike service at their own front door. Use it on any service or part, for 24 months.",
  alternates: { canonical: "/gift-cards" },
};
export const dynamic = "force-dynamic";

/** Priced as a visit, so the call-out never lands on the person who's been given it. */
const OPTIONS = ["essential-service", "standard-service", "complete-service"].map((slug) => {
  const s = getServiceBySlug(slug)!;
  return { name: `Enough for the ${s.name}`, pence: s.pricePence + (s.pricePence < CALL_OUT_FREE_FROM_PENCE ? CALL_OUT_PENCE : 0) };
});

export default function GiftCardsPage() {
  const open = canPayOnline();
  return (
    <>
      <PageHero photo="riders" size="half" title="Give them a bike that works" intro="A workshop visit at their front door. They pick the day, and we bring the van.">
        <a href="#buy" className="btn btn-primary">Choose a gift card</a>
      </PageHero>
      <section id="buy" className={`${WRAP} grid scroll-mt-20 gap-12 py-16 lg:grid-cols-[1.2fr_1fr] lg:gap-20 lg:py-20`}>
        <div className="rounded-card border border-line bg-raised p-6 sm:p-8">
          {open ? <GiftForm options={OPTIONS} least={GIFT_MIN} most={GIFT_MAX} /> : (
            <>
              <h2 className="font-display text-3xl">Ask us for one</h2>
              <p className="mt-3 text-lg text-muted">We can't take card payments on the site yet. Send us a message with the amount and we'll make one for you.</p>
              <ul className="mt-6 border-t border-ink">{OPTIONS.map((o) => <li key={o.name} className="flex justify-between gap-4 border-b border-line py-3"><span>{o.name}</span><span>{formatGBP(o.pence)}</span></li>)}</ul>
              <Link href="/contact" className="btn btn-primary mt-7">Send us a message</Link>
            </>
          )}
        </div>
        <div>
          <Photo id="gears" className="aspect-[4/3]" />
          <h2 className="font-display mb-5 mt-10 text-3xl">How it works</h2>
          <Steps
            items={[
              { title: "You choose the amount", body: "Add a name and a message if you like." },
              { title: "We email it to you", body: "Print it, or send the link when the day comes." },
              { title: "They book a visit", body: "Any service, any day we're free." },
              { title: "They pay with the code", body: "On their visit page, once the work is done. Anything left stays on the card." },
            ]}
          />
        </div>
      </section>
      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} grid gap-10 py-16 lg:grid-cols-[1fr_1.6fr] lg:gap-20 lg:py-20`}>
          <h2 className="font-display text-3xl sm:text-4xl">Good to know</h2>
          <QuestionList
            items={[
              { q: "What can it be used on?", a: "Labour, parts, call-out and travel. It holds money, not a set service, so it works for any bike." },
              { q: "Do the amounts cover everything?", a: "They cover the labour and any call-out at today's prices. Parts are extra, and so is travel in some areas." },
              { q: "Where can they use it?", a: "Anywhere we visit. Check their postcode on the booking page before you buy." },
              { q: "How long does it last?", a: `${GIFT_MONTHS} months from the day you buy it.` },
              { q: "Can I get my money back?", a: "Yes, within 14 days, as long as none of it has been used." },
              { q: "What if they lose it?", a: "Forward the email again. If you think someone else has the code, tell us and we'll stop it." },
            ]}
          />
        </div>
      </section>
    </>
  );
}

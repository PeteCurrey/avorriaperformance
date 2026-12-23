import type { Metadata } from "next";
import { Photo, Points, WRAP } from "@/components/content/Blocks";
import { WearGuide } from "@/components/content/WearGuide";
import Link from "next/link";
import { CareInterestForm } from "@/components/care/CareInterestForm";
import { CarePlans } from "@/components/care/CarePlans";
import { getServiceBySlug, formatGBP } from "@/data/services";

export const metadata: Metadata = {
  title: "Avorria Care: bike servicing paid monthly",
  description:
    "A year of bike servicing at your door for a fixed monthly price. See what each Care plan includes and what the same visits cost separately.",
  alternates: { canonical: "/memberships" },
};

const QUESTIONS = [
  {
    q: "Are parts included?",
    a: "No. Care covers labour. Chains, pads, tyres and bearings are quoted on the day and only fitted if you agree.",
  },
  {
    q: "What if I have more than one bike?",
    a: "Plans are per bike, because the visits are. If you have several, we'll do them in one stop.",
  },
  {
    q: "Is suspension included?",
    a: `No, because not every bike has it. A fork and shock service is booked separately, and Care members get their labour discount on it. Set-up is ${formatGBP(getServiceBySlug("suspension")!.pricePence)} at the normal price.`,
  },
  {
    q: "How long do I sign up for?",
    a: "Twelve months, paid monthly, one bike per plan. Care isn't on sale yet, and you'll see the full terms, including how to cancel, before you pay anything.",
  },
  {
    q: "Do I need Care to use Avorria?",
    a: "No. You can book any single visit, and every bike gets its Passport either way.",
  },
];

const YEAR = [
  { title: "Early spring", body: "Performance Overhaul. The winter comes out of the bike, and everything is measured from a clean start." },
  { title: "Before your event", body: "Essential Check, timed for the week before, so there's time to fix anything it finds." },
  { title: "Midsummer", body: "Brake bleed, front and rear, while you're riding most and the brakes are working hardest." },
  { title: "Autumn", body: "Essential Service to set it up for wet roads, with a fresh reading on the chain and pads." },
];

export default function MembershipsPage() {
  return (
    <>
      <section className="theme-dark bg-panel">
        <div className={`${WRAP} grid gap-10 py-14 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20`}>
          <div>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-5xl xl:text-6xl">Servicing that happens without you having to think about it</h1>
          <p className="mt-6 max-w-xl text-lg text-muted">
            Avorria Care spreads a year of visits into one monthly price. We track the wear, suggest
            the date and come to you.
          </p>
          <Link href="#join" className="btn btn-primary mt-8">Join the Care list</Link>
          </div>
          <Photo id="roadBike" className="aspect-[3/2]" priority />
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <h2 className="font-display mb-3 text-3xl sm:text-4xl">Two plans</h2>
          <p className="mb-8 max-w-2xl text-muted">
            These are our planned launch prices. We'll confirm them before anyone is asked to pay.
          </p>
          <CarePlans />
        </div>
      </section>

      <section className="border-t border-line bg-panel">
        <div className={`${WRAP} py-16 lg:py-20`}>
          <h2 className="font-display text-3xl sm:text-4xl">A year with Care Performance</h2>
          <p className="mb-8 mt-3 max-w-2xl text-lg text-muted">An example. We plan the dates around when you ride, not around ours.</p>
          <Points columns={4} items={YEAR} />
        </div>
      </section>

      <section>
        <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-20 lg:py-20`}>
          <Photo id="chain" className="aspect-[4/3]" />
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">Why regular beats occasional</h2>
            <p className="mt-4 max-w-xl text-lg text-muted">
              Most expensive repairs start as cheap ones. A chain left too long wears the cassette and rings with it.
              Pads left too long score the rotor. Seeing the bike more than once a year means we catch the first part, not all three.
            </p>
            <p className="mt-4 max-w-xl text-lg text-muted">
              Because we know the bike, we also know what to bring. That means fewer return visits for parts.
            </p>
          </div>
        </div>
        <div className={`${WRAP} pb-16 lg:pb-20`}>
          <h3 className="font-display mb-6 text-2xl">The limits we watch</h3>
          <WearGuide />
        </div>
      </section>

      <section className="border-t border-line bg-raised">
        <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:px-12 lg:py-20">
          <div>
            <h2 className="font-display text-3xl">Questions</h2>
            <dl className="mt-6">
              {QUESTIONS.map(({ q, a }) => (
                <div key={q} className="border-t border-line py-5">
                  <dt className="text-lg font-semibold">{q}</dt>
                  <dd className="mt-1 text-muted">{a}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div id="join" className="rounded-card scroll-mt-24 self-start bg-page p-6 sm:p-8">
            <h2 className="font-display text-3xl">Join the Care list</h2>
            <p className="mb-6 mt-2 text-muted">We'll open area by area, starting where most people ask.</p>
            <CareInterestForm />
          </div>
        </div>
      </section>
    </>
  );
}

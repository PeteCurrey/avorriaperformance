import type { Metadata } from "next";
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

export default function MembershipsPage() {
  return (
    <>
      <section className="theme-dark bg-panel">
        <div className="relative mx-auto max-w-[1360px] overflow-hidden px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div aria-hidden="true" className="livery-stripe absolute -bottom-px right-0 top-0 hidden w-96 lg:block" />
          <h1 className="font-display max-w-3xl text-4xl sm:text-6xl">Servicing that happens without you having to think about it</h1>
          <p className="mt-6 max-w-xl text-lg text-muted">
            Avorria Care spreads a year of visits into one monthly price. We track the wear, suggest
            the date and come to you.
          </p>
          <Link href="#join" className="btn btn-primary mt-8">Join the Care list</Link>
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
          <div id="join" className="scroll-mt-24 self-start bg-page p-6 sm:p-8">
            <h2 className="font-display text-3xl">Join the Care list</h2>
            <p className="mb-6 mt-2 text-muted">We'll open area by area, starting where most people ask.</p>
            <CareInterestForm />
          </div>
        </div>
      </section>
    </>
  );
}

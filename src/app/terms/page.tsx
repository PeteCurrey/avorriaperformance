import type { Metadata } from "next";
import { CALL_OUT_NOTE } from "@/data/services";
import { PageHead } from "@/components/layout/PageHead";

export const metadata: Metadata = {
  title: "Booking terms",
  description: "Booking, cancelling, payment, parts, our guarantee and e-bike batteries.",
  alternates: { canonical: "/terms" },
};

const SECTIONS = [
  { title: "Booking", body: "You send a request with a preferred day. The visit is booked once we confirm the day and time with you. Some areas have a travel charge or a smallest booking, shown before you send the request." },
  { title: "Call-out charge", body: `${CALL_OUT_NOTE} It's one charge per visit, however many bikes, and it's in the total you see before you send the request. Any travel charge for your area is separate.` },
  { title: "Changing or cancelling", body: "Change or cancel for free with at least 24 hours' notice. If you cancel later than that, or aren't there when we arrive, we may charge a cancellation fee." },
  { title: "Payment", body: "We don't take payment or a deposit when you book online. If a custom build or a special parts order needs a deposit, we'll tell you the amount and terms before you pay." },
  { title: "Parts and extra work", body: "We tell you the price of any part or extra work first, and only go ahead if you agree." },
  { title: "Our guarantee", body: "We guarantee our work for 30 days. That doesn't cover normal wear, crash damage, misuse or work done by someone else. Parts carry their maker's warranty. None of this affects your legal rights." },
  { title: "Your bike", body: "We're responsible for the bike while we're working on it. If we find a cracked frame, a seized part or anything else already damaged, we'll show you before we start." },
  { title: "E-bike batteries", body: "We check mounts, connectors and mechanical parts. We don't open, modify or repair batteries, and we can't work on or carry one that's damaged or swollen." },
];

export default function TermsPage() {
  return (
    <>
      <PageHead title="Booking terms" />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 sm:px-8 lg:px-12">
        <div className="max-w-3xl border-t border-ink">
          {SECTIONS.map((sec) => (
            <section key={sec.title} className="border-b border-line py-6">
              <h2 className="font-display text-xl">{sec.title}</h2>
              <p className="mt-2 text-lg text-muted">{sec.body}</p>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

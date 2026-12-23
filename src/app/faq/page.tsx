import type { Metadata } from "next";
import { CALL_OUT_NOTE } from "@/data/services";
import { CANCEL_SHORT } from "@/data/terms";
import Link from "next/link";
import { PageHead } from "@/components/layout/PageHead";
import { JsonLd } from "@/components/seo/JsonLd";

export const metadata: Metadata = {
  title: "Questions",
  description: "How Avorria Performance visits work: parts, payment, e-bikes, space, weather and where we go.",
  alternates: { canonical: "/faq" },
};

const FAQS = [
  { q: "How does a visit work?", a: "We park, you hand over the bike, and we work on it in the van. Before we leave, we show you what we found and save it to the bike's Passport." },
  { q: "Are parts included?", a: "No. The price covers labour, plus grease, oil and cleaning. If something needs replacing, we show you the reading and the price, and only fit it if you agree." },
  { q: "Is there a call-out charge?", a: `${CALL_OUT_NOTE} It's one charge per visit, so booking two bikes together often avoids it. Some areas also have a travel charge. Your quote shows both before you book.` },
  { q: "Do I have to be there?", a: "At the start and end, yes, and reachable in between in case we need a yes on a part." },
  { q: "Why do you ask for a preferred day instead of showing free slots?", a: "We group visits by area so we spend the day fixing bikes, not driving. We'll confirm your day and time by email or phone." },
  { q: "When do I pay?", a: "Not when you book. We don't take card details on the site yet." },
  { q: "What if something isn't right afterwards?", a: "Our work is guaranteed for 30 days. Tell us and we'll put it right. Parts carry their maker's warranty." },
  { q: "Can I change or cancel?", a: `${CANCEL_SHORT} You also have 14 days after we confirm to change your mind for any reason, with no late fee. The booking terms explain both.` },
  { q: "Do you work on e-bikes?", a: "Yes: brakes, drivetrain, wheels and motor mounts. We don't open or repair batteries." },
  { q: "Where do you go?", a: "Sheffield, Rotherham, Doncaster, Barnsley, Chesterfield, Worksop, Nottingham and Derby." },
];

export default function FaqPage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <PageHead title="Questions people ask" />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 sm:px-8 lg:px-12">
        <dl className="border-t border-ink">
          {FAQS.map((f) => (
            <div key={f.q} className="grid gap-2 border-b border-line py-6 lg:grid-cols-[1fr_1.4fr] lg:gap-12">
              <dt className="font-display text-xl">{f.q}</dt>
              <dd className="max-w-2xl text-lg text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/contact" className="btn btn-primary">Ask something else</Link>
          <Link href="/terms" className="btn btn-outline">Booking terms</Link>
        </div>
      </div>
    </>
  );
}

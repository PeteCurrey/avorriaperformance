import type { Metadata } from "next";
import { Photo, PhotoBand, WRAP } from "@/components/content/Blocks";
import type { PhotoId } from "@/data/photos";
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

const GROUPS: Array<{ title: string; photo: PhotoId; items: Array<{ q: string; a: string }> }> = [
  {
    title: "The visit",
    photo: "vanDriveway",
    items: [
      { q: "How does a visit work?", a: "We park, you hand over the bike, and we work on it in the van. Before we leave, we show you what we found and save it to the bike's Passport." },
      { q: "Do I have to be there?", a: "At the start and end, yes, and reachable in between in case we need a yes on a part." },
      { q: "How much space do you need?", a: "A normal parking space, with room to open the side door. A drive, the kerb or a work car park all work." },
      { q: "Do you need power or water?", a: "No. The van carries what it needs." },
      { q: "What if it rains?", a: "We work inside the van, so the visit goes ahead. We'd only move it for something like snow, ice or a severe wind warning, and you'd pay nothing." },
      { q: "How long will it take?", a: "From about 45 minutes for a check to five hours for a full overhaul. Each service page shows its own time." },
      { q: "Where do you go?", a: "Sheffield, Rotherham, Doncaster, Barnsley, Chesterfield, Worksop, Nottingham and Derby." },
    ],
  },
  {
    title: "Price and payment",
    photo: "tools",
    items: [
      { q: "Is there a call-out charge?", a: `${CALL_OUT_NOTE} It's one charge per visit, so booking two bikes together often avoids it. Some areas also have a travel charge. Your quote shows both before you book.` },
      { q: "Are parts included?", a: "No. The price covers labour, plus grease, oil and cleaning. If something needs replacing, we show you the reading and the price, and only fit it if you agree." },
      { q: "Can I supply my own parts?", a: "Yes, and the labour price is the same. Tell us what you have when you book, so we can check it fits." },
      { q: "When do I pay?", a: "Not when you book. We don't take card details on the site yet." },
      { q: "Can I change or cancel?", a: `${CANCEL_SHORT} You also have 14 days after we confirm to change your mind for any reason, with no late fee. The booking terms explain both.` },
    ],
  },
  {
    title: "The work",
    photo: "fork",
    items: [
      { q: "Do you work on e-bikes?", a: "Yes: brakes, drivetrain, wheels and motor mounts. We don't open or repair batteries." },
      { q: "Which bikes do you service?", a: "Road, gravel, mountain, time-trial, commuter and electric bikes. If yours is unusual, send us a message first." },
      { q: "Do you do electronic gears?", a: "Yes. Tell us the brand when you book, so we bring the right charger and cable." },
      { q: "What won't you do?", a: "Repair frames, open batteries or rebuild dampers. Those need a specialist, and we'll say so before you book." },
      { q: "What if something isn't right afterwards?", a: "Our work is guaranteed for 30 days. Tell us and we'll put it right. Parts carry their maker's warranty." },
    ],
  },
  {
    title: "Booking",
    photo: "roadBike",
    items: [
      { q: "Why do you ask for a preferred day instead of showing free slots?", a: "We group visits by area so we spend the day fixing bikes, not driving. We'll confirm your day and time by email or phone." },
      { q: "I don't know what's wrong. What do I book?", a: "Ask the desk, or book an Essential Check. We'll find the fault and price the fix before doing it." },
      { q: "Can you do several bikes in one visit?", a: "Yes. Add each bike when you book. It's one call-out at most, and it often clears the call-out charge altogether." },
    ],
  },
];

const FAQS = GROUPS.flatMap((g) => g.items);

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
      <div className={WRAP}>
        {GROUPS.map((g) => (
          <section key={g.title} className="grid gap-8 border-t border-ink py-12 lg:grid-cols-[1fr_1.7fr] lg:gap-16 lg:py-16">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <h2 className="font-display text-3xl">{g.title}</h2>
              <Photo id={g.photo} className="mt-6 hidden aspect-[4/3] lg:block" sizes="35vw" />
            </div>
            <dl>
              {g.items.map((f) => (
                <div key={f.q} className="border-b border-line py-5 first:pt-0">
                  <dt className="font-display text-xl">{f.q}</dt>
                  <dd className="mt-2 max-w-2xl text-lg text-muted">{f.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <PhotoBand id="vanMoorland" title="Still not sure?">
        <p>Send us a message, or read the full booking terms.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/contact" className="btn btn-primary">Ask something else</Link>
          <Link href="/terms" className="btn btn-outline">Booking terms</Link>
        </div>
      </PhotoBand>
    </>
  );
}

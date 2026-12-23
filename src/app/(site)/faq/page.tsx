import { PageHero } from "@/components/layout/PageHero";
import type { Metadata } from "next";
import { Photo, PhotoBand, WRAP } from "@/components/content/Blocks";
import { getSettings } from "@/lib/control/settings";
import { FAQ_GROUPS, FAQS } from "@/data/faqs";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";

export const metadata: Metadata = {
  title: "Questions",
  description: "How Avorria Performance visits work: parts, payment, e-bikes, space, weather and where we go.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const { chat } = await getSettings();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <PageHero photo="wheel" size="half" title="Questions people ask" />
      <div className={WRAP}>
        {FAQ_GROUPS.map((g) => (
          <section key={g.title} className="grid gap-8 border-b border-ink last:border-0 py-12 lg:grid-cols-[1fr_1.7fr] lg:gap-16 lg:py-16">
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
          {chat.on && <a href="#chat" className="btn btn-primary">Ask the assistant</a>}
          <Link href="/contact" className={`btn ${chat.on ? "btn-outline" : "btn-primary"}`}>Send a message</Link>
          <Link href="/terms" className="btn btn-outline">Booking terms</Link>
        </div>
      </PhotoBand>
    </>
  );
}

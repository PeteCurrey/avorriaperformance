import { PageHero } from "@/components/layout/PageHero";
import type { Metadata } from "next";
import Link from "next/link";
import { TERMS_SECTIONS, TERMS_VERSION } from "@/data/terms";

export const metadata: Metadata = {
  title: "Booking terms",
  description: "Booking, cancelling, payment, parts, our guarantee and e-bike batteries.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <PageHero photo="tools" size="short" title="Booking terms" intro={`Last changed ${new Date(TERMS_VERSION).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`} />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 pt-14 sm:px-8 lg:px-12 lg:pt-20">
        <div className="max-w-3xl border-t border-ink">
          {TERMS_SECTIONS.map((sec) => (
            <section key={sec.id} id={sec.id} className="scroll-mt-24 border-b border-line py-6">
              <h2 className="font-display text-xl">{sec.title}</h2>
              {sec.body.map((text) => (
                <p key={text} className="mt-2 text-lg text-muted">{text}</p>
              ))}
            </section>
          ))}
        </div>
        <Link href="/contact" className="btn btn-outline mt-8">Contact us</Link>
      </div>
    </>
  );
}

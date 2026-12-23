import type { Metadata } from "next";
import { Photo, Points, WRAP } from "@/components/content/Blocks";
import Link from "next/link";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description: "Send Avorria Performance a message about your bike, a booking or anything else.",
  alternates: { canonical: "/contact" },
};

const ELSEWHERE = [
  { href: "/book", label: "Book a visit", note: "See the price and pick a day." },
  { href: "/ai-bike-doctor", label: "Work out what's wrong", note: "The desk gives you a first read straight away." },
  { href: "/business#enquiry", label: "Bikes at work, a club or a fleet", note: "Send us the details and we'll price it." },
];

export default function ContactPage() {
  return (
    <>
    <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:px-12 lg:py-20">
      <div>
        <h1 className="font-display text-4xl sm:text-6xl">Get in touch</h1>
        <p className="mt-5 max-w-md text-lg text-muted">We work Monday to Saturday, 8:30 to 5:30. There may be a quicker way than a message:</p>
        <ul className="mt-8 border-t border-ink">
          {ELSEWHERE.map((x) => (
            <li key={x.href} className="border-b border-line py-4">
              <Link href={x.href} className="font-display text-xl underline-offset-4 hover:underline">{x.label}</Link>
              <p className="text-muted">{x.note}</p>
            </li>
          ))}
        </ul>
      </div>
      <ContactForm />
    </div>
    <section className="border-t border-line bg-raised">
      <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-[1fr_1.3fr] lg:items-center lg:gap-20 lg:py-20`}>
        <Photo id="riders" className="aspect-[3/2]" />
        <div>
          <h2 className="font-display mb-8 text-3xl">What helps us answer quickly</h2>
          <Points
            columns={2}
            items={[
              { title: "The bike", body: "Make, model and rough age. For an e-bike, the motor brand too." },
              { title: "What it's doing", body: "When it happens, what it sounds like, and what you've tried." },
              { title: "Where it is", body: "Your postcode, so we can tell you about travel and days." },
              { title: "Your booking reference", body: "If you've already booked. It starts with AV." },
            ]}
          />
        </div>
      </div>
    </section>
    <section>
      <div className={`${WRAP} flex flex-wrap items-center justify-between gap-6 py-14`}>
        <div>
          <h2 className="font-display text-3xl">It might already be answered</h2>
          <p className="mt-2 max-w-xl text-lg text-muted">Parts, payment, parking, cancelling and e-bikes are all covered.</p>
        </div>
        <Link href="/faq" className="btn btn-outline">Read the questions</Link>
      </div>
    </section>
    </>
  );
}

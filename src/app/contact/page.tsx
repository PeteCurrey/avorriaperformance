import type { Metadata } from "next";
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
  );
}

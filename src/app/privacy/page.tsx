import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Avorria Performance collects when you book or ask a question, why, and how to have it removed.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS = [
  {
    h: "What we collect",
    p: "When you book, we ask for your name, email, phone number, address and details of your bike. When you join the Care list, we ask for your name, email, postcode and number of bikes. Business enquiries include your organisation's details.",
  },
  {
    h: "Why we use it",
    p: "To price and carry out your visit, contact you about it, and keep your bike's service record. We only email you about Care if you asked us to. We don't sell your details.",
  },
  {
    h: "The workshop desk",
    p: "When AI is switched on, the description and any photo you send are processed by Anthropic, the company behind the Claude AI model, which may keep them for a limited period. We don't save photos. If you go on to book, a short summary of the fault is added to your booking. Please don't include personal details in your description.",
  },
  {
    h: "Who else handles it",
    p: "Our website is hosted by Vercel, booking details are stored with Supabase and our emails are sent by Resend. They process data on our behalf.",
  },
  {
    h: "How long we keep it",
    p: "Booking records are kept for as long as needed for tax and warranty purposes. You can leave the Care list at any time.",
  },
  {
    h: "Your rights",
    p: "You can ask to see, correct or delete what we hold about you, or object to how we use it. You can also complain to the Information Commissioner's Office at ico.org.uk.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-[760px] px-5 py-14 sm:px-8 lg:py-20">
      <h1 className="font-display text-4xl sm:text-5xl">Privacy</h1>
      {SECTIONS.map((s) => (
        <section key={s.h} className="mt-8">
          <h2 className="text-xl font-semibold">{s.h}</h2>
          <p className="mt-2 text-muted">{s.p}</p>
        </section>
      ))}
      <p className="mt-8">
        To make a request, <Link href="/contact" className="underline underline-offset-4">contact us</Link>.
      </p>
    </div>
  );
}

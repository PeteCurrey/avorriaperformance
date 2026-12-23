import type { Metadata } from "next";
import Link from "next/link";
import { SampleRecord } from "@/components/passport/SampleRecord";

export const metadata: Metadata = {
  title: "The Bike Passport",
  description: "A free service history for every bike Avorria Performance works on: wear readings, parts fitted and what's due next.",
  alternates: { canonical: "/passport" },
};

const USES = [
  { title: "Spend less on parts", body: "A chain changed on time costs far less than the cassette it would have worn out." },
  { title: "Skip the guesswork", body: "Each reading shows how much is left, so you know what's due and what can wait." },
  { title: "Prove its history", body: "When you sell the bike, the buyer can see how it's been looked after." },
];

export default function PassportPage() {
  return (
    <>
      <section className="bg-panel">
        <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-20 lg:px-12 lg:py-20">
          <div>
            <h1 className="font-display text-4xl sm:text-6xl">Your bike's service history, kept for you</h1>
            <p className="mt-5 max-w-lg text-lg text-muted">
              Every bike we work on gets a Passport. It's free, it's private, and it stays with the
              bike.
            </p>
            <Link href="/book" className="btn btn-primary mt-8">Book a visit to start one</Link>
          </div>
          <SampleRecord />
        </div>
      </section>
      <section className="mx-auto grid max-w-[1360px] gap-10 px-5 py-16 sm:px-8 md:grid-cols-3 lg:px-12 lg:py-20">
        {USES.map((u) => (
          <div key={u.title} className="border-t border-ink pt-5">
            <h2 className="font-display text-2xl">{u.title}</h2>
            <p className="mt-3 text-lg text-muted">{u.body}</p>
          </div>
        ))}
      </section>
    </>
  );
}

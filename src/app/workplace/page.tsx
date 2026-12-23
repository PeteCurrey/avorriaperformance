import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/layout/PageHead";

export const metadata: Metadata = {
  title: "Workplace bike days",
  description: "A day of bike servicing in your car park. Staff book a slot, and every bike gets a check or a service.",
  alternates: { canonical: "/workplace" },
};

const STEPS = [
  { title: "Pick the length", body: "A half day or a full day, one-off or regular." },
  { title: "Staff book a slot", body: "They choose a check or an Essential Service and leave the bike with us." },
  { title: "You choose who pays", body: "Cover all of it, part of it, or let staff pay their own way." },
  { title: "Everyone gets a record", body: "Each rider sees what we found. You get a summary of how many bikes we saw and what they needed." },
];

export default function WorkplacePage() {
  return (
    <>
      <PageHead title="Fix everyone's bike while they work" intro="A bike service day gets staff riding in on bikes that stop properly. You give us a parking space, and we do the rest.">
        <Link href="/business#enquiry" className="btn btn-primary">Plan a day</Link>
      </PageHead>
      <section className="border-t border-line bg-raised">
        <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:px-12 lg:py-20">
          <div className="relative aspect-[4/3] self-start overflow-hidden">
            <Image src="/images/service-complete.jpg" alt="A road bike in the stand inside the van" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
          <dl>
            {STEPS.map((s) => (
              <div key={s.title} className="border-t border-line py-5">
                <dt className="font-display text-xl">{s.title}</dt>
                <dd className="mt-1 text-lg text-muted">{s.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

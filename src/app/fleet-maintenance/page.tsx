import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/layout/PageHead";

export const metadata: Metadata = {
  title: "Fleet maintenance",
  description: "Scheduled on-site servicing for hire, pool, delivery and cargo bikes, with a record for every bike.",
  alternates: { canonical: "/fleet-maintenance" },
};

const STEPS = [
  { title: "We check everything once", body: "Each bike is inspected, tagged and measured, so you know what you have." },
  { title: "You agree a schedule", body: "How often we come depends on how hard the bikes work." },
  { title: "We work on site", body: "Bikes stay with you and go back out the same day where parts allow." },
  { title: "You see the history", body: "Every bike has its own record of readings, parts and cost." },
];

export default function FleetMaintenancePage() {
  return (
    <>
      <PageHead title="Keep the whole fleet on the road" intro="Delivery, hire and pool bikes wear out fast and get missed. We service them on site, on a schedule, before they fail.">
        <Link href="/business#enquiry" className="btn btn-primary">Get a fleet price</Link>
      </PageHead>
      <section className="border-t border-line bg-raised">
        <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:px-12 lg:py-20">
          <div className="relative aspect-[4/3] self-start overflow-hidden">
            <Image src="/images/service-drivetrain.jpg" alt="A mechanic checking chain wear with a gauge inside the van" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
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

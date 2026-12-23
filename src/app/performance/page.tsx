import type { Metadata } from "next";
import { PhotoBand, Points, WRAP } from "@/components/content/Blocks";
import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/layout/PageHead";
import { getAsset } from "@/data/assets";
import { CALL_OUT_FREE_FROM_PENCE, CALL_OUT_NOTE, getServiceBySlug, priceLabel } from "@/data/services";

export const metadata: Metadata = {
  title: "Specialist work",
  description: "Suspension set-up and servicing, bike fit, custom builds, full overhauls and e-bike servicing, done in our van at your door.",
  alternates: { canonical: "/performance" },
};

const JOBS = [
  { slug: "suspension", image: "service-suspension" },
  { slug: "bike-setup", image: "service-performance" },
  { slug: "custom-builds", image: "hero-workshop" },
  { slug: "performance-overhaul", image: "service-drivetrain" },
  { slug: "e-bike", image: "service-ebike" },
];

export default function PerformancePage() {
  return (
    <>
      <section className="theme-dark bg-panel">
        <PageHead
          title="The jobs that need a proper workshop"
          intro="Suspension, fit, frame-up builds and full strip-downs. They need a proper stand, the right tools and time, so we built the van around them."
        />
      </section>
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12">
        {JOBS.map(({ slug, image }, i) => {
          const s = getServiceBySlug(slug);
          if (!s) return null;
          const asset = getAsset(image);
          return (
            <section key={slug} className="grid gap-8 border-b border-line py-14 last:border-0 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20">
              <div className={`rounded-card relative aspect-[3/2] overflow-hidden ${i % 2 ? "lg:order-2" : ""}`}>
                <Image src={asset.src} alt={asset.alt} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
              </div>
              <div>
                <h2 className="font-display text-3xl sm:text-4xl">{s.name}</h2>
                <p className="mt-4 max-w-lg text-lg text-muted">{s.description}</p>
                <p className="mt-6">
                  <span className="font-display text-2xl">{priceLabel(s)}</span>{" "}
                  <span className="text-muted">about {s.estimatedDurationMinutes} minutes</span>
                </p>
                {s.pricePence < CALL_OUT_FREE_FROM_PENCE && <p className="mt-2 text-sm text-muted">{CALL_OUT_NOTE}</p>}
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href={`/book?service=${slug}`} className="btn btn-primary">Book</Link>
                  <Link href={s.routePath} className="btn btn-outline">What's included</Link>
                </div>
              </div>
            </section>
          );
        })}
      </div>
      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} py-16 lg:py-20`}>
          <h2 className="font-display mb-8 text-3xl sm:text-4xl">What you leave with</h2>
          <Points
            items={[
              { title: "Numbers, not feelings", body: "Sag, pressures, clicks, saddle height and reach, all written down." },
              { title: "A baseline", body: "If you change something and don't like it, you can go straight back." },
              { title: "Something to copy", body: "Your settings carry over to the next bike, fork or saddle." },
            ]}
          />
        </div>
      </section>
      <PhotoBand id="trailRider" title="Not sure if it's set-up or a fault?">
        <p>Describe how it rides and the desk will point you to the right one.</p>
        <Link href="/ai-bike-doctor" className="btn btn-primary mt-6">Ask the desk</Link>
      </PhotoBand>
    </>
  );
}

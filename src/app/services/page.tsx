import type { Metadata } from "next";
import { Photo, WRAP } from "@/components/content/Blocks";
import Link from "next/link";
import { Check } from "lucide-react";
import type { PhotoId } from "@/data/photos";
import { PageHead } from "@/components/layout/PageHead";
import { ServiceCatalogueClient } from "@/components/services/ServiceCatalogueClient";
import { CALL_OUT_NOTE, getPublishedServices, getServiceBySlug, priceLabel } from "@/data/services";

export const metadata: Metadata = {
  title: "Services and prices",
  description:
    "Every Avorria Performance service with its labour price, from a £40 check to a full overhaul, suspension, bike fit, builds and e-bikes.",
  alternates: { canonical: "/services" },
};

const CHOOSE: Array<{ slug: string; photo: PhotoId; when: string }> = [
  { slug: "essential-check", photo: "torque", when: "You want to know it's safe, and what it needs." },
  { slug: "essential-service", photo: "gears", when: "It's clean enough, but wants setting up." },
  { slug: "standard-service", photo: "chain", when: "The drivetrain's black, or a wheel wobbles." },
  { slug: "complete-service", photo: "roadBike", when: "Big miles, a hard winter, or gritty bearings." },
];

/** What each full service adds, in the order people compare them. */
const COMPARE: Array<[string, number]> = [
  ["Safety check and wear readings", 1],
  ["Gears and brakes set up", 2],
  ["Bearing play adjusted", 2],
  ["Drivetrain degreased", 3],
  ["Both wheels trued", 3],
  ["Bearings cleaned and regreased", 4],
  ["Brakes bled", 5],
  ["Stripped to the frame", 5],
];
const LEVELS = ["essential-check", "essential-service", "standard-service", "complete-service", "performance-overhaul"];

export default function ServicesPage() {
  return (
    <>
      <PageHead
        title="Every service, with its price"
        intro={`These are labour prices. ${CALL_OUT_NOTE} If the bike needs parts, we show you the cost first and only fit them if you agree.`}
      />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 sm:px-8 lg:px-12">
        <h2 className="font-display text-3xl">Which service?</h2>
        <ul className="mb-16 mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {CHOOSE.map(({ slug, photo, when }) => {
            const s = getServiceBySlug(slug)!;
            return (
              <li key={slug}>
                <Link href={s.routePath} className="group block">
                  <Photo id={photo} className="aspect-[4/3]" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" />
                  <span className="mt-4 flex items-baseline justify-between gap-3">
                    <span className="font-display text-xl underline-offset-4 group-hover:underline">{s.name}</span>
                    <span className="font-display text-xl">{priceLabel(s)}</span>
                  </span>
                  <span className="mt-1 block text-muted">{when}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <ServiceCatalogueClient services={getPublishedServices()} />
      </div>
      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} py-14 lg:py-20`}>
          <h2 className="font-display text-3xl">The full services compared</h2>
          <div className="relative mt-6 overflow-x-auto" tabIndex={0} role="region" aria-label="Service comparison table">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-ink align-bottom">
                  <th scope="col" className="py-3 pr-4 font-semibold">What's done</th>
                  {LEVELS.map((slug) => {
                    const s = getServiceBySlug(slug)!;
                    return (
                      <th key={slug} scope="col" className="w-[14%] px-2 py-3 text-center text-[15px] font-semibold leading-snug">
                        <Link href={s.routePath} className="underline-offset-4 hover:underline">{s.name}</Link>
                        <span className="block font-normal text-muted">{priceLabel(s)}</span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([label, from]) => (
                  <tr key={label} className="border-b border-line">
                    <th scope="row" className="py-3 pr-4 font-normal">{label}</th>
                    {LEVELS.map((slug, i) => (
                      <td key={slug} className="px-2 text-center">
                        {i + 1 >= from ? (
                          <><Check className="mx-auto h-5 w-5 text-accent" aria-hidden="true" /><span className="sr-only">Yes</span></>
                        ) : (
                          <span className="sr-only">No</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="theme-dark bg-panel">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-6 px-5 py-14 sm:px-8 lg:px-12">
          <div>
            <h2 className="font-display text-3xl">Not sure which one?</h2>
            <p className="mt-2 max-w-lg text-lg text-muted">Tell the desk what the bike is doing and it will suggest the smallest job that fixes it.</p>
          </div>
          <Link href="/ai-bike-doctor" className="btn btn-primary">Ask the desk</Link>
        </div>
      </section>
    </>
  );
}

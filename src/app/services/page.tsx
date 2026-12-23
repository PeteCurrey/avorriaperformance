import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/layout/PageHead";
import { ServiceCatalogueClient } from "@/components/services/ServiceCatalogueClient";
import { CALL_OUT_NOTE, getPublishedServices } from "@/data/services";

export const metadata: Metadata = {
  title: "Services and prices",
  description:
    "Every Avorria Performance service with its labour price, from a £40 check to a full overhaul, suspension, bike fit, builds and e-bikes.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <>
      <PageHead
        title="Every service, with its price"
        intro={`These are labour prices. ${CALL_OUT_NOTE} If the bike needs parts, we show you the cost first and only fit them if you agree.`}
      />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 sm:px-8 lg:px-12">
        <ServiceCatalogueClient services={getPublishedServices()} />
      </div>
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

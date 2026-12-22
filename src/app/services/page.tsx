import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Stethoscope, Building2, Calendar } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getPublishedServices } from "@/data/services";
import { ServiceCatalogueClient } from "@/components/services/ServiceCatalogueClient";

export const metadata: Metadata = {
  title: "Bicycle Servicing & Prices",
  description:
    "Explore Avorria's structured mobile bicycle servicing catalogue: Essential Check, Essential Service, Complete Service, Performance Overhaul, suspension and precision repairs.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  const services = getPublishedServices();

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Services" }]} />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12 border-b border-[#3A3E40] mb-12">
        <div className="max-w-2xl space-y-4">
          <p className="mono-label text-[#89917A]">Mobile Workshop Service Catalogue</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
            Structured servicing for every discipline.
          </h1>
          <p className="text-[#A7AAA5] leading-relaxed">
            Filter by your bicycle type or service category. All prices shown are indicative
            launch labour rates—replacement parts and additional items are always itemised for
            your approval before fitting.
          </p>
        </div>
        <Link
          href="/book"
          className="group inline-flex items-center justify-center gap-2 bg-[#89917A] px-7 py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors shrink-0"
        >
          <span>Book a Service</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      </div>

      <ServiceCatalogueClient services={services} />

      {/* Additional Specialist Entry Points */}
      <div className="mt-16 pt-14 border-t border-[#3A3E40] grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          href="/ai-bike-doctor"
          className="group border border-[#3A3E40] bg-[#161819] p-7 space-y-3 hover:border-[#89917A] transition-colors"
        >
          <Stethoscope className="h-5 w-5 text-[#89917A]" aria-hidden="true" />
          <h2 className="text-xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
            Not sure what your bike needs?
          </h2>
          <p className="text-sm text-[#A7AAA5] leading-relaxed">
            Use the AI Bike Doctor for guided symptom triage and fault investigation before booking.
          </p>
        </Link>

        <Link
          href="/business"
          className="group border border-[#3A3E40] bg-[#161819] p-7 space-y-3 hover:border-[#89917A] transition-colors"
        >
          <Building2 className="h-5 w-5 text-[#89917A]" aria-hidden="true" />
          <h2 className="text-xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
            Club, Event &amp; Corporate Servicing
          </h2>
          <p className="text-sm text-[#A7AAA5] leading-relaxed">
            Workplace service days, commercial fleet maintenance and grouped club clinics.
          </p>
        </Link>

        <Link
          href="/mobile-workshop"
          className="group border border-[#3A3E40] bg-[#161819] p-7 space-y-3 hover:border-[#89917A] transition-colors"
        >
          <Calendar className="h-5 w-5 text-[#89917A]" aria-hidden="true" />
          <h2 className="text-xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
            Inside the Sprinter L3H2 Workshop
          </h2>
          <p className="text-sm text-[#A7AAA5] leading-relaxed">
            Explore our self-contained mobile engineering bay and regional coverage zones.
          </p>
        </Link>
      </div>
    </div>
  );
}

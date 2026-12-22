import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getPublishedServices, formatGBP } from "@/data/services";

export const metadata: Metadata = {
  title: "Bicycle Servicing & Prices",
  description:
    "Explore Avorria's structured mobile bicycle servicing catalogue: Essential Check, Essential Service, Complete Service, Performance Overhaul and precision repairs.",
  alternates: { canonical: "/services" },
};

const CATEGORY_LABELS: Record<string, string> = {
  "core-servicing": "Core Servicing & Assembly",
  "precision-repairs": "Precision Mechanical Repairs",
  "performance-engineering": "Performance Engineering",
  suspension: "Suspension Services",
};

export default function ServicesPage() {
  const services = getPublishedServices();
  const categories = [
    "core-servicing",
    "precision-repairs",
    "performance-engineering",
    "suspension",
  ];

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Services" }]} />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12 border-b border-[#3A3E40]">
        <div className="max-w-2xl space-y-4">
          <p className="mono-label text-[#89917A]">Service Catalogue</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
            Structured servicing for every discipline.
          </h1>
          <p className="text-[#A7AAA5]">
            All prices shown are indicative launch labour rates. Replacement parts and any
            additional work are itemised and approved by you before fitting.
          </p>
        </div>
        <Link
          href="/book"
          className="inline-flex items-center justify-center gap-2 bg-[#89917A] px-7 py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors shrink-0"
        >
          Book a Service <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-14 space-y-16">
        {categories.map((cat) => {
          const items = services.filter((s) => s.category === cat);
          if (items.length === 0) return null;
          return (
            <section key={cat}>
              <h2 className="mono-label text-[#A7AAA5] mb-6">{CATEGORY_LABELS[cat]}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((service) => (
                  <Link
                    key={service.slug}
                    href={service.routePath}
                    className="group border border-[#3A3E40] bg-[#292C2D] p-7 flex flex-col justify-between gap-6 hover:border-[#F4F4F0]/40 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="mono-label text-[#A7AAA5]">{service.code}</span>
                        <span className="font-mono text-sm text-[#F4F4F0]">
                          {service.priceType === "from" ? "From " : ""}
                          {formatGBP(service.pricePence)}
                        </span>
                      </div>
                      <h3 className="text-xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                        {service.name}
                      </h3>
                      <p className="text-sm text-[#A7AAA5] leading-relaxed">
                        {service.shortTagline}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[#3A3E40] flex items-center justify-between mono-label text-[#F4F4F0]">
                      <span>~{service.estimatedDurationMinutes} mins</span>
                      <span className="inline-flex items-center gap-1 group-hover:text-[#89917A]">
                        Details <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Clock } from "lucide-react";
import { BicycleType, PriceType, ServiceItem } from "@/types/domain";
import { getAsset } from "@/data/assets";

interface Props {
  services: ServiceItem[];
}

const RIDER_FILTERS: Array<{ id: "all" | BicycleType; label: string; hint: string }> = [
  { id: "all", label: "All Riders", hint: "Full mobile workshop catalogue" },
  { id: "road", label: "Road Cyclists", hint: "Drivetrain, hydraulic & cockpit precision" },
  { id: "mountain", label: "Mountain Bikers", hint: "Suspension, tubeless & trail durability" },
  { id: "gravel", label: "Gravel Riders", hint: "Mixed-surface drivetrain & bearing care" },
  { id: "hybrid-commuter", label: "Commuters", hint: "All-weather reliability & safety checks" },
  { id: "e-bike", label: "E-Bike Owners", hint: "High-torque drivetrain & brake care" },
];

function formatPriceLabel(pence: number, type: PriceType): string {
  if (type === "quote") return "By Quote";
  const pounds = pence / 100;
  const formatted = Number.isInteger(pounds) ? `£${pounds}` : `£${pounds.toFixed(2)}`;
  return type === "from" ? `From ${formatted}` : formatted;
}

export function ServiceCatalogueClient({ services }: Props) {
  const [riderFilter, setRiderFilter] = useState<"all" | BicycleType>("all");

  const filtered = useMemo(() => {
    return services.filter(
      (svc) => riderFilter === "all" || svc.eligibleBicycleTypes.includes(riderFilter),
    );
  }, [services, riderFilter]);

  const routineTiers = filtered.filter((s) =>
    ["essential-check", "essential-service", "complete-service", "performance-overhaul"].includes(
      s.slug,
    ),
  );
  const specialistRepairs = filtered.filter((s) =>
    ["brake-bleeding", "drivetrain", "wheel-and-bearing", "bike-assembly"].includes(s.slug),
  );
  const performanceDivision = filtered.filter((s) =>
    ["suspension", "bike-setup", "custom-builds", "e-bike"].includes(s.slug),
  );

  const activeRiderHint = RIDER_FILTERS.find((r) => r.id === riderFilter)?.hint ?? "";

  return (
    <div className="space-y-16">
      {/* Rider-Discipline Filter Rail */}
      <div className="border-y border-[#3A3E40] py-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="mono-label text-[#89917A]">Filter By Riding Discipline</p>
            <p className="text-sm text-[#A7AAA5] mt-1">{activeRiderHint}</p>
          </div>
          <span className="mono-label text-[#A7AAA5]">
            {filtered.length} {filtered.length === 1 ? "Service" : "Services"} Available
          </span>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {RIDER_FILTERS.map((rf) => {
            const active = riderFilter === rf.id;
            return (
              <button
                key={rf.id}
                type="button"
                onClick={() => setRiderFilter(rf.id)}
                className={`px-4 py-2.5 text-xs tracking-[0.12em] uppercase transition-colors border ${
                  active
                    ? "bg-[#89917A] border-[#89917A] text-[#161819] font-medium"
                    : "bg-[#161819] border-[#3A3E40] text-[#F4F4F0] hover:border-[#89917A]"
                }`}
              >
                {rf.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 01 / Core Service Tiers — Editorial Horizontal Rows */}
      {routineTiers.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-2xl sm:text-3xl font-light text-[#F4F4F0]">
              01 / Routine &amp; Comprehensive Servicing
            </h2>
            <span className="mono-label text-[#A7AAA5] hidden sm:inline">
              Tiered Preventative Care
            </span>
          </div>

          <div className="border-t border-[#3A3E40] divide-y divide-[#3A3E40]">
            {routineTiers.map((service) => {
              const asset = getAsset(service.imageAssetId);
              return (
                <div
                  key={service.slug}
                  className="group py-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
                >
                  <Link
                    href={service.routePath}
                    className="md:col-span-3 relative aspect-[16/10] overflow-hidden border border-[#3A3E40] bg-[#161819]"
                  >
                    <Image
                      src={asset.src}
                      alt={asset.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 25vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </Link>

                  <div className="md:col-span-5 space-y-1.5">
                    <span className="mono-label text-[#89917A]">{service.code}</span>
                    <Link href={service.routePath} className="block">
                      <h3 className="text-2xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                        {service.name}
                      </h3>
                    </Link>
                    <p className="text-sm text-[#A7AAA5]">{service.shortTagline}</p>
                  </div>

                  <div className="md:col-span-2 flex md:flex-col items-baseline md:items-end justify-between gap-1">
                    <span className="text-2xl font-light text-[#F4F4F0]">
                      {formatPriceLabel(service.pricePence, service.priceType)}
                    </span>
                    <span className="inline-flex items-center gap-1 mono-label text-[#A7AAA5]">
                      <Clock className="h-3 w-3 text-[#89917A]" aria-hidden="true" />
                      ~{service.estimatedDurationMinutes}m
                    </span>
                  </div>

                  <div className="md:col-span-2 flex md:flex-col items-center md:items-end gap-3">
                    <Link
                      href={`/book?service=${service.slug}`}
                      className="inline-flex items-center gap-1.5 bg-[#89917A] px-5 py-2.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                    >
                      Book <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                    <Link
                      href={service.routePath}
                      className="mono-label text-[#A7AAA5] hover:text-[#F4F4F0]"
                    >
                      View Scope
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 02 / Specialist Mechanical Disciplines — 2-Column Photographic Feature */}
      {specialistRepairs.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-2xl sm:text-3xl font-light text-[#F4F4F0]">
              02 / Brakes, Drivetrain, Wheels &amp; Assembly
            </h2>
            <span className="mono-label text-[#A7AAA5] hidden sm:inline">
              Targeted Repairs
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {specialistRepairs.map((service) => {
              const asset = getAsset(service.imageAssetId);
              return (
                <div
                  key={service.slug}
                  className="group grid grid-cols-1 sm:grid-cols-12 border border-[#3A3E40] bg-[#161819] overflow-hidden hover:border-[#89917A] transition-colors"
                >
                  <Link
                    href={service.routePath}
                    className="sm:col-span-5 relative min-h-[180px] border-b sm:border-b-0 sm:border-r border-[#3A3E40] overflow-hidden"
                  >
                    <Image
                      src={asset.src}
                      alt={asset.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 22vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </Link>
                  <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="mono-label text-[#89917A]">{service.code}</span>
                        <span className="font-mono text-sm text-[#F4F4F0]">
                          {formatPriceLabel(service.pricePence, service.priceType)}
                        </span>
                      </div>
                      <Link href={service.routePath}>
                        <h3 className="text-xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                          {service.name}
                        </h3>
                      </Link>
                      <p className="text-xs sm:text-sm text-[#A7AAA5] leading-relaxed">
                        {service.shortTagline}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#3A3E40] flex items-center justify-between">
                      <span className="mono-label text-[#A7AAA5]">
                        ~{service.estimatedDurationMinutes} mins
                      </span>
                      <div className="flex items-center gap-4">
                        <Link
                          href={service.routePath}
                          className="mono-label text-[#A7AAA5] hover:text-[#F4F4F0]"
                        >
                          Scope
                        </Link>
                        <Link
                          href={`/book?service=${service.slug}`}
                          className="mono-label text-[#89917A] hover:text-[#F4F4F0] inline-flex items-center gap-1"
                        >
                          Book <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 03 / Performance & E-Bike Engineering */}
      {performanceDivision.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-2xl sm:text-3xl font-light text-[#F4F4F0]">
              03 / Performance, Suspension &amp; E-Bike Engineering
            </h2>
            <Link
              href="/performance"
              className="mono-label text-[#89917A] hover:text-[#F4F4F0] hidden sm:inline"
            >
              Performance Hub →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {performanceDivision.map((service) => {
              const asset = getAsset(service.imageAssetId);
              return (
                <Link
                  key={service.slug}
                  href={service.routePath}
                  className="group relative aspect-[4/5] overflow-hidden border border-[#3A3E40] bg-[#161819] hover:border-[#89917A] transition-colors"
                >
                  <Image
                    src={asset.src}
                    alt={asset.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 25vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div aria-hidden="true" className="absolute inset-0 editorial-scrim" />
                  <div className="relative z-10 flex h-full flex-col justify-between p-6">
                    <div className="flex items-center justify-between">
                      <span className="mono-label text-[#89917A]">
                        {formatPriceLabel(service.pricePence, service.priceType)}
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-[#F4F4F0]/70 group-hover:text-[#89917A]" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                        {service.name}
                      </h3>
                      <p className="text-xs text-[#A7AAA5] leading-relaxed">
                        {service.shortTagline}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, Clock } from "lucide-react";
import { BicycleType, ServiceCategory, ServiceItem } from "@/types/domain";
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

const CATEGORY_TABS: Array<{ id: "all" | ServiceCategory; label: string }> = [
  { id: "all", label: "All Categories" },
  { id: "core-servicing", label: "Routine & Comprehensive Tiers" },
  { id: "precision-repairs", label: "Brakes, Drivetrain & Wheels" },
  { id: "suspension", label: "Suspension" },
  { id: "performance-engineering", label: "Performance, Builds & E-Bike" },
];

function formatPriceLabel(pence: number, type: "fixed" | "from" | "quote"): string {
  if (type === "quote") return "Quote";
  const pounds = pence / 100;
  const formatted = Number.isInteger(pounds) ? `£${pounds}` : `£${pounds.toFixed(2)}`;
  return type === "from" ? `From ${formatted}` : formatted;
}

export function ServiceCatalogueClient({ services }: Props) {
  const [riderFilter, setRiderFilter] = useState<"all" | BicycleType>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | ServiceCategory>("all");

  const filtered = useMemo(() => {
    return services.filter((svc) => {
      const matchesRider =
        riderFilter === "all" || svc.eligibleBicycleTypes.includes(riderFilter);
      const matchesCategory =
        categoryFilter === "all" || svc.category === categoryFilter;
      return matchesRider && matchesCategory;
    });
  }, [services, riderFilter, categoryFilter]);

  const activeRiderHint =
    RIDER_FILTERS.find((r) => r.id === riderFilter)?.hint ?? "";

  return (
    <div className="space-y-12">
      {/* Rider Entry Points */}
      <div className="border border-[#3A3E40] bg-[#161819] p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="mono-label text-[#89917A]">Find Services By Riding Discipline</p>
            <p className="text-sm text-[#A7AAA5] mt-1">{activeRiderHint}</p>
          </div>
          <span className="mono-label text-[#A7AAA5]">
            {filtered.length} {filtered.length === 1 ? "Service" : "Services"} Shown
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
                    : "bg-[#202324] border-[#3A3E40] text-[#F4F4F0] hover:border-[#89917A]"
                }`}
              >
                {rf.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 pt-3 border-t border-[#3A3E40]">
          {CATEGORY_TABS.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3 py-1.5 mono-label transition-colors ${
                  active
                    ? "text-[#89917A] border-b border-[#89917A]"
                    : "text-[#A7AAA5] hover:text-[#F4F4F0]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Photographic Service Grid */}
      {filtered.length === 0 ? (
        <div className="border border-[#3A3E40] bg-[#292C2D] p-12 text-center space-y-4">
          <p className="text-lg font-light text-[#F4F4F0]">
            No services match that exact combination.
          </p>
          <button
            type="button"
            onClick={() => {
              setRiderFilter("all");
              setCategoryFilter("all");
            }}
            className="inline-flex items-center gap-2 border border-[#F4F4F0]/40 px-5 py-2.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((service) => {
            const asset = getAsset(service.imageAssetId);
            return (
              <div
                key={service.slug}
                className="group border border-[#3A3E40] bg-[#292C2D] flex flex-col justify-between transition-colors duration-300 hover:border-[#89917A]"
              >
                <div>
                  <Link
                    href={service.routePath}
                    className="relative block aspect-[16/10] w-full overflow-hidden border-b border-[#3A3E40] bg-[#161819]"
                  >
                    <Image
                      src={asset.src}
                      alt={asset.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <div aria-hidden="true" className="absolute inset-0 editorial-scrim opacity-75" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
                      <span className="mono-label text-[#89917A]">{service.code}</span>
                      <span className="font-mono text-sm font-medium text-[#F4F4F0] bg-[#161819]/85 px-2.5 py-1 border border-[#3A3E40]">
                        {formatPriceLabel(service.pricePence, service.priceType)}
                      </span>
                    </div>
                  </Link>

                  <div className="p-6 sm:p-7 space-y-3">
                    <Link href={service.routePath} className="block">
                      <h2 className="text-xl sm:text-2xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors flex items-center justify-between gap-2">
                        <span>{service.name}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#A7AAA5] group-hover:text-[#89917A]" aria-hidden="true" />
                      </h2>
                    </Link>
                    <p className="text-sm text-[#A7AAA5] leading-relaxed">
                      {service.shortTagline}
                    </p>
                  </div>
                </div>

                <div className="px-6 sm:px-7 pb-6 pt-4 border-t border-[#3A3E40] flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5 mono-label text-[#A7AAA5]">
                    <Clock className="h-3.5 w-3.5 text-[#89917A]" aria-hidden="true" />
                    ~{service.estimatedDurationMinutes} mins
                  </span>
                  <div className="flex items-center gap-4">
                    <Link
                      href={service.routePath}
                      className="mono-label text-[#A7AAA5] hover:text-[#F4F4F0] transition-colors"
                    >
                      Scope
                    </Link>
                    <Link
                      href={`/book?service=${service.slug}`}
                      className="inline-flex items-center gap-1.5 mono-label text-[#89917A] hover:text-[#F4F4F0] transition-colors"
                    >
                      Book <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

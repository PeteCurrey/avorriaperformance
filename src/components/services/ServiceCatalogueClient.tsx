"use client";

import Link from "next/link";
import { useState } from "react";
import { priceLabel } from "@/data/services";
import type { BicycleType, ServiceItem } from "@/types/domain";

const BIKES: Array<{ id: "all" | BicycleType; label: string }> = [
  { id: "all", label: "Any bike" },
  { id: "road", label: "Road" },
  { id: "mountain", label: "Mountain" },
  { id: "gravel", label: "Gravel" },
  { id: "hybrid-commuter", label: "Commuter" },
  { id: "e-bike", label: "E-bike" },
];

const GROUPS = [
  { title: "Full services", slugs: ["essential-check", "essential-service", "standard-service", "complete-service", "performance-overhaul"] },
  { title: "Single jobs", slugs: ["repairs", "brake-bleeding", "drivetrain", "wheel-and-bearing", "bike-assembly"] },
  { title: "Specialist work", slugs: ["suspension", "bike-setup", "custom-builds", "e-bike"] },
];

export function ServiceCatalogueClient({ services }: { services: ServiceItem[] }) {
  const [bike, setBike] = useState<"all" | BicycleType>("all");
  const shown = services.filter((s) => bike === "all" || s.eligibleBicycleTypes.includes(bike));

  return (
    <div>
      <div role="group" aria-label="Show services for" className="flex flex-wrap gap-2">
        {BIKES.map((b) => (
          <button
            key={b.id}
            type="button"
            aria-pressed={bike === b.id}
            onClick={() => setBike(b.id)}
            className={`min-h-11 rounded-[3px] border px-4 font-semibold transition-colors ${
              bike === b.id ? "border-ink bg-invert text-page" : "border-line bg-raised hover:border-ink"
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      {GROUPS.map((g) => {
        const rows = shown.filter((s) => g.slugs.includes(s.slug));
        if (!rows.length) return null;
        return (
          <section key={g.title} className="mt-14 grid gap-6 lg:grid-cols-[1fr_2.4fr] lg:gap-12">
            <h2 className="font-display text-3xl">{g.title}</h2>
            <ul className="border-t border-ink">
              {rows.map((s) => (
                <li
                  key={s.slug}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 border-b border-line py-5 sm:grid-cols-[1fr_auto_auto]"
                >
                  <div>
                    <Link href={s.routePath} className="font-display text-xl underline-offset-4 hover:underline">
                      {s.name}
                    </Link>
                    <p className="mt-1 text-muted">{s.shortTagline}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-display text-xl">{priceLabel(s)}</span>
                    {s.estimatedDurationMinutes > 0 && <span className="block text-sm text-muted">{s.estimatedDurationMinutes} min</span>}
                  </div>
                  <Link
                    href={`/book?service=${s.slug}`}
                    aria-label={`Book ${s.name}`}
                    className="btn btn-outline col-span-2 sm:col-span-1"
                  >
                    Book
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

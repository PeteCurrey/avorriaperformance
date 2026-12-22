import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getPublishedAreas } from "@/data/areas";
import { formatGBP } from "@/data/services";

export const metadata: Metadata = {
  title: "Service Areas — South Yorkshire & East Midlands",
  description:
    "Mobile bicycle servicing across Sheffield, Rotherham, Doncaster, Barnsley, Chesterfield, Worksop, Nottingham and Derby.",
  alternates: { canonical: "/areas" },
};

export default function AreasPage() {
  const areas = getPublishedAreas();

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Areas" }]} />

      <div className="max-w-3xl space-y-5 pb-12 border-b border-[#3A3E40]">
        <p className="mono-label text-[#89917A]">Geographic Coverage</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          South Yorkshire &amp; East Midlands.
        </h1>
        <p className="text-[#A7AAA5] leading-relaxed">
          Avorria operates across eight launch towns and cities with transparent zone-based travel
          rules. Our long-term ambition is a national mobile workshop network, but we only publish
          and accept bookings where our mobile units actively operate.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
        {areas.map((area) => (
          <Link
            key={area.slug}
            href={`/areas/${area.slug}`}
            className="group border border-[#3A3E40] bg-[#292C2D] p-8 flex flex-col justify-between gap-6 hover:border-[#F4F4F0]/40 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="mono-label text-[#A7AAA5]">{area.region}</span>
                <span className="mono-label text-[#89917A]">
                  {area.travelFeePence === 0
                    ? "Zone A · £0 Travel"
                    : `${area.zone.toUpperCase()} · ${formatGBP(area.travelFeePence)} Travel`}
                </span>
              </div>
              <h2 className="text-2xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                {area.name}
              </h2>
              <p className="text-sm text-[#A7AAA5] leading-relaxed">{area.summary}</p>
              <p className="mono-label text-[#A7AAA5] pt-1">
                Postcodes: {area.postcodePrefixes.slice(0, 8).join(", ")}
                {area.postcodePrefixes.length > 8 ? "…" : ""}
              </p>
            </div>
            <span className="mono-label text-[#F4F4F0] inline-flex items-center gap-2">
              View Local Coverage <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

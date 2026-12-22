import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getAsset } from "@/data/assets";

export const metadata: Metadata = {
  title: "The Mobile Workshop — Mercedes-Benz Sprinter L3H2",
  description:
    "Discover Avorria's Mercedes-Benz Sprinter L3H2 long-wheelbase high-roof mobile bicycle workshop, engineered to Velofix-level fitout standards.",
  alternates: { canonical: "/mobile-workshop" },
};

export default function MobileWorkshopPage() {
  const vanAsset = getAsset("sprinter-van");

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Mobile Workshop" }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="mono-label text-[#89917A]">Mobile Workshop Architecture</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
            Workshop precision, delivered to your kerbside.
          </h1>
          <p className="text-[#A7AAA5] leading-relaxed">
            Built on a Mercedes-Benz Sprinter L3H2 long-wheelbase, high-roof platform in matte
            graphite with muted sage technical graphics and all-terrain capability, each Avorria
            unit is engineered for clean, self-contained servicing at residential driveways,
            workplace car parks and trailheads.
          </p>
          <ul className="space-y-3 text-sm text-[#F4F4F0] pt-2">
            {[
              "Mercedes-Benz Sprinter L3H2 internal standing-height engineering bay",
              "Calibrated digital & click-type torque wrenches (2 Nm – 50 Nm)",
              "Dedicated Shimano, SRAM, Campagnolo and Magura hydraulic bleed kits",
              "Precision wheel truing stand and derailleur hanger alignment gauge",
              "Eco-conscious drivetrain degreasing and clean containment",
              "Digital inspection logging for your Avorria Bike Passport",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3">
                <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="pt-4">
            <Link
              href="/book"
              className="inline-flex items-center gap-2 bg-[#89917A] px-7 py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
            >
              Book Mobile Workshop <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-[16/10] border border-[#3A3E40] bg-[#161819]">
            <Image
              src={vanAsset.src}
              alt={vanAsset.alt}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="grid grid-cols-3 gap-4 border border-[#3A3E40] bg-[#292C2D] p-5">
            <div>
              <p className="mono-label text-[#89917A]">Chassis</p>
              <p className="text-xs text-[#F4F4F0] mt-1">Sprinter L3H2</p>
            </div>
            <div>
              <p className="mono-label text-[#89917A]">Finish</p>
              <p className="text-xs text-[#F4F4F0] mt-1">Matte Graphite / Sage</p>
            </div>
            <div>
              <p className="mono-label text-[#89917A]">Fitout Standard</p>
              <p className="text-xs text-[#F4F4F0] mt-1">Self-Contained Bay</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

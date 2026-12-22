import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getPublishedServices, formatGBP } from "@/data/services";
import { getAsset } from "@/data/assets";

export const metadata: Metadata = {
  title: "Performance Engineering",
  description:
    "Suspension setup and servicing, precision bike setup, custom frame-up builds and e-bike mechanical care by Avorria.",
  alternates: { canonical: "/performance" },
};

const PERF_SLUGS = ["suspension", "bike-setup", "custom-builds", "e-bike", "performance-overhaul"];

export default function PerformancePage() {
  const services = getPublishedServices().filter((s) => PERF_SLUGS.includes(s.slug));

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Performance" }]} />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12 border-b border-[#3A3E40]">
        <div className="max-w-3xl space-y-4">
          <p className="mono-label text-[#89917A]">Avorria Performance Division</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
            Performance engineering &amp; specialist care.
          </h1>
          <p className="text-[#A7AAA5] leading-relaxed">
            Dedicated engineering services for riders seeking exact suspension baselines, ergonomic
            calibration, frame-up custom builds and high-torque e-bike mechanical care.
          </p>
        </div>
        <Link
          href="/book"
          className="group inline-flex items-center justify-center gap-2 bg-[#89917A] px-7 py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors shrink-0"
        >
          <span>Request Specialist Booking</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-7">
        {services.map((item) => {
          const asset = getAsset(item.imageAssetId);
          return (
            <Link
              key={item.slug}
              href={item.routePath}
              className="group border border-[#3A3E40] bg-[#292C2D] overflow-hidden flex flex-col justify-between hover:border-[#89917A] transition-colors"
            >
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#3A3E40] bg-[#161819]">
                  <Image
                    src={asset.src}
                    alt={asset.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  <div aria-hidden="true" className="absolute inset-0 editorial-scrim opacity-75" />
                  <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between">
                    <span className="mono-label text-[#89917A]">{item.code}</span>
                    <span className="font-mono text-sm text-[#F4F4F0] bg-[#161819]/85 px-2.5 py-1 border border-[#3A3E40]">
                      {item.priceType === "from" ? "From " : ""}
                      {formatGBP(item.pricePence)}
                    </span>
                  </div>
                </div>

                <div className="p-7 sm:p-8 space-y-3">
                  <h2 className="text-2xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors flex items-center justify-between">
                    <span>{item.name}</span>
                    <ArrowUpRight className="h-4 w-4 text-[#A7AAA5] group-hover:text-[#89917A]" aria-hidden="true" />
                  </h2>
                  <p className="text-sm text-[#A7AAA5] leading-relaxed">{item.description}</p>
                </div>
              </div>

              <div className="px-7 sm:px-8 pb-7 pt-4 border-t border-[#3A3E40] flex items-center justify-between">
                <span className="mono-label text-[#A7AAA5]">
                  Est. {item.estimatedDurationMinutes} mins
                </span>
                <span className="mono-label text-[#89917A] inline-flex items-center gap-2">
                  Explore Specification <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

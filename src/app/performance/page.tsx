import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getPublishedServices, formatGBP } from "@/data/services";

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

      <div className="max-w-3xl space-y-5 pb-12 border-b border-[#3A3E40]">
        <p className="mono-label text-[#89917A]">Avorria Performance Division</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Performance engineering &amp; specialist care.
        </h1>
        <p className="text-[#A7AAA5] leading-relaxed">
          Dedicated engineering services for riders seeking exact suspension baselines, ergonomic
          calibration, frame-up custom builds and high-torque e-bike mechanical care.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        {services.map((item) => (
          <Link
            key={item.slug}
            href={item.routePath}
            className="group border border-[#3A3E40] bg-[#292C2D] p-8 flex flex-col justify-between gap-6 hover:border-[#F4F4F0]/40 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="mono-label text-[#A7AAA5]">{item.code}</span>
                <span className="font-mono text-sm text-[#F4F4F0]">
                  {item.priceType === "from" ? "From " : ""}
                  {formatGBP(item.pricePence)}
                </span>
              </div>
              <h2 className="text-2xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                {item.name}
              </h2>
              <p className="text-sm text-[#A7AAA5] leading-relaxed">{item.description}</p>
            </div>
            <span className="mono-label text-[#F4F4F0] inline-flex items-center gap-2 group-hover:text-[#89917A]">
              Explore Specification <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, AlertCircle, Clock, ShieldCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getServiceBySlug, formatGBP } from "@/data/services";
import { getAsset } from "@/data/assets";

const PERF_DETAIL_SLUGS = ["suspension", "bike-setup", "custom-builds", "e-bike"];

export function generateStaticParams() {
  return PERF_DETAIL_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) return {};
  return {
    title: service.name,
    description: service.description,
    alternates: { canonical: service.routePath },
  };
}

export default async function PerformanceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service || !PERF_DETAIL_SLUGS.includes(slug)) {
    notFound();
  }

  const asset = getAsset(service.imageAssetId);

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs
        items={[
          { label: "Performance", href: "/performance" },
          { label: service.name },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 pb-16 border-b border-[#3A3E40] lg:items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="mono-label text-[#89917A]">{service.code}</span>
            <span className="inline-flex items-center gap-1.5 mono-label text-[#A7AAA5]">
              <Clock className="h-3.5 w-3.5 text-[#89917A]" aria-hidden="true" />
              Est. {service.estimatedDurationMinutes} mins
            </span>
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[54px] leading-[1.06] text-[#F4F4F0]">
            {service.name}
          </h1>
          <p className="text-base sm:text-lg text-[#A7AAA5] leading-relaxed">
            {service.description}
          </p>

          <div className="border border-[#3A3E40] bg-[#161819] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <p className="mono-label text-[#A7AAA5]">Indicative Price</p>
              <p className="text-3xl font-light text-[#F4F4F0] mt-1">
                {service.priceType === "from" ? "From " : ""}
                {formatGBP(service.pricePence)}
              </p>
            </div>
            <Link
              href={`/book?service=${service.slug}`}
              className="group inline-flex items-center justify-center gap-2 bg-[#89917A] px-7 py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors shrink-0"
            >
              <span>Request Appointment</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>

          <p className="flex items-start gap-2 text-xs text-[#A7AAA5]">
            <ShieldCheck className="h-4 w-4 text-[#89917A] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              All specialist settings, tolerances and fitted components are logged to your Digital
              Bike Passport.
            </span>
          </p>
        </div>

        <div className="lg:col-span-6 relative aspect-[4/3] border border-[#3A3E40] bg-[#161819] overflow-hidden">
          <Image
            src={asset.src}
            alt={asset.alt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-16">
        <div className="lg:col-span-7 space-y-6">
          <div>
            <p className="mono-label text-[#89917A] mb-2">Engineering Specification</p>
            <h2 className="text-2xl sm:text-3xl font-light text-[#F4F4F0]">Engineering Scope</h2>
          </div>
          <ul className="space-y-3 text-sm sm:text-base text-[#F4F4F0]">
            {service.includedChecks.map((check) => (
              <li key={check} className="flex items-start gap-3 border-b border-[#3A3E40] pb-3.5">
                <Check className="h-4 w-4 text-[#89917A] mt-1 shrink-0" aria-hidden="true" />
                <span>{check}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
            <h2 className="text-xl font-light text-[#F4F4F0]">
              Technical Boundaries &amp; Exclusions
            </h2>
            <ul className="space-y-3 text-sm text-[#A7AAA5]">
              {service.serviceExclusions.map((exc) => (
                <li key={exc} className="flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 text-[#A7AAA5] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{exc}</span>
                </li>
              ))}
            </ul>
          </div>

          {service.optionalExtras.length > 0 && (
            <div className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
              <h2 className="text-xl font-light text-[#F4F4F0]">Configurable Options</h2>
              <ul className="space-y-3.5">
                {service.optionalExtras.map((extra) => (
                  <li
                    key={extra.id}
                    className="text-sm border-b border-[#3A3E40] pb-3.5 last:border-0 last:pb-0"
                  >
                    <div className="flex justify-between gap-2">
                      <span className="text-[#F4F4F0]">{extra.name}</span>
                      <span className="font-mono text-[#89917A]">
                        {extra.pricePence > 0 ? `+${formatGBP(extra.pricePence)}` : "Standalone"}
                      </span>
                    </div>
                    <p className="text-xs text-[#A7AAA5] mt-1">{extra.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, AlertCircle } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getServiceBySlug, getPublishedServices, formatGBP } from "@/data/services";
import { getAsset } from "@/data/assets";
import { JsonLd } from "@/components/seo/JsonLd";

const SERVICE_SLUGS = [
  "essential-check",
  "essential-service",
  "complete-service",
  "performance-overhaul",
  "brake-bleeding",
  "drivetrain",
  "wheel-and-bearing",
  "bike-assembly",
];

export function generateStaticParams() {
  return SERVICE_SLUGS.map((slug) => ({ slug }));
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

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service || !SERVICE_SLUGS.includes(slug)) {
    notFound();
  }

  const asset = getAsset(service.imageAssetId);
  const related = getPublishedServices()
    .filter((s) => s.slug !== service.slug)
    .slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.description,
    provider: {
      "@type": "LocalBusiness",
      name: "AVORRIA",
    },
    offers: {
      "@type": "Offer",
      price: (service.pricePence / 100).toFixed(2),
      priceCurrency: "GBP",
    },
  };

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <JsonLd data={jsonLd} />
      <Breadcrumbs
        items={[
          { label: "Services", href: "/services" },
          { label: service.name },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-16 border-b border-[#3A3E40]">
        <div className="lg:col-span-6 space-y-6">
          <div className="flex items-center gap-4">
            <span className="mono-label text-[#89917A]">{service.code}</span>
            <span className="mono-label text-[#A7AAA5]">
              Est. {service.estimatedDurationMinutes} mins
            </span>
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
            {service.name}
          </h1>
          <p className="text-lg text-[#A7AAA5] leading-relaxed">{service.description}</p>

          <div className="border border-[#3A3E40] bg-[#292C2D] p-6 flex items-center justify-between">
            <div>
              <p className="mono-label text-[#A7AAA5]">Indicative Labour Price</p>
              <p className="text-3xl font-light text-[#F4F4F0] mt-1">
                {service.priceType === "from" ? "From " : ""}
                {formatGBP(service.pricePence)}
              </p>
            </div>
            <Link
              href={`/book?service=${service.slug}`}
              className="inline-flex items-center gap-2 bg-[#89917A] px-6 py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
            >
              Book This Service <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <p className="text-xs text-[#A7AAA5]">
            Eligible bicycles: {service.eligibleBicycleTypes.join(", ")}. Parts and additional work
            are quoted separately for customer approval.
          </p>
        </div>

        <div className="lg:col-span-6 relative aspect-[4/3] border border-[#3A3E40] bg-[#292C2D]">
          <Image
            src={asset.src}
            alt={asset.alt}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 py-16 border-b border-[#3A3E40]">
        <div className="lg:col-span-7 space-y-6">
          <h2 className="text-2xl font-light text-[#F4F4F0]">Included Scope &amp; Checks</h2>
          <ul className="space-y-3 text-sm text-[#F4F4F0]">
            {service.includedChecks.map((check) => (
              <li key={check} className="flex items-start gap-3 border-b border-[#3A3E40] pb-3">
                <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                <span>{check}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 space-y-8">
          <div className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
            <h2 className="text-xl font-light text-[#F4F4F0]">Service Exclusions</h2>
            <ul className="space-y-2.5 text-sm text-[#A7AAA5]">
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
              <h2 className="text-xl font-light text-[#F4F4F0]">Optional Extras</h2>
              <ul className="space-y-3">
                {service.optionalExtras.map((extra) => (
                  <li key={extra.id} className="flex items-start justify-between gap-4 text-sm border-b border-[#3A3E40] pb-3 last:border-0 last:pb-0">
                    <div>
                      <p className="text-[#F4F4F0]">{extra.name}</p>
                      <p className="text-xs text-[#A7AAA5]">{extra.description}</p>
                    </div>
                    <span className="font-mono text-[#F4F4F0] shrink-0">
                      +{formatGBP(extra.pricePence)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="pt-14">
        <h2 className="mono-label text-[#A7AAA5] mb-6">Related Services</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {related.map((item) => (
            <Link
              key={item.slug}
              href={item.routePath}
              className="border border-[#3A3E40] bg-[#292C2D] p-6 hover:border-[#F4F4F0]/40 transition-colors"
            >
              <p className="mono-label text-[#A7AAA5]">{item.code}</p>
              <h3 className="mt-2 text-lg font-light text-[#F4F4F0]">{item.name}</h3>
              <p className="mt-2 font-mono text-sm text-[#89917A]">{formatGBP(item.pricePence)}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

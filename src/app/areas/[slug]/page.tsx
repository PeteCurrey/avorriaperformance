import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MapPin } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getAreaBySlug, getPublishedAreas } from "@/data/areas";
import { formatGBP } from "@/data/services";

export function generateStaticParams() {
  return getPublishedAreas().map((area) => ({ slug: area.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const area = getAreaBySlug(slug);
  if (!area) return {};
  return {
    title: `Mobile Bicycle Servicing in ${area.name}`,
    description: `${area.summary} ${area.leadTimeDescription}`,
    alternates: { canonical: `/areas/${area.slug}` },
  };
}

export default async function AreaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const area = getAreaBySlug(slug);
  if (!area) notFound();

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs
        items={[
          { label: "Areas", href: "/areas" },
          { label: area.name },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-16 border-b border-[#3A3E40]">
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center gap-3">
            <MapPin className="h-4 w-4 text-[#89917A]" aria-hidden="true" />
            <span className="mono-label text-[#A7AAA5]">
              {area.region} · {area.zone.toUpperCase()}
            </span>
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
            Mobile bicycle servicing in {area.name}.
          </h1>
          <p className="text-lg text-[#A7AAA5] leading-relaxed">{area.summary}</p>
          <p className="text-sm text-[#F4F4F0] leading-relaxed">{area.localContext}</p>
          <p className="text-sm text-[#A7AAA5] leading-relaxed">{area.workshopNotes}</p>

          <div className="pt-4">
            <Link
              href="/book"
              className="inline-flex items-center gap-2 bg-[#89917A] px-7 py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
            >
              Book in {area.name} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
            <p className="mono-label text-[#89917A]">Zone &amp; Dispatch Terms</p>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-[#3A3E40] pb-2">
                <span className="text-[#A7AAA5]">Travel Contribution</span>
                <span className="font-mono text-[#F4F4F0]">
                  {area.travelFeePence === 0 ? "£0 (Free)" : formatGBP(area.travelFeePence)}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#3A3E40] pb-2">
                <span className="text-[#A7AAA5]">Minimum Booking Value</span>
                <span className="font-mono text-[#F4F4F0]">
                  {formatGBP(area.minimumBookingPence)}
                </span>
              </div>
              <p className="text-xs text-[#A7AAA5] pt-1">{area.leadTimeDescription}</p>
            </div>
          </div>

          <div className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
            <p className="mono-label text-[#A7AAA5]">Covered Postcode Prefixes</p>
            <div className="flex flex-wrap gap-2">
              {area.postcodePrefixes.map((prefix) => (
                <span
                  key={prefix}
                  className="border border-[#3A3E40] bg-[#202324] px-2.5 py-1 font-mono text-xs text-[#F4F4F0]"
                >
                  {prefix}
                </span>
              ))}
            </div>
            <p className="mono-label text-[#A7AAA5] pt-3">Key Riding Corridors</p>
            <ul className="text-sm text-[#F4F4F0] space-y-1">
              {area.popularCorridors.map((corridor) => (
                <li key={corridor}>· {corridor}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

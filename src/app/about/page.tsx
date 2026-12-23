import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

export const metadata: Metadata = {
  title: "About Avorria",
  description:
    "Avorria is a standalone mobile bicycle servicing and performance engineering business launching in South Yorkshire and the East Midlands.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "About" }]} />

      <div className="max-w-3xl space-y-6">
        <p className="mono-label text-[#89917A]">About Avorria</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Built to raise the standard of mobile bicycle engineering.
        </h1>
        <p className="text-lg text-[#A7AAA5] leading-relaxed">
          Avorria is a standalone new venture dedicated exclusively to mobile bicycle servicing,
          preventative maintenance and performance engineering.
        </p>
      </div>

      <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-10 border-t border-[#3A3E40] pt-14">
        <div className="space-y-4">
          <p className="mono-label text-[#A7AAA5]">Operational Focus</p>
          <h2 className="text-2xl font-light text-[#F4F4F0]">
            Starting in South Yorkshire &amp; the East Midlands.
          </h2>
          <p className="text-sm text-[#A7AAA5] leading-relaxed">
            Our initial launch network covers Sheffield, Rotherham, Doncaster, Barnsley,
            Chesterfield, Worksop, Nottingham and Derby. Our ambition is to establish a scalable
            national mobile workshop network over time—while being completely transparent today
            about where our workshops actively operate.
          </p>
        </div>

        <div className="space-y-4">
          <p className="mono-label text-[#A7AAA5]">Why Avorria · Standards &amp; Trust</p>
          <h2 className="text-2xl font-light text-[#F4F4F0]">
            Clear pricing, honest scope, and documented work.
          </h2>
          <p className="text-sm text-[#A7AAA5] leading-relaxed">
            Every bicycle serviced by Avorria receives calibrated torque checks, clean
            workshop procedures, explicit customer approval before any extra parts are fitted, and a
            structured Digital Bike Passport record. We operate with full transparency—without
            inflated claims or hidden workshop charges.
          </p>
        </div>
      </div>

      <div className="mt-14 border border-[#3A3E40] bg-[#292C2D] p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-light text-[#F4F4F0]">Ready to experience Avorria?</h2>
          <p className="text-sm text-[#A7AAA5] mt-1">
            Explore our service tiers or request a mobile workshop visit at your door.
          </p>
        </div>
        <Link
          href="/book"
          className="inline-flex items-center justify-center gap-2 bg-[#89917A] px-7 py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors shrink-0"
        >
          Book Your Service <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

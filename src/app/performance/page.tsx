import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getServiceBySlug, formatGBP } from "@/data/services";
import { getAsset } from "@/data/assets";
import { HeroEntrance, ImageMaskReveal, RevealSection } from "@/components/motion/MotionPrimitives";

export const metadata: Metadata = {
  title: "The Performance Lab — Specialist Bicycle Engineering",
  description:
    "Avorria Performance Lab: suspension setup and servicing, bike geometry and rider setup, custom frame-up builds, drivetrain optimisation and e-bike engineering.",
  alternates: { canonical: "/performance" },
};

const PERFORMANCE_DIVISIONS = [
  {
    index: "01",
    slug: "suspension",
    division: "Suspension Engineering",
    annotation: "SAG · DAMPING · LOWER-LEG · AIR-CAN",
    specs: [
      { label: "Baseline Calibration", value: "Rider-weight sag (20%–30%) & rebound clicks" },
      { label: "Service Depth", value: "Lower-leg bath oil flush & air-can seal service" },
    ],
    assetId: "service-suspension",
  },
  {
    index: "02",
    slug: "bike-setup",
    division: "Bike Geometry & Rider Setup",
    annotation: "POSTURE · CLEAT ALIGNMENT · COCKPIT",
    specs: [
      { label: "Contact Points", value: "Saddle height, fore-aft, cleat float & stance" },
      { label: "Documentation", value: "Millimetre geometry coordinates saved to Passport" },
    ],
    assetId: "service-performance",
  },
  {
    index: "03",
    slug: "custom-builds",
    division: "Custom Frame-Up Builds",
    annotation: "FRAME PREP · INTERNAL ROUTING · BUILD SHEET",
    specs: [
      { label: "Torque Audit", value: "2 Nm – 50 Nm calibrated fastener verification" },
      { label: "Provenance", value: "Full Avorria Digital Build Record issued" },
    ],
    assetId: "hero-workshop",
  },
  {
    index: "04",
    slug: "performance-overhaul",
    division: "Drivetrain & Overhaul Optimisation",
    annotation: "STRIP-DOWN · ULTRASONIC · HYDRAULIC BLEED",
    specs: [
      { label: "Tolerance Check", value: "0.5% / 0.75% chain wear & hanger alignment" },
      { label: "Optional Prep", value: "Low-friction hot-melt / precision chain wax" },
    ],
    assetId: "service-drivetrain",
  },
  {
    index: "05",
    slug: "e-bike",
    division: "E-Bike Mechanical Engineering",
    annotation: "HIGH-TORQUE DRIVETRAIN · HEAVY-DUTY BRAKING",
    specs: [
      { label: "Supported Systems", value: "Bosch, Shimano Steps, Mahle & Fazua platforms" },
      { label: "Safety Protocol", value: "Motor mount torque & sealed battery terminal check" },
    ],
    assetId: "service-ebike",
  },
];

export default function PerformancePage() {
  const heroAsset = getAsset("service-performance");

  return (
    <>
      <section className="relative border-b border-[#3A3E40] bg-[#161819] overflow-hidden">
        <HeroEntrance className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div data-hero-item>
            <Breadcrumbs items={[{ label: "Performance Lab" }]} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:items-center">
            <div className="lg:col-span-6 space-y-6">
              <p data-hero-item className="mono-label text-[#89917A]">
                02 / The Performance Lab
              </p>
              <h1
                data-hero-item
                className="font-editorial text-4xl sm:text-6xl leading-[1.02] text-[#F4F4F0]"
              >
                Specialist bicycle setup and suspension care.
              </h1>
              <p data-hero-item className="text-base sm:text-lg text-[#A7AAA5] leading-relaxed">
                The Performance Lab is Avorria’s specialist engineering division—dedicated to
                suspension dynamics, rider ergonomics, bespoke frame-up builds, drivetrain
                efficiency and e-bike mechanical care.
              </p>
              <div data-hero-item className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/book"
                  className="group inline-flex items-center gap-3 bg-[#89917A] px-7 py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                >
                  <span>Book Performance Lab</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <Link
                  href="/passport"
                  className="inline-flex items-center border border-[#F4F4F0]/40 px-6 py-4 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  Inspect Build &amp; Performance Records
                </Link>
              </div>
            </div>

            <div data-hero-item className="lg:col-span-6">
              <div className="relative aspect-[4/3] border border-[#3A3E40] bg-[#202324] overflow-hidden">
                <Image
                  src={heroAsset.src}
                  alt={heroAsset.alt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </HeroEntrance>
      </section>

      <section className="bg-[#202324]">
        <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 divide-y divide-[#3A3E40]">
          {PERFORMANCE_DIVISIONS.map((div, idx) => {
            const service = getServiceBySlug(div.slug);
            if (!service) return null;
            const asset = getAsset(div.assetId);
            const imageLeft = idx % 2 === 1;

            return (
              <RevealSection key={div.slug} className="py-16 sm:py-24">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 lg:items-center">
                  <div
                    data-reveal
                    className={`lg:col-span-6 ${imageLeft ? "lg:order-1" : "lg:order-2"}`}
                  >
                    <ImageMaskReveal className="relative aspect-[4/3] border border-[#3A3E40] bg-[#161819]">
                      <Image
                        src={asset.src}
                        alt={asset.alt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </ImageMaskReveal>
                  </div>

                  <div
                    data-reveal
                    className={`lg:col-span-6 space-y-6 ${imageLeft ? "lg:order-2" : "lg:order-1"}`}
                  >
                    <div className="flex items-center justify-between border-b border-[#3A3E40] pb-4">
                      <span className="font-editorial text-4xl text-[#89917A]">{div.index}</span>
                      <span className="mono-label text-[#A7AAA5]">{div.annotation}</span>
                    </div>

                    <div className="space-y-3">
                      <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
                        {div.division}
                      </h2>
                      <p className="text-sm sm:text-base text-[#A7AAA5] leading-relaxed">
                        {service.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border border-[#3A3E40] bg-[#161819] p-4">
                      {div.specs.map((spec) => (
                        <div key={spec.label}>
                          <p className="mono-label text-[#89917A]">{spec.label}</p>
                          <p className="text-xs text-[#F4F4F0] mt-1">{spec.value}</p>
                        </div>
                      ))}
                    </div>

                    <ul className="space-y-2 text-sm text-[#F4F4F0]">
                      {service.includedChecks.slice(0, 3).map((check) => (
                        <li key={check} className="flex items-start gap-2.5">
                          <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{check}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-4 border-t border-[#3A3E40] flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="mono-label text-[#A7AAA5]">Indicative Labour</p>
                        <p className="text-2xl font-light text-[#F4F4F0]">
                          {service.priceType === "from" ? "From " : ""}
                          {formatGBP(service.pricePence)}
                          <span className="text-xs text-[#A7AAA5]">
                            {" "}
                            · ~{service.estimatedDurationMinutes} mins
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <Link
                          href={service.routePath}
                          className="border border-[#F4F4F0]/40 px-5 py-3 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                        >
                          Specification
                        </Link>
                        <Link
                          href={`/book?service=${service.slug}`}
                          className="group inline-flex items-center gap-2 bg-[#89917A] px-5 py-3 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                        >
                          <span>Book</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </RevealSection>
            );
          })}
        </div>
      </section>
    </>
  );
}

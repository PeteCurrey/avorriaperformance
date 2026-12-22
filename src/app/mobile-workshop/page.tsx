import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getAsset } from "@/data/assets";
import { SERVICE_AREAS } from "@/data/areas";
import { formatGBP } from "@/data/services";
import { HeroEntrance, RevealSection } from "@/components/motion/MotionPrimitives";
import {
  PinnedWorkshopSequence,
  WorkshopStage,
} from "@/components/workshop/PinnedWorkshopSequence";

export const metadata: Metadata = {
  title: "The Mobile Workshop — Mercedes-Benz Sprinter L3H2",
  description:
    "Discover Avorria's Mercedes-Benz Sprinter L3H2 long-wheelbase high-roof mobile bicycle workshop, engineered for self-contained precision servicing.",
  alternates: { canonical: "/mobile-workshop" },
};

const EXPERIENCE_STEPS = [
  {
    index: "01",
    title: "Arrival & Direct Handover",
    detail:
      "Your technician arrives at your driveway, workplace car park or trailhead and discusses shifting feel, brake modulation or suspension concerns directly with you.",
  },
  {
    index: "02",
    title: "Self-Contained Execution",
    detail:
      "All work is performed inside the climate-lit Sprinter L3H2 bay using calibrated torque tooling, clean drivetrain containment and brand-approved fluids.",
  },
  {
    index: "03",
    title: "Transparent Approval & Passport Log",
    detail:
      "Any wear parts outside base scope are itemised for your approval prior to fitting. Upon completion, measurements and service history are logged to your Digital Bike Passport.",
  },
];

export default function MobileWorkshopPage() {
  const sunriseAsset = getAsset("workshop-sunrise");
  const vanAsset = getAsset("sprinter-van");
  const interiorAsset = getAsset("workshop-interior");
  const toolsAsset = getAsset("workshop-tools");
  const brakesAsset = getAsset("service-brakes");
  const wheelsAsset = getAsset("service-wheelbuilding");
  const mountainsAsset = getAsset("van-mountains");

  const workshopStages: WorkshopStage[] = [
    {
      index: "01",
      title: "Standing-Height Engineering Bay",
      spec: "Mercedes-Benz Sprinter L3H2",
      detail:
        "Long-wheelbase high-roof architecture provides full standing height, weather-protected LED lighting, and an isolated floor-mounted workstand for carbon, alloy and heavy e-bike frames.",
      imageSrc: interiorAsset.src,
      imageAlt: interiorAsset.alt,
    },
    {
      index: "02",
      title: "Calibrated Torque & Alignment Tooling",
      spec: "2 Nm – 50 Nm Specification",
      detail:
        "Every cockpit, stem, seatpost, bottom bracket and suspension pivot fastener is verified using calibrated digital and click-type torque wrenches alongside precision derailleur hanger gauges.",
      imageSrc: toolsAsset.src,
      imageAlt: toolsAsset.alt,
    },
    {
      index: "03",
      title: "Dedicated Hydraulic Bleed Stations",
      spec: "Shimano · SRAM · Campagnolo · Magura",
      detail:
        "Separate mineral oil and DOT 4/5.1 bleed kits prevent cross-contamination, restoring crisp lever bite point and piston symmetry at your door.",
      imageSrc: brakesAsset.src,
      imageAlt: brakesAsset.alt,
    },
    {
      index: "04",
      title: "Precision Wheel Truing & Tensioning",
      spec: "Lateral & Radial Calibration",
      detail:
        "On-board truing stand, spoke tension meter and tubeless inflation compressor ensure wheels run true and sealed without leaving your driveway.",
      imageSrc: wheelsAsset.src,
      imageAlt: wheelsAsset.alt,
    },
  ];

  return (
    <>
      {/* 01 — THE EXTERIOR */}
      <section className="relative min-h-[78vh] lg:min-h-[86vh] flex items-end border-b border-[#3A3E40] bg-[#161819] overflow-hidden">
        <HeroEntrance className="relative w-full min-h-[78vh] lg:min-h-[86vh] flex items-end">
          <div data-hero-bg className="absolute inset-0 -top-6 -bottom-6">
            <Image
              src={sunriseAsset.src}
              alt={sunriseAsset.alt}
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#161819] via-[#161819]/65 to-[#161819]/25"
          />

          <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 pt-24 pb-14 sm:px-8 lg:px-12 lg:pb-20">
            <div data-hero-item>
              <Breadcrumbs items={[{ label: "Mobile Workshop" }]} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:items-end">
              <div className="lg:col-span-8 space-y-5">
                <p data-hero-item className="mono-label text-[#89917A]">
                  01 / The Exterior · Mercedes-Benz Sprinter L3H2
                </p>
                <h1
                  data-hero-item
                  className="font-editorial text-4xl sm:text-6xl lg:text-[68px] leading-[1.01] text-[#F4F4F0]"
                >
                  THE WORKSHOP COMES TO YOU.
                </h1>
                <p
                  data-hero-item
                  className="text-base sm:text-lg text-[#F4F4F0]/85 max-w-xl leading-relaxed"
                >
                  Finished in matte graphite with muted sage livery and all-terrain capability,
                  each Avorria mobile workshop brings a complete specialist bay to your kerbside.
                </p>
              </div>

              <div data-hero-item className="lg:col-span-4 flex lg:justify-end">
                <Link
                  href="/book"
                  className="group inline-flex items-center justify-center gap-3 bg-[#89917A] px-8 py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                >
                  <span>Book Mobile Workshop</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </HeroEntrance>
      </section>

      {/* 02 — THE INTERIOR */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div data-reveal className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:items-end mb-12">
            <div className="lg:col-span-7 space-y-3">
              <p className="mono-label text-[#89917A]">02 / The Interior</p>
              <h2 className="font-editorial text-3xl sm:text-5xl text-[#F4F4F0]">
                Clean, illuminated and self-contained.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm sm:text-base text-[#A7AAA5] leading-relaxed">
                Designed around quiet, methodical workflow: matte charcoal cabinetry, stainless
                work surfaces, eco-conscious drivetrain containment and zero clutter.
              </p>
            </div>
          </div>

          <div data-reveal className="relative aspect-[16/9] border border-[#3A3E40] bg-[#161819] overflow-hidden">
            <Image
              src={interiorAsset.src}
              alt={interiorAsset.alt}
              fill
              sizes="100vw"
              className="object-cover"
            />
          </div>

          <div data-reveal className="grid grid-cols-2 lg:grid-cols-4 border-x border-b border-[#3A3E40] bg-[#161819]">
            {[
              { label: "Platform", value: "Sprinter L3H2 High-Roof" },
              { label: "Finish", value: "Matte Graphite & Sage" },
              { label: "Torque Range", value: "2 Nm – 50 Nm Calibrated" },
              { label: "Service Record", value: "Digital Bike Passport" },
            ].map((spec) => (
              <div key={spec.label} className="p-6 border-r last:border-r-0 border-[#3A3E40]">
                <p className="mono-label text-[#89917A]">{spec.label}</p>
                <p className="mt-1.5 text-sm text-[#F4F4F0]">{spec.value}</p>
              </div>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* 03 — ENGINEERED FOR THE JOB (PINNED SCROLL SEQUENCE) */}
      <section className="border-b border-[#3A3E40] bg-[#161819]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="max-w-2xl space-y-3 mb-14">
            <p className="mono-label text-[#89917A]">03 / Engineered For The Job</p>
            <h2 className="font-editorial text-3xl sm:text-5xl text-[#F4F4F0]">
              Every tool, stand and bleed kit onboard.
            </h2>
            <p className="text-sm sm:text-base text-[#A7AAA5] leading-relaxed">
              Scroll through the core engineering stations fitted inside every Avorria mobile unit.
            </p>
          </div>

          <PinnedWorkshopSequence stages={workshopStages} />
        </div>
      </section>

      {/* 04 — THE EXPERIENCE */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:items-center">
            <div data-reveal className="lg:col-span-5 space-y-5">
              <p className="mono-label text-[#89917A]">04 / The Experience</p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#F4F4F0]">
                From arrival to test-ridden sign-off.
              </h2>
              <div className="relative aspect-[3/2] border border-[#3A3E40] overflow-hidden mt-4">
                <Image
                  src={vanAsset.src}
                  alt={vanAsset.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#3A3E40] border-y border-[#3A3E40]">
              {EXPERIENCE_STEPS.map((step) => (
                <div key={step.index} data-reveal className="py-7 grid grid-cols-12 gap-4">
                  <span className="col-span-2 font-editorial text-3xl text-[#89917A]">
                    {step.index}
                  </span>
                  <div className="col-span-10 space-y-2">
                    <h3 className="text-xl font-light text-[#F4F4F0]">{step.title}</h3>
                    <p className="text-sm text-[#A7AAA5] leading-relaxed">{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 05 — COVERAGE */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
          <div data-reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="mono-label text-[#89917A] mb-2">05 / Coverage Network</p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#F4F4F0]">
                South Yorkshire &amp; East Midlands.
              </h2>
            </div>
            <Link
              href="/areas"
              className="mono-label text-[#89917A] hover:text-[#F4F4F0] inline-flex items-center gap-2"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Check Postcode &amp; Zone Fees</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-l border-[#3A3E40]">
            {SERVICE_AREAS.map((area) => (
              <Link
                key={area.slug}
                href={`/areas/${area.slug}`}
                data-reveal
                className="group border-r border-b border-[#3A3E40] bg-[#161819] p-6 hover:bg-[#292C2D] transition-colors"
              >
                <p className="mono-label text-[#A7AAA5]">{area.region}</p>
                <p className="mt-2 text-xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                  {area.name}
                </p>
                <p className="mt-2 mono-label text-[#89917A]">
                  {area.travelFeePence === 0
                    ? "Zone A · £0 Travel"
                    : `${area.zone.toUpperCase()} · ${formatGBP(area.travelFeePence)}`}
                </p>
              </Link>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* 06 — CONVERSION */}
      <section className="relative overflow-hidden bg-[#161819]">
        <div className="absolute inset-0">
          <Image
            src={mountainsAsset.src}
            alt={mountainsAsset.alt}
            fill
            sizes="100vw"
            className="object-cover opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#161819] via-[#161819]/80 to-[#161819]/70"
          />
        </div>
        <div className="relative z-10 mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:px-12 text-center space-y-6">
          <p className="mono-label text-[#89917A]">06 / Book Your Visit</p>
          <h2 className="font-editorial text-3xl sm:text-5xl text-[#F4F4F0] max-w-2xl mx-auto">
            Bring the Sprinter L3H2 workshop to your door.
          </h2>
          <div>
            <Link
              href="/book"
              className="group inline-flex items-center justify-center gap-3 bg-[#89917A] px-9 py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
            >
              <span>Request Appointment</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

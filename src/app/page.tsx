import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, MapPin } from "lucide-react";
import { getAsset } from "@/data/assets";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { SERVICE_AREAS } from "@/data/areas";
import { MEMBERSHIP_PLANS } from "@/data/memberships";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  HeroEntrance,
  ImageMaskReveal,
  ParallaxMedia,
  RevealSection,
} from "@/components/motion/MotionPrimitives";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "BOOK",
    summary: "Choose your service and preferred appointment.",
    detail:
      "Verify your postcode across South Yorkshire or the East Midlands, select your bicycle discipline and service tier, and request a convenient arrival window.",
  },
  {
    step: "02",
    title: "WE ARRIVE",
    summary: "Our fully equipped mobile workshop comes to you.",
    detail:
      "Our self-contained Mercedes-Benz Sprinter L3H2 engineering bay arrives at your driveway, workplace car park or trailhead—no drop-offs or workshop queues.",
  },
  {
    step: "03",
    title: "RIDE",
    summary: "Your bike is serviced, checked and ready for its next adventure.",
    detail:
      "Calibrated torque verification, transparent approval on any parts required, and a structured Digital Bike Passport record logged for your next ride.",
  },
];

const COMMUNITY_PILLARS = [
  {
    label: "Cycling Club Support",
    detail: "Pre-season safety clinics and grouped member servicing at club meets.",
  },
  {
    label: "Group & Household Servicing",
    detail: "Multi-bike driveway visits with waived Zone B travel fees on grouped bookings.",
  },
  {
    label: "Race & Event Support",
    detail: "Sportive preparation clinics, suspension setup labs and mechanical readiness.",
  },
  {
    label: "Community Rides",
    detail: "Dawn ride-outs and technical Q&A sessions across the Peak District fringe.",
  },
  {
    label: "Corporate & Workplace Servicing",
    detail: "Half-day and full-day on-site clinics for offices and business parks.",
  },
];

const TRUST_CHARTER = [
  {
    index: "01",
    title: "Customer Approval Charter",
    detail:
      "No replacement part or additional labour is ever fitted without your explicit approval. Every item is itemised clearly before work proceeds.",
  },
  {
    index: "02",
    title: "Capability-Controlled Scope",
    detail:
      "Routine mobile servicing is clearly separated from specialist hydraulic, suspension and e-bike procedures, ensuring work matches verified tooling and competence.",
  },
  {
    index: "03",
    title: "Digital Bike Passport & Verified Reviews",
    detail:
      "Every completed service is recorded to your Digital Bike Passport. We publish only genuine, post-service verified rider feedback as launch bookings complete.",
  },
];

export default function HomePage() {
  const heroAsset = getAsset("workshop-sunrise");
  const vanExteriorAsset = getAsset("sprinter-van");
  const workshopInteriorAsset = getAsset("workshop-interior");
  const workshopToolsAsset = getAsset("workshop-tools");
  const trailRiderAsset = getAsset("rider-trail-action");
  const vanMountainsAsset = getAsset("van-mountains");
  const communityAsset = getAsset("events-community");

  const essentialCheck = getServiceBySlug("essential-check");
  const essentialService = getServiceBySlug("essential-service");
  const completeService = getServiceBySlug("complete-service");
  const performanceOverhaul = getServiceBySlug("performance-overhaul");

  const tierPackages = [
    {
      tier: "TIER 01",
      title: "Essential",
      audience: "For regular riders, commuters and pre-event safety readiness.",
      service: essentialService,
      asset: getAsset("service-essential"),
      priceNote: essentialCheck
        ? `Check from ${formatGBP(essentialCheck.pricePence)} · Service ${formatGBP(essentialService?.pricePence ?? 7900)}`
        : "From £39",
      additionalNote:
        "Replacement cables, chains, brake pads and hydraulic bleeds are quoted separately for approval.",
      featured: false,
    },
    {
      tier: "TIER 02",
      title: "Complete",
      audience: "For year-round road, gravel, MTB and e-bike riders covering high mileage.",
      service: completeService,
      asset: getAsset("service-complete"),
      priceNote: "Off-bike drivetrain deep clean & bearing care included",
      additionalNote:
        "Replacement bearings, wear items and optional pair brake bleed add-on approved prior to fitting.",
      featured: true,
    },
    {
      tier: "TIER 03",
      title: "Performance",
      audience: "For high-value race, gravel, time-trial and mountain platforms.",
      service: performanceOverhaul,
      asset: getAsset("service-performance"),
      priceNote: "Full strip-down rebuild, hydraulic bleed & wheel truing",
      additionalNote:
        "Full strip-down labour included; replacement wear parts and wax chain prep itemised separately.",
      featured: false,
    },
  ];

  const localBusinessSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "AVORRIA Performance Engineering",
    description:
      "Premium mobile bicycle servicing, suspension care and performance engineering delivered to your home or workplace across South Yorkshire and the East Midlands.",
    url: "https://avorria.co.uk",
    areaServed: SERVICE_AREAS.map((a) => ({
      "@type": "City",
      name: a.name,
    })),
    priceRange: "£39 - £249",
  };

  return (
    <>
      <JsonLd data={localBusinessSchema} />

      {/* 01. CINEMATIC HERO — FULL-BLEED SPRINTER L3H2 */}
      <section className="relative min-h-[86vh] lg:min-h-[92vh] flex items-end border-b border-[#3A3E40] bg-[#161819] overflow-hidden">
        <HeroEntrance className="relative w-full min-h-[86vh] lg:min-h-[92vh] flex items-end">
          <div data-hero-bg className="absolute inset-0 -top-6 -bottom-6">
            <Image
              src={heroAsset.src}
              alt={heroAsset.alt}
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#161819] via-[#161819]/60 to-[#161819]/20"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#161819]/88 via-[#161819]/35 to-transparent"
          />

          <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 pt-32 pb-12 sm:px-8 lg:px-12 lg:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:items-end">
              <div className="lg:col-span-8 space-y-6">
                <div data-hero-item className="flex items-center gap-3">
                  <span className="h-2 w-2 bg-[#89917A]" aria-hidden="true" />
                  <span className="mono-label text-[#89917A]">
                    Mobile Bicycle Workshop · South Yorkshire &amp; East Midlands
                  </span>
                </div>

                <h1
                  data-hero-item
                  className="font-editorial text-4xl sm:text-6xl lg:text-[78px] leading-[0.98] text-[#F4F4F0]"
                >
                  PRECISION IN{" "}
                  <br />
                  EVERY RIDE.
                </h1>

                <p
                  data-hero-item
                  className="text-lg sm:text-xl text-[#F4F4F0]/85 max-w-lg leading-relaxed font-light"
                >
                  Expert bicycle servicing and performance engineering, delivered to your door.
                </p>

                <div data-hero-item className="flex flex-col sm:flex-row gap-4 pt-2">
                  <Link
                    href="/book"
                    className="group inline-flex items-center justify-center gap-3 bg-[#89917A] px-8 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#161819] transition-colors duration-300 hover:bg-[#F4F4F0]"
                  >
                    <span>BOOK YOUR SERVICE</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    href="/services"
                    className="inline-flex items-center justify-center gap-3 border border-[#F4F4F0]/45 bg-[#161819]/45 px-8 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#F4F4F0] transition-colors duration-300 hover:border-[#89917A] hover:text-[#89917A]"
                  >
                    EXPLORE OUR SERVICES
                  </Link>
                </div>
              </div>

              <div
                data-hero-item
                className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#F4F4F0]/20 pt-6 lg:pt-0 lg:pl-8 space-y-4"
              >
                <div className="flex items-baseline justify-between border-b border-[#F4F4F0]/15 pb-3">
                  <span className="mono-label text-[#89917A]">Coverage</span>
                  <span className="text-sm text-[#F4F4F0]">8 Core Towns &amp; Cities</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-[#F4F4F0]/15 pb-3">
                  <span className="mono-label text-[#89917A]">Workshop</span>
                  <span className="text-sm text-[#F4F4F0]">Sprinter L3H2 Unit</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="mono-label text-[#89917A]">Provenance</span>
                  <span className="text-sm text-[#F4F4F0]">Digital Bike Passport</span>
                </div>
              </div>
            </div>
          </div>
        </HeroEntrance>
      </section>

      {/* 02. ENGINEERING DISCIPLINES — VARIED ASYMMETRIC EDITORIAL ARCHITECTURE */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-32">
          <div data-reveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:items-end mb-16">
            <div className="lg:col-span-8">
              <p className="mono-label text-[#89917A] mb-3">01 / Engineering Disciplines</p>
              <h2 className="font-editorial text-3xl sm:text-5xl lg:text-[54px] leading-[1.05] text-[#F4F4F0]">
                Nine specialist disciplines, executed at your kerbside.
              </h2>
            </div>
            <div className="lg:col-span-4 lg:text-right">
              <Link
                href="/services"
                className="group mono-label text-[#F4F4F0] hover:text-[#89917A] inline-flex items-center gap-2 transition-colors"
              >
                <span>Explore Full Catalogue</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {/* Row A: Panoramic Lead (8 cols) + Tall Vertical Anchor (4 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            <Link
              href="/services/essential-service"
              data-reveal
              className="group lg:col-span-8 relative aspect-[16/10] overflow-hidden border border-[#3A3E40] bg-[#161819] hover:border-[#89917A] transition-colors"
            >
              <ImageMaskReveal className="absolute inset-0">
                <Image
                  src={getAsset("service-essential").src}
                  alt={getAsset("service-essential").alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </ImageMaskReveal>
              <div aria-hidden="true" className="absolute inset-0 editorial-scrim" />
              <div className="relative z-10 flex h-full flex-col justify-between p-7 sm:p-10">
                <div className="flex items-center justify-between">
                  <span className="mono-label text-[#89917A]">01 / Core Servicing</span>
                  <ArrowUpRight className="h-5 w-5 text-[#F4F4F0]/70 group-hover:text-[#89917A] transition-colors" aria-hidden="true" />
                </div>
                <div className="max-w-lg space-y-2">
                  <h3 className="text-2xl sm:text-3xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                    General Bicycle Servicing
                  </h3>
                  <p className="text-sm text-[#A7AAA5]">
                    Safety inspections, precision tunes and seasonal readiness at your door.
                  </p>
                </div>
              </div>
            </Link>

            <Link
              href="/performance/suspension"
              data-reveal
              className="group lg:col-span-4 relative min-h-[340px] overflow-hidden border border-[#3A3E40] bg-[#161819] hover:border-[#89917A] transition-colors"
            >
              <ImageMaskReveal className="absolute inset-0">
                <Image
                  src={getAsset("service-suspension").src}
                  alt={getAsset("service-suspension").alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </ImageMaskReveal>
              <div aria-hidden="true" className="absolute inset-0 editorial-scrim" />
              <div className="relative z-10 flex h-full flex-col justify-between p-7">
                <div className="flex items-center justify-between">
                  <span className="mono-label text-[#89917A]">02 / Suspension</span>
                  <ArrowUpRight className="h-5 w-5 text-[#F4F4F0]/70 group-hover:text-[#89917A] transition-colors" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                    Suspension Servicing
                  </h3>
                  <p className="text-sm text-[#A7AAA5]">
                    Sag calibration, fork lower-leg and rear shock air-can care.
                  </p>
                </div>
              </div>
            </Link>
          </div>

          {/* Row B: Three Unboxed Editorial Columns (Image above clean typography) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-10 border-y border-[#3A3E40]">
            {[
              {
                code: "03 / Drivetrain",
                title: "Drivetrain Maintenance",
                detail: "Derailleur alignment, precision indexing and deep degreasing.",
                href: "/services/drivetrain",
                assetId: "service-essential",
              },
              {
                code: "04 / Hydraulics",
                title: "Brake Servicing & Bleeding",
                detail: "Mineral oil and DOT hydraulic bleeds, piston reset and rotor checks.",
                href: "/services/brake-bleeding",
                assetId: "service-brakes",
              },
              {
                code: "05 / Wheels",
                title: "Wheel Building & Truing",
                detail: "Lateral truing, spoke tension balance and tubeless setup.",
                href: "/services/wheel-and-bearing",
                assetId: "service-wheelbuilding",
              },
            ].map((item) => {
              const asset = getAsset(item.assetId);
              return (
                <Link key={item.code} href={item.href} data-reveal className="group block space-y-4">
                  <div className="relative aspect-[4/3] overflow-hidden border border-[#3A3E40] bg-[#161819]">
                    <Image
                      src={asset.src}
                      alt={asset.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="mono-label text-[#89917A]">{item.code}</span>
                    <ArrowUpRight className="h-4 w-4 text-[#A7AAA5] group-hover:text-[#89917A] transition-colors" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#A7AAA5] leading-relaxed">{item.detail}</p>
                </Link>
              );
            })}
          </div>

          {/* Row C: Alternating Split Pairings + Compact Spec Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-10">
            <Link
              href="/services/complete-service"
              data-reveal
              className="group lg:col-span-5 relative aspect-[4/3] overflow-hidden border border-[#3A3E40] bg-[#161819] hover:border-[#89917A] transition-colors"
            >
              <Image
                src={getAsset("service-complete").src}
                alt={getAsset("service-complete").alt}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div aria-hidden="true" className="absolute inset-0 editorial-scrim" />
              <div className="relative z-10 flex h-full flex-col justify-between p-7">
                <div className="flex items-center justify-between">
                  <span className="mono-label text-[#89917A]">06 / Bearings &amp; Frame</span>
                  <ArrowUpRight className="h-4 w-4 text-[#F4F4F0]/70 group-hover:text-[#89917A]" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xl sm:text-2xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                    Bearings &amp; Frame Maintenance
                  </h3>
                  <p className="text-xs sm:text-sm text-[#A7AAA5]">
                    Bottom bracket, headset and hub bearing inspection and re-grease.
                  </p>
                </div>
              </div>
            </Link>

            <Link
              href="/performance/e-bike"
              data-reveal
              className="group lg:col-span-7 relative aspect-[16/10] lg:aspect-auto overflow-hidden border border-[#3A3E40] bg-[#161819] hover:border-[#89917A] transition-colors"
            >
              <Image
                src={getAsset("service-ebike").src}
                alt={getAsset("service-ebike").alt}
                fill
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div aria-hidden="true" className="absolute inset-0 editorial-scrim" />
              <div className="relative z-10 flex h-full flex-col justify-between p-7 sm:p-9">
                <div className="flex items-center justify-between">
                  <span className="mono-label text-[#89917A]">07 / Electric Platforms</span>
                  <ArrowUpRight className="h-5 w-5 text-[#F4F4F0]/70 group-hover:text-[#89917A]" aria-hidden="true" />
                </div>
                <div className="max-w-md space-y-1.5">
                  <h3 className="text-2xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                    E-Bike Mechanical Servicing
                  </h3>
                  <p className="text-sm text-[#A7AAA5]">
                    High-torque drivetrain care and heavy-duty braking for Bosch, Shimano &amp; Mahle platforms.
                  </p>
                </div>
              </div>
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                code: "08 / Ergonomics & Fitment",
                title: "Component Upgrades & Precision Setup",
                detail: "Saddle, cleat and cockpit ergonomics alongside torque-verified component fitment.",
                href: "/performance/bike-setup",
                assetId: "service-performance",
              },
              {
                code: "09 / Assembly & Custom",
                title: "New Bike Assembly & Custom Frame-Up Builds",
                detail: "Direct-to-consumer boxed PDI and bespoke frame-up builds with full build sheets.",
                href: "/performance/custom-builds",
                assetId: "hero-workshop",
              },
            ].map((item) => {
              const asset = getAsset(item.assetId);
              return (
                <Link
                  key={item.code}
                  href={item.href}
                  data-reveal
                  className="group grid grid-cols-12 border border-[#3A3E40] bg-[#161819] hover:border-[#89917A] transition-colors overflow-hidden"
                >
                  <div className="col-span-5 relative min-h-[150px] overflow-hidden border-r border-[#3A3E40]">
                    <Image
                      src={asset.src}
                      alt={asset.alt}
                      fill
                      sizes="(max-width: 768px) 40vw, 20vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="col-span-7 p-6 flex flex-col justify-between gap-3">
                    <div className="flex items-center justify-between">
                      <span className="mono-label text-[#89917A]">{item.code}</span>
                      <ArrowUpRight className="h-4 w-4 text-[#A7AAA5] group-hover:text-[#89917A]" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-lg font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#A7AAA5] mt-1 leading-relaxed">{item.detail}</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* 03. SERVICE PACKAGES — ARCHITECTURAL PRODUCT BANDS */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div data-reveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:items-end mb-14">
            <div className="lg:col-span-7">
              <p className="mono-label text-[#89917A] mb-3">02 / Structured Service Tiers</p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-light leading-[1.08] text-[#F4F4F0]">
                Essential, Complete &amp; Performance.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm text-[#A7AAA5] leading-relaxed">
                Each level is engineered around riding mileage and mechanical depth. Individual
                repairs—brake bleeds, suspension and wheel truing—are always available standalone.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {tierPackages.map((pkg) => {
              const svc = pkg.service;
              if (!svc) return null;
              return (
                <div
                  key={pkg.title}
                  data-reveal
                  className={`grid grid-cols-1 lg:grid-cols-12 border bg-[#161819] overflow-hidden transition-colors ${
                    pkg.featured
                      ? "border-[#89917A]"
                      : "border-[#3A3E40] hover:border-[#F4F4F0]/40"
                  }`}
                >
                  <div className="lg:col-span-4 relative aspect-[16/10] lg:aspect-auto min-h-[220px] border-b lg:border-b-0 lg:border-r border-[#3A3E40] overflow-hidden">
                    <Image
                      src={pkg.asset.src}
                      alt={pkg.asset.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>

                  <div className="lg:col-span-5 p-7 sm:p-9 flex flex-col justify-between gap-5 border-b lg:border-b-0 lg:border-r border-[#3A3E40]">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <span className="mono-label text-[#89917A]">{pkg.tier}</span>
                        <span className="mono-label text-[#A7AAA5]">
                          · ~{svc.estimatedDurationMinutes} mins
                        </span>
                      </div>
                      <h3 className="text-3xl font-light text-[#F4F4F0]">{pkg.title}</h3>
                      <p className="text-sm text-[#A7AAA5]">{pkg.audience}</p>
                    </div>

                    <ul className="space-y-2 text-sm text-[#F4F4F0]">
                      {svc.includedChecks.slice(0, 4).map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="lg:col-span-3 p-7 sm:p-9 flex flex-col justify-between gap-6 bg-[#202324]/60">
                    <div>
                      <p className="mono-label text-[#A7AAA5]">Labour Rate</p>
                      <p className="mt-1 font-editorial text-4xl text-[#F4F4F0]">
                        {formatGBP(svc.pricePence)}
                      </p>
                      <p className="mt-2 text-xs text-[#89917A]">{pkg.priceNote}</p>
                      <p className="mt-3 text-xs text-[#A7AAA5] leading-relaxed">
                        {pkg.additionalNote}
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      <Link
                        href={`/book?service=${svc.slug}`}
                        className={`group flex w-full items-center justify-center gap-2 py-3.5 px-5 mono-label font-medium transition-colors ${
                          pkg.featured
                            ? "bg-[#89917A] text-[#161819] hover:bg-[#F4F4F0]"
                            : "border border-[#F4F4F0]/40 text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A]"
                        }`}
                      >
                        <span>Book {pkg.title}</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </Link>
                      <Link
                        href={svc.routePath}
                        className="block text-center mono-label text-[#A7AAA5] hover:text-[#F4F4F0] py-1 transition-colors"
                      >
                        Full Specification →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* 04. HOW IT WORKS — PANORAMIC TRAIL ANCHOR + HORIZONTAL 3-STAGE RAIL */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div data-reveal className="relative aspect-[21/9] min-h-[240px] w-full overflow-hidden border border-[#3A3E40] bg-[#161819] mb-14">
            <ParallaxMedia className="absolute inset-0 h-full w-full">
              <Image
                src={trailRiderAsset.src}
                alt={trailRiderAsset.alt}
                fill
                sizes="100vw"
                className="object-cover"
              />
            </ParallaxMedia>
            <div aria-hidden="true" className="absolute inset-0 editorial-scrim" />
            <div className="relative z-10 flex h-full flex-col justify-end p-7 sm:p-12">
              <p className="mono-label text-[#89917A] mb-2">03 / The Ownership Flow</p>
              <h2 className="font-editorial text-3xl sm:text-5xl text-[#F4F4F0] max-w-2xl">
                Workshop precision without the workshop drop-off.
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-12">
            {HOW_IT_WORKS.map((stage) => (
              <div
                key={stage.step}
                data-reveal
                className="border-t border-[#89917A]/60 pt-6 space-y-4"
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-editorial text-5xl text-[#89917A]">{stage.step}</span>
                  <span className="mono-label text-[#F4F4F0]">{stage.title}</span>
                </div>
                <h3 className="text-xl font-light text-[#F4F4F0]">{stage.summary}</h3>
                <p className="text-sm text-[#A7AAA5] leading-relaxed">{stage.detail}</p>
              </div>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* 05. MOBILE WORKSHOP — TWO-PART EXTERIOR + INTERIOR FEATURE */}
      <section className="border-b border-[#3A3E40] bg-[#161819]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28 space-y-16">
          {/* Part A: Exterior Flagship */}
          <div data-reveal className="relative aspect-[16/9] min-h-[360px] overflow-hidden border border-[#3A3E40]">
            <Image
              src={vanExteriorAsset.src}
              alt={vanExteriorAsset.alt}
              fill
              sizes="100vw"
              className="object-cover"
            />
            <div aria-hidden="true" className="absolute inset-0 editorial-scrim-side" />
            <div className="relative z-10 flex h-full flex-col justify-end p-7 sm:p-12 lg:p-14 max-w-2xl space-y-4">
              <p className="mono-label text-[#89917A]">04 / The Mobile Workshop</p>
              <h2 className="font-editorial text-3xl sm:text-5xl text-[#F4F4F0]">
                Mercedes-Benz Sprinter L3H2.
              </h2>
              <p className="text-sm sm:text-base text-[#F4F4F0]/85 leading-relaxed">
                Finished in matte graphite with muted sage engineering livery, our long-wheelbase
                high-roof mobile unit brings a complete workshop bay directly to your home,
                workplace or trailhead.
              </p>
            </div>
          </div>

          {/* Part B: Interior Bay + Calibrated Tooling */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:items-center">
            <div data-reveal className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-5">
              <div className="sm:col-span-7 relative aspect-[3/2] border border-[#3A3E40] overflow-hidden">
                <Image
                  src={workshopInteriorAsset.src}
                  alt={workshopInteriorAsset.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
              <div className="sm:col-span-5 relative aspect-[4/3] sm:aspect-auto border border-[#3A3E40] overflow-hidden">
                <Image
                  src={workshopToolsAsset.src}
                  alt={workshopToolsAsset.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 25vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div data-reveal className="lg:col-span-5 space-y-6">
              <p className="mono-label text-[#89917A]">Inside the Engineering Bay</p>
              <h3 className="text-3xl font-light text-[#F4F4F0]">
                Self-contained precision tooling at your kerbside.
              </h3>
              <ul className="space-y-3 text-sm text-[#F4F4F0]">
                {[
                  "Calibrated torque tooling, wheel truing stands & hydraulic bleed stations",
                  "Direct communication with the technician working on your bicycle",
                  "Specialist suspension, drivetrain and e-bike mechanical capability",
                  "Every measurement logged to your Avorria Digital Bike Passport",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/mobile-workshop"
                  className="group inline-flex items-center gap-2 bg-[#89917A] px-6 py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                >
                  <span>Tour the Mobile Workshop</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <Link
                  href="/areas"
                  className="inline-flex items-center gap-2 border border-[#F4F4F0]/40 px-6 py-3.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Coverage Areas</span>
                </Link>
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 06. AVORRIA CARE — EDITORIAL OWNERSHIP MANIFESTO */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div data-reveal className="lg:col-span-5 space-y-6">
              <p className="mono-label text-[#89917A]">05 / Avorria Care Ownership</p>
              <h2 className="font-editorial text-3xl sm:text-4xl lg:text-[44px] leading-[1.1] text-[#F4F4F0]">
                Preventative care protects your drivetrain and suspension.
              </h2>
              <p className="text-sm sm:text-base text-[#A7AAA5] leading-relaxed">
                Catching chain wear at 0.5% saves cassettes; scheduled lower-leg oil changes
                protect fork stanchions. Avorria Care pairs permanent Digital Bike Passport
                provenance with priority mobile dispatch and member labour rates.
              </p>
              <Link
                href="/memberships"
                className="group inline-flex items-center gap-2 border border-[#F4F4F0]/40 px-6 py-3.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
              >
                <span>Compare Memberships &amp; Fair Use</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#3A3E40] border-y border-[#3A3E40]">
              {MEMBERSHIP_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  data-reveal
                  className="py-7 sm:py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
                >
                  <div className="space-y-2 max-w-md">
                    <div className="flex items-center gap-3">
                      <span className="mono-label text-[#89917A]">
                        {plan.status === "active_free" ? "Included Account" : "Proposed Tier"}
                      </span>
                      {plan.labourDiscountPercent > 0 && (
                        <span className="mono-label text-[#A7AAA5]">
                          · {plan.labourDiscountPercent}% Labour Off
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl font-light text-[#F4F4F0]">{plan.name}</h3>
                    <p className="text-sm text-[#A7AAA5]">{plan.tagline}</p>
                  </div>

                  <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-2 shrink-0">
                    <div className="text-right">
                      <span className="font-editorial text-3xl text-[#F4F4F0]">
                        {formatGBP(plan.monthlyPricePence)}
                      </span>
                      <span className="text-xs text-[#A7AAA5]"> / mo</span>
                    </div>
                    <Link
                      href="/memberships"
                      className="mono-label text-[#89917A] hover:text-[#F4F4F0] transition-colors"
                    >
                      Inspect Entitlements →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 07. EVENTS, CLUBS & WORKPLACE COMMUNITY */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:items-center">
            <div data-reveal className="lg:col-span-6 relative aspect-[3/2] border border-[#3A3E40] bg-[#161819] overflow-hidden">
              <Image
                src={communityAsset.src}
                alt={communityAsset.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>

            <div data-reveal className="lg:col-span-6 space-y-6">
              <p className="mono-label text-[#89917A]">06 / Events, Clubs &amp; Workplaces</p>
              <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
                Built for cycling clubs, ride-outs and corporate campuses.
              </h2>
              <p className="text-[#A7AAA5] leading-relaxed">
                Beyond individual driveway visits, Avorria supports local cycling clubs,
                pre-event mechanical checks, technical suspension clinics and employer workplace
                servicing days across South Yorkshire and the East Midlands.
              </p>

              <div className="border-t border-[#3A3E40] divide-y divide-[#3A3E40]">
                {COMMUNITY_PILLARS.map((item) => (
                  <div
                    key={item.label}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
                  >
                    <span className="text-sm font-medium text-[#F4F4F0]">{item.label}</span>
                    <span className="text-xs text-[#A7AAA5]">{item.detail}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/events"
                  className="group inline-flex items-center gap-2 bg-[#89917A] px-6 py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                >
                  <span>Explore Events &amp; Clinics</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <Link
                  href="/business"
                  className="inline-flex items-center gap-2 border border-[#F4F4F0]/40 px-6 py-3.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  Corporate &amp; Club Enquiries
                </Link>
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 08. TRUST & ENGINEERING STANDARDS — LEDGER LAYOUT */}
      <section className="border-b border-[#3A3E40] bg-[#161819]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div data-reveal className="lg:col-span-5 space-y-4">
              <p className="mono-label text-[#89917A]">07 / Workshop Standards</p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#F4F4F0]">
                Engineering discipline without inflated claims.
              </h2>
              <p className="text-sm text-[#A7AAA5] leading-relaxed">
                Every booking is governed by documented torque standards, explicit part approval
                and verifiable digital service provenance.
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#3A3E40] border-y border-[#3A3E40]">
              {TRUST_CHARTER.map((row) => (
                <div key={row.index} data-reveal className="py-6 grid grid-cols-12 gap-4 items-start">
                  <span className="col-span-2 sm:col-span-1 font-mono text-sm text-[#89917A]">
                    {row.index}
                  </span>
                  <div className="col-span-10 sm:col-span-11 space-y-1.5">
                    <h3 className="text-xl font-light text-[#F4F4F0]">{row.title}</h3>
                    <p className="text-sm text-[#A7AAA5] leading-relaxed">{row.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 09. FINAL CONVERSION SECTION */}
      <section className="relative overflow-hidden bg-[#161819]">
        <div className="absolute inset-0">
          <Image
            src={vanMountainsAsset.src}
            alt={vanMountainsAsset.alt}
            fill
            sizes="100vw"
            className="object-cover object-center opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#161819] via-[#161819]/80 to-[#161819]/70"
          />
        </div>

        <RevealSection className="relative z-10 mx-auto max-w-[1360px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32 text-center">
          <div data-reveal className="max-w-3xl mx-auto space-y-6">
            <p className="mono-label text-[#89917A]">08 / Book Your Visit</p>
            <h2 className="font-editorial text-3xl sm:text-5xl lg:text-[56px] leading-[1.06] text-[#F4F4F0]">
              Precision bicycle care, without the workshop drop-off.
            </h2>
            <p className="text-base sm:text-lg text-[#A7AAA5] max-w-xl mx-auto leading-relaxed">
              Check your postcode across South Yorkshire and the East Midlands, calculate an
              indicative quote and request your mobile workshop appointment.
            </p>
            <div className="pt-4">
              <Link
                href="/book"
                className="group inline-flex items-center justify-center gap-3 bg-[#89917A] px-9 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#161819] hover:bg-[#F4F4F0] transition-colors duration-300"
              >
                <span>BOOK YOUR SERVICE</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </RevealSection>
      </section>
    </>
  );
}

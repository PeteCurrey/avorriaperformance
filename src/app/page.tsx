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

const RIDER_PLATFORMS = [
  { discipline: "Road & Endurance", focus: "Electronic shifting, aero cockpits & hydraulic modulation" },
  { discipline: "Gravel & All-Road", focus: "Wet-weather drivetrain care, tubeless sealing & bearing protection" },
  { discipline: "Trail & Enduro MTB", focus: "Suspension sag, damping baselines, lower-leg & pivot care" },
  { discipline: "Time Trial & Aero", focus: "Exact geometry coordinates, waxed chains & zero-drag tolerances" },
  { discipline: "E-Bike & Utility", focus: "High-torque drivetrain durability & heavy-duty braking systems" },
];

const PERFORMANCE_LAB_HIGHLIGHTS = [
  {
    index: "01",
    title: "Suspension Engineering",
    detail: "Sag, rebound & compression tuning, lower-leg & air-can servicing.",
    href: "/performance/suspension",
    assetId: "service-suspension",
  },
  {
    index: "02",
    title: "Geometry & Bike Setup",
    detail: "Saddle, cleat, cockpit reach and lever ergonomics calibrated to rider posture.",
    href: "/performance/bike-setup",
    assetId: "service-performance",
  },
  {
    index: "03",
    title: "Custom Frame-Up Builds",
    detail: "Meticulous frameset-to-ride builds with torque sheets and Digital Build Records.",
    href: "/performance/custom-builds",
    assetId: "hero-workshop",
  },
  {
    index: "04",
    title: "E-Bike Engineering",
    detail: "Heavy-duty mechanical care for Bosch, Shimano Steps, Mahle & Fazua platforms.",
    href: "/performance/e-bike",
    assetId: "service-ebike",
  },
];

export default function HomePage() {
  const heroAsset = getAsset("hero-cycling-performance");
  const trailRiderAsset = getAsset("rider-trail-action");
  const workshopSunriseAsset = getAsset("workshop-sunrise");
  const workshopInteriorAsset = getAsset("workshop-interior");
  const communityAsset = getAsset("events-community");
  const vanMountainsAsset = getAsset("van-mountains");

  const essentialService = getServiceBySlug("essential-service");
  const completeService = getServiceBySlug("complete-service");
  const performanceOverhaul = getServiceBySlug("performance-overhaul");

  const serviceTiers = [
    {
      tier: "TIER 01",
      title: "Essential",
      service: essentialService,
      asset: getAsset("service-essential"),
      audience: "For regular riders, commuters and pre-event readiness.",
      featured: false,
    },
    {
      tier: "TIER 02",
      title: "Complete",
      service: completeService,
      asset: getAsset("service-complete"),
      audience: "For year-round road, gravel, MTB and e-bike riders.",
      featured: true,
    },
    {
      tier: "TIER 03",
      title: "Performance",
      service: performanceOverhaul,
      asset: getAsset("workshop-tools"),
      audience: "For race, gravel, time-trial and mountain platforms.",
      featured: false,
    },
  ];

  const localBusinessSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "AVORRIA Performance Engineering",
    description:
      "Specialist cycling performance engineering, suspension calibration and precision bicycle servicing delivered to your door across South Yorkshire and the East Midlands.",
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

      {/* 01 — THE BRAND (CYCLING-LED HERO) */}
      <section className="relative min-h-[88vh] lg:min-h-[92vh] flex items-end border-b border-[#3A3E40] bg-[#161819] overflow-hidden">
        <HeroEntrance className="relative w-full min-h-[88vh] lg:min-h-[92vh] flex items-end">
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
            className="absolute inset-0 bg-gradient-to-t from-[#161819] via-[#161819]/55 to-[#161819]/15"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#161819]/85 via-[#161819]/35 to-transparent"
          />

          <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 pt-32 pb-12 sm:px-8 lg:px-12 lg:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:items-end">
              <div className="lg:col-span-8 space-y-6">
                <div data-hero-item className="flex items-center gap-3">
                  <span className="h-2 w-2 bg-[#89917A]" aria-hidden="true" />
                  <span className="mono-label text-[#89917A]">
                    AVORRIA · Cycling Performance Engineering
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
                  className="text-lg sm:text-xl text-[#F4F4F0]/90 max-w-xl leading-relaxed font-light"
                >
                  Specialist bicycle engineering, suspension calibration and precision servicing—built
                  around the rider and delivered to your door.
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
                    href="/performance"
                    className="inline-flex items-center justify-center gap-3 border border-[#F4F4F0]/45 bg-[#161819]/45 px-8 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#F4F4F0] transition-colors duration-300 hover:border-[#89917A] hover:text-[#89917A]"
                  >
                    EXPLORE PERFORMANCE LAB
                  </Link>
                </div>
              </div>

              <div
                data-hero-item
                className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#F4F4F0]/20 pt-6 lg:pt-0 lg:pl-8 space-y-4"
              >
                <div className="flex items-baseline justify-between border-b border-[#F4F4F0]/15 pb-3">
                  <span className="mono-label text-[#89917A]">01 / Service</span>
                  <span className="text-sm text-[#F4F4F0]">Precision Mechanical Care</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-[#F4F4F0]/15 pb-3">
                  <span className="mono-label text-[#89917A]">02 / Performance</span>
                  <span className="text-sm text-[#F4F4F0]">Suspension, Setup &amp; Builds</span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="mono-label text-[#89917A]">03 / Delivery</span>
                  <span className="text-sm text-[#F4F4F0]">Sprinter Mobile Workshop</span>
                </div>
              </div>
            </div>
          </div>
        </HeroEntrance>
      </section>

      {/* 02 — THE RIDER (EQUIPMENT & DISCIPLINES WE SUPPORT) */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:items-center">
            <div data-reveal className="lg:col-span-6">
              <ImageMaskReveal className="relative aspect-[3/2] border border-[#3A3E40] bg-[#161819]">
                <ParallaxMedia className="absolute inset-0 h-full w-full">
                  <Image
                    src={trailRiderAsset.src}
                    alt={trailRiderAsset.alt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </ParallaxMedia>
              </ImageMaskReveal>
            </div>

            <div data-reveal className="lg:col-span-6 space-y-6">
              <p className="mono-label text-[#89917A]">02 / The Rider</p>
              <h2 className="font-editorial text-3xl sm:text-5xl leading-[1.06] text-[#F4F4F0]">
                Engineered for riders who notice every watt and tolerance.
              </h2>
              <p className="text-sm sm:text-base text-[#A7AAA5] leading-relaxed">
                From Peak District gritstone climbs to fast tarmac loops and technical descents,
                modern bicycles demand methodical, torque-verified care rather than rushed shop
                turnarounds.
              </p>

              <div className="border-t border-[#3A3E40] divide-y divide-[#3A3E40]">
                {RIDER_PLATFORMS.map((item) => (
                  <div
                    key={item.discipline}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
                  >
                    <span className="text-sm font-medium text-[#F4F4F0]">{item.discipline}</span>
                    <span className="text-xs text-[#A7AAA5]">{item.focus}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 03 — THE ENGINEERING (SERVICE TIERS & SPECIALIST REPAIRS) */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28 space-y-14">
          <div data-reveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:items-end">
            <div className="lg:col-span-8">
              <p className="mono-label text-[#89917A] mb-3">03 / The Engineering · Service</p>
              <h2 className="font-editorial text-3xl sm:text-5xl leading-[1.06] text-[#F4F4F0]">
                Structured servicing &amp; precision mechanical repairs.
              </h2>
            </div>
            <div className="lg:col-span-4 lg:text-right">
              <Link
                href="/services"
                className="group mono-label text-[#F4F4F0] hover:text-[#89917A] inline-flex items-center gap-2 transition-colors"
              >
                <span>View Full Service Catalogue</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* 3 Differentiated Product Bands */}
          <div className="space-y-5">
            {serviceTiers.map((pkg) => {
              const svc = pkg.service;
              if (!svc) return null;
              return (
                <div
                  key={pkg.title}
                  data-reveal
                  className={`grid grid-cols-1 lg:grid-cols-12 border bg-[#161819] overflow-hidden ${
                    pkg.featured ? "border-[#89917A]" : "border-[#3A3E40]"
                  }`}
                >
                  <div className="lg:col-span-4 relative aspect-[16/10] lg:aspect-auto min-h-[210px] border-b lg:border-b-0 lg:border-r border-[#3A3E40]">
                    <Image
                      src={pkg.asset.src}
                      alt={pkg.asset.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="lg:col-span-5 p-7 sm:p-8 border-b lg:border-b-0 lg:border-r border-[#3A3E40] space-y-4">
                    <div className="flex items-center gap-3">
                      <span className="mono-label text-[#89917A]">{pkg.tier}</span>
                      <span className="mono-label text-[#A7AAA5]">
                        · ~{svc.estimatedDurationMinutes} mins
                      </span>
                    </div>
                    <h3 className="text-3xl font-light text-[#F4F4F0]">{pkg.title}</h3>
                    <p className="text-sm text-[#A7AAA5]">{pkg.audience}</p>
                    <ul className="space-y-2 text-sm text-[#F4F4F0]">
                      {svc.includedChecks.slice(0, 3).map((chk) => (
                        <li key={chk} className="flex items-start gap-2.5">
                          <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{chk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="lg:col-span-3 p-7 sm:p-8 flex flex-col justify-between gap-5 bg-[#202324]/60">
                    <div>
                      <p className="mono-label text-[#A7AAA5]">Authoritative Labour</p>
                      <p className="mt-1 font-editorial text-4xl text-[#F4F4F0]">
                        {formatGBP(svc.pricePence)}
                      </p>
                      <p className="mt-2 text-xs text-[#A7AAA5]">
                        Parts &amp; extras quoted separately for prior approval.
                      </p>
                    </div>
                    <div className="space-y-2">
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
                        className="block text-center mono-label text-[#A7AAA5] hover:text-[#F4F4F0] py-1"
                      >
                        Inspect Scope →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Targeted Mechanical Disciplines (Distinct 1-to-1 Photography) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-4">
            {[
              {
                code: "SAFETY CHECK",
                title: "Essential Check",
                href: "/services/essential-check",
                assetId: "service-safety-check",
                price: "£39",
              },
              {
                code: "DRIVETRAIN",
                title: "Drivetrain & Indexing",
                href: "/services/drivetrain",
                assetId: "service-drivetrain",
                price: "From £25",
              },
              {
                code: "HYDRAULICS",
                title: "Hydraulic Brake Bleeding",
                href: "/services/brake-bleeding",
                assetId: "service-brakes",
                price: "From £39",
              },
              {
                code: "WHEELS & BEARINGS",
                title: "Wheel Truing & Tubeless",
                href: "/services/wheel-and-bearing",
                assetId: "service-wheelbuilding",
                price: "From £25",
              },
            ].map((item) => {
              const asset = getAsset(item.assetId);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-reveal
                  className="group border border-[#3A3E40] bg-[#161819] overflow-hidden hover:border-[#89917A] transition-colors"
                >
                  <div className="relative aspect-[4/3] overflow-hidden border-b border-[#3A3E40]">
                    <Image
                      src={asset.src}
                      alt={asset.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 25vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="mono-label text-[#89917A]">{item.code}</span>
                      <span className="font-mono text-xs text-[#F4F4F0]">{item.price}</span>
                    </div>
                    <h3 className="text-lg font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                      {item.title}
                    </h3>
                  </div>
                </Link>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* 04 — THE PERFORMANCE LAB */}
      <section className="border-b border-[#3A3E40] bg-[#161819]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div data-reveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:items-end mb-14">
            <div className="lg:col-span-8 space-y-3">
              <p className="mono-label text-[#89917A]">04 / The Performance Lab</p>
              <h2 className="font-editorial text-3xl sm:text-5xl text-[#F4F4F0]">
                Suspension, geometry, custom builds &amp; e-bike engineering.
              </h2>
            </div>
            <div className="lg:col-span-4 lg:text-right">
              <Link
                href="/performance"
                className="group mono-label text-[#89917A] hover:text-[#F4F4F0] inline-flex items-center gap-2 transition-colors"
              >
                <span>Enter The Performance Lab</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {PERFORMANCE_LAB_HIGHLIGHTS.map((item) => {
              const asset = getAsset(item.assetId);
              return (
                <Link
                  key={item.index}
                  href={item.href}
                  data-reveal
                  className="group relative aspect-[4/5] overflow-hidden border border-[#3A3E40] bg-[#202324] hover:border-[#89917A] transition-colors"
                >
                  <Image
                    src={asset.src}
                    alt={asset.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 25vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div aria-hidden="true" className="absolute inset-0 editorial-scrim" />
                  <div className="relative z-10 flex h-full flex-col justify-between p-6">
                    <div className="flex items-center justify-between">
                      <span className="mono-label text-[#89917A]">{item.index}</span>
                      <ArrowUpRight className="h-4 w-4 text-[#F4F4F0]/70 group-hover:text-[#89917A]" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#A7AAA5] leading-relaxed">{item.detail}</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* 05 — THE MOBILE WORKSHOP (DELIVERY ADVANTAGE) */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:items-center">
            <div data-reveal className="lg:col-span-5 space-y-6">
              <p className="mono-label text-[#89917A]">05 / Delivery Infrastructure</p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#F4F4F0]">
                Delivered by our Mercedes-Benz Sprinter L3H2 workshop.
              </h2>
              <p className="text-sm sm:text-base text-[#A7AAA5] leading-relaxed">
                Our mobile workshop is how we deliver specialist engineering without bike-shop
                drop-offs or multi-day queues—bringing calibrated torque tooling, hydraulic bleed
                stations and clean containment directly to your driveway or workplace.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/mobile-workshop"
                  className="group inline-flex items-center gap-2 bg-[#89917A] px-6 py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                >
                  <span>Explore Mobile Workshop</span>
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

            <div data-reveal className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-5">
              <div className="sm:col-span-7 relative aspect-[16/10] sm:aspect-auto min-h-[260px] border border-[#3A3E40] overflow-hidden">
                <Image
                  src={workshopSunriseAsset.src}
                  alt={workshopSunriseAsset.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 35vw"
                  className="object-cover"
                />
              </div>
              <div className="sm:col-span-5 relative aspect-[3/2] sm:aspect-auto min-h-[260px] border border-[#3A3E40] overflow-hidden">
                <Image
                  src={workshopInteriorAsset.src}
                  alt={workshopInteriorAsset.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 25vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 06 — THE OWNERSHIP EXPERIENCE (AVORRIA CARE & PASSPORT) */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div data-reveal className="lg:col-span-5 space-y-6">
              <p className="mono-label text-[#89917A]">06 / The Ownership Experience</p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#F4F4F0]">
                Avorria Care &amp; Digital Bike Passport.
              </h2>
              <p className="text-sm sm:text-base text-[#A7AAA5] leading-relaxed">
                Every bicycle we work on builds a permanent digital provenance: Build Records,
                Performance Reports, wear tolerances and preventative interval tracking—paired with
                optional Avorria Care memberships and AI Bike Doctor triage.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/memberships"
                  className="inline-flex items-center gap-2 border border-[#F4F4F0]/40 px-5 py-3 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  Explore Avorria Care
                </Link>
                <Link
                  href="/passport"
                  className="inline-flex items-center gap-2 border border-[#3A3E40] bg-[#161819] px-5 py-3 mono-label text-[#89917A] hover:border-[#89917A] transition-colors"
                >
                  Inspect Bike Passport
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#3A3E40] border-y border-[#3A3E40]">
              {MEMBERSHIP_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  data-reveal
                  className="py-6 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-md">
                    <span className="mono-label text-[#89917A]">
                      {plan.status === "active_free" ? "Included Account" : "Proposed Plan"}
                    </span>
                    <h3 className="text-2xl font-light text-[#F4F4F0]">{plan.name}</h3>
                    <p className="text-sm text-[#A7AAA5]">{plan.tagline}</p>
                  </div>
                  <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1 shrink-0">
                    <div>
                      <span className="font-editorial text-3xl text-[#F4F4F0]">
                        {formatGBP(plan.monthlyPricePence)}
                      </span>
                      <span className="text-xs text-[#A7AAA5]"> / mo</span>
                    </div>
                    <Link
                      href="/memberships"
                      className="mono-label text-[#89917A] hover:text-[#F4F4F0]"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 07 — THE COMMUNITY (EXPERIENCE, EVENTS & CLUBS) */}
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
              <p className="mono-label text-[#89917A]">07 / The Community</p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#F4F4F0]">
                Technical clinics, club support &amp; workplace days.
              </h2>
              <p className="text-sm sm:text-base text-[#A7AAA5] leading-relaxed">
                Join our suspension setup labs, dawn ride-outs and sportive prep evenings, or
                partner with Avorria for cycling club clinics and corporate workplace servicing.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/events"
                  className="group inline-flex items-center gap-2 bg-[#89917A] px-6 py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                >
                  <span>Events &amp; Clinics</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <Link
                  href="/business"
                  className="inline-flex items-center gap-2 border border-[#F4F4F0]/40 px-6 py-3.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  Business &amp; Club Partnerships
                </Link>
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 08 — THE CONVERSION */}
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
              Precision bicycle engineering, delivered to your door.
            </h2>
            <p className="text-base sm:text-lg text-[#A7AAA5] max-w-xl mx-auto leading-relaxed">
              Select a routine service tier or Performance Lab appointment and check postcode
              availability in under two minutes.
            </p>
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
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
              <Link
                href="/performance"
                className="inline-flex items-center justify-center border border-[#F4F4F0]/40 px-8 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
              >
                Performance Lab
              </Link>
            </div>
          </div>
        </RevealSection>
      </section>
    </>
  );
}

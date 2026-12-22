import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileText,
  MapPin,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { getAsset } from "@/data/assets";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { SERVICE_AREAS } from "@/data/areas";
import { MEMBERSHIP_PLANS } from "@/data/memberships";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  HeroEntrance,
  ParallaxMedia,
  RevealSection,
} from "@/components/motion/MotionPrimitives";

const ENGINEERING_DISCIPLINES = [
  {
    index: "01",
    title: "General Bicycle Servicing",
    subtitle: "Safety inspections, preventative tunes and seasonal readiness.",
    href: "/services/essential-service",
    assetId: "service-essential",
    span: "lg:col-span-7 aspect-[16/10]",
  },
  {
    index: "02",
    title: "Suspension Servicing",
    subtitle: "Sag calibration, fork lower-leg and rear shock air-can care.",
    href: "/performance/suspension",
    assetId: "service-suspension",
    span: "lg:col-span-5 aspect-[4/3] lg:aspect-auto",
  },
  {
    index: "03",
    title: "Drivetrain Maintenance",
    subtitle: "Precision indexing, hanger alignment and deep ultrasonic-grade degreasing.",
    href: "/services/drivetrain",
    assetId: "service-essential",
    span: "lg:col-span-4 aspect-[4/3]",
  },
  {
    index: "04",
    title: "Brake Servicing & Bleeding",
    subtitle: "Mineral oil and DOT hydraulic bleeds, piston reset and rotor checks.",
    href: "/services/brake-bleeding",
    assetId: "service-brakes",
    span: "lg:col-span-4 aspect-[4/3]",
  },
  {
    index: "05",
    title: "Wheel Building & Truing",
    subtitle: "Lateral truing, spoke tension balance and tubeless setup.",
    href: "/services/wheel-and-bearing",
    assetId: "service-wheelbuilding",
    span: "lg:col-span-4 aspect-[4/3]",
  },
  {
    index: "06",
    title: "Bearings & Frame Maintenance",
    subtitle: "Bottom bracket, headset and hub bearing inspection and re-grease.",
    href: "/services/complete-service",
    assetId: "service-complete",
    span: "lg:col-span-5 aspect-[4/3]",
  },
  {
    index: "07",
    title: "E-Bike Mechanical Servicing",
    subtitle: "High-torque drivetrain care and heavy-duty braking for e-bike platforms.",
    href: "/performance/e-bike",
    assetId: "service-ebike",
    span: "lg:col-span-7 aspect-[16/10]",
  },
  {
    index: "08",
    title: "Component Upgrades & Setup",
    subtitle: "Ergonomic rider setup, cockpit calibration and precision fitment.",
    href: "/performance/bike-setup",
    assetId: "service-performance",
    span: "lg:col-span-6 aspect-[16/10]",
  },
  {
    index: "09",
    title: "New Bike Assembly & Custom Builds",
    subtitle: "Direct-to-consumer boxed PDI and bespoke frame-up builds.",
    href: "/performance/custom-builds",
    assetId: "hero-workshop",
    span: "lg:col-span-6 aspect-[16/10]",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "BOOK",
    summary: "Choose your service and preferred appointment.",
    detail:
      "Verify your postcode across South Yorkshire or the East Midlands, select your bicycle discipline and service tier, and request a convenient morning or afternoon arrival window.",
  },
  {
    step: "02",
    title: "WE ARRIVE",
    summary: "Our fully equipped mobile workshop comes to you.",
    detail:
      "Our self-contained Mercedes-Benz Sprinter L3H2 engineering bay arrives at your driveway, workplace car park or trailhead—eliminating workshop drop-offs and multi-day queues.",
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

export default function HomePage() {
  const heroAsset = getAsset("workshop-sunrise");
  const vanExteriorAsset = getAsset("sprinter-van");
  const vanMountainsAsset = getAsset("van-mountains");
  const communityAsset = getAsset("events-community");

  const essentialCheck = getServiceBySlug("essential-check");
  const essentialService = getServiceBySlug("essential-service");
  const completeService = getServiceBySlug("complete-service");
  const performanceOverhaul = getServiceBySlug("performance-overhaul");

  const tierPackages = [
    {
      tier: "TIER 01 / ESSENTIAL",
      title: "Essential",
      audience: "Designed for regular riders, commuters and pre-event safety readiness.",
      service: essentialService,
      startingLabel: essentialCheck
        ? `From ${formatGBP(essentialCheck.pricePence)} (Check) · ${formatGBP(essentialService?.pricePence ?? 7900)} (Service)`
        : "From £39",
      additionalNote:
        "Replacement cables, chains, brake pads and hydraulic bleeds are quoted separately for approval.",
      featured: false,
    },
    {
      tier: "TIER 02 / COMPLETE",
      title: "Complete",
      audience: "Designed for year-round road, gravel, MTB and e-bike riders covering high mileage.",
      service: completeService,
      startingLabel: completeService ? formatGBP(completeService.pricePence) : "£129",
      additionalNote:
        "Replacement bearings, wear items and optional pair brake bleed add-on approved prior to fitting.",
      featured: true,
    },
    {
      tier: "TIER 03 / PERFORMANCE",
      title: "Performance",
      audience: "Designed for high-value race, gravel, time-trial and mountain platforms demanding exact tolerances.",
      service: performanceOverhaul,
      startingLabel: performanceOverhaul ? formatGBP(performanceOverhaul.pricePence) : "£199",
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

      {/* 02. CINEMATIC EDITORIAL HERO */}
      <section className="relative min-h-[84vh] lg:min-h-[90vh] flex items-end border-b border-[#3A3E40] bg-[#161819] overflow-hidden">
        <HeroEntrance className="relative w-full h-full min-h-[84vh] lg:min-h-[90vh] flex items-end">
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
            className="absolute inset-0 bg-gradient-to-t from-[#161819] via-[#161819]/65 to-[#161819]/25"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#161819]/88 via-[#161819]/40 to-transparent"
          />

          <div className="relative z-10 mx-auto w-full max-w-[1360px] px-5 pt-28 pb-14 sm:px-8 lg:px-12 lg:pb-20">
            <div className="max-w-3xl space-y-6">
              <div data-hero-item className="flex items-center gap-3">
                <span className="h-2 w-2 bg-[#89917A]" aria-hidden="true" />
                <span className="mono-label text-[#89917A]">
                  Mobile Bicycle Workshop · South Yorkshire &amp; East Midlands
                </span>
              </div>

              <h1
                data-hero-item
                className="font-editorial text-4xl sm:text-6xl lg:text-[72px] leading-[1.01] text-[#F4F4F0]"
              >
                PRECISION IN EVERY RIDE.
              </h1>

              <p
                data-hero-item
                className="text-lg sm:text-xl text-[#F4F4F0]/85 max-w-xl leading-relaxed font-light"
              >
                Expert bicycle servicing and performance engineering, delivered to your door.
              </p>

              <div data-hero-item className="flex flex-col sm:flex-row gap-4 pt-2">
                <Link
                  href="/book"
                  className="group inline-flex items-center justify-center gap-3 bg-[#89917A] px-8 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#161819] transition-colors duration-300 hover:bg-[#F4F4F0]"
                >
                  BOOK YOUR SERVICE
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/services"
                  className="inline-flex items-center justify-center gap-3 border border-[#F4F4F0]/45 bg-[#161819]/50 px-8 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#F4F4F0] transition-colors duration-300 hover:border-[#89917A] hover:text-[#89917A]"
                >
                  EXPLORE OUR SERVICES
                </Link>
              </div>
            </div>

            <div
              data-hero-item
              className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-7 border-t border-[#F4F4F0]/20 max-w-3xl"
            >
              <div>
                <p className="mono-label text-[#89917A]">Coverage</p>
                <p className="mt-1 text-sm text-[#F4F4F0]">8 Core Towns &amp; Cities</p>
              </div>
              <div>
                <p className="mono-label text-[#89917A]">Mobile Workshop</p>
                <p className="mt-1 text-sm text-[#F4F4F0]">Mercedes-Benz Sprinter L3H2</p>
              </div>
              <div>
                <p className="mono-label text-[#89917A]">Digital Records</p>
                <p className="mt-1 text-sm text-[#F4F4F0]">Avorria Bike Passport</p>
              </div>
            </div>
          </div>
        </HeroEntrance>
      </section>

      {/* 03. ENGINEERING DISCIPLINES — ASYMMETRIC PHOTOGRAPHIC ARCHITECTURE */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div
            data-reveal
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14"
          >
            <div className="max-w-2xl">
              <p className="mono-label text-[#89917A] mb-3">01 / Engineering Disciplines</p>
              <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-light leading-[1.12] text-[#F4F4F0]">
                Every mechanical discipline, executed at your kerbside.
              </h2>
            </div>
            <Link
              href="/services"
              className="group mono-label text-[#F4F4F0] hover:text-[#89917A] inline-flex items-center gap-2 transition-colors shrink-0"
            >
              <span>Explore Full Catalogue</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
            {ENGINEERING_DISCIPLINES.map((item) => {
              const asset = getAsset(item.assetId);
              return (
                <Link
                  key={item.index}
                  href={item.href}
                  data-reveal
                  className={`group relative overflow-hidden border border-[#3A3E40] bg-[#161819] min-h-[280px] sm:min-h-[320px] transition-colors duration-300 hover:border-[#89917A] ${item.span}`}
                >
                  <Image
                    src={asset.src}
                    alt={asset.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 45vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  <div aria-hidden="true" className="absolute inset-0 editorial-scrim" />
                  <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-8">
                    <div className="flex items-center justify-between">
                      <span className="mono-label text-[#89917A]">Discipline {item.index}</span>
                      <ArrowUpRight
                        className="h-4 w-4 text-[#F4F4F0]/70 transition-all duration-300 group-hover:text-[#89917A] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="space-y-1.5 pt-16">
                      <h3 className="text-xl sm:text-2xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors duration-300">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#A7AAA5] max-w-md leading-relaxed">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* 04. SERVICE PACKAGES — ESSENTIAL / COMPLETE / PERFORMANCE */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div
            data-reveal
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14"
          >
            <div className="max-w-2xl">
              <p className="mono-label text-[#89917A] mb-3">02 / Structured Service Tiers</p>
              <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-light leading-[1.12] text-[#F4F4F0]">
                Three clear service levels. Zero hidden labour.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#A7AAA5] leading-relaxed">
                Select the level that matches your riding mileage and mechanical demands.
                Specialist repairs—including brake bleeds, suspension and wheel truing—are
                available individually without forcing a full package.
              </p>
            </div>
            <Link
              href="/services"
              className="group mono-label text-[#F4F4F0] hover:text-[#89917A] inline-flex items-center gap-2 transition-colors shrink-0"
            >
              <span>View Specialist Repairs</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {tierPackages.map((pkg) => {
              const svc = pkg.service;
              if (!svc) return null;
              return (
                <div
                  key={pkg.title}
                  data-reveal
                  className={`flex flex-col justify-between border p-8 sm:p-9 transition-colors duration-300 ${
                    pkg.featured
                      ? "border-[#89917A] bg-[#161819]"
                      : "border-[#3A3E40] bg-[#202324] hover:border-[#F4F4F0]/40"
                  }`}
                >
                  <div className="space-y-6">
                    <div className="flex items-center justify-between gap-2">
                      <span className="mono-label text-[#89917A]">{pkg.tier}</span>
                      <span className="mono-label text-[#A7AAA5]">
                        ~{svc.estimatedDurationMinutes} mins
                      </span>
                    </div>

                    <div>
                      <h3 className="text-3xl font-light text-[#F4F4F0]">{pkg.title}</h3>
                      <p className="mt-2 text-sm text-[#A7AAA5] leading-relaxed">{pkg.audience}</p>
                    </div>

                    <div className="py-5 border-y border-[#3A3E40]">
                      <p className="mono-label text-[#A7AAA5]">Labour Price</p>
                      <p className="mt-1.5 text-2xl sm:text-3xl font-light text-[#F4F4F0]">
                        {formatGBP(svc.pricePence)}
                      </p>
                      <p className="mt-1 text-xs text-[#89917A]">{pkg.startingLabel}</p>
                    </div>

                    <ul className="space-y-2.5 text-sm text-[#F4F4F0]">
                      {svc.includedChecks.slice(0, 5).map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check
                            className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <p className="text-xs text-[#A7AAA5] leading-relaxed border-t border-[#3A3E40] pt-4">
                      {pkg.additionalNote}
                    </p>
                  </div>

                  <div className="mt-8 space-y-3">
                    <Link
                      href={`/book?service=${svc.slug}`}
                      className={`group flex w-full items-center justify-center gap-2 py-3.5 px-6 mono-label font-medium transition-colors duration-300 ${
                        pkg.featured
                          ? "bg-[#89917A] text-[#161819] hover:bg-[#F4F4F0]"
                          : "border border-[#F4F4F0]/40 text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A]"
                      }`}
                    >
                      <span>Book {pkg.title}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                    <Link
                      href={svc.routePath}
                      className="block text-center mono-label text-[#A7AAA5] hover:text-[#F4F4F0] py-1 transition-colors"
                    >
                      Inspect Full Scope
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* 05. HOW IT WORKS — THREE-STAGE CONNECTED EXPERIENCE */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div data-reveal className="max-w-2xl mb-14">
            <p className="mono-label text-[#89917A] mb-3">03 / How It Works</p>
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-light leading-[1.12] text-[#F4F4F0]">
              Workshop precision without the workshop drop-off.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 border-t border-l border-[#3A3E40]">
            {HOW_IT_WORKS.map((stage) => (
              <div
                key={stage.step}
                data-reveal
                className="border-r border-b border-[#3A3E40] bg-[#161819] p-8 sm:p-10 flex flex-col justify-between gap-10"
              >
                <div className="flex items-center justify-between">
                  <span className="font-editorial text-5xl text-[#89917A]">{stage.step}</span>
                  <span className="mono-label text-[#A7AAA5] border border-[#3A3E40] px-3 py-1">
                    {stage.title}
                  </span>
                </div>
                <div className="space-y-3">
                  <h3 className="text-2xl font-light text-[#F4F4F0]">{stage.summary}</h3>
                  <p className="text-sm text-[#A7AAA5] leading-relaxed">{stage.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* 06. MOBILE WORKSHOP FEATURE — FULL-WIDTH SPRINTER EDITORIAL */}
      <section className="border-b border-[#3A3E40] bg-[#161819]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:items-center">
            <div data-reveal className="lg:col-span-7">
              <ParallaxMedia className="relative aspect-[16/10] border border-[#3A3E40] bg-[#202324]">
                <Image
                  src={vanExteriorAsset.src}
                  alt={vanExteriorAsset.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </ParallaxMedia>
            </div>

            <div data-reveal className="lg:col-span-5 space-y-6">
              <p className="mono-label text-[#89917A]">04 / The Mobile Workshop</p>
              <h2 className="text-3xl sm:text-4xl font-light leading-[1.15] text-[#F4F4F0]">
                Mercedes-Benz Sprinter L3H2. Built as a self-contained engineering bay.
              </h2>
              <p className="text-[#A7AAA5] leading-relaxed">
                Every Avorria appointment takes place inside a purpose-fitted long-wheelbase
                high-roof mobile workshop—bringing calibrated tooling, clean containment and
                direct technician communication to your home or workplace.
              </p>

              <ul className="space-y-3 pt-2 text-sm text-[#F4F4F0]">
                {[
                  "Calibrated torque wrenches, wheel truing stands & hydraulic bleed stations",
                  "Convenient driveway, workplace car park or trailhead servicing",
                  "Specialist suspension, drivetrain and e-bike mechanical capability",
                  "Structured Digital Bike Passport record logged after every visit",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <Check
                      className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-4 pt-3">
                <Link
                  href="/mobile-workshop"
                  className="group inline-flex items-center gap-2 bg-[#89917A] px-6 py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                >
                  <span>Explore the Sprinter Fitout</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/areas"
                  className="inline-flex items-center gap-2 border border-[#F4F4F0]/40 px-6 py-3.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Check Coverage</span>
                </Link>
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 07. MEMBERSHIP & PREVENTATIVE OWNERSHIP */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div
            data-reveal
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14"
          >
            <div className="max-w-2xl">
              <p className="mono-label text-[#89917A] mb-3">05 / Avorria Care Ownership</p>
              <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
                Preventative maintenance, structured around your riding year.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#A7AAA5] leading-relaxed">
                Catching chain wear at 0.5% saves cassettes; scheduled lower-leg care protects
                fork stanchions. Avorria Care pairs Digital Bike Passport provenance with
                priority dispatch and member labour rates.
              </p>
            </div>
            <Link
              href="/memberships"
              className="group mono-label text-[#F4F4F0] hover:text-[#89917A] inline-flex items-center gap-2 transition-colors shrink-0"
            >
              <span>Compare Plans &amp; Service Plans</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MEMBERSHIP_PLANS.map((plan) => (
              <div
                key={plan.id}
                data-reveal
                className="border border-[#3A3E40] bg-[#202324] p-8 flex flex-col justify-between gap-8 hover:border-[#89917A]/70 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="mono-label text-[#A7AAA5]">
                      {plan.status === "active_free" ? "Included Account" : "Proposed Plan"}
                    </span>
                    <span className="mono-label text-[#89917A]">
                      {plan.labourDiscountPercent > 0
                        ? `${plan.labourDiscountPercent}% Labour Off`
                        : "Passport Included"}
                    </span>
                  </div>
                  <h3 className="text-2xl font-light text-[#F4F4F0]">{plan.name}</h3>
                  <p className="mt-2 text-sm text-[#A7AAA5] leading-relaxed">{plan.tagline}</p>

                  <div className="mt-6 pb-6 border-b border-[#3A3E40]">
                    <span className="text-3xl font-light text-[#F4F4F0]">
                      {formatGBP(plan.monthlyPricePence)}
                    </span>
                    <span className="text-xs text-[#A7AAA5]">
                      {" "}
                      / month · or {formatGBP(plan.annualPricePence)}/yr
                    </span>
                  </div>

                  <ul className="mt-6 space-y-2.5 text-sm text-[#F4F4F0]">
                    {plan.features.slice(0, 4).map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check
                          className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/memberships"
                  className="inline-flex items-center justify-center border border-[#F4F4F0]/40 py-3.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  View Plan Details
                </Link>
              </div>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* 08. EVENTS, CLUBS & WORKPLACE COMMUNITY */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:items-center">
            <div data-reveal className="lg:col-span-6 space-y-6">
              <p className="mono-label text-[#89917A]">06 / Events, Clubs &amp; Workplaces</p>
              <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
                Built for cycling clubs, ride-outs and corporate campuses.
              </h2>
              <p className="text-[#A7AAA5] leading-relaxed">
                Beyond individual driveway appointments, Avorria supports local cycling clubs,
                pre-event mechanical checks, technical suspension clinics and employer workplace
                servicing days across South Yorkshire and the East Midlands.
              </p>

              <div className="border-t border-[#3A3E40] divide-y divide-[#3A3E40]">
                {COMMUNITY_PILLARS.map((item) => (
                  <div key={item.label} className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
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
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/business"
                  className="inline-flex items-center gap-2 border border-[#F4F4F0]/40 px-6 py-3.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  Corporate &amp; Club Enquiries
                </Link>
              </div>
            </div>

            <div data-reveal className="lg:col-span-6">
              <div className="relative aspect-[3/2] border border-[#3A3E40] bg-[#161819] overflow-hidden">
                <Image
                  src={communityAsset.src}
                  alt={communityAsset.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 09. TRUST, STANDARDS & DIGITAL PROVENANCE */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
          <div data-reveal className="max-w-2xl mb-12">
            <p className="mono-label text-[#89917A] mb-3">07 / Workshop Standards &amp; Trust</p>
            <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
              Engineering discipline without inflated claims.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div data-reveal className="border border-[#3A3E40] bg-[#202324] p-8 space-y-4">
              <ShieldCheck className="h-5 w-5 text-[#89917A]" aria-hidden="true" />
              <h3 className="text-xl font-light text-[#F4F4F0]">Customer Approval Charter</h3>
              <p className="text-sm text-[#A7AAA5] leading-relaxed">
                No replacement part or additional labour is ever fitted without your explicit
                approval. Every item is itemised clearly before work proceeds.
              </p>
            </div>
            <div data-reveal className="border border-[#3A3E40] bg-[#202324] p-8 space-y-4">
              <Wrench className="h-5 w-5 text-[#89917A]" aria-hidden="true" />
              <h3 className="text-xl font-light text-[#F4F4F0]">Capability-Controlled Scope</h3>
              <p className="text-sm text-[#A7AAA5] leading-relaxed">
                Routine mobile servicing is clearly separated from specialist hydraulic, suspension
                and e-bike procedures, ensuring work matches verified tooling and competence.
              </p>
            </div>
            <div data-reveal className="border border-[#3A3E40] bg-[#202324] p-8 space-y-4">
              <FileText className="h-5 w-5 text-[#89917A]" aria-hidden="true" />
              <h3 className="text-xl font-light text-[#F4F4F0]">Digital Bike Passport &amp; Reviews</h3>
              <p className="text-sm text-[#A7AAA5] leading-relaxed">
                Every completed service is recorded to your Digital Bike Passport. We publish only
                genuine, post-service verified rider feedback as launch bookings complete.
              </p>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 10. FINAL CONVERSION SECTION */}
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

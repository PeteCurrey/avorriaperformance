import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ShieldCheck, Wrench, FileText, MapPin } from "lucide-react";
import { getAsset } from "@/data/assets";
import { PRICING_SNAPSHOT_ITEMS, formatGBP } from "@/data/services";
import { SERVICE_AREAS } from "@/data/areas";
import { MEMBERSHIP_PLANS } from "@/data/memberships";
import { JsonLd } from "@/components/seo/JsonLd";

const HOME_CARDS = [
  {
    code: "01 / CORE",
    title: "Essential Servicing",
    description:
      "Precision gear indexing, brake calibration, torque verification and safety checks at your door.",
    price: "From £39",
    href: "/services/essential-service",
    assetId: "service-essential",
  },
  {
    code: "02 / COMPREHENSIVE",
    title: "Complete Servicing",
    description:
      "Off-bike drivetrain deep clean, hub and headset bearing care, hanger alignment and full calibration.",
    price: "£129",
    href: "/services/complete-service",
    assetId: "service-complete",
  },
  {
    code: "03 / ENGINEERING",
    title: "Performance Engineering",
    description:
      "Full strip-down overhauls, custom frame-up builds, ergonomic bike setup and hydraulic bleeding.",
    price: "From £99",
    href: "/performance",
    assetId: "service-performance",
  },
  {
    code: "04 / SUSPENSION",
    title: "Suspension Services",
    description:
      "Sag and damping setup, stanchion inspection, fork lower-leg and rear shock air-can servicing.",
    price: "From £35",
    href: "/performance/suspension",
    assetId: "service-suspension",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Book",
    detail:
      "Enter your postcode, select your bicycle type and service tier, and request a preferred date and time window.",
  },
  {
    step: "02",
    title: "We arrive",
    detail:
      "Our Mercedes-Benz Sprinter L3H2 mobile workshop arrives at your home, workplace or trailhead across South Yorkshire & the East Midlands.",
  },
  {
    step: "03",
    title: "Your bicycle is serviced",
    detail:
      "Calibrated torque tooling, brand-specific fluids and transparent approval before any additional parts or work.",
  },
  {
    step: "04",
    title: "Receive your digital service report",
    detail:
      "Every completed service is logged to your Avorria Digital Bike Passport with measurements, parts and next intervals.",
  },
];

export default function HomePage() {
  const vanAsset = getAsset("sprinter-van");
  const workshopAsset = getAsset("hero-workshop");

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

      {/* 1–4. HERO SECTION — SPRINTER L3H2 MASTER REFERENCE */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-7">
              <div className="flex items-center gap-3">
                <span className="h-2 w-2 bg-[#89917A]" aria-hidden="true" />
                <span className="mono-label text-[#89917A]">
                  Performance Engineering · Mobile Workshop
                </span>
              </div>

              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[62px] leading-[1.03] text-[#F4F4F0]">
                PRECISION IN EVERY RIDE.
              </h1>

              <p className="text-lg text-[#A7AAA5] max-w-lg leading-relaxed font-normal">
                Expert bicycle servicing and performance engineering, delivered to your door.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <Link
                  href="/book"
                  className="inline-flex items-center justify-center gap-3 bg-[#89917A] px-7 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#161819] transition-colors hover:bg-[#F4F4F0]"
                >
                  BOOK YOUR SERVICE
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/services"
                  className="inline-flex items-center justify-center gap-3 border border-[#F4F4F0]/40 bg-transparent px-7 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#F4F4F0] transition-colors hover:border-[#89917A] hover:text-[#89917A]"
                >
                  EXPLORE OUR SERVICES
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-8 border-t border-[#3A3E40]">
                <div>
                  <p className="mono-label text-[#89917A]">Coverage</p>
                  <p className="mt-1 text-sm text-[#F4F4F0]">8 Core Towns &amp; Cities</p>
                </div>
                <div>
                  <p className="mono-label text-[#89917A]">Platform</p>
                  <p className="mt-1 text-sm text-[#F4F4F0]">Sprinter L3H2 Unit</p>
                </div>
                <div>
                  <p className="mono-label text-[#89917A]">Records</p>
                  <p className="mt-1 text-sm text-[#F4F4F0]">Digital Bike Passport</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative aspect-[16/10] w-full overflow-hidden border border-[#3A3E40] bg-[#161819]">
                <Image
                  src={vanAsset.src}
                  alt={vanAsset.alt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. LARGE PHOTOGRAPHIC SERVICE CARDS */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div>
              <p className="mono-label text-[#89917A] mb-3">01 / Service Disciplines</p>
              <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
                Workshop-grade care, structured by discipline.
              </h2>
            </div>
            <Link
              href="/services"
              className="mono-label text-[#F4F4F0] hover:text-[#89917A] inline-flex items-center gap-2 transition-colors"
            >
              View Full Catalogue <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {HOME_CARDS.map((card) => {
              const asset = getAsset(card.assetId);
              return (
                <Link
                  key={card.href}
                  href={card.href}
                  className="group block border border-[#3A3E40] bg-[#202324] transition-colors hover:border-[#89917A]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#3A3E40]">
                    <Image
                      src={asset.src}
                      alt={asset.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="p-7 sm:p-8 flex flex-col justify-between gap-4">
                    <div className="flex items-center justify-between">
                      <span className="mono-label text-[#89917A]">{card.code}</span>
                      <span className="mono-label text-[#F4F4F0]">{card.price}</span>
                    </div>
                    <h3 className="text-2xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-sm text-[#A7AAA5] leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. MOBILE WORKSHOP INTRODUCTION */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 relative aspect-[4/3] border border-[#3A3E40] bg-[#161819]">
              <Image
                src={workshopAsset.src}
                alt={workshopAsset.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="lg:col-span-6 space-y-6 lg:pl-6">
              <p className="mono-label text-[#89917A]">02 / The Mobile Workshop</p>
              <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
                A self-contained engineering bay at your kerbside.
              </h2>
              <p className="text-[#A7AAA5] leading-relaxed">
                Built around our Mercedes-Benz Sprinter L3H2 long-wheelbase high-roof platform,
                Avorria brings calibrated torque wrenches, truing stands, hydraulic bleed kits and
                brand-approved lubricants directly to your driveway or workplace car park.
              </p>
              <ul className="space-y-3 pt-2 text-sm text-[#F4F4F0]">
                <li className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>Direct communication with the technician working on your bicycle</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>Parts and additional work are always itemised and approved prior to fitting</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>Routine mobile servicing clearly separated from specialist bench diagnostics</span>
                </li>
              </ul>
              <div className="pt-4">
                <Link
                  href="/mobile-workshop"
                  className="inline-flex items-center gap-2 border border-[#F4F4F0]/40 px-6 py-3 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  Inside the Mobile Workshop <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. HOW AVORRIA WORKS */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
          <div className="mb-12">
            <p className="mono-label text-[#89917A] mb-3">03 / Process</p>
            <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
              How Avorria works.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#3A3E40]">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="border-r border-b border-[#3A3E40] p-7 sm:p-8 bg-[#202324] flex flex-col justify-between gap-6"
              >
                <span className="mono-label text-[#89917A]">Step {item.step}</span>
                <div>
                  <h3 className="text-xl font-light text-[#F4F4F0] mb-3">{item.title}</h3>
                  <p className="text-sm text-[#A7AAA5] leading-relaxed">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. SERVICE PACKAGES AND PRICING */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="mono-label text-[#89917A] mb-3">04 / Transparent Pricing</p>
              <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
                Service packages &amp; indicative pricing.
              </h2>
              <p className="mt-3 text-sm text-[#A7AAA5] max-w-2xl">
                Clear labour pricing for routine and performance work. Replacement parts and any
                additional items outside scope are quoted separately for your approval.
              </p>
            </div>
            <Link
              href="/book"
              className="inline-flex items-center justify-center bg-[#89917A] px-6 py-3 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors shrink-0"
            >
              Calculate Quote &amp; Book
            </Link>
          </div>

          <div className="border-t border-[#3A3E40] bg-[#292C2D]">
            {PRICING_SNAPSHOT_ITEMS.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="grid grid-cols-12 items-center gap-4 border-b border-[#3A3E40] px-5 py-4 sm:px-8 hover:bg-[#202324] transition-colors"
              >
                <span className="col-span-6 sm:col-span-5 text-sm sm:text-base text-[#F4F4F0]">
                  {item.name}
                </span>
                <span className="hidden sm:block sm:col-span-5 text-xs text-[#A7AAA5]">
                  {item.note}
                </span>
                <span className="col-span-6 sm:col-span-2 text-right font-mono text-sm text-[#89917A]">
                  {item.price}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 9. PERFORMANCE ENGINEERING FEATURE */}
      <section className="border-b border-[#3A3E40] bg-[#161819] text-[#F4F4F0]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="mono-label text-[#89917A]">05 / Performance Engineering</p>
              <h2 className="text-3xl sm:text-5xl font-light text-[#F4F4F0]">
                Built for road, gravel, MTB and e-bike platforms.
              </h2>
              <p className="text-[#A7AAA5] leading-relaxed max-w-2xl">
                Modern integrated cockpits, electronic groupsets, tubeless wheelsets and air-sprung
                suspension require methodical procedures. Our performance division handles frame-up
                builds, ergonomic setups, suspension tuning and heavy-duty e-bike mechanical care.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
                {[
                  { label: "Suspension", href: "/performance/suspension" },
                  { label: "Bike Setup", href: "/performance/bike-setup" },
                  { label: "Custom Builds", href: "/performance/custom-builds" },
                  { label: "E-Bike Care", href: "/performance/e-bike" },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="border border-[#3A3E40] bg-[#202324] px-4 py-3 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors flex items-center justify-between"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="border border-[#3A3E40] p-8 space-y-5 bg-[#202324]">
                <p className="mono-label text-[#89917A]">Avorria Digital Bike Passport</p>
                <h3 className="text-2xl font-light text-[#F4F4F0]">
                  Verified service provenance for every bicycle.
                </h3>
                <p className="text-sm text-[#A7AAA5] leading-relaxed">
                  Track chain wear, brake pad tolerances, suspension pressure baselines, parts
                  installed and technician sign-offs in one structured digital record.
                </p>
                <Link
                  href="/passport"
                  className="inline-flex items-center gap-2 mono-label text-[#F4F4F0] hover:text-[#89917A]"
                >
                  Inspect Specimen Passport <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. MEMBERSHIP PROGRAMME */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="mono-label text-[#89917A] mb-3">06 / Avorria Care (Proposed Plans)</p>
              <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
                Structured annual maintenance memberships.
              </h2>
              <p className="mt-2 text-sm text-[#A7AAA5] max-w-2xl">
                Proposed membership tiers pending commercial &amp; payment activation. Designed for
                predictable preventative care, priority booking and Digital Bike Passport records.
              </p>
            </div>
            <Link
              href="/memberships"
              className="mono-label text-[#F4F4F0] hover:text-[#89917A] inline-flex items-center gap-2"
            >
              Compare Plans &amp; Fair Use <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {MEMBERSHIP_PLANS.map((plan) => (
              <div
                key={plan.id}
                className="border border-[#3A3E40] bg-[#202324] p-8 flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="mono-label text-[#A7AAA5]">Proposed Plan</span>
                    <span className="mono-label text-[#89917A]">
                      {plan.labourDiscountPercent}% Labour Off
                    </span>
                  </div>
                  <h3 className="text-2xl font-light text-[#F4F4F0]">{plan.name}</h3>
                  <p className="mt-2 text-sm text-[#A7AAA5]">{plan.tagline}</p>
                  <div className="mt-6 pb-6 border-b border-[#3A3E40]">
                    <span className="text-3xl font-light text-[#F4F4F0]">
                      {formatGBP(plan.monthlyPricePence)}
                    </span>
                    <span className="text-xs text-[#A7AAA5]"> / month · or {formatGBP(plan.annualPricePence)}/yr</span>
                  </div>
                  <ul className="mt-6 space-y-2.5 text-sm text-[#F4F4F0]">
                    {plan.features.slice(0, 3).map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href="/memberships"
                  className="inline-flex items-center justify-center border border-[#F4F4F0]/40 py-3 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  View Plan Details
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. BUSINESS & FLEET MAINTENANCE */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="mono-label text-[#89917A]">07 / Commercial &amp; Workplace</p>
              <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
                Workplace service days, commercial fleets &amp; retailer PDI.
              </h2>
              <p className="text-[#A7AAA5] leading-relaxed">
                We partner with employers, corporate campuses, bicycle retailers, cycling clubs and
                utility fleet operators for half-day and full-day on-site servicing, fleet condition
                assessments and preventative maintenance schedules.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/business"
                  className="inline-flex items-center gap-2 bg-[#89917A] px-6 py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                >
                  Commercial Enquiry <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/workplace"
                  className="inline-flex items-center gap-2 border border-[#F4F4F0]/40 px-6 py-3.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  Workplace Days
                </Link>
                <Link
                  href="/fleet-maintenance"
                  className="inline-flex items-center gap-2 border border-[#F4F4F0]/40 px-6 py-3.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
                >
                  Fleet Maintenance
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5 border border-[#3A3E40] bg-[#292C2D] p-8 space-y-4">
              <p className="mono-label text-[#89917A]">Commercial Scope</p>
              <ul className="space-y-3 text-sm text-[#F4F4F0]">
                <li className="border-b border-[#3A3E40] pb-2.5">Half-day &amp; full-day employer bike clinics</li>
                <li className="border-b border-[#3A3E40] pb-2.5">Cargo, utility &amp; e-bike fleet preventative care</li>
                <li className="border-b border-[#3A3E40] pb-2.5">Retailer assembly &amp; pre-delivery inspection (PDI)</li>
                <li>Consolidated compliance &amp; condition reporting</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 12. GEOGRAPHIC SERVICE COVERAGE */}
      <section className="border-b border-[#3A3E40] bg-[#292C2D]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="mono-label text-[#89917A] mb-3">08 / Coverage</p>
              <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
                South Yorkshire &amp; East Midlands launch network.
              </h2>
              <p className="mt-2 text-sm text-[#A7AAA5] max-w-2xl">
                Operating across eight core towns and cities with transparent zone-based travel rules,
                built on a scalable operational model with long-term national ambition.
              </p>
            </div>
            <Link
              href="/areas"
              className="mono-label text-[#F4F4F0] hover:text-[#89917A] inline-flex items-center gap-2"
            >
              Check Your Postcode <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {SERVICE_AREAS.map((area) => (
              <Link
                key={area.slug}
                href={`/areas/${area.slug}`}
                className="border border-[#3A3E40] bg-[#202324] p-6 hover:border-[#89917A] transition-colors group"
              >
                <p className="mono-label text-[#A7AAA5]">{area.region}</p>
                <h3 className="mt-2 text-xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                  {area.name}
                </h3>
                <p className="mt-2 mono-label text-[#89917A]">
                  {area.travelFeePence === 0
                    ? "Zone A · £0 Travel"
                    : `${area.zone.toUpperCase()} · ${formatGBP(area.travelFeePence)} Travel`}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 13. TRUST, QUALITY ASSURANCE & GENUINE FEEDBACK */}
      <section className="border-b border-[#3A3E40] bg-[#202324]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
          <div className="mb-12">
            <p className="mono-label text-[#89917A] mb-3">09 / Quality Assurance</p>
            <h2 className="text-3xl sm:text-4xl font-light text-[#F4F4F0]">
              Engineering discipline without inflated claims.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="border border-[#3A3E40] bg-[#292C2D] p-8 space-y-4">
              <ShieldCheck className="h-5 w-5 text-[#89917A]" aria-hidden="true" />
              <h3 className="text-xl font-light text-[#F4F4F0]">Customer Approval Charter</h3>
              <p className="text-sm text-[#A7AAA5] leading-relaxed">
                No replacement part or additional labour is ever fitted without your explicit
                approval. Every item is itemised clearly before work proceeds.
              </p>
            </div>
            <div className="border border-[#3A3E40] bg-[#292C2D] p-8 space-y-4">
              <Wrench className="h-5 w-5 text-[#89917A]" aria-hidden="true" />
              <h3 className="text-xl font-light text-[#F4F4F0]">Capability-Controlled Scope</h3>
              <p className="text-sm text-[#A7AAA5] leading-relaxed">
                Routine mobile servicing is clearly separated from specialist hydraulic, suspension
                and e-bike procedures, ensuring work matches verified tooling and competence.
              </p>
            </div>
            <div className="border border-[#3A3E40] bg-[#292C2D] p-8 space-y-4">
              <FileText className="h-5 w-5 text-[#89917A]" aria-hidden="true" />
              <h3 className="text-xl font-light text-[#F4F4F0]">Verified Launch Reviews</h3>
              <p className="text-sm text-[#A7AAA5] leading-relaxed">
                Avorria is a new standalone venture launching across South Yorkshire and the East
                Midlands. We publish only genuine, post-service verified rider feedback as bookings
                complete.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 14. FINAL BOOKING CTA */}
      <section className="bg-[#161819]">
        <div className="mx-auto max-w-[1360px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28 text-center">
          <p className="mono-label text-[#89917A] mb-4">10 / Ready When You Are</p>
          <h2 className="font-editorial text-3xl sm:text-5xl text-[#F4F4F0] max-w-3xl mx-auto">
            Precision bicycle care, without the workshop drop-off.
          </h2>
          <p className="mt-5 text-[#A7AAA5] max-w-xl mx-auto">
            Check your postcode, calculate an indicative quote and request a mobile workshop visit
            in under two minutes.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/book"
              className="inline-flex items-center justify-center gap-3 bg-[#89917A] px-8 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#161819] hover:bg-[#F4F4F0] transition-colors"
            >
              BOOK YOUR SERVICE <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center border border-[#F4F4F0]/40 px-8 py-4 text-[12px] font-medium tracking-[0.14em] uppercase text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
            >
              Speak With Our Team
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

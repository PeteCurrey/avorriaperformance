import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check, AlertCircle, ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { MEMBERSHIP_PLANS } from "@/data/memberships";
import { formatGBP } from "@/data/services";
import { getAsset } from "@/data/assets";
import { HeroEntrance, RevealSection } from "@/components/motion/MotionPrimitives";

export const metadata: Metadata = {
  title: "Memberships — Avorria Care",
  description:
    "Proposed Avorria Care membership plans featuring priority booking, Digital Bike Passport records, labour discounts and structured preventative maintenance.",
  alternates: { canonical: "/memberships" },
};

export default function MembershipsPage() {
  const trailAsset = getAsset("rider-trail-action");

  return (
    <>
      <section className="relative border-b border-[#3A3E40] bg-[#161819] overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src={trailAsset.src}
            alt={trailAsset.alt}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#161819] via-[#161819]/75 to-[#161819]/40"
          />
        </div>

        <HeroEntrance className="relative z-10 mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div data-hero-item>
            <Breadcrumbs items={[{ label: "Memberships" }]} />
          </div>

          <div className="max-w-3xl space-y-5">
            <div data-hero-item className="inline-flex items-center gap-2 border border-[#89917A] px-3 py-1">
              <span className="mono-label text-[#89917A]">
                Proposed Plans — Pending Commercial &amp; Payment Activation
              </span>
            </div>
            <h1 data-hero-item className="font-editorial text-4xl sm:text-6xl text-[#F4F4F0]">
              Avorria Care Ownership.
            </h1>
            <p data-hero-item className="text-base sm:text-lg text-[#F4F4F0]/85 leading-relaxed">
              Structured annual preventative maintenance, priority mobile dispatch, Digital Bike
              Passport provenance and member labour rates. Paid subscriptions activate only once
              our Stripe billing integration is live and verified.
            </p>
          </div>
        </HeroEntrance>
      </section>

      <section className="bg-[#202324] border-b border-[#3A3E40]">
        <RevealSection className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24 space-y-8">
          {MEMBERSHIP_PLANS.map((plan) => (
            <div
              key={plan.id}
              data-reveal
              className={`grid grid-cols-1 lg:grid-cols-12 border bg-[#161819] ${
                plan.id === "avorria-performance"
                  ? "border-[#89917A]"
                  : "border-[#3A3E40]"
              }`}
            >
              <div className="lg:col-span-4 p-8 sm:p-10 border-b lg:border-b-0 lg:border-r border-[#3A3E40] flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="mono-label text-[#89917A]">
                      {plan.status === "active_free" ? "Included Account" : "Proposed Tier"}
                    </span>
                    {plan.labourDiscountPercent > 0 && (
                      <span className="mono-label text-[#F4F4F0]">
                        {plan.labourDiscountPercent}% Labour Off
                      </span>
                    )}
                  </div>
                  <h2 className="text-3xl font-light text-[#F4F4F0]">{plan.name}</h2>
                  <p className="text-sm text-[#A7AAA5] leading-relaxed">{plan.tagline}</p>
                </div>

                <div className="pt-6 border-t border-[#3A3E40]">
                  <p className="font-editorial text-4xl text-[#F4F4F0]">
                    {formatGBP(plan.monthlyPricePence)}
                    <span className="text-sm text-[#A7AAA5] font-sans"> / month</span>
                  </p>
                  <p className="mono-label text-[#A7AAA5] mt-1.5">
                    Or {formatGBP(plan.annualPricePence)} billed annually
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5 p-8 sm:p-10 border-b lg:border-b-0 lg:border-r border-[#3A3E40] space-y-5">
                <p className="mono-label text-[#89917A]">Included Ownership Benefits</p>
                <ul className="space-y-3 text-sm text-[#F4F4F0]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-3 p-8 sm:p-10 flex flex-col justify-between gap-6 bg-[#292C2D]/50">
                <div className="space-y-3">
                  <p className="mono-label text-[#A7AAA5]">Exclusions &amp; Fair Use</p>
                  <ul className="space-y-2 text-xs text-[#A7AAA5]">
                    {plan.exclusions.map((exc) => (
                      <li key={exc} className="flex items-start gap-2">
                        <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{exc}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-[#F4F4F0] pt-2">{plan.fairUseSummary}</p>
                </div>

                <Link
                  href={`/contact?subject=membership-${plan.slug}`}
                  className={`group inline-flex items-center justify-center gap-2 py-3.5 px-5 mono-label font-medium transition-colors ${
                    plan.id === "avorria-performance"
                      ? "bg-[#89917A] text-[#161819] hover:bg-[#F4F4F0]"
                      : "border border-[#F4F4F0]/40 text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A]"
                  }`}
                >
                  <span>Register Launch Interest</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ))}

          <div data-reveal className="space-y-6 pt-8">
            <div className="max-w-2xl space-y-2">
              <p className="mono-label text-[#89917A]">Digital Ownership Artefacts (Illustrative Examples)</p>
              <h2 className="text-3xl font-light text-[#F4F4F0]">
                Structured provenance for every bicycle you own.
              </h2>
              <p className="text-sm text-[#A7AAA5]">
                Sample service records below are illustrative. Live records are generated from completed
                bookings and custom builds inside your Avorria account.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="border border-[#3A3E40] bg-[#161819] p-7 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="mono-label text-[#89917A]">Avorria Build Record</span>
                  <span className="mono-label text-[#A7AAA5]">Illustrative</span>
                </div>
                <h3 className="text-xl font-light text-[#F4F4F0]">Frame-Up Specification Sheet</h3>
                <dl className="space-y-2 text-xs border-t border-[#3A3E40] pt-4">
                  <div className="flex justify-between"><dt className="text-[#A7AAA5]">Frameset</dt><dd className="text-[#F4F4F0] font-mono">SL8 Carbon · 56cm</dd></div>
                  <div className="flex justify-between"><dt className="text-[#A7AAA5]">Groupset</dt><dd className="text-[#F4F4F0] font-mono">Ultegra Di2 12s</dd></div>
                  <div className="flex justify-between"><dt className="text-[#A7AAA5]">Stem / Bar Torque</dt><dd className="text-[#89917A] font-mono">5.0 Nm Verified</dd></div>
                  <div className="flex justify-between"><dt className="text-[#A7AAA5]">BB Interface</dt><dd className="text-[#F4F4F0] font-mono">T47 · Anti-Seize</dd></div>
                </dl>
              </div>

              <div className="border border-[#3A3E40] bg-[#161819] p-7 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="mono-label text-[#89917A]">Avorria Performance Report</span>
                  <span className="mono-label text-[#A7AAA5]">Illustrative</span>
                </div>
                <h3 className="text-xl font-light text-[#F4F4F0]">Engineering &amp; Measurement Log</h3>
                <dl className="space-y-2 text-xs border-t border-[#3A3E40] pt-4">
                  <div className="flex justify-between"><dt className="text-[#A7AAA5]">Fork Sag / Rebound</dt><dd className="text-[#F4F4F0] font-mono">24% · 7 clicks</dd></div>
                  <div className="flex justify-between"><dt className="text-[#A7AAA5]">Chain Elongation</dt><dd className="text-[#89917A] font-mono">0.35% (Healthy)</dd></div>
                  <div className="flex justify-between"><dt className="text-[#A7AAA5]">Front / Rear Rotor</dt><dd className="text-[#F4F4F0] font-mono">1.72mm / 1.68mm</dd></div>
                  <div className="flex justify-between"><dt className="text-[#A7AAA5]">Next Interval</dt><dd className="text-[#F4F4F0] font-mono">50h Lower-Leg</dd></div>
                </dl>
              </div>

              <div className="border border-[#3A3E40] bg-[#161819] p-7 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="mono-label text-[#89917A]">Digital Bike Passport</span>
                  <span className="mono-label text-[#A7AAA5]">Live Feature</span>
                </div>
                <h3 className="text-xl font-light text-[#F4F4F0]">Permanent Ownership Ledger</h3>
                <p className="text-xs text-[#A7AAA5] leading-relaxed border-t border-[#3A3E40] pt-4">
                  QR-linked frame identity, technician-signed service chronology, component change
                  history and verified ownership transfer.
                </p>
                <div className="flex gap-4 pt-2">
                  <Link href="/passport" className="mono-label text-[#89917A] hover:text-[#F4F4F0]">
                    Inspect Specimen →
                  </Link>
                  <Link href="/ai-bike-doctor" className="mono-label text-[#A7AAA5] hover:text-[#F4F4F0]">
                    AI Bike Doctor →
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div data-reveal className="border border-[#3A3E40] bg-[#161819] p-8 sm:p-10 space-y-3">
            <h2 className="text-xl font-light text-[#F4F4F0]">
              Fair-Use, Renewal &amp; Cancellation Policy
            </h2>
            <p className="text-sm text-[#A7AAA5] leading-relaxed">
              Avorria Care plans do not promise unlimited repairs or unlimited call-outs. Included
              services are capped per 12-month cycle as specified above, and replacement parts are
              always itemised separately. Once activated, monthly plans may be cancelled with 30
              days’ notice subject to settlement of any already-redeemed annual service value.
            </p>
          </div>
        </RevealSection>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Check, AlertCircle } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { MEMBERSHIP_PLANS } from "@/data/memberships";
import { formatGBP } from "@/data/services";

export const metadata: Metadata = {
  title: "Memberships — Avorria Care",
  description:
    "Proposed Avorria Care membership plans featuring priority booking, Digital Bike Passport records, labour discounts and structured preventative maintenance.",
  alternates: { canonical: "/memberships" },
};

export default function MembershipsPage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Memberships" }]} />

      <div className="max-w-3xl space-y-5 pb-12 border-b border-[#3A3E40]">
        <div className="inline-flex items-center gap-2 border border-[#89917A] px-3 py-1">
          <span className="mono-label text-[#89917A]">
            Proposed Plans — Pending Commercial &amp; Payment Activation
          </span>
        </div>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Avorria Care Membership Programme.
        </h1>
        <p className="text-[#A7AAA5] leading-relaxed">
          Structured annual preventative maintenance, priority dispatch, Digital Bike Passport
          provenance and member labour discounts. Paid recurring subscriptions will only be
          activated once our Stripe billing integration is live and verified.
        </p>
      </div>

      <div className="mt-14 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {MEMBERSHIP_PLANS.map((plan) => (
          <div
            key={plan.id}
            className="border border-[#3A3E40] bg-[#292C2D] p-8 flex flex-col justify-between gap-8"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="mono-label text-[#A7AAA5]">Proposed Tier</span>
                <span className="mono-label text-[#89917A]">
                  {plan.labourDiscountPercent}% Labour Discount
                </span>
              </div>
              <h2 className="text-2xl font-light text-[#F4F4F0]">{plan.name}</h2>
              <p className="mt-2 text-sm text-[#A7AAA5]">{plan.tagline}</p>

              <div className="mt-6 pb-6 border-b border-[#3A3E40]">
                <p className="text-3xl font-light text-[#F4F4F0]">
                  {formatGBP(plan.monthlyPricePence)}
                  <span className="text-sm text-[#A7AAA5]"> / month</span>
                </p>
                <p className="mono-label text-[#A7AAA5] mt-1">
                  Or {formatGBP(plan.annualPricePence)} billed annually
                </p>
              </div>

              <div className="mt-6 space-y-3">
                <p className="mono-label text-[#F4F4F0]">Included Benefits</p>
                <ul className="space-y-2.5 text-sm text-[#F4F4F0]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-6 border-t border-[#3A3E40] space-y-3">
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
            </div>

            <Link
              href={`/contact?subject=membership-${plan.slug}`}
              className="inline-flex items-center justify-center border border-[#F4F4F0]/40 py-3.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
            >
              Register Launch Interest
            </Link>
          </div>
        ))}
      </div>

      <div className="mt-14 border border-[#3A3E40] bg-[#292C2D] p-8 space-y-3">
        <h2 className="text-xl font-light text-[#F4F4F0]">
          Fair-Use, Renewal &amp; Cancellation Policy
        </h2>
        <p className="text-sm text-[#A7AAA5] leading-relaxed">
          Avorria Care plans do not promise unlimited repairs or unlimited call-outs. Included
          services are capped per 12-month cycle as specified above, and replacement parts are
          always itemised separately. Once activated, monthly plans may be cancelled with 30 days’
          notice subject to settlement of any already-redeemed annual service value.
        </p>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Check, AlertCircle } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SERVICE_PLANS } from "@/data/service-plans";
import { formatGBP } from "@/data/services";

export const metadata: Metadata = {
  title: "Service Plans — Preventative Maintenance Packages",
  description:
    "Configurable annual and monthly bicycle service plans: Essential Bike Care, Performance Maintenance, Complete Bike Care, Suspension Care and E-bike Maintenance.",
  alternates: { canonical: "/service-plans" },
};

export default function ServicePlansPage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Service Plans" }]} />

      <div className="max-w-3xl space-y-5 pb-12 border-b border-[#3A3E40]">
        <p className="mono-label text-[#89917A]">Preventative Maintenance Packages</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Structured Service Plans.
        </h1>
        <p className="text-[#A7AAA5] leading-relaxed">
          Separate from AVORRIA Memberships, Service Plans pre-allocate scheduled workshop
          visits for your specific bicycle platform. Entitlements are tracked per bike to prevent
          double-counting and activate only upon verified Stripe payment.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {SERVICE_PLANS.map((plan) => (
          <div
            key={plan.slug}
            className="border border-[#3A3E40] bg-[#292C2D] p-8 flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="mono-label text-[#89917A]">{plan.frequencyLabel}</span>
                <span className="mono-label text-[#A7AAA5]">
                  {plan.eligibleBicycleTypes.join(" / ")}
                </span>
              </div>
              <h2 className="text-2xl font-light text-[#F4F4F0]">{plan.name}</h2>
              <p className="text-sm text-[#A7AAA5]">{plan.tagline}</p>

              <div className="pt-2 pb-4 border-b border-[#3A3E40]">
                <span className="text-3xl font-light text-[#F4F4F0]">
                  {formatGBP(plan.monthlyPricePence)}
                </span>
                <span className="text-xs text-[#A7AAA5]">
                  {" "}
                  / month · or {formatGBP(plan.annualPricePence)}/yr
                </span>
              </div>

              <ul className="space-y-2 text-sm text-[#F4F4F0]">
                {plan.inclusions.map((inc) => (
                  <li key={inc} className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-3 border-t border-[#3A3E40] space-y-1.5 text-xs text-[#A7AAA5]">
                <p className="flex items-start gap-2">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Excludes: {plan.consumableExclusions.join(", ")}</span>
                </p>
                <p>{plan.renewalRule}</p>
              </div>
            </div>

            <Link
              href="/account"
              className="inline-flex items-center justify-center border border-[#F4F4F0]/40 py-3 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
            >
              Manage in Customer Account
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

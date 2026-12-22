import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

export const metadata: Metadata = {
  title: "Commercial Fleet Maintenance",
  description:
    "Scheduled preventative maintenance, condition assessments and multi-site servicing for delivery, utility and corporate bicycle fleets.",
  alternates: { canonical: "/fleet-maintenance" },
};

export default function FleetMaintenancePage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs
        items={[
          { label: "Business", href: "/business" },
          { label: "Fleet Maintenance" },
        ]}
      />

      <div className="max-w-3xl space-y-5 pb-12 border-b border-[#3A3E40]">
        <p className="mono-label text-[#89917A]">Fleet &amp; Utility Operations</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Commercial Fleet Maintenance.
        </h1>
        <p className="text-[#A7AAA5] leading-relaxed">
          Keep delivery, cargo, utility and pool fleets roadworthy and compliant with scheduled
          preventative servicing, brake and drivetrain wear tracking, and consolidated reporting.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="border border-[#3A3E40] bg-[#292C2D] p-8 space-y-4">
          <p className="mono-label text-[#A7AAA5]">Fleet Capabilities</p>
          <ul className="space-y-3 text-sm text-[#F4F4F0]">
            {[
              "Initial fleet condition audits & asset tagging",
              "Scheduled preventative maintenance intervals",
              "Multi-site mobile servicing across South Yorkshire & East Midlands",
              "Consolidated Digital Bike Passport compliance logs",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border border-[#3A3E40] bg-[#292C2D] p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="mono-label text-[#A7AAA5]">Fleet Scoping</p>
            <h2 className="text-2xl font-light text-[#F4F4F0]">Accurate Scoping Before Pricing</h2>
            <p className="text-sm text-[#A7AAA5] leading-relaxed">
              Every fleet varies by bike type, daily mileage, e-bike drive unit and turnaround
              requirement. Share your fleet profile via our commercial enquiry form.
            </p>
          </div>
          <Link
            href="/business#commercial-enquiry"
            className="inline-flex items-center justify-center gap-2 bg-[#89917A] py-3.5 px-6 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
          >
            Submit Fleet Enquiry <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

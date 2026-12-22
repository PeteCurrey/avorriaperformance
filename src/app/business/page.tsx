import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { CommercialEnquiryForm } from "@/components/forms/CommercialEnquiryForm";

export const metadata: Metadata = {
  title: "Business, Workplace & Fleet Servicing",
  description:
    "Mobile bicycle servicing for employers, corporate workplaces, bicycle retailers, cycling clubs, events and commercial fleets.",
  alternates: { canonical: "/business" },
};

const COMMERCIAL_PILLARS = [
  {
    title: "Workplace Service Days",
    detail: "Half-day and full-day on-site clinics for employers and corporate campuses.",
  },
  {
    title: "Fleet Condition Assessments",
    detail: "Baseline safety audits, wear forecasting and asset logging across multi-bike fleets.",
  },
  {
    title: "Scheduled Preventative Maintenance",
    detail: "Recurring service intervals tailored to delivery, utility and pool fleet mileage.",
  },
  {
    title: "Multi-Site Servicing",
    detail: "Coordinated mobile workshop visits across South Yorkshire and East Midlands sites.",
  },
  {
    title: "Retailer Assembly & PDI",
    detail: "Overflow boxed-bike assembly and pre-delivery inspection support for cycle retailers.",
  },
  {
    title: "Commercial Reporting",
    detail: "Consolidated Digital Bike Passport summaries and compliance logs per site.",
  },
];

export default function BusinessPage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Business" }]} />

      <div className="max-w-3xl space-y-5 pb-12 border-b border-[#3A3E40]">
        <p className="mono-label text-[#89917A]">Avorria Commercial</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Commercial, Workplace &amp; Fleet Engineering.
        </h1>
        <p className="text-[#A7AAA5] leading-relaxed">
          Dedicated mobile workshop support for employers, corporate workplaces, bicycle retailers,
          cycling clubs, events and utility fleet operators. Every commercial engagement is scoped
          individually—we never quote fixed contract pricing before operational requirements are
          understood.
        </p>
        <div className="flex flex-wrap gap-4 pt-2">
          <Link
            href="/workplace"
            className="border border-[#F4F4F0]/40 px-5 py-2.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
          >
            Workplace Clinics
          </Link>
          <Link
            href="/fleet-maintenance"
            className="border border-[#F4F4F0]/40 px-5 py-2.5 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
          >
            Fleet Maintenance
          </Link>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {COMMERCIAL_PILLARS.map((pillar) => (
          <div key={pillar.title} className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-2">
            <h2 className="text-xl font-light text-[#F4F4F0]">{pillar.title}</h2>
            <p className="text-sm text-[#A7AAA5] leading-relaxed">{pillar.detail}</p>
          </div>
        ))}
      </div>

      <section id="commercial-enquiry" className="mt-16 space-y-6">
        <div>
          <p className="mono-label text-[#89917A]">Scoping Request</p>
          <h2 className="text-3xl font-light text-[#F4F4F0] mt-2">
            Request a Commercial Proposal
          </h2>
        </div>
        <CommercialEnquiryForm />
      </section>
    </div>
  );
}

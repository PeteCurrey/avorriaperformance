import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

export const metadata: Metadata = {
  title: "Booking, Service & Safety Terms",
  description:
    "Clear customer-facing terms covering booking, cancellation, deposits, additional work approval, parts, warranty, property and e-bike battery handling.",
  alternates: { canonical: "/terms" },
};

const SECTIONS = [
  {
    title: "1. Booking & Appointment Requests",
    body: "All bookings submitted through Avorria are subject to postcode zone eligibility, minimum booking values in Zone B/C, and technician capability verification. Appointments are confirmed once reviewed by dispatch.",
  },
  {
    title: "2. Cancellation & Rescheduling",
    body: "Customers may reschedule or cancel an appointment free of charge with at least 24 hours' notice prior to the agreed arrival window. Late cancellations within 24 hours or missed appointments where the technician has dispatched may incur a call-out contribution.",
  },
  {
    title: "3. Deposits & Payment",
    body: "During pre-launch, no card payment or deposit is collected online at booking submission. Where deposits are introduced for high-value custom builds or specialist parts orders, terms will be stated transparently prior to checkout.",
  },
  {
    title: "4. Additional Work & Parts Approval",
    body: "Replacement parts, wear items and additional labour outside the booked service scope are never fitted without prior customer approval. We provide itemised pricing before proceeding.",
  },
  {
    title: "5. Parts & Workmanship Warranty",
    body: "Avorria provides a 30-day workmanship guarantee on mechanical adjustments completed during a service, excluding normal wear, crash damage, misuse or third-party tampering. Supplied parts carry the relevant manufacturer warranty.",
  },
  {
    title: "6. Customer Property & Inspection",
    body: "Bicycles remain the customer's responsibility outside active workshop custody. Pre-existing frame cracks, seized components or corroded fasteners will be documented prior to work.",
  },
  {
    title: "7. E-Bike & Lithium-Ion Battery Handling",
    body: "Technicians inspect external mounts, connectors and mechanical components only. Avorria does not open, modify or repair sealed lithium-ion battery packs. Damaged or swollen batteries cannot be transported or serviced.",
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Service & Safety Terms" }]} />

      <div className="max-w-3xl space-y-4 pb-12 border-b border-[#3A3E40]">
        <p className="mono-label text-[#89917A]">Technical &amp; Operational Governance</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Booking, Service &amp; Safety Terms.
        </h1>
      </div>

      <div className="mt-10 max-w-3xl space-y-10">
        {SECTIONS.map((sec) => (
          <section key={sec.title} className="space-y-2 border-b border-[#3A3E40] pb-8">
            <h2 className="text-xl font-light text-[#F4F4F0]">{sec.title}</h2>
            <p className="text-sm text-[#A7AAA5] leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

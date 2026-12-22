import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

export const metadata: Metadata = {
  title: "Workplace Bicycle Servicing Days",
  description:
    "Half-day and full-day on-site mobile bicycle servicing clinics for employers and corporate campuses across South Yorkshire and the East Midlands.",
  alternates: { canonical: "/workplace" },
};

export default function WorkplacePage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs
        items={[
          { label: "Business", href: "/business" },
          { label: "Workplace Days" },
        ]}
      />

      <div className="max-w-3xl space-y-5 pb-12 border-b border-[#3A3E40]">
        <p className="mono-label text-[#89917A]">Employer &amp; Campus Clinics</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Workplace Bicycle Service Days.
        </h1>
        <p className="text-[#A7AAA5] leading-relaxed">
          Support active commuting and Cycle to Work participation with half-day or full-day
          on-site mobile workshop clinics at your office or campus car park.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="border border-[#3A3E40] bg-[#292C2D] p-8 space-y-4">
          <p className="mono-label text-[#A7AAA5]">Format Options</p>
          <h2 className="text-2xl font-light text-[#F4F4F0]">Half-Day &amp; Full-Day Clinics</h2>
          <ul className="space-y-3 text-sm text-[#F4F4F0]">
            {[
              "Dedicated Avorria technician and self-contained workshop on site",
              "Pre-booked employee slots (Safety Checks or Essential Services)",
              "Employer-subsidised or employee-paid billing structures",
              "Digital Bike Passport report issued to each rider",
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
            <p className="mono-label text-[#A7AAA5]">Scoped Proposals</p>
            <h2 className="text-2xl font-light text-[#F4F4F0]">Tailored to Site &amp; Headcount</h2>
            <p className="text-sm text-[#A7AAA5] leading-relaxed">
              We do not quote fixed corporate contract rates without understanding your site
              access, expected bike volume and service depth. Submit a commercial enquiry for a
              tailored proposal.
            </p>
          </div>
          <Link
            href="/business#commercial-enquiry"
            className="inline-flex items-center justify-center gap-2 bg-[#89917A] py-3.5 px-6 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
          >
            Request Workplace Proposal <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}

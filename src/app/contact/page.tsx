import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { CommercialEnquiryForm } from "@/components/forms/CommercialEnquiryForm";

export const metadata: Metadata = {
  title: "Contact Avorria",
  description:
    "Contact Avorria regarding mobile bicycle servicing, membership interest, or commercial and workplace clinics.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Contact" }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="mono-label text-[#89917A]">Direct Dispatch &amp; Enquiries</p>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
            Speak with Avorria.
          </h1>
          <p className="text-[#A7AAA5] leading-relaxed">
            For individual bicycle servicing, use our{" "}
            <Link href="/book" className="underline text-[#F4F4F0] hover:text-[#89917A]">
              online booking &amp; quotation flow
            </Link>
            . For workplace clinics, fleet maintenance, club events or membership launch enquiries,
            complete the form opposite.
          </p>
          <div className="border-t border-[#3A3E40] pt-6 space-y-3 text-sm">
            <div>
              <p className="mono-label text-[#A7AAA5]">Operating Region</p>
              <p className="text-[#F4F4F0] mt-1">South Yorkshire &amp; East Midlands, UK</p>
            </div>
            <div>
              <p className="mono-label text-[#A7AAA5]">Hours</p>
              <p className="text-[#F4F4F0] mt-1">Monday – Saturday · 08:30 – 17:30</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <CommercialEnquiryForm />
        </div>
      </div>
    </div>
  );
}

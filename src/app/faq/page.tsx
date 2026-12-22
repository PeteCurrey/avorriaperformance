import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers on Avorria mobile bicycle servicing, postcode coverage, parts approval, e-bike safety and Digital Bike Passports.",
  alternates: { canonical: "/faq" },
};

const FAQS = [
  {
    q: "How does mobile servicing work at my home or workplace?",
    a: "Our self-contained mobile workshop arrives at your driveway, kerbside or workplace car park. You hand over the bicycle, we perform the agreed inspection and service, and we walk you through any findings before issuing your Digital Bike Passport summary.",
  },
  {
    q: "Are replacement parts included in the service price?",
    a: "No. Listed service prices cover technician labour, workshop consumables (grease, threadlocker, standard degreaser/lubricants) and inspection. Replacement parts such as chains, cassettes, brake pads, cables or bearings are always itemised and approved by you before fitting.",
  },
  {
    q: "Why does the booking form request a preferred date rather than showing live calendar slots?",
    a: "We match technician capability (such as hydraulic or suspension certification) and regional route efficiency to each booking. Requests are reviewed by dispatch and confirmed directly rather than displaying synthetic availability.",
  },
  {
    q: "When am I charged for a booking?",
    a: "During our pre-launch appointment-request phase, no online card payment is taken on submission. Payment integration will be enabled only once fully configured and tested.",
  },
  {
    q: "Do you work on e-bikes and cargo bikes?",
    a: "Yes—our mechanical servicing covers drivetrain, hydraulic brakes, wheels and fastener torque on approved e-bike platforms. We never open sealed lithium-ion battery packs or perform unauthorised cell repairs.",
  },
  {
    q: "Where does Avorria currently operate?",
    a: "Our launch network covers Sheffield, Rotherham, Doncaster, Barnsley, Chesterfield, Worksop, Nottingham and Derby. National expansion is our long-term ambition.",
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "FAQ" }]} />

      <div className="max-w-3xl space-y-4 pb-12 border-b border-[#3A3E40]">
        <p className="mono-label text-[#89917A]">Support &amp; Clarity</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Frequently Asked Questions.
        </h1>
      </div>

      <div className="mt-10 divide-y divide-[#3A3E40] border-b border-[#3A3E40]">
        {FAQS.map((item) => (
          <div key={item.q} className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-4">
            <h2 className="lg:col-span-5 text-lg font-light text-[#F4F4F0]">{item.q}</h2>
            <p className="lg:col-span-7 text-sm text-[#A7AAA5] leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap gap-4">
        <Link
          href="/terms"
          className="border border-[#F4F4F0]/40 px-6 py-3 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
        >
          Read Service &amp; Safety Terms
        </Link>
        <Link
          href="/book"
          className="bg-[#89917A] px-6 py-3 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
        >
          Book Your Service
        </Link>
      </div>
    </div>
  );
}

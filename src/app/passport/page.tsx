import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { DigitalBikePassport } from "@/types/domain";

export const metadata: Metadata = {
  title: "Avorria Digital Bike Passport",
  description:
    "Structured digital service history, component measurements, parts approval logs and next-interval guidance for every bicycle serviced by Avorria.",
  alternates: { canonical: "/passport" },
};

const SPECIMEN_PASSPORT: DigitalBikePassport = {
  passportId: "AV-PASSPORT-SPECIMEN-001",
  ownerId: "specimen",
  ownerReference: "Specimen Demonstration Record (Non-Personal)",
  bicycleType: "road",
  make: "Factor",
  model: "OSTRO VAM (Specimen)",
  year: 2025,
  frameSize: "54cm",
  serialNumberMasked: "FCT-****-8821",
  drivetrainSpec: "Shimano Ultegra Di2 12-Speed · 52/36T · 11-30T",
  brakeSpec: "Hydraulic Disc · 160mm Front / 140mm Rear",
  tyreSetup: "28mm Tubeless · 68 PSI F / 72 PSI R",
  photoUrls: ["/images/hero-workshop.jpg"],
  componentInventory: [],
  upgradeHistory: [],
  maintenanceStatus: "optimal",
  nextRecommendedServiceDate: "2027-06-15",
  recommendedActions: ["Inspect rear tyre tread depth in ~1,000 km"],
  publicShareEnabled: true,
  records: [
    {
      recordId: "SRV-2026-014",
      date: "2026-12-15",
      serviceName: "Complete Service",
      technicianId: "usr-tech-1",
      technicianName: "Lead Workshop Technician",
      technicianCredential: "Cytech Level 3 / Hydraulic Certified",
      workCompleted: [
        "Off-bike ultrasonic drivetrain degrease & hot-wax chain prep",
        "Bottom bracket & headset bearing inspection and re-grease",
        "Derailleur hanger aligned within 0.5mm tolerance",
        "Front & rear hydraulic brake bleed (Shimano mineral oil)",
      ],
      partsInstalled: [
        { part: "Shimano L05A-RF Resin Disc Pads (Pair)", approvedByCustomer: true },
        { part: "Tubeless Sealant Replenishment (120ml)", approvedByCustomer: true },
      ],
      measurements: [
        { label: "Chain Wear", value: "0.25% (Pass)", status: "pass" },
        { label: "Front Rotor Thickness", value: "1.72 mm (Min 1.50 mm)", status: "pass" },
        { label: "Rear Tyre Tread", value: "Monitor in ~1,000 km", status: "monitor" },
        { label: "Cockpit Stem Bolts", value: "5.2 Nm Verified", status: "pass" },
      ],
      recommendations: ["Inspect rear tyre tread depth in ~1,000 km"],
      customerApprovedAt: "2026-12-15T11:20:00Z",
      signedOff: true,
    },
  ],
};

export default function PassportPage() {
  const rec = SPECIMEN_PASSPORT.records[0];

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Digital Bike Passport" }]} />

      <div className="max-w-3xl space-y-4 pb-12 border-b border-[#3A3E40]">
        <p className="mono-label text-[#89917A]">Digital Service Record Architecture</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Avorria Digital Bike Passport.
        </h1>
        <p className="text-[#A7AAA5] leading-relaxed">
          Every serviced bicycle receives a private, structured digital record capturing
          measurements, parts installed, customer approvals, technician credentials and next
          recommended intervals. Private customer records are never exposed publicly.
        </p>
      </div>

      <div className="mt-12 border border-[#3A3E40] bg-[#292C2D]">
        <div className="border-b border-[#3A3E40] bg-[#161819] text-[#F4F4F0] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="mono-label text-[#89917A]">{SPECIMEN_PASSPORT.passportId}</p>
            <h2 className="text-2xl font-light text-[#F4F4F0] mt-1">
              {SPECIMEN_PASSPORT.make} {SPECIMEN_PASSPORT.model}
            </h2>
          </div>
          <div className="text-left sm:text-right">
            <p className="mono-label text-[#A7AAA5]">Next Recommended Service</p>
            <p className="font-mono text-sm text-[#F4F4F0] mt-1">
              {SPECIMEN_PASSPORT.nextRecommendedServiceDate}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border-b border-[#3A3E40] divide-y md:divide-y-0 md:divide-x divide-[#3A3E40]">
          <div className="p-6">
            <p className="mono-label text-[#A7AAA5]">Drivetrain</p>
            <p className="text-sm text-[#F4F4F0] mt-1">{SPECIMEN_PASSPORT.drivetrainSpec}</p>
          </div>
          <div className="p-6">
            <p className="mono-label text-[#A7AAA5]">Braking System</p>
            <p className="text-sm text-[#F4F4F0] mt-1">{SPECIMEN_PASSPORT.brakeSpec}</p>
          </div>
          <div className="p-6">
            <p className="mono-label text-[#A7AAA5]">Tyre &amp; Pressure Baseline</p>
            <p className="text-sm text-[#F4F4F0] mt-1">{SPECIMEN_PASSPORT.tyreSetup}</p>
          </div>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <p className="mono-label text-[#A7AAA5]">
              Work Completed · {rec.date} ({rec.serviceName})
            </p>
            <ul className="space-y-2 text-sm text-[#F4F4F0]">
              {rec.workCompleted.map((w) => (
                <li key={w} className="border-b border-[#3A3E40] pb-2">· {w}</li>
              ))}
            </ul>
            <p className="mono-label text-[#A7AAA5] pt-2">Customer-Approved Parts</p>
            <ul className="space-y-1.5 text-sm text-[#F4F4F0]">
              {rec.partsInstalled.map((p) => (
                <li key={p.part}>· {p.part} (Approved)</li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <p className="mono-label text-[#A7AAA5]">Inspection Measurements</p>
            <div className="border border-[#3A3E40] divide-y divide-[#3A3E40]">
              {rec.measurements.map((m) => (
                <div key={m.label} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="text-[#A7AAA5]">{m.label}</span>
                  <span className="font-mono text-[#F4F4F0]">{m.value}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#A7AAA5]">
              Signed off by {rec.technicianName} ({rec.technicianCredential}).
            </p>
          </div>
        </div>
      </div>

      <div className="mt-10">
        <Link
          href="/book"
          className="inline-flex items-center bg-[#89917A] px-7 py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
        >
          Book a Service to Start Your Passport
        </Link>
      </div>
    </div>
  );
}

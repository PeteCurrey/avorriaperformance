import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { AiAssistantPanel } from "@/components/ai/AiAssistantPanel";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";

export const metadata: Metadata = {
  title: "AI Bike Doctor & Cycling Intelligence",
  description:
    "Guided symptom triage, suspension setup advice, component upgrade compatibility and Digital Bike Passport maintenance intelligence.",
  alternates: { canonical: "/ai-bike-doctor" },
};

export default async function AiBikeDoctorPage() {
  const session = await getCurrentSession();
  const db = await readEcosystemDb();
  const passports = session
    ? db.passports.filter((p) => p.ownerId === session.userId)
    : [];

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "AI Bike Doctor" }]} />

      <div className="max-w-3xl space-y-4 pb-12 border-b border-[#3A3E40] mb-12">
        <p className="mono-label text-[#89917A]">AI Cycling Intelligence</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          AI Bike Doctor &amp; Engineering Advisor.
        </h1>
        <p className="text-[#A7AAA5] leading-relaxed">
          Structured diagnostic triage, suspension baseline guidance and upgrade compatibility
          grounded in your registered Digital Bike Passport. Possible causes are always separated
          from technician-confirmed findings.
        </p>
      </div>

      <AiAssistantPanel
        passports={passports}
        authenticated={Boolean(session)}
      />
    </div>
  );
}

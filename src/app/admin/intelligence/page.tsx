import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { buildUnifiedCommercialReport } from "@/lib/intelligence/financial-engine";
import { runAiCommercialAnalyst } from "@/lib/intelligence/ai-analyst";
import { IntelligenceCentreClient } from "@/components/admin/IntelligenceCentreClient";

export const metadata: Metadata = {
  title: "AVORRIA Commercial Intelligence Centre",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminIntelligencePage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/account");

  const db = await readEcosystemDb();
  const report = buildUnifiedCommercialReport(db);
  const analyst = runAiCommercialAnalyst(report);

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <IntelligenceCentreClient initialReport={report} initialAnalyst={analyst} />
    </div>
  );
}

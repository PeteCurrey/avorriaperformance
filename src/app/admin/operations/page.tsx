import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { runAiOperationsAssistant } from "@/lib/operations/ai-ops";
import { OperationsCentreClient } from "@/components/admin/OperationsCentreClient";

export const metadata: Metadata = {
  title: "AVORRIA Operations Centre",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminOperationsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/account");

  const db = await readEcosystemDb();

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <OperationsCentreClient
        initialJobs={db.engineeringJobs ?? []}
        resources={db.workshopResources ?? []}
        engineers={db.users
          .filter((u) => u.role === "technician" || u.role === "admin")
          .map((u) => ({ id: u.id, name: u.name, role: u.role }))}
        initialInventory={db.inventoryItems ?? []}
        initialPurchaseRequests={db.purchaseRequests ?? []}
        aiBriefing={runAiOperationsAssistant(db, {})}
      />
    </div>
  );
}

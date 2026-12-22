import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { EngineerPortalClient } from "@/components/engineer/EngineerPortalClient";

export const metadata: Metadata = {
  title: "Engineer Portal",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function EngineerPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "technician" && session.role !== "admin") {
    redirect("/account");
  }

  const db = await readEcosystemDb();
  const jobs = (db.engineeringJobs ?? []).filter(
    (j) => session.role === "admin" || j.assignedEngineerId === session.userId,
  );

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <EngineerPortalClient technicianName={session.name} initialJobs={jobs} />
    </div>
  );
}

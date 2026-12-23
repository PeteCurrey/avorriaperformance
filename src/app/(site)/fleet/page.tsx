import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { resolveUserFleetContext, sanitizeOrganisationForCustomer } from "@/lib/fleet/service";
import { FleetDashboardClient } from "@/components/fleet/FleetDashboardClient";

export const metadata: Metadata = {
  title: "Commercial Fleet Management Portal",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function FleetPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  const db = await readEcosystemDb();
  const ctx = resolveUserFleetContext(db, session.userId, session.role);
  if (!ctx.organisation || !ctx.memberRole) {
    redirect("/account");
  }

  const orgId = ctx.organisation.id;
  const fleet =
    session.role === "admin"
      ? ctx.organisation
      : sanitizeOrganisationForCustomer(ctx.organisation);
  const bikes = db.passports.filter((p) => p.fleetOrganisationId === orgId);
  const defects = db.fleetDefects.filter((d) => d.fleetOrganisationId === orgId);
  const locations = (db.fleetLocations ?? []).filter((l) => l.organisationId === orgId);
  const contracts = (db.fleetContracts ?? []).filter((c) => c.organisationId === orgId);
  const requests = (db.fleetServiceRequests ?? []).filter((r) => r.organisationId === orgId);
  const members = (db.organisationMembers ?? []).filter((m) => m.organisationId === orgId);
  const notifications = (db.fleetNotifications ?? []).filter((n) => n.organisationId === orgId);

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <FleetDashboardClient
        fleet={fleet}
        memberRole={ctx.memberRole}
        initialBikes={bikes}
        initialDefects={defects}
        initialLocations={locations}
        initialContracts={contracts}
        initialRequests={requests}
        initialMembers={members}
        initialNotifications={notifications}
      />
    </div>
  );
}

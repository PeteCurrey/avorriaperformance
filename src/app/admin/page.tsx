import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { AdminPortalClient } from "@/components/admin/AdminPortalClient";

export const metadata: Metadata = {
  title: "Admin Control Centre",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/account");

  const db = await readEcosystemDb();
  const customers = db.users.filter((u) => u.role === "customer");
  const paidMemberships = db.memberships.filter(
    (m) => m.verifiedPayment && m.status === "active" && m.tier !== "avorria-free",
  );
  const collectedFleetPence = db.fleets.reduce((s, f) => s + f.collectedSpendPence, 0);
  const projectedFleetContractPence = db.fleets.reduce((s, f) => s + f.annualContractPence, 0);
  const projectedBookingPipelinePence = db.bookings.reduce(
    (s, b) => s + b.estimatedTotalPence,
    0,
  );

  const metrics = {
    totalCustomers: customers.length,
    activeRegisteredBikes: db.passports.length,
    repeatCustomers: customers.filter(
      (c) => db.passports.filter((p) => p.ownerId === c.id).length > 1,
    ).length,
    activePaidMemberships: paidMemberships.length,
    freeMemberships: db.memberships.filter((m) => m.tier === "avorria-free").length,
    collectedMrrPence: 0,
    collectedArrPence: 0,
    collectedServiceRevenuePence: 0,
    collectedFleetRevenuePence: collectedFleetPence,
    projectedFleetContractPence,
    projectedBookingPipelinePence,
    totalBookings: db.bookings.length,
    totalCommercialEnquiries: db.enquiries.length,
    totalEvents: db.events.length,
    totalAuditLogs: db.auditLogs.length,
  };

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <AdminPortalClient
        metrics={metrics}
        recentBookings={db.bookings.slice(-10).reverse()}
        recentEnquiries={db.enquiries.slice(-10).reverse()}
        initialEvents={db.events}
        auditLogs={db.auditLogs.slice(-20).reverse()}
      />
    </div>
  );
}

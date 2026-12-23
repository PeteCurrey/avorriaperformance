import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { isStripeConfigured } from "@/lib/stripe";
import { getUserEntitlementSummary } from "@/lib/entitlements";
import { AccountDashboardClient } from "@/components/account/AccountDashboardClient";

export const metadata: Metadata = {
  title: "Customer Account & Digital Garage",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  const db = await readEcosystemDb();
  const passports = db.passports.filter((p) => p.ownerId === session.userId);
  const membership = db.memberships.find((m) => m.userId === session.userId) ?? null;
  const servicePlans = db.servicePlanEntitlements.filter((s) => s.userId === session.userId);
  const invoices = (db.invoices ?? []).filter((i) => i.userId === session.userId);
  const entitlementSummary = getUserEntitlementSummary(db, session.userId);
  const bookings = db.bookings.filter(
    (b) => b.payload.customerEmail.toLowerCase() === session.email.toLowerCase(),
  );
  const eventRegistrations = db.eventRegistrations
    .filter((r) => r.userId === session.userId)
    .map((r) => ({
      ...r,
      eventTitle: db.events.find((e) => e.id === r.eventId)?.title ?? r.eventId,
    }));

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <AccountDashboardClient
        userName={session.name}
        userEmail={session.email}
        initialPassports={passports}
        membership={membership}
        servicePlans={servicePlans}
        invoices={invoices}
        entitlementSummary={entitlementSummary}
        bookings={bookings}
        eventRegistrations={eventRegistrations}
        stripeConfigured={isStripeConfigured()}
      />
    </div>
  );
}

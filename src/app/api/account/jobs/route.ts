import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { sanitizeJobForCustomer } from "@/lib/operations/jobs";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const db = await readEcosystemDb();
  const jobs = (db.engineeringJobs ?? [])
    .filter(
      (j) =>
        j.customerId === session.userId ||
        j.customerContact?.toLowerCase() === session.email.toLowerCase(),
    )
    .map(sanitizeJobForCustomer);

  const notifications = (db.operationalNotifications ?? []).filter(
    (n) => n.recipientUserId === session.userId,
  );

  return NextResponse.json({ jobs, notifications });
}

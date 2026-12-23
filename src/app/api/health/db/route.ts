import { NextResponse } from "next/server";
import { siteChecks } from "@/lib/control/checks";

export const dynamic = "force-dynamic";

/** For uptime monitoring. Says whether the two stores the site depends on answer, and nothing else. */
export async function GET() {
  const [bookings, admin] = await siteChecks();
  const healthy = bookings.ok && admin.ok;
  return NextResponse.json({ healthy, bookings: bookings.ok, admin: admin.ok, checkedAt: new Date().toISOString() }, { status: healthy ? 200 : 503 });
}

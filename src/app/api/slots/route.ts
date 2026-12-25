import { NextRequest, NextResponse } from "next/server";
import { clientIp } from "@/lib/client-ip";
import { findTimes } from "@/lib/control/slots";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Free arrival times for a visit this long. Says nothing about what fills the rest of the day. */
export async function GET(request: NextRequest) {
  if (!checkRateLimit(`slots:${clientIp(request)}`, 60, 60_000).allowed) return NextResponse.json({ error: "Too many tries. Wait a minute." }, { status: 429 });
  const date = request.nextUrl.searchParams.get("date") ?? "";
  const minutes = Number(request.nextUrl.searchParams.get("minutes"));
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 5000 || (date && !/^\d{4}-\d{2}-\d{2}$/.test(date))) return NextResponse.json({ error: "Pick a day." }, { status: 400 });
  return NextResponse.json(await findTimes(date, minutes), { headers: { "Cache-Control": "no-store" } });
}

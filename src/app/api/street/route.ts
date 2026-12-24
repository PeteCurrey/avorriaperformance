import { NextRequest, NextResponse } from "next/server";
import { clientIp } from "@/lib/client-ip";
import { findNearbyDays } from "@/lib/control/street";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Days the van is already near a postcode. Gives dates only, never whose visit it is. */
export async function GET(request: NextRequest) {
  if (!checkRateLimit(`street:${clientIp(request)}`, 30, 60_000).allowed) return NextResponse.json({ days: [] }, { status: 429 });
  const postcode = (request.nextUrl.searchParams.get("postcode") ?? "").slice(0, 10);
  return NextResponse.json({ days: (await findNearbyDays(postcode)).slice(0, 3) }, { headers: { "Cache-Control": "no-store" } });
}

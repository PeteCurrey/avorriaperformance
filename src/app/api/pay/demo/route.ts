import { NextRequest, NextResponse } from "next/server";
import { getGift, giftPath } from "@/lib/control/gifts";
import { amountDue, getJobByLink } from "@/lib/control/jobs";
import { settleGift, settleVisit } from "@/lib/control/payments";
import { isDemoMode } from "@/lib/runtime-mode";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/** Stands in for the card page on a local demo build, where every payment works. Not there on a hosted site. */
export async function GET(request: NextRequest) {
  if (!isDemoMode() || isStripeConfigured()) return new NextResponse("Not found", { status: 404 });
  const id = request.nextUrl.searchParams.get("id") ?? "";
  const go = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path } });
  if (request.nextUrl.searchParams.get("kind") === "gift") {
    const gift = await getGift(id);
    if (!gift) return new NextResponse("Not found", { status: 404 });
    await settleGift(id, { ref: `demo-${id}`, pence: gift.pence });
    return go(giftPath(id));
  }
  const job = await getJobByLink(id);
  if (!job) return new NextResponse("Not found", { status: 404 });
  if (amountDue(job) > 0) await settleVisit(job.reference, { ref: `demo-${Date.now()}`, pence: amountDue(job) });
  return go(`/visit/${id}?paid=1`);
}

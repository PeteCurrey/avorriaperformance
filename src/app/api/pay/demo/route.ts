import { NextRequest, NextResponse } from "next/server";
import { getGift, giftPath } from "@/lib/control/gifts";
import { amountDue, getJob, getJobByLink, type Job } from "@/lib/control/jobs";
import { settleGift, settleVisit } from "@/lib/control/payments";
import { settleInvoice } from "@/lib/control/invoice-payments";
import { byRef, invoicePath, invoiceState } from "@/lib/control/money";
import { getInvoice } from "@/lib/control/office";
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
  if (request.nextUrl.searchParams.get("kind") === "invoice") {
    const invoice = await getInvoice(id);
    if (!invoice) return new NextResponse("Not found", { status: 404 });
    const jobs = (await Promise.all(invoice.jobs.map(getJob))).filter((j): j is Job => Boolean(j));
    const { left } = invoiceState(id, invoice, byRef(jobs));
    if (left > 0) await settleInvoice(id, { ref: `demo-${Date.now()}`, pence: left });
    return go(`${invoicePath(id)}?paid=1`);
  }
  const job = await getJobByLink(id);
  if (!job) return new NextResponse("Not found", { status: 404 });
  if (amountDue(job) > 0) await settleVisit(job.reference, { ref: `demo-${Date.now()}`, pence: amountDue(job) });
  return go(`/visit/${id}?paid=1`);
}

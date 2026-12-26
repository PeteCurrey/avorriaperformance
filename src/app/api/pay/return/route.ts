import { NextRequest, NextResponse } from "next/server";
import { clientIp } from "@/lib/client-ip";
import { getGift, giftPath } from "@/lib/control/gifts";
import { getJobByLink } from "@/lib/control/jobs";
import { checkInvoiceReturned } from "@/lib/control/invoice-payments";
import { invoicePath } from "@/lib/control/money";
import { getInvoice } from "@/lib/control/office";
import { checkReturned } from "@/lib/control/payments";
import { checkRateLimit } from "@/lib/rate-limit";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Where Stripe sends people after paying. The address proves nothing, so this asks Stripe what happened. */
export async function GET(request: NextRequest) {
  const kind = request.nextUrl.searchParams.get("kind");
  const id = request.nextUrl.searchParams.get("id") ?? "";
  const go = (path: string) => NextResponse.redirect(new URL(path, SITE_URL), 303);
  const ask = checkRateLimit(`pay-return:${clientIp(request)}`, 20, 60_000).allowed;
  const settle = async (checkout: { id: string } | undefined) => {
    // If this fails, Stripe's own message to the webhook records the payment a moment later.
    if (ask) await checkReturned(checkout).catch(() => console.error("Payment not confirmed on return", { kind }));
  };
  if (kind === "gift") {
    const gift = await getGift(id).catch(() => null);
    if (!gift) return go("/gift-cards");
    if (gift.status === "pending") await settle(gift.checkout);
    return go(giftPath(id));
  }
  if (kind === "invoice") {
    const invoice = await getInvoice(id).catch(() => null);
    if (!invoice) return go("/contact");
    if (ask) await checkInvoiceReturned(invoice).catch(() => console.error("Payment not confirmed on return", { kind }));
    return go(`${invoicePath(id)}?paid=1`);
  }
  const job = await getJobByLink(id).catch(() => null);
  if (!job) return go("/contact");
  if (!job.paid) await settle(job.checkout);
  return go(`/visit/${id}?paid=1`);
}

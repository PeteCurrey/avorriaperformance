import { NextRequest, NextResponse } from "next/server";
import { clearOldOffers, makeOffer, offerPath, reminderDesk, type Offer } from "@/lib/control/offers";
import { clearUnpaidGifts } from "@/lib/control/gifts";
import { clearOldHolds } from "@/lib/control/slots";
import { getSettings } from "@/lib/control/settings";
import { safeEqual } from "@/lib/control/staff";
import { updateRow } from "@/lib/control/store";
import { notifyOffer } from "@/lib/notify";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** A day's worth at most, so a mistake in the due dates can't email everyone at once. */
const MOST = 10;

/** Run each morning by Cloudflare (see cloudflare/worker.js). Sends offers only if the owner has switched that on, and only for days we're nearby. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  await clearOldOffers();
  await Promise.all([clearOldHolds(), clearUnpaidGifts()]).catch(() => console.error("Old holds and gift cards not cleared"));
  const { growth, bookings } = await getSettings();
  if (!growth.autoOffers || bookings.paused) return NextResponse.json({ sent: 0 });
  // An offer nobody hears about would hold a slot for nothing.
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return NextResponse.json({ sent: 0, reason: "Email isn't set up" });
  let sent = 0;
  for (const d of (await reminderDesk()).due) {
    if (sent >= MOST) break;
    if (!d.slot) continue;
    try {
      const { token, offer } = await makeOffer(d, d.slot, "Automatic");
      const emailed = await notifyOffer(offer, offerPath(token));
      await updateRow<Offer>("offers", token, (o) => (emailed ? { ...o, emailed } : { ...o, status: "withdrawn" }));
      if (emailed) sent++;
    } catch {
      console.error("Offer not sent", { passport: d.passportId });
    }
  }
  return NextResponse.json({ sent });
}

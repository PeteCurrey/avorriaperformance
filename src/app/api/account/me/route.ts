import { NextResponse } from "next/server";
import { currentClient } from "@/lib/control/clients";

export const dynamic = "force-dynamic";

/** Lets the chat's booking form fill itself in for someone who's signed in. Never sent to the AI. */
export async function GET() {
  const c = await currentClient().catch(() => null);
  return NextResponse.json(c ? { name: c.name, email: c.email, phone: c.phone, address: c.address, postcode: c.postcode, place: c.place } : null, { headers: { "Cache-Control": "private, no-store" } });
}

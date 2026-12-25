"use server";

import { headers } from "next/headers";
import { invoiceCheckout } from "@/lib/control/invoice-payments";
import { JobError } from "@/lib/control/jobs";
import { checkRateLimit } from "@/lib/rate-limit";

export async function payInvoiceAction(id: string): Promise<{ ok?: string; error?: string; link?: string }> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`invoice:${ip}`, 20, 60_000).allowed) return { error: "Too many tries. Wait a minute, then try again." };
  try {
    return { link: await invoiceCheckout(id) };
  } catch (error) {
    return { error: error instanceof JobError ? error.message : "That didn't work, and nothing's been charged. Please try again." };
  }
}

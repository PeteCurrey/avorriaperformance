"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { formatGBP } from "@/data/services";
import { GIFT_MAX, GIFT_MIN } from "@/lib/control/gifts";
import { JobError } from "@/lib/control/jobs";
import { giftCheckout } from "@/lib/control/payments";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  amount: z.string(),
  own: z.string().trim().max(10).optional(),
  to: z.string().trim().max(60),
  from: z.string().trim().max(60),
  message: z.string().trim().max(300, "Keep the message under 300 characters."),
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email: z.string().trim().email("Check your email address."),
  agreed: z.literal("on", { errorMap: () => ({ message: "Tick the box to agree to the gift card terms." }) }),
});

export async function buyGiftAction(_: { ok?: string; error?: string; link?: string }, form: FormData): Promise<{ ok?: string; error?: string; link?: string }> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`gift:${ip}`, 6, 60_000).allowed) return { error: "Too many tries. Wait a minute, then try again." };
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { amount, own = "", to, from, message, name, email } = parsed.data;
  const typed = amount === "own" ? own.replace("£", "") : "";
  if (amount === "own" && !/^\d{1,4}(\.\d{1,2})?$/.test(typed)) return { error: "Enter an amount, like 60." };
  const pence = amount === "own" ? Math.round(Number(typed) * 100) : Number(amount);
  if (!Number.isInteger(pence) || pence < GIFT_MIN || pence > GIFT_MAX) return { error: `Pick an amount from ${formatGBP(GIFT_MIN)} to ${formatGBP(GIFT_MAX)}.` };
  try {
    return { link: await giftCheckout({ pence, to, from, message, buyer: { name, email: email.toLowerCase() } }) };
  } catch (error) {
    return { error: error instanceof JobError ? error.message : "That didn't work, and nothing's been charged. Please try again." };
  }
}

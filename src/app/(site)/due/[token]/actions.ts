"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { JobError, visitPath } from "@/lib/control/jobs";
import { closeOffer, getOffer, takeOffer } from "@/lib/control/offers";
import { setReminders } from "@/lib/control/reminders";
import { notifyOfferTaken, notifyVisit } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";

type Result = { ok?: string; error?: string };

export async function answerOfferAction(token: string, _: Result, form: FormData): Promise<Result> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`offer:${ip}`, 15, 60_000).allowed) return { error: "Too many tries. Wait a minute, then try again." };
  const answer = String(form.get("answer"));
  let path = "";
  try {
    const offer = await getOffer(token);
    if (!offer) return { error: "We can't find that offer." };
    if (answer === "stop") {
      await setReminders(offer.customer.email, false);
      await closeOffer(token, "declined");
    } else if (answer === "later") {
      await closeOffer(token, "declined");
    } else if (answer === "yes") {
      const job = await takeOffer(token);
      path = visitPath(job);
      await Promise.all([notifyVisit(job, "confirmed", path), notifyOfferTaken(job)]);
    } else {
      return { error: "Pick an answer." };
    }
    for (const area of ["/admin", "/engineer", "/account"]) revalidatePath(area, "layout");
    revalidatePath(`/due/${token}`);
  } catch (error) {
    return { error: error instanceof JobError ? error.message : "That didn't save. Please try again." };
  }
  if (path) redirect(path);
  return { ok: answer === "stop" ? "Done. We won't send you any more service reminders." : "No problem. We'll leave it for now." };
}

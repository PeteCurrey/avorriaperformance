"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { reportFault, scan } from "@/lib/control/fleet";
import { JobError } from "@/lib/control/jobs";
import { FAULT_KINDS, isJpeg, type FaultKind } from "@/lib/control/labels";
import { notifyFault } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  kind: z.enum(Object.keys(FAULT_KINDS) as [FaultKind, ...FaultKind[]], { message: "Pick what's wrong." }),
  ride: z.enum(["yes", "no", "unsure"], { message: "Say whether it can be ridden." }),
  text: z.string().trim().max(500),
  reporter: z.string().trim().max(60),
});

export type ScanResult = { error?: string; done?: { rideable: boolean } };

export async function reportFaultAction(code: string, jpeg: string | null, form: FormData): Promise<ScanResult> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`scan:${ip}`, 12, 10 * 60_000).allowed || !checkRateLimit(`scan-bike:${code}`, 10, 60 * 60_000).allowed) {
    return { error: "That's a lot of reports at once. Wait a few minutes, or tell whoever looks after the bikes." };
  }
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (jpeg !== null && !isJpeg(jpeg)) return { error: "We can't use that photo. Take another, or send it without one." };
  try {
    const found = await scan(code);
    if (!found) return { error: "This tag isn't linked to a bike any more. Tell whoever looks after the bikes." };
    const { ride, ...rest } = parsed.data;
    const fault = await reportFault(found, { ...rest, rideable: ride === "yes", jpeg: jpeg ?? undefined });
    await notifyFault(found.client.data.email, fault);
    revalidatePath("/account", "layout");
    return { done: { rideable: fault.rideable } };
  } catch (error) {
    return { error: error instanceof JobError ? error.message : "That didn't send. Check your signal and try again." };
  }
}

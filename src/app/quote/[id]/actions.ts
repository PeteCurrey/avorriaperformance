"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { read, run, Stop, type Result } from "@/lib/control/form";
import { quotePath } from "@/lib/control/money";
import { answerQuote, getQuote } from "@/lib/control/office";
import { notifyQuoteAnswer } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";

export async function answerQuoteAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
    if (!checkRateLimit(`quote:${ip}`, 10, 60_000).allowed) throw new Stop("Wait a minute, then try again.");
    const q = await getQuote(id);
    if (!q || q.status === "draft") throw new Stop("This quote isn't available any more.");
    const yes = form.get("answer") === "yes";
    const name = yes ? read(z.object({ name: z.string().trim().min(2, "Type your name to accept.").max(120) }), form).name : q.customer.name;
    const saved = await answerQuote(id, yes, name, "Customer");
    await notifyQuoteAnswer(saved, id);
    revalidatePath(quotePath(id));
    revalidatePath("/admin", "layout");
    return { ok: "Thank you. We've got your answer." };
  });
}

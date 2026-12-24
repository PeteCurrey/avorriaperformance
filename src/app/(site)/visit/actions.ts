"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { answerPart, editJob, getJobByLink, JobError, type Job } from "@/lib/control/jobs";
import { insertRow } from "@/lib/control/store";
import { notifyVisitReply } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";

export interface FormResult {
  ok?: string;
  error?: string;
}

async function withJob(token: string, work: (job: Job) => Promise<string>): Promise<FormResult> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`visit:${ip}`, 20, 60_000).allowed) return { error: "Too many tries. Wait a minute, then try again." };
  try {
    const job = await getJobByLink(token);
    if (!job) return { error: "We can't find that visit." };
    const ok = await work(job);
    revalidatePath(`/visit/${token}`);
    return { ok };
  } catch (error) {
    return { error: error instanceof JobError ? error.message : "That didn't save. Please try again." };
  }
}

export async function answerPartAction(token: string, _: FormResult, form: FormData): Promise<FormResult> {
  const partId = String(form.get("part"));
  const yes = form.get("answer") === "yes";
  return withJob(token, async (job) => {
    const name = job.parts.find((p) => p.id === partId)?.name ?? "part";
    const what = `${yes ? "Approved" : "Declined"} ${name}`;
    const saved = await editJob(job.reference, "Customer", what, (j) => answerPart(j, partId, yes, "Customer"));
    if (saved) await notifyVisitReply(saved, what);
    return yes ? "Thanks, we'll fit it." : "No problem, we won't fit it.";
  });
}

/** One yes for every part waiting, for a visit with a lot of bikes. Only the parts that were on screen. */
export async function approveAllAction(token: string, _: FormResult, form: FormData): Promise<FormResult> {
  const ids = form.getAll("part").map(String);
  return withJob(token, async (job) => {
    const what = `Approved ${ids.length} parts together`;
    const saved = await editJob(job.reference, "Customer", what, (j) => ids.reduce((acc, id) => answerPart(acc, id, true, "Customer"), j));
    if (saved) await notifyVisitReply(saved, what);
    return "Thanks, we'll fit them all.";
  });
}

const requestSchema = z.object({ kind: z.enum(["move", "cancel"]), text: z.string().trim().max(500) });

export async function requestChangeAction(token: string, _: FormResult, form: FormData): Promise<FormResult> {
  const parsed = requestSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Pick what you'd like to change." };
  const { kind, text } = parsed.data;
  if (kind === "move" && text.length < 3) return { error: "Tell us which days would suit you instead." };
  return withJob(token, async (job) => {
    const what = kind === "cancel" ? "Asked to cancel" : "Asked to move the visit";
    const saved = await editJob(job.reference, "Customer", what, (j) => {
      if (j.status !== "new" && j.status !== "confirmed") throw new JobError("This visit can't be changed online now. Please call or message us.");
      return { ...j, request: { kind, text, at: new Date().toISOString() } };
    });
    if (saved) await notifyVisitReply(saved, what);
    return "We've got that, and we'll confirm it with you.";
  });
}

const reviewSchema = z.object({ quote: z.string().trim().min(10, "Write a little more.").max(600), name: z.string().trim().min(2, "Add the name to show.").max(60) });

export async function reviewAction(token: string, _: FormResult, form: FormData): Promise<FormResult> {
  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return withJob(token, async (job) => {
    if (job.status !== "done") throw new JobError("You can leave a review once the visit is done.");
    try {
      await insertRow("reviews", `review-${job.reference}`, { ...parsed.data, area: job.areaName, jobReference: job.reference, published: false });
    } catch {
      throw new JobError("You've already left a review for this visit. Thank you.");
    }
    return "Thank you. We'll read it before it goes on the site.";
  });
}

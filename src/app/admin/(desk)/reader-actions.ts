"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { read, run, Stop, type Result } from "@/lib/control/form";
import { getJob, JobError, visitPath } from "@/lib/control/jobs";
import { checkReader, connectReader, disconnectReader, hasReaderBase, startReader, stopReader, type ReaderState } from "@/lib/control/reader";
import { can, logActivity, requireStaff } from "@/lib/control/staff";

export type ReaderReply = ReaderState | { state: "error"; why: string };

/** Engineers can only take money for visits given to them. Checked here, every time. */
async function mine(reference: string) {
  const staff = await requireStaff("jobs_own", "jobs_all");
  const job = await getJob(reference);
  if (!job || (!can(staff, "jobs_all") && job.assignedTo !== staff.id)) throw new JobError("That visit isn't on your list.");
  return { staff, job };
}

async function reply(reference: string, work: () => Promise<ReaderState>): Promise<ReaderReply> {
  try {
    const { job } = await mine(reference);
    const now = await work();
    if (now.state === "paid") {
      for (const area of ["/admin", "/engineer", "/account"]) revalidatePath(area, "layout");
      revalidatePath(visitPath(job));
    }
    return now;
  } catch (error) {
    if (error instanceof JobError) return { state: "error", why: error.message };
    throw error;
  }
}

export const startReaderAction = async (reference: string, reader: string) =>
  reply(reference, async () => {
    await startReader(reference, reader);
    return { state: "waiting" };
  });
export const checkReaderAction = async (reference: string) => reply(reference, () => checkReader(reference));
export const stopReaderAction = async (reference: string) => reply(reference, () => stopReader(reference));

const need = (message: string, max = 100) => z.string().trim().min(1, message).max(max);

export async function connectReaderAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("site");
    const { label, code } = read(z.object({ label: need("Give the reader a name.", 60), code: need("Enter the code on the reader.", 80) }), form);
    const base = (await hasReaderBase()) ? undefined : read(z.object({ line1: need("Enter the address."), city: need("Enter the town or city."), postcode: need("Enter the postcode.", 10) }), form);
    await connectReader(code, label, base);
    await logActivity(staff.name, `Connected card reader ${label}`);
    revalidatePath("/admin", "layout");
    return { ok: "Connected. It's ready to use on any finished visit." };
  });
}

export async function disconnectReaderAction(id: string): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("site");
    if (!/^tmr_\w+$/.test(id)) throw new Stop("Pick a card reader.");
    await disconnectReader(id);
    await logActivity(staff.name, "Removed a card reader");
    revalidatePath("/admin", "layout");
    return { ok: "Removed." };
  });
}

import { addJob, editJob, getJob, moveJob, type Job } from "@/lib/control/jobs";
import { newStreetCode, thankTheHost } from "@/lib/control/street";
import { ControlUnavailableError } from "@/lib/control/store";
import { saveIntake } from "@/lib/intake";
import type { BookingRecord } from "@/types/domain";

/** Saves a booking made from inside the site and puts it on the board. */
export async function placeBooking(record: BookingRecord): Promise<Job> {
  await saveIntake("booking", record.reference, record);
  const job = (await addJob(record, record.source ?? "website")) ? await getJob(record.reference) : null;
  if (!job) throw new ControlUnavailableError("Not on the board");
  return job;
}

export interface Slot {
  date: string;
  time: string;
  assignedTo?: string;
}

export const windowOf = (time: string) => (time < "11:30" ? "morning" : time < "14:30" ? "midday" : "afternoon") as "morning" | "midday" | "afternoon";

/** Confirms a visit and opens the day to neighbours. */
export async function confirmJob(reference: string, who: string, what: string, slot: Slot): Promise<Job | null> {
  const saved = await editJob(reference, who, what, (j) => ({
    ...moveJob(j, "confirmed"),
    ...slot,
    window: windowOf(slot.time),
    streetCode: j.streetCode ?? newStreetCode(),
  }));
  // The visit is confirmed either way, so a fault here mustn't look like a failed save.
  if (saved) await thankTheHost(saved).catch(() => console.error("Street Day saving not passed on", { reference }));
  return saved;
}

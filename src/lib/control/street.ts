import crypto from "crypto";
import { normalisePostcode } from "@/lib/booking-calculator";
import { dayProblem } from "@/lib/dates";
import { editJob, type Job } from "@/lib/control/jobs";
import { getAvailability, getSettings, type Availability } from "@/lib/control/settings";
import { listRows, listRowsBy } from "@/lib/control/store";
import { notifyCallOutOff } from "@/lib/notify";

/**
 * Street Days: once a visit is confirmed, anyone in the same few streets who books the same day pays no
 * call-out or travel, because the van is already there. Worked out from the diary, so there's nothing to set up.
 */

/** "S10 3AB" to "S10 3": a few hundred to a few thousand homes. Null until the postcode is complete. */
export function sectorOf(postcode: string): string | null {
  const clean = normalisePostcode(postcode).replace(/\s/g, "");
  return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(clean) ? `${clean.slice(0, -3)} ${clean.at(-3)}` : null;
}

export const newStreetCode = () => crypto.randomBytes(9).toString("base64url");

export interface NearbyDay {
  date: string;
  window: "morning" | "midday" | "afternoon";
}

interface Rules {
  max: number;
  availability: Pick<Availability, "firstDate" | "sundays" | "unavailable" | "paused">;
}

const active = (j: Job) => j.status === "new" || j.status === "confirmed";

/** Days the van is confirmed in this sector and still has room. Never says who it's visiting. */
export function nearbyDays(jobs: Job[], postcode: string, { max, availability }: Rules, email?: string): NearbyDay[] {
  const sector = sectorOf(postcode);
  if (!sector || availability.paused || max < 1) return [];
  const local = jobs.filter((j) => active(j) && sectorOf(j.postcode) === sector && !dayProblem(j.date, availability));
  const days = new Map<string, NearbyDay>();
  for (const j of local) {
    // Someone's own visit doesn't count: that's one call-out for one address.
    if (j.status !== "confirmed" || j.customer.email === email?.trim().toLowerCase() || days.has(j.date)) continue;
    if (local.filter((x) => x.date === j.date && x.joined).length >= max) continue;
    days.set(j.date, { date: j.date, window: j.window as NearbyDay["window"] });
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Empty if the diary can't be read, so a booking always goes through at the normal price. */
export async function findNearbyDays(postcode: string, email?: string): Promise<NearbyDay[]> {
  if (!sectorOf(postcode)) return [];
  try {
    const { growth } = await getSettings();
    if (!growth.streetDays) return [];
    const [rows, availability] = await Promise.all([listRows<Job>("jobs"), getAvailability()]);
    return nearbyDays(rows.map((r) => r.data), postcode, { max: growth.maxNeighbours, availability }, email);
  } catch {
    return [];
  }
}

export interface StreetPage {
  sector: string;
  areaName: string;
  date: string;
  /** False once it's full, past or called off. */
  open: boolean;
}

export async function streetByCode(code: string): Promise<StreetPage | null> {
  if (!/^[\w-]{12}$/.test(code)) return null;
  const job = (await listRowsBy<Job>("jobs", ["streetCode"], code))[0]?.data;
  if (!job) return null;
  const open = job.status === "confirmed" && (await findNearbyDays(job.postcode)).some((d) => d.date === job.date);
  return { sector: sectorOf(job.postcode)!, areaName: job.areaName, date: job.date, open };
}

/** Once a neighbour is confirmed, whoever booked first gets their call-out taken off too. */
export async function thankTheHost(neighbour: Job) {
  if (!neighbour.joined || neighbour.status !== "confirmed") return;
  const sector = sectorOf(neighbour.postcode);
  const hosts = (await listRows<Job>("jobs")).map((r) => r.data).filter((j) =>
    j.status === "confirmed" && !j.joined && !j.paid && j.callOutPence > 0 && j.date === neighbour.date && sectorOf(j.postcode) === sector && j.customer.email !== neighbour.customer.email);
  for (const host of hosts) {
    const saved = await editJob(host.reference, "Street Day", "Call-out taken off, because a neighbour joined", (j) => ({ ...j, callOutPence: 0 }));
    if (saved) await notifyCallOutOff(saved);
  }
}

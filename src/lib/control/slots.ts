import { dayProblem } from "@/lib/dates";
import { START, type Job } from "@/lib/control/jobs";
import { liveHolds, type Offer } from "@/lib/control/offers";
import { addDays, getAvailability, getSettings, type SiteSettings } from "@/lib/control/settings";
import { isOff, permissionsOf, type StaffRecord } from "@/lib/control/staff";
import { AlreadyExistsError, deleteOlderThan, getRow, insertRow, listRows, updateRow } from "@/lib/control/store";

/**
 * Real arrival times, worked out from the diary: visits, offers waiting for an answer, who's off,
 * and the owner's working hours. Only ever gives out free times, never what fills the others.
 */

export type DayRules = Pick<SiteSettings["bookings"], "opens" | "closes" | "gap" | "vans">;

export interface Taken {
  date: string;
  time: string;
  minutes: number;
}

const STEP = 30;
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Requests count too, or two people could ask for the same time before we've confirmed either. */
export const takenBy = (jobs: Job[]): Taken[] =>
  jobs.filter((j) => j.status !== "done" && j.status !== "cancelled").map((j) => ({ date: j.date, time: j.time ?? START[j.window], minutes: j.minutes }));

/** Whether a van is free for the whole visit, with time to drive before and after. */
export function fits(taken: Taken[], want: Taken, rules: DayRules, vans = rules.vans): boolean {
  const from = mins(want.time);
  if (from < mins(rules.opens) || from + want.minutes > mins(rules.closes)) return false;
  const until = from + want.minutes + rules.gap;
  const near = taken.filter((t) => t.date === want.date).map((t) => ({ from: mins(t.time), until: mins(t.time) + t.minutes + rules.gap })).filter((t) => t.from < until && from < t.until);
  // The busiest moment is always when something starts.
  return [from, ...near.map((t) => t.from).filter((t) => t >= from)].every((at) => near.filter((t) => t.from <= at && at < t.until).length < vans);
}

export function freeTimes(taken: Taken[], date: string, minutes: number, rules: DayRules, vans = rules.vans): string[] {
  const out: string[] = [];
  for (let at = mins(rules.opens); at + minutes <= mins(rules.closes); at += STEP) {
    if (fits(taken, { date, time: clock(at), minutes }, rules, vans)) out.push(clock(at));
  }
  return out;
}

interface Hold extends Taken {
  reference: string;
  until: number;
}

/** Long enough for one booking to finish saving. After that the visit itself holds the time. */
const HOLD_MS = 2 * 60_000;

async function readDiary() {
  const [jobs, offers, staff] = await Promise.all([listRows<Job>("jobs"), listRows<Offer>("offers"), listRows<StaffRecord>("staff")]);
  const people = staff.map((s) => s.data).filter((s) => s.active && permissionsOf(s).includes("jobs_own"));
  return {
    references: new Set(jobs.map((j) => j.id)),
    taken: [...takenBy(jobs.map((j) => j.data)), ...liveHolds(offers.map((o) => o.data))],
    /** Never more vans than people to drive them. Before anyone's been added, it's just the vans. */
    vansOn: (date: string, vans: number) => (people.length ? Math.min(vans, people.filter((p) => !isOff(p, date)).length) : vans),
  };
}

export interface SlotAnswer {
  /** False when we're asking for a part of the day instead. */
  on: boolean;
  /** More work than fits in one day at a set time. */
  tooLong?: boolean;
  times: string[];
  soonest: Array<{ date: string; time: string }>;
}

const OFF: SlotAnswer = { on: false, times: [], soonest: [] };
const LOOK = 28;

/** Falls back to parts of the day if the diary can't be read, so people can always ask for a visit. */
export async function findTimes(date: string, minutes: number): Promise<SlotAnswer> {
  try {
    const [{ bookings: rules }, availability] = await Promise.all([getSettings(), getAvailability()]);
    if (!rules.times || availability.paused) return OFF;
    if (minutes > mins(rules.closes) - mins(rules.opens)) return { ...OFF, tooLong: true };
    const { taken, vansOn } = await readDiary();
    const on = (d: string) => (dayProblem(d, availability) ? [] : freeTimes(taken, d, minutes, rules, vansOn(d, rules.vans)));
    const soonest: SlotAnswer["soonest"] = [];
    for (let i = 0; i < LOOK && soonest.length < 3; i++) {
      const d = addDays(availability.firstDate, i);
      const [time] = on(d);
      if (time) soonest.push({ date: d, time });
    }
    return { on: true, times: date ? on(date) : [], soonest };
  } catch {
    return OFF;
  }
}

/**
 * Claims a time for a booking that's about to be saved. Everyone booking that day updates one record,
 * so of two people after the same time, only the first gets it.
 */
export async function claimTime(want: Taken, reference: string): Promise<boolean> {
  const { bookings: rules } = await getSettings();
  const { taken, references, vansOn } = await readDiary();
  const vans = vansOn(want.date, rules.vans);
  if (!fits(taken, want, rules, vans)) return false;
  const now = Date.now();
  let mine = false;
  const claim = (day: { holds: Hold[] }) => {
    // A visit already on the board is counted there, so its hold isn't counted twice.
    const holds = day.holds.filter((h) => h.until > now && !references.has(h.reference));
    mine = fits([...taken, ...holds], want, rules, vans);
    return { holds: mine ? [...holds, { ...want, reference, until: now + HOLD_MS }] : holds };
  };
  try {
    if (!(await getRow("holds", want.date))) {
      await insertRow("holds", want.date, { holds: [] }).catch((e) => {
        if (!(e instanceof AlreadyExistsError)) throw e;
      });
    }
    await updateRow<{ holds: Hold[] }>("holds", want.date, claim);
    return mine;
  } catch {
    // The diary itself says it's free. We confirm every visit, so a rare double request is sorted by a person.
    console.error("Time not held", { reference });
    return true;
  }
}

export async function dropHold(date: string, reference: string) {
  await updateRow<{ holds: Hold[] }>("holds", date, (d) => ({ holds: d.holds.filter((h) => h.reference !== reference) })).catch(() => {});
}

export const clearOldHolds = () => deleteOlderThan("holds", new Date(Date.now() - 90 * 86_400_000).toISOString());

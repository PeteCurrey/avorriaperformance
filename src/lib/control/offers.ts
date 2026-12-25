import crypto from "crypto";
import { getServiceBySlug } from "@/data/services";
import { calculateBookingQuote } from "@/lib/booking-calculator";
import { confirmJob, placeBooking, type Slot } from "@/lib/control/bookings";
import { JobError, listJobs, START, type Job, type PassportRecord } from "@/lib/control/jobs";
import { reminderKey } from "@/lib/control/reminders";
import { addDays, getAvailability, getSettings, today, type Availability } from "@/lib/control/settings";
import { sectorOf } from "@/lib/control/street";
import { deleteOlderThan, getRow, insertRow, listRows, listRowsBy, updateRow, type Row } from "@/lib/control/store";
import { dayProblem, windowOf } from "@/lib/dates";
import { createBookingRecord } from "@/lib/store";
import type { BicycleType, BookingRequestInput } from "@/types/domain";

/**
 * One-tap offers: when a bike's Passport says it's due, the customer gets a day the van is already nearby
 * and a fixed price. Yes books it. Nobody who said no to reminders, or was never asked, is ever listed.
 */

export interface Offer {
  passportId: string;
  bike: { name: string; type: BicycleType; label?: string; bikeId?: string };
  serviceSlug: string;
  /** What the engineer noted last time. */
  why: string;
  customer: Job["customer"];
  address: string;
  postcode: string;
  place: string;
  date: string;
  time: string;
  assignedTo?: string;
  /** On a day we're already in their few streets, so no call-out or travel. */
  joined: boolean;
  labourPence: number;
  callOutPence: number;
  travelFeePence: number;
  /** Last day they can say yes. */
  until: string;
  status: "sent" | "taken" | "declined" | "withdrawn";
  jobRef?: string;
  who: string;
  at: string;
  emailed?: boolean;
}

export const offerTotal = (o: Pick<Offer, "labourPence" | "callOutPence" | "travelFeePence">) => o.labourPence + o.callOutPence + o.travelFeePence;
export const isLive = (o: Offer, day = today()) => o.status === "sent" && o.until >= day;

/** How far ahead we look for bikes coming due, and how long to leave someone alone after an offer. */
const LOOK_AHEAD = 21;
const REST_DAYS = 30;
/** How far ahead an offered visit can be. */
const WITHIN = 28;
const GAP = 30;
const HOURS = { opens: "08:30", closes: "17:30" };

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const quarter = (m: number) => Math.ceil(m / 15) * 15;
const outward = (postcode: string) => postcode.trim().split(" ")[0].toUpperCase();

/** Something already in the diary: a visit, or a slot held for an offer that hasn't been answered. */
type Busy = Pick<Job, "date" | "minutes" | "assignedTo"> & { time: string };

/** Confirmed visits, and requests for an exact time. */
const holdsTime = (j: Job) => j.status === "confirmed" || j.status === "in_progress" || (j.status === "new" && Boolean(j.time));

/** One van until there are more, so an unassigned visit counts as busy for everyone. */
export function isFree(busy: Busy[], slot: Slot, minutes: number, hours = HOURS): boolean {
  const start = mins(slot.time);
  if (start < mins(hours.opens) || start + minutes > mins(hours.closes)) return false;
  return !busy.some((b) => b.date === slot.date && (!b.assignedTo || !slot.assignedTo || b.assignedTo === slot.assignedTo) && mins(b.time) < start + minutes + GAP && start < mins(b.time) + b.minutes + GAP);
}

/** The soonest time next to a confirmed visit nearby: the same few streets first, then the same postcode area. */
export function findSlot(jobs: Job[], held: Busy[], postcode: string, minutes: number, availability: Availability, email = "", hours = HOURS): (Slot & { joined: boolean }) | null {
  const last = addDays(today(), WITHIN);
  const busy = [...jobs.filter(holdsTime).map((j) => ({ ...j, time: j.time ?? START[j.window] })), ...held];
  const near = jobs
    .filter((j) => j.status === "confirmed" && j.time && j.date <= last && !dayProblem(j.date, availability) && outward(j.postcode) === outward(postcode))
    .map((j) => ({ j, joined: sectorOf(j.postcode) === sectorOf(postcode) && j.customer.email !== email }))
    .sort((a, b) => Number(b.joined) - Number(a.joined) || a.j.date.localeCompare(b.j.date));
  for (const { j, joined } of near) {
    const start = mins(j.time!);
    for (const at of [quarter(start + j.minutes + GAP), Math.floor((start - GAP - minutes) / 15) * 15]) {
      if (at < 0) continue;
      const slot = { date: j.date, time: clock(at), assignedTo: j.assignedTo };
      if (isFree(busy, slot, minutes, hours)) return { ...slot, joined };
    }
  }
  return null;
}

export interface DueBike {
  passportId: string;
  passport: PassportRecord;
  dueDate: string;
  serviceSlug: string;
  why: string;
  /** The visit it was last on, for who to ask and where the bike is. */
  last: Job;
  /** They agreed to reminders when booking. False means we never asked, so only call them. */
  asked: boolean;
}

export function dueBikes({ passports, jobs, offers, optouts, day }: { passports: Row<PassportRecord>[]; jobs: Job[]; offers: Offer[]; optouts: Set<string>; day: string }): DueBike[] {
  const rested = addDays(day, -REST_DAYS);
  return passports
    .flatMap(({ id, data: p }): DueBike[] => {
      const latest = p.entries[0];
      if (!latest?.dueDate || !latest.dueService || latest.dueDate > addDays(day, LOOK_AHEAD) || !getServiceBySlug(latest.dueService)?.pricePence) return [];
      const last = jobs.find((j) => j.reference === latest.jobReference);
      if (!last || last.reminders === false || optouts.has(reminderKey(p.ownerEmail))) return [];
      const booked = jobs.some((j) => j.customer.email === p.ownerEmail && ["new", "confirmed", "in_progress"].includes(j.status) && j.bikes.some((b) => (b.bikeId && p.bikeId ? b.bikeId === p.bikeId : b.type === p.type && b.name.trim().toLowerCase() === p.bike.trim().toLowerCase())));
      const recent = offers.some((o) => o.passportId === id && (isLive(o, day) || (o.status !== "withdrawn" && o.at.slice(0, 10) > rested)));
      if (booked || recent) return [];
      return [{ passportId: id, passport: p, dueDate: latest.dueDate, serviceSlug: latest.dueService, why: latest.dueNext, last, asked: last.reminders === true }];
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export interface Suggestion extends DueBike {
  slot: (Slot & { joined: boolean }) | null;
}

/** Bikes due, each with the best day we can find. Two suggestions never share a slot. */
export async function reminderDesk() {
  const [jobs, passports, offerRows, optouts, availability, { bookings: hours }] = await Promise.all([
    listJobs(),
    listRows<PassportRecord>("passports"),
    listRows<Offer>("offers"),
    listRows("optouts", 5000),
    getAvailability(),
    getSettings(),
  ]);
  const offers = offerRows.map((r) => r.data);
  const held: Busy[] = liveHolds(offers);
  const due = dueBikes({ passports, jobs, offers, optouts: new Set(optouts.map((o) => o.id)), day: today() }).map((d): Suggestion => {
    const minutes = getServiceBySlug(d.serviceSlug)!.estimatedDurationMinutes;
    const slot = d.asked ? findSlot(jobs, held, d.last.postcode, minutes, availability, d.passport.ownerEmail, hours) : null;
    if (slot) held.push({ ...slot, minutes });
    return { ...d, slot };
  });
  return { due, offers: offerRows, jobs };
}

export const liveHolds = (offers: Offer[]): Busy[] => offers.filter((o) => isLive(o)).map((o) => ({ date: o.date, time: o.time, assignedTo: o.assignedTo, minutes: getServiceBySlug(o.serviceSlug)?.estimatedDurationMinutes ?? 60 }));

/** Whether the visit still fits the diary. `ignore` is the offer being answered, which holds its own slot. */
async function slotOpen(slot: Slot, minutes: number, ignore?: string): Promise<boolean> {
  const [jobs, offers, availability, { bookings: hours }] = await Promise.all([listJobs(), listRows<Offer>("offers"), getAvailability(), getSettings()]);
  if (dayProblem(slot.date, availability)) return false;
  const visits = jobs.filter(holdsTime).map((j) => ({ ...j, time: j.time ?? START[j.window] }));
  return isFree([...visits, ...liveHolds(offers.filter((o) => o.id !== ignore).map((o) => o.data))], slot, minutes, hours);
}

export async function makeOffer(d: DueBike, slot: Slot, who: string): Promise<{ token: string; offer: Offer }> {
  if (!d.asked) throw new JobError("They were never asked about reminders, so call them instead.");
  const service = getServiceBySlug(d.serviceSlug)!;
  const { jobs } = await reminderDesk();
  if (!(await slotOpen(slot, service.estimatedDurationMinutes))) throw new JobError("That time doesn't fit the diary. Pick another.");
  const { growth } = await getSettings();
  const joined = growth.streetDays && jobs.some((j) => j.status === "confirmed" && j.date === slot.date && sectorOf(j.postcode) === sectorOf(d.last.postcode) && j.customer.email !== d.passport.ownerEmail);
  const quote = calculateBookingQuote(d.last.postcode, [{ serviceSlug: d.serviceSlug, extraIds: [] }], { waiveVisitCharges: joined });
  const before = addDays(slot.date, -1);
  const week = addDays(today(), 5);
  const label = d.last.bikes.find((b) => (b.passportId === d.passportId))?.label;
  const offer: Offer = {
    passportId: d.passportId,
    bike: { name: d.passport.bike, type: d.passport.type, label, bikeId: d.passport.bikeId },
    serviceSlug: d.serviceSlug,
    why: d.why,
    customer: d.last.customer,
    address: d.last.address,
    postcode: d.last.postcode,
    place: d.last.place,
    ...slot,
    joined,
    labourPence: quote.subtotalPence,
    callOutPence: quote.callOutPence,
    travelFeePence: quote.travelFeePence,
    until: before < week ? before : week,
    status: "sent",
    who,
    at: new Date().toISOString(),
  };
  const token = crypto.randomBytes(24).toString("base64url");
  await insertRow("offers", token, offer);
  return { token, offer };
}

export const offerPath = (token: string) => `/due/${token}`;
export const getOffer = async (token: string) => (/^[\w-]{32}$/.test(token) ? ((await getRow<Offer>("offers", token))?.data ?? null) : null);

/** Offers a signed-in client can still say yes to. */
export const offersForEmail = async (email: string) => (await listRowsBy<Offer>("offers", ["customer", "email"], email).catch(() => [])).filter((r) => isLive(r.data));

/** One tap: checks the slot is still there, claims the offer so it can't be used twice, and confirms the visit. */
export async function takeOffer(token: string): Promise<Job> {
  const gone = "That time has gone. Pick another day below and we'll fit you in.";
  const offer = await getOffer(token);
  if (!offer || !isLive(offer)) throw new JobError(offer?.status === "taken" ? "This visit is already booked." : gone);
  const service = getServiceBySlug(offer.serviceSlug);
  const slot = { date: offer.date, time: offer.time, assignedTo: offer.assignedTo };
  if (!service || !(await slotOpen(slot, service.estimatedDurationMinutes, token))) throw new JobError(gone);
  let mine = false;
  await updateRow<Offer>("offers", token, (o) => {
    mine = isLive(o);
    return mine ? { ...o, status: "taken" } : o;
  });
  if (!mine) throw new JobError("This visit is already booked.");
  try {
    const input: BookingRequestInput = {
      postcode: offer.postcode,
      serviceLocation: offer.place as BookingRequestInput["serviceLocation"],
      addressLine: offer.address,
      bikes: [{ bicycleType: offer.bike.type, makeAndModel: offer.bike.name, serviceSlug: offer.serviceSlug, extraIds: [], savedBikeId: offer.bike.bikeId, label: offer.bike.label }],
      preferredDate: offer.date,
      preferredWindow: windowOf(offer.time),
      customerName: offer.customer.name,
      customerEmail: offer.customer.email,
      customerPhone: offer.customer.phone,
      acceptedTerms: true,
      requestedEarlyStart: true,
      acceptedAdditionalWorkPolicy: true,
      noReminders: false,
    };
    // The price they said yes to, even if the list has changed since or the neighbour has cancelled.
    const record = {
      ...(await createBookingRecord(input, "reminder", { joined: offer.joined })),
      estimatedSubtotalPence: offer.labourPence,
      callOutPence: offer.callOutPence,
      travelFeePence: offer.travelFeePence,
      estimatedTotalPence: offerTotal(offer),
    };
    await placeBooking(record);
    const job = await confirmJob(record.reference, "Service offer", "Booked and confirmed in one tap", slot);
    if (!job) throw new JobError(gone);
    await updateRow<Offer>("offers", token, (o) => ({ ...o, jobRef: job.reference }));
    return job;
  } catch (error) {
    await updateRow<Offer>("offers", token, (o) => (o.jobRef ? o : { ...o, status: "sent" }));
    throw error;
  }
}

export const closeOffer = (token: string, status: "declined" | "withdrawn") => updateRow<Offer>("offers", token, (o) => (o.status === "sent" ? { ...o, status } : o));

/** Kept long enough to answer questions about a visit, then removed. */
export const clearOldOffers = () => deleteOlderThan("offers", new Date(Date.now() - 180 * 86_400_000).toISOString());

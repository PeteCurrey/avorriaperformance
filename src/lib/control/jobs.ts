import crypto from "crypto";
import { addOnsFor } from "@/data/add-ons";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { isIntakeConfigured, listIntake } from "@/lib/intake";
import { AlreadyExistsError, getRow, insertRow, listAll, listRows, listRowsBy, updateRow } from "@/lib/control/store";
import type { Handover, PHOTO_LABELS } from "@/lib/control/labels";
import type { BicycleType, BookingRecord } from "@/types/domain";

export type JobStatus = "new" | "confirmed" | "in_progress" | "done" | "cancelled";
export type JobSource = "website" | "chat" | "phone" | "fleet" | "reminder";

export const SOURCE_LABEL: Record<JobSource, string> = {
  website: "Booked on the website",
  chat: "Booked in the chat",
  phone: "Booked by phone",
  fleet: "Booked from a fleet dashboard",
  reminder: "Booked from a service offer",
};

export const STATUS_LABEL: Record<JobStatus, string> = {
  new: "Needs confirming",
  confirmed: "Confirmed",
  in_progress: "Being worked on",
  done: "Done",
  cancelled: "Cancelled",
};

export interface Readings {
  chain?: string;
  frontPads?: string;
  rearPads?: string;
  tyres?: string;
}

export const READING_LABEL: Record<keyof Readings, string> = {
  chain: "Chain stretch (%)",
  frontPads: "Front pads (mm left)",
  rearPads: "Rear pads (mm left)",
  tyres: "Tyre pressures (psi)",
};

export interface JobBike {
  type: BicycleType;
  name: string;
  serviceSlug: string;
  extraIds: string[];
  checksDone: string[];
  readings: Readings;
  workDone: string;
  dueNext: string;
  /** When it should be seen again, and for what. Both together let us offer the customer a day. */
  dueDate?: string;
  dueService?: string;
  passportId?: string;
  /** The bike in the client's account, so two of the same model stay separate. */
  bikeId?: string;
  label?: string;
}

export interface JobPart {
  id: string;
  name: string;
  /** What we measured or saw, so the customer can judge for themselves. */
  reason: string;
  pence: number;
  status: "asked" | "approved" | "declined";
  answeredAt?: string;
  answeredBy?: string;
  /** Set when it came from the van's stock, so finishing the visit counts it off. */
  stockId?: string;
  /** Sold to take away from the van shop, so it isn't "fitted" and stays out of the Passport. */
  retail?: boolean;
}

/** The picture itself is a record of its own in "photos". */
export interface JobPhoto {
  id: string;
  label: (typeof PHOTO_LABELS)[number];
  who: string;
  at: string;
}

export interface Job {
  reference: string;
  /** Second half of the customer's private link. */
  visitKey: string;
  source: JobSource;
  status: JobStatus;
  date: string;
  window: string;
  /** Arrival time: asked for when booking, or set when we confirm. */
  time?: string;
  assignedTo?: string;
  customer: { name: string; email: string; phone: string };
  address: string;
  postcode: string;
  areaName: string;
  place: string;
  bikes: JobBike[];
  labourPence: number;
  callOutPence: number;
  travelFeePence: number;
  minutes: number;
  parts: JobPart[];
  customerNotes?: string;
  notes: Array<{ at: string; who: string; text: string }>;
  history: Array<{ at: string; who: string; what: string }>;
  /** Set when the customer asks to move or cancel; cleared once we've dealt with it. */
  request?: { kind: "move" | "cancel"; text: string; at: string };
  /** Settled. `pence` is what came in by this method, on top of any gift card. */
  paid?: { method: string; pence: number; at: string; ref?: string; intent?: string; refundedPence?: number };
  /** Paid towards it with gift cards. */
  credit?: Array<{ gift: string; pence: number; at: string }>;
  /** A card payment page that may still be open. */
  checkout?: { id: string; url: string; pence: number; at: string };
  /** A payment sent to a card reader. No price means it's been called off. */
  reader?: { intent: string; reader: string; pence: number; at: string };
  /** Payments that came in after it was already settled, to be refunded. */
  extra?: Array<{ ref: string; pence: number; intent?: string; at: string }>;
  /** Owed on a cancelled visit. */
  lateFeePence?: number;
  completedAt?: string;
  /** Set when the technician sets off, and cleared when they start work. */
  onWay?: { at: string; minutes: number };
  photos?: JobPhoto[];
  /** In the link a customer shares so neighbours can book the same day. Set when we confirm. */
  streetCode?: string;
  /** Booked onto a day the van was already nearby. */
  joined?: boolean;
  /** False if they said no to service reminders. Missing if nobody asked. */
  reminders?: boolean;
  /** A business customer's own order number, for the invoice. */
  po?: string;
  /** Missing means someone hands us the bike. */
  handover?: { how: Handover; note: string };
}

export interface PassportEntry {
  jobReference: string;
  date: string;
  service: string;
  workDone: string;
  parts: string[];
  readings: Readings;
  dueNext: string;
  dueDate?: string;
  dueService?: string;
}

export interface PassportRecord {
  bike: string;
  type: BicycleType;
  /** Used to match the bike next time. Never shown on the public page. */
  ownerEmail: string;
  bikeId?: string;
  entries: PassportEntry[];
}

/** The service, with any other service added to it. */
const serviceNames = (bike: Pick<JobBike, "serviceSlug" | "extraIds">) => {
  const s = getServiceBySlug(bike.serviceSlug);
  return s ? [s.name, ...addOnsFor(s).filter((a) => a.serviceSlug && (bike.extraIds ?? []).includes(a.id)).map((a) => a.name)].join(", ") : bike.serviceSlug;
};

/** Its name, with the tag or colour that tells it apart from others like it. */
export const bikeTitle = (b: Pick<JobBike, "name" | "label">) => (b.label ? `${b.name} (${b.label})` : b.name);

const now = () => new Date().toISOString();

export const newVisitKey = () => crypto.randomBytes(18).toString("base64url");
export const visitPath = (job: Pick<Job, "reference" | "visitKey">) => `/visit/${job.reference}.${job.visitKey}`;

export const partsPence = (job: Job) =>
  job.parts.filter((p) => p.status === "approved").reduce((sum, p) => sum + p.pence, 0);

export const jobTotal = (job: Job) => job.labourPence + job.callOutPence + job.travelFeePence + partsPence(job);

export const giftPence = (job: Pick<Job, "credit">) => (job.credit ?? []).reduce((n, c) => n + c.pence, 0);

/** Everything that's come in for a visit, less refunds. */
export const paidPence = (job: Job) => (job.paid ? job.paid.pence - (job.paid.refundedPence ?? 0) : 0) + giftPence(job);

/** What they owe right now. Nothing until the work is done, or a late fee has been added. */
export function amountDue(job: Job): number {
  if (job.paid) return 0;
  if (job.status === "cancelled") return job.lateFeePence ?? 0;
  return job.status === "done" ? Math.max(0, jobTotal(job) - giftPence(job)) : 0;
}

/** "£40.00 by gift card and £31.00 by card online" */
export function howPaid(job: Job): string {
  const ways = [giftPence(job) > 0 && `${formatGBP(giftPence(job))} by gift card`, job.paid && job.paid.pence > 0 && `${formatGBP(job.paid.pence)} by ${job.paid.method.toLowerCase()}`].filter(Boolean).join(" and ");
  return `${ways}${job.paid?.refundedPence ? `, with ${formatGBP(job.paid.refundedPence)} refunded` : ""}`;
}

export function jobFromBooking(record: BookingRecord, source: JobSource): Job {
  const b = record.payload;
  return {
    reference: record.reference,
    visitKey: record.visitKey ?? newVisitKey(),
    source,
    status: "new",
    date: b.preferredDate,
    time: b.preferredTime,
    window: b.preferredWindow,
    customer: { name: b.customerName, email: b.customerEmail.toLowerCase(), phone: b.customerPhone },
    address: b.addressLine,
    postcode: b.postcode,
    areaName: record.areaName,
    place: b.serviceLocation,
    bikes: b.bikes.map((bike) => ({
      type: bike.bicycleType,
      name: bike.makeAndModel,
      serviceSlug: bike.serviceSlug,
      extraIds: bike.extraIds ?? [],
      checksDone: [],
      readings: {},
      workDone: "",
      dueNext: "",
      bikeId: bike.savedBikeId,
      label: bike.label || undefined,
    })),
    labourPence: record.estimatedSubtotalPence,
    callOutPence: record.callOutPence ?? 0,
    travelFeePence: record.travelFeePence,
    minutes: record.estimatedDurationMinutes,
    parts: (b.shelf ?? []).map((s) => ({
      id: crypto.randomUUID(),
      name: s.name,
      reason: "Asked for when booking.",
      pence: s.pence,
      status: "approved",
      answeredAt: record.createdAt,
      answeredBy: "Customer",
      stockId: s.id,
      retail: true,
    })),
    customerNotes: b.additionalNotes || undefined,
    notes: [],
    joined: record.joined || undefined,
    reminders: b.noReminders === undefined ? undefined : !b.noReminders,
    po: record.po,
    handover: b.handover && b.handover !== "meet" ? { how: b.handover, note: b.handoverNote ?? "" } : undefined,
    history: [{ at: record.createdAt, who: "Customer", what: `${SOURCE_LABEL[source]}${record.joined ? ", on a day the van was already nearby" : ""}` }],
  };
}

/** Puts a saved booking on the job board. Returns false if the board isn't reachable yet. */
export async function addJob(record: BookingRecord, source: JobSource): Promise<boolean> {
  try {
    await insertRow("jobs", record.reference, jobFromBooking(record, source));
    return true;
  } catch (error) {
    if (error instanceof AlreadyExistsError) return true;
    console.error("Job not added to the board", { reference: record.reference });
    return false;
  }
}

/** Every job, after pulling in any booking that was saved before the board could take it. */
export async function listJobs(): Promise<Job[]> {
  const jobs = (await listAll<Job>("jobs")).map((r) => r.data);
  if (!isIntakeConfigured()) return jobs;
  const known = new Set(jobs.map((j) => j.reference));
  const missing = (await listIntake<BookingRecord>("booking")).filter((r) => !known.has(r.reference) && r.payload?.payload?.bikes);
  for (const { payload } of missing) {
    const job = jobFromBooking(payload, payload.source ?? "website");
    await insertRow("jobs", job.reference, job).catch((e) => {
      if (!(e instanceof AlreadyExistsError)) throw e;
    });
    jobs.push(job);
  }
  return jobs;
}

/** Arrival times for sorting when we've only agreed part of the day. */
export const START = { morning: "08:30", midday: "11:30", afternoon: "14:30" } as Record<string, string>;
export const byTime = (a: Job, b: Job) => `${a.date}${a.time ?? START[a.window]}`.localeCompare(`${b.date}${b.time ?? START[b.window]}`);

export const mapLink = (job: Job) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${job.address}, ${job.postcode}`)}`;

/** One customer's visits, newest first. Only for someone who has proved the email is theirs. */
export const jobsForEmail = async (email: string) =>
  (await listRowsBy<Job>("jobs", ["customer", "email"], email)).map((r) => r.data).sort((a, b) => byTime(b, a));

export const passportsForEmail = (email: string) => listRowsBy<PassportRecord>("passports", ["ownerEmail"], email);

export const getJob = async (reference: string) => (await getRow<Job>("jobs", reference))?.data ?? null;

/** Finds a job from the customer's private link. */
export async function getJobByLink(link: string): Promise<Job | null> {
  const [reference, key] = link.split(".");
  if (!reference || !key) return null;
  const job = await getJob(reference);
  if (!job) return null;
  const a = crypto.createHash("sha256").update(job.visitKey).digest();
  const b = crypto.createHash("sha256").update(key).digest();
  return crypto.timingSafeEqual(a, b) ? job : null;
}

export class JobError extends Error {}

/** Changes a job and writes a line in its history. `change` can throw JobError to stop. */
export function editJob(reference: string, who: string, what: string, change: (job: Job) => Job) {
  return updateRow<Job>("jobs", reference, (job) => {
    const next = change(job);
    return { ...next, history: [...next.history, { at: now(), who, what }] };
  });
}

const NEXT: Record<JobStatus, JobStatus[]> = {
  new: ["confirmed", "cancelled"],
  confirmed: ["confirmed", "in_progress", "cancelled"],
  in_progress: ["done", "cancelled"],
  done: [],
  cancelled: ["new"],
};

/** The customer has told us where the bike is and won't be there to hand it over. */
export const unattended = (job: Pick<Job, "handover">) => Boolean(job.handover && job.handover.how !== "meet");

export const canMove = (from: JobStatus, to: JobStatus) => NEXT[from].includes(to);

export function moveJob(job: Job, to: JobStatus): Job {
  if (job.status === "cancelled" && to === "new" && job.paid) throw new JobError("A late fee has been paid on this one, so add a new booking instead.");
  if (!canMove(job.status, to)) throw new JobError(`This visit is already ${STATUS_LABEL[job.status].toLowerCase()}.`);
  const shot = (label: string) => job.photos?.some((p) => p.label === label);
  if (to === "in_progress" && unattended(job) && !shot("Arrival")) throw new JobError("Nobody's handing this one over, so add an Arrival photo of the bike where you found it first.");
  if (to === "done") {
    if (unattended(job) && !shot("Returned")) throw new JobError("Add a Returned photo of the bike back where you found it first.");
    if (job.parts.some((p) => p.status === "asked")) throw new JobError("A part is still waiting for a yes or no.");
    if (job.bikes.some((b) => !b.workDone.trim())) throw new JobError("Write what was done on each bike first. It goes in the Passport.");
  }
  return { ...job, status: to, request: undefined, onWay: undefined, ...(to === "new" ? { lateFeePence: undefined } : {}), completedAt: to === "done" ? now() : job.completedAt };
}

export function answerPart(job: Job, partId: string, yes: boolean, who: string): Job {
  if (job.status === "done" || job.status === "cancelled") throw new JobError("This visit is closed.");
  const part = job.parts.find((p) => p.id === partId);
  if (!part) throw new JobError("That part is no longer on the list.");
  if (part.status !== "asked") throw new JobError("You've already answered that one. Call us if you've changed your mind.");
  return {
    ...job,
    parts: job.parts.map((p) => (p.id === partId ? { ...p, status: yes ? "approved" : "declined", answeredAt: now(), answeredBy: who } : p)),
  };
}

/** Adds this visit to each bike's Passport, starting one if the bike is new to us. Safe to run twice. */
export async function writePassports(job: Job): Promise<Job> {
  const existing = await listRows<PassportRecord>("passports");
  const bikes: JobBike[] = [];
  const used = new Set<string>();
  for (const [index, bike] of job.bikes.entries()) {
    const entry: PassportEntry = {
      jobReference: job.reference,
      date: job.date,
      service: serviceNames(bike),
      workDone: bike.workDone,
      parts: job.bikes.length === 1 || index === 0 ? job.parts.filter((p) => p.status === "approved" && !p.retail).map((p) => p.name) : [],
      readings: bike.readings,
      dueNext: bike.dueNext,
      dueDate: bike.dueDate,
      dueService: bike.dueService,
    };
    const byId = bike.bikeId ? existing.find((r) => r.data.bikeId === bike.bikeId && r.data.ownerEmail === job.customer.email) : undefined;
    const alike = existing.filter(
      (r) =>
        !used.has(r.id) &&
        // One that belongs to a different saved bike of the same model isn't this one.
        (!r.data.bikeId || !bike.bikeId) &&
        r.data.ownerEmail === job.customer.email &&
        r.data.type === bike.type &&
        r.data.bike.trim().toLowerCase() === bike.name.trim().toLowerCase(),
    );
    // With several tagged bikes of one model and no id on this one, guessing could write to the wrong record.
    const same = byId ?? (alike.length === 1 || alike.every((r) => !r.data.bikeId) ? alike[0] : undefined);
    const id = bike.passportId ?? same?.id ?? `AVP-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
    used.add(id);
    const added = await updateRow<PassportRecord>("passports", id, (p) => ({
      ...p,
      ...(bike.bikeId ? { bikeId: bike.bikeId } : {}),
      entries: [entry, ...p.entries.filter((e) => e.jobReference !== job.reference)],
    }));
    if (!added) await insertRow<PassportRecord>("passports", id, { bike: bike.name, type: bike.type, ownerEmail: job.customer.email, ...(bike.bikeId ? { bikeId: bike.bikeId } : {}), entries: [entry] });
    bikes.push({ ...bike, passportId: id });
  }
  return { ...job, bikes };
}

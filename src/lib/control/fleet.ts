import crypto from "crypto";
import { cache } from "react";
import { getServiceBySlug } from "@/data/services";
import { calculateBookingQuote } from "@/lib/booking-calculator";
import { bikeStatus, clientArea } from "@/lib/control/client-area";
import type { Client, ClientRecord, GarageBike, SavedBike } from "@/lib/control/clients";
import { MAX_VISIT_MINUTES } from "@/lib/fleet-limits";
import { FAULT_KINDS, type FaultKind } from "@/lib/control/labels";
import { editJob, JobError, jobsForEmail, type Job } from "@/lib/control/jobs";
import { addDays, today } from "@/lib/control/settings";
import { deleteRow, getRow, insertRow, listRowsBy, updateRow, type Row } from "@/lib/control/store";

/**
 * Fleet tags: a QR code on each bike that lets anyone report a fault with no app or login.
 * Faults go to the bike's owner, join its next visit, and close only when an engineer or the owner says so.
 */

export interface Tag {
  clientId: string;
  bikeId: string;
}

export interface Fault {
  clientId: string;
  bikeId: string;
  /** As it was named when reported, so the record still reads right if the bike is renamed or sold. */
  bike: string;
  label: string;
  kind: FaultKind;
  text: string;
  /** False unless the rider said it was fine to ride. "Not sure" counts as no. */
  rideable: boolean;
  reporter: string;
  photoId?: string;
  at: string;
  /** open: waiting for the manager. booked: on a visit. closed: fixed or dismissed. */
  status: "open" | "booked" | "closed";
  jobRef?: string;
  /** What the engineer said, before the visit is finished. */
  answer?: { fixed: boolean; note: string; who: string };
  closed?: { at: string; who: string; how: string };
  log: Array<{ at: string; what: string }>;
}

export type FleetState = "off" | "attention" | "clear";

export const STATE_LABEL: Record<FleetState, string> = { off: "Off the road", attention: "Needs attention", clear: "No faults reported" };

const now = () => new Date().toISOString();
const note = (f: Fault, what: string): Fault["log"] => [...f.log, { at: now(), what }];

/** No 0, 1, I, L, O or U, so a code read out over the phone can't be misheard. */
const LETTERS = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const newCode = () => Array.from(crypto.randomBytes(12), (b) => LETTERS[b % LETTERS.length]).join("");
export const spaced = (code: string) => code.replace(/(.{4})(?=.)/g, "$1 ");

const isActive = (f: Fault) => f.status !== "closed";
const MAX_ACTIVE = 10;

/** Which code each bike has. */
export const tagsFor = async (clientId: string) => new Map((await listRowsBy<Tag>("tags", ["clientId"], clientId)).map((r) => [r.data.bikeId, r.id]));

export async function makeTags(client: Client): Promise<number> {
  const have = await tagsFor(client.id);
  const without = client.bikes.filter((b) => !have.has(b.id));
  for (const b of without) await insertRow<Tag>("tags", newCode(), { clientId: client.id, bikeId: b.id });
  return without.length;
}

/** For a lost or copied tag. The old one stops working straight away. */
export async function replaceTag(client: Client, bikeId: string) {
  if (!client.bikes.some((b) => b.id === bikeId)) return;
  const old = (await tagsFor(client.id)).get(bikeId);
  if (old) await deleteRow("tags", old);
  await insertRow<Tag>("tags", newCode(), { clientId: client.id, bikeId });
}

export interface Scanned {
  client: Row<ClientRecord>;
  bike: SavedBike;
  faults: Row<Fault>[];
}

export async function scan(raw: string): Promise<Scanned | null> {
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length !== 12) return null;
  const tag = (await getRow<Tag>("tags", code))?.data;
  if (!tag) return null;
  const [client, faults] = await Promise.all([getRow<ClientRecord>("clients", tag.clientId), faultsFor(tag.clientId)]);
  const bike = client?.data.bikes.find((b) => b.id === tag.bikeId);
  return client && bike ? { client, bike, faults: faults.filter((f) => f.data.bikeId === bike.id && isActive(f.data)) } : null;
}

export const faultsFor = (clientId: string) => listRowsBy<Fault>("faults", ["clientId"], clientId);

/** Empty if they can't be read, so a job sheet always opens. */
export const faultsForJob = (reference: string) => listRowsBy<Fault>("faults", ["jobRef"], reference).catch(() => [] as Row<Fault>[]);

export interface Report {
  kind: FaultKind;
  text: string;
  rideable: boolean;
  reporter: string;
  jpeg?: string;
}

/** Saves a report, and puts it on the bike's next visit if there is one. */
export async function reportFault({ client, bike, faults }: Scanned, report: Report): Promise<Fault> {
  if (faults.length >= MAX_ACTIVE) throw new JobError("This bike already has a lot of reports waiting. Please tell whoever looks after it.");
  const { jpeg, ...rest } = report;
  const next = (await jobsForEmail(client.data.email)).find((j) => (j.status === "new" || j.status === "confirmed" || j.status === "in_progress") && j.bikes.some((b) => b.bikeId === bike.id));
  const photoId = jpeg ? crypto.randomUUID() : undefined;
  const id = crypto.randomUUID();
  if (jpeg) await insertRow("photos", photoId!, { fault: id, jpeg });
  const fault: Fault = {
    ...rest,
    clientId: client.id,
    bikeId: bike.id,
    bike: bike.name,
    label: bike.label,
    photoId,
    at: now(),
    status: next ? "booked" : "open",
    jobRef: next?.reference,
    log: [{ at: now(), what: next ? `Reported, and added to visit ${next.reference}` : "Reported" }],
  };
  await insertRow("faults", id, fault);
  if (next) await editJob(next.reference, "Fleet tag", `Fault reported on ${bike.label || bike.name}: ${FAULT_KINDS[report.kind].toLowerCase()}`, (j) => j);
  return fault;
}

/** Closes a fault the owner has dealt with. Only ever one of their own. */
export async function closeFault(clientId: string, id: string, who: string, how: string) {
  return updateRow<Fault>("faults", id, (f) => {
    if (f.clientId !== clientId) throw new JobError("That report isn't on your list.");
    if (!isActive(f)) return f;
    return { ...f, status: "closed", jobRef: undefined, answer: undefined, closed: { at: now(), who, how }, log: note(f, `Closed by ${who}: ${how}`) };
  });
}

export async function bookFaults(clientId: string, bikeIds: string[], reference: string) {
  for (const row of await faultsFor(clientId)) {
    if (row.data.status !== "open" || !bikeIds.includes(row.data.bikeId)) continue;
    await updateRow<Fault>("faults", row.id, (f) => (f.status === "open" ? { ...f, status: "booked", jobRef: reference, log: note(f, `Added to visit ${reference}`) } : f));
  }
}

export async function answerFault(reference: string, id: string, who: string, fixed: boolean, why: string) {
  return updateRow<Fault>("faults", id, (f) => {
    if (f.jobRef !== reference || f.status !== "booked") throw new JobError("That report isn't on this visit.");
    return { ...f, answer: { fixed, note: why, who } };
  });
}

/** A visit can't be finished while a reported fault has no answer, so a bike never goes back as fixed by accident. */
export function checkAnswered(faults: Row<Fault>[]) {
  const waiting = faults.find((f) => f.data.status === "booked" && !f.data.answer);
  if (waiting) throw new JobError(`Say whether the reported fault on ${waiting.data.label || waiting.data.bike} is fixed first.`);
}

/** Once a visit is done, fixed faults close and the rest go back to the manager. */
export async function settleFaults(job: Job) {
  for (const row of await faultsForJob(job.reference)) {
    await updateRow<Fault>("faults", row.id, (f) => {
      if (f.status !== "booked" || !f.answer) return f;
      const { fixed, note: why, who } = f.answer;
      return fixed
        ? { ...f, status: "closed", closed: { at: now(), who, how: `Fixed on visit ${job.reference}${why ? `: ${why}` : ""}` }, log: note(f, `Fixed on visit ${job.reference}`) }
        : { ...f, status: "open", jobRef: undefined, answer: undefined, log: note(f, `Not fixed on visit ${job.reference}${why ? `: ${why}` : ""}`) };
    });
  }
}

/** When a visit is called off, its faults wait for the next one. */
export async function releaseFaults(reference: string) {
  for (const row of await faultsForJob(reference)) {
    await updateRow<Fault>("faults", row.id, (f) => (f.status === "booked" ? { ...f, status: "open", jobRef: undefined, answer: undefined, log: note(f, `Visit ${reference} was cancelled`) } : f));
  }
}

/** Removes a bike's tag and closes its reports, for when it's sold or scrapped. */
export async function retireBike(client: Client, bikeId: string) {
  const code = (await tagsFor(client.id)).get(bikeId);
  if (code) await deleteRow("tags", code);
  for (const f of await faultsFor(client.id)) if (f.data.bikeId === bikeId && isActive(f.data)) await closeFault(client.id, f.id, client.name, "Bike taken off the list");
}

/** Everything the tags have stored, for someone closing their account. */
export async function forgetFleet(clientId: string) {
  for (const code of (await tagsFor(clientId)).values()) await deleteRow("tags", code);
  for (const f of await faultsFor(clientId)) {
    if (f.data.photoId) await deleteRow("photos", f.data.photoId);
    await deleteRow("faults", f.id);
  }
}

export const DUE_SOON_DAYS = 14;

/** Off if anyone said not to ride it. "Clear" only means nobody has reported anything: it isn't a safety check. */
export function fleetState(faults: Fault[], dueDate: string | undefined, soon: string): FleetState {
  const live = faults.filter(isActive);
  if (live.some((f) => !f.rideable)) return "off";
  return live.length || (dueDate && dueDate <= soon) ? "attention" : "clear";
}

export interface FleetBike extends GarageBike {
  savedId: string;
  code?: string;
  state: FleetState;
  /** Newest first, closed ones included. */
  faults: Row<Fault>[];
  active: Row<Fault>[];
  dueDate?: string;
  lastSeen?: Job;
  next?: Job;
}

/** The manager's view of every saved bike, worst first. */
export const fleetArea = cache(async () => {
  const area = await clientArea();
  const { client, bikes, jobs } = area;
  const [tags, faults] = await Promise.all([tagsFor(client.id), faultsFor(client.id)]);
  const soon = addDays(today(), DUE_SOON_DAYS);
  const order: FleetState[] = ["off", "attention", "clear"];
  const fleet = bikes
    .filter((b): b is GarageBike & { savedId: string } => Boolean(b.savedId))
    .map((b): FleetBike => {
      const mine = faults.filter((f) => f.data.bikeId === b.savedId).sort((x, y) => y.data.at.localeCompare(x.data.at));
      const { last, next } = bikeStatus(b, jobs);
      const dueDate = b.passport?.entries[0]?.dueDate;
      return { ...b, code: tags.get(b.savedId), faults: mine, active: mine.filter((f) => isActive(f.data)), dueDate, state: fleetState(mine.map((f) => f.data), dueDate, soon), lastSeen: last, next };
    })
    .sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || (a.label || a.name).localeCompare(b.label || b.name, "en", { numeric: true }));
  return { ...area, fleet, allFaults: faults };
});

/** What a visit costs with one more bike on it. Nothing already taken off goes back on. */
export function withBike(job: Job, bike: { savedId?: string; id?: string; name: string; type: SavedBike["type"]; label: string }, serviceSlug: string): Job {
  const service = getServiceBySlug(serviceSlug);
  if (!service || !service.pricePence || !service.eligibleBicycleTypes.includes(bike.type)) throw new JobError("Pick a service that suits this bike.");
  if (job.status !== "new" && job.status !== "confirmed") throw new JobError("That visit has already started.");
  const id = bike.savedId ?? bike.id;
  if (job.bikes.some((b) => b.bikeId === id)) throw new JobError("That bike is already on the visit.");
  const bikes = [...job.bikes, { type: bike.type, name: bike.name, serviceSlug, extraIds: [], checksDone: [], readings: {}, workDone: "", dueNext: "", bikeId: id, label: bike.label || undefined }];
  const quote = calculateBookingQuote(job.postcode, bikes);
  if (quote.estimatedDurationMinutes > MAX_VISIT_MINUTES) throw new JobError("That's more than we can do in one day. Book the rest as a second visit.");
  return {
    ...job,
    bikes,
    labourPence: job.labourPence + service.pricePence,
    minutes: job.minutes + service.estimatedDurationMinutes,
    callOutPence: Math.min(job.callOutPence, quote.callOutPence),
    travelFeePence: Math.min(job.travelFeePence, quote.travelFeePence),
  };
}

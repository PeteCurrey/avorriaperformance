"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { amountDue, answerPart, addJob, editJob, getJob, JobError, moveJob, STATUS_LABEL, visitPath, writePassports, type Job, type JobStatus } from "@/lib/control/jobs";
import { addMessage, makeClientLink, type ClientRecord } from "@/lib/control/clients";
import { confirmJob } from "@/lib/control/bookings";
import { closeCheckout } from "@/lib/control/payments";
import { GIFT_MAX, GIFT_MIN, giftPath, issueGift, type Gift } from "@/lib/control/gifts";
import { LATE_FEE_PENCE } from "@/data/terms";
import { closeOffer, makeOffer, offerPath, reminderDesk, type Offer } from "@/lib/control/offers";
import { setReminders } from "@/lib/control/reminders";
import { findNearbyDays } from "@/lib/control/street";
import { SHELF_IDS } from "@/data/van-shop";
import { clashes, countOffStock, listStock, VAN_ITEMS, vanCheckId, type StockItem, type VanCheck } from "@/lib/control/field";
import { answerFault, checkAnswered, faultsForJob, releaseFaults, settleFaults } from "@/lib/control/fleet";
import { isJpeg, PHOTO_LABELS } from "@/lib/control/labels";
import { ALL_PERMISSIONS, ROLES, type Permission, type StaffRole } from "@/lib/control/permissions";
import { addDays, DEFAULT_SETTINGS, getSettings, today, type SiteSettings } from "@/lib/control/settings";
import { can, changeStaffPassword, isOff, logActivity, MIN_PASSWORD, makeInvite, permissionsOf, requireStaff, type Staff, type StaffRecord } from "@/lib/control/staff";
import { ControlUnavailableError, deleteRow, getRow, insertRow, listRows, putRow, updateRow } from "@/lib/control/store";
import type { EventRecord, ReviewRecord } from "@/lib/control/content";
import { IntakeUnavailableError, saveIntake, setIntakeStatus } from "@/lib/intake";
import { niceDate } from "@/lib/dates";
import { notifyBooking, notifyClientLink, notifyGift, notifyInvite, notifyOffer, notifyTeamReply, notifyVisit } from "@/lib/notify";
import { SITE_URL } from "@/lib/site";
import { createBookingRecord } from "@/lib/store";
import { checksFor } from "@/data/add-ons";
import { bookingRequestSchema } from "@/lib/validation";

export interface Result {
  ok?: string;
  error?: string;
  link?: string;
}

class Stop extends Error {}

async function run(work: () => Promise<Result>): Promise<Result> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Stop || error instanceof JobError) return { error: error.message };
    if (error instanceof ControlUnavailableError || error instanceof IntakeUnavailableError) return { error: "The database didn't answer, so nothing was saved. Try again." };
    throw error;
  }
}

const pence = (label: string) =>
  z.string().trim().regex(/^£?\d{1,5}(\.\d{1,2})?$/, `${label} should be a price, like 34 or 34.50.`).transform((v) => Math.round(Number(v.replace("£", "")) * 100));

function read<S extends z.ZodTypeAny>(schema: S, form: FormData): z.output<S> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) throw new Stop(parsed.error.issues[0].message);
  return parsed.data;
}

/* Visits */

/** Technicians can only touch visits given to them. Checked here, on every save. */
async function jobFor(reference: string): Promise<{ staff: Staff; job: Job }> {
  const staff = await requireStaff("jobs_own", "jobs_all");
  const job = await getJob(reference);
  if (!job || (!can(staff, "jobs_all") && job.assignedTo !== staff.id)) throw new Stop("That visit isn't on your list.");
  return { staff, job };
}

function revalidateDesks() {
  for (const area of ["/admin", "/engineer", "/account"]) revalidatePath(area, "layout");
}

function refreshJob(job: Job) {
  revalidateDesks();
  revalidatePath(visitPath(job));
}

const told = (sent: boolean) => (sent ? "Saved, and the customer has been emailed." : "Saved. The customer wasn't emailed, so please tell them yourself.");

/** Stops a visit going to someone who's off, and says if it runs into another of theirs. */
async function checkPerson(job: Job, id: string | undefined, date: string, time?: string): Promise<string> {
  if (!id) return "";
  const person = (await listRows<StaffRecord>("staff")).find((r) => r.id === id && r.data.active);
  if (!person || !permissionsOf(person.data).includes("jobs_own")) throw new Stop("Pick someone on the team.");
  if (isOff(person.data, date)) throw new Stop(`${person.data.name} is off that day. Pick someone else or another day.`);
  const busy = time ? clashes((await listRows<Job>("jobs")).map((r) => r.data), { ...job, date, time, assignedTo: id }) : [];
  return busy.length ? ` Check the diary: ${person.data.name} is also due at ${busy[0].postcode} at ${busy[0].time}.` : "";
}

const scheduleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a day."),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Set an arrival time."),
  assignedTo: z.string().max(80).optional(),
});

export async function confirmVisitAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff, job } = await jobFor(reference);
    if (!can(staff, "jobs_all")) throw new Stop("Only a manager can set the day.");
    const s = read(scheduleSchema, form);
    const clash = await checkPerson(job, s.assignedTo, s.date, s.time);
    const saved = await confirmJob(reference, staff.name, `Confirmed for ${niceDate(s.date)} at ${s.time}`, { date: s.date, time: s.time, assignedTo: s.assignedTo || undefined });
    if (!saved) throw new Stop("That visit no longer exists.");
    const sent = await notifyVisit(saved, "confirmed", visitPath(saved));
    refreshJob(saved);
    return { ok: told(sent) + clash };
  });
}

/** Offers a customer a day for a bike that's due. */
export async function sendOfferAction(passportId: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("jobs_all");
    const s = read(scheduleSchema, form);
    const due = (await reminderDesk()).due.find((d) => d.passportId === passportId);
    if (!due) throw new Stop("That bike is no longer on the list. It may have been booked, or they've said no to reminders.");
    if (s.assignedTo) await checkPerson(due.last, s.assignedTo, s.date);
    const { token, offer } = await makeOffer(due, { date: s.date, time: s.time, assignedTo: s.assignedTo || undefined }, staff.name);
    const emailed = await notifyOffer(offer, offerPath(token));
    if (emailed) await updateRow<Offer>("offers", token, (o) => ({ ...o, emailed }));
    await logActivity(staff.name, `Sent a service offer for ${niceDate(s.date)}`);
    revalidateDesks();
    return emailed ? { ok: "Sent." } : { ok: "Ready, but the email didn't go. Send them this link yourself.", link: `${SITE_URL}${offerPath(token)}` };
  });
}

export async function withdrawOfferAction(token: string): Promise<Result> {
  return run(async () => {
    await requireStaff("jobs_all");
    await closeOffer(token, "withdrawn");
    revalidateDesks();
    return { ok: "Withdrawn." };
  });
}

export async function assignAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff, job } = await jobFor(reference);
    if (!can(staff, "jobs_all")) throw new Stop("Only a manager can do that.");
    const id = String(form.get("assignedTo") ?? "");
    const clash = await checkPerson(job, id, job.date, job.time);
    const person = (await listRows<StaffRecord>("staff")).find((r) => r.id === id && r.data.active);
    if (id && !person) throw new Stop("Pick someone on the team.");
    const saved = await editJob(reference, staff.name, person ? `Gave it to ${person.data.name}` : "Took the engineer off", (j) => ({ ...j, assignedTo: id || undefined }));
    if (saved) refreshJob(saved);
    return { ok: `Saved.${clash}` };
  });
}

export async function moveVisitAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    const to = read(z.object({ to: z.enum(["new", "in_progress", "done", "cancelled"]) }), form).to as JobStatus;
    if ((to === "cancelled" || to === "new") && !can(staff, "jobs_all")) throw new Stop("Only a manager can do that.");
    if (to === "done") checkAnswered(await faultsForJob(reference));
    const fee = to === "cancelled" && form.get("lateFee") === "on";
    let saved = await editJob(reference, staff.name, `Marked ${STATUS_LABEL[to].toLowerCase()}${fee ? `, with the ${formatGBP(LATE_FEE_PENCE)} late fee` : ""}`, (j) => {
      if (fee && j.paid) throw new JobError("This visit already has a payment on it.");
      return { ...moveJob(j, to), ...(fee ? { lateFeePence: LATE_FEE_PENCE } : {}) };
    });
    if (!saved) throw new Stop("That visit no longer exists.");
    if (to === "done") {
      await countOffStock(saved);
      await settleFaults(saved);
      const withPassports = await writePassports(saved);
      saved = (await updateRow<Job>("jobs", reference, (j) => ({ ...j, bikes: j.bikes.map((b, i) => ({ ...b, passportId: withPassports.bikes[i]?.passportId })) }))) ?? saved;
    }
    if (to === "cancelled") await releaseFaults(reference);
    const sent = to === "done" || to === "cancelled" ? await notifyVisit(saved, to, visitPath(saved)) : null;
    refreshJob(saved);
    return { ok: sent === null ? "Saved." : told(sent) };
  });
}

export async function keepVisitAction(reference: string): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    if (!can(staff, "jobs_all")) throw new Stop("Only a manager can do that.");
    const saved = await editJob(reference, staff.name, "Cleared the customer's request", (j) => ({ ...j, request: undefined }));
    if (saved) refreshJob(saved);
    return { ok: "Cleared." };
  });
}

export async function addPartAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    const p = read(z.object({ name: z.string().trim().min(2, "Name the part.").max(80), reason: z.string().trim().min(3, "Say why, so the customer can decide.").max(300), price: pence("The price") }), form);
    const saved = await editJob(reference, staff.name, `Asked about ${p.name}, ${formatGBP(p.price)}`, (j) => {
      if (j.status === "done" || j.status === "cancelled") throw new JobError("This visit is closed.");
      return { ...j, parts: [...j.parts, { id: crypto.randomUUID(), name: p.name, reason: p.reason, pence: p.price, status: "asked" }] };
    });
    if (!saved) throw new Stop("That visit no longer exists.");
    const sent = await notifyVisit(saved, "parts", visitPath(saved));
    refreshJob(saved);
    return { ok: told(sent) };
  });
}

/** The same question to the customer, with the name and price from the stock list. */
export async function addStockPartAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    const { stock, reason } = read(z.object({ stock: z.string().max(80), reason: z.string().trim().min(3, "Say why, so the customer can decide.").max(300) }), form);
    const item = (await getRow<StockItem>("stock", stock))?.data;
    if (!item) throw new Stop("That part is no longer on the stock list.");
    const saved = await editJob(reference, staff.name, `Asked about ${item.name}, ${formatGBP(item.pence)}`, (j) => {
      if (j.status === "done" || j.status === "cancelled") throw new JobError("This visit is closed.");
      return { ...j, parts: [...j.parts, { id: crypto.randomUUID(), name: item.name, reason, pence: item.pence, status: "asked", stockId: stock }] };
    });
    if (!saved) throw new Stop("That visit no longer exists.");
    const sent = await notifyVisit(saved, "parts", visitPath(saved));
    refreshJob(saved);
    return { ok: told(sent) + (item.quantity <= 0 ? " The list says there are none left on the van." : "") };
  });
}

export async function onMyWayAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    const { minutes } = read(z.object({ minutes: z.coerce.number().int().min(5).max(180) }), form);
    const saved = await editJob(reference, staff.name, `Set off, about ${minutes} minutes away`, (j) => {
      if (j.status !== "confirmed") throw new JobError("This visit isn't waiting to start.");
      return { ...j, onWay: { at: new Date().toISOString(), minutes } };
    });
    if (!saved) throw new Stop("That visit no longer exists.");
    const sent = await notifyVisit(saved, "onway", visitPath(saved));
    refreshJob(saved);
    return { ok: told(sent) };
  });
}

const MAX_PHOTOS = 12;

export async function addPhotoAction(reference: string, label: string, jpeg: string): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    const known = PHOTO_LABELS.find((l) => l === label);
    if (!known || !isJpeg(jpeg)) throw new Stop("That file isn't a photo we can use.");
    const id = crypto.randomUUID();
    await insertRow("photos", id, { job: reference, jpeg });
    try {
      const saved = await editJob(reference, staff.name, `Added a photo (${known.toLowerCase()})`, (j) => {
        if (j.status === "done" || j.status === "cancelled") throw new JobError("This visit is closed.");
        // The one that lets the visit finish always fits.
        if (known !== "Returned" && (j.photos ?? []).length >= MAX_PHOTOS) throw new JobError(`That's the most photos for one visit (${MAX_PHOTOS}).`);
        return { ...j, photos: [...(j.photos ?? []), { id, label: known, who: staff.name, at: new Date().toISOString() }] };
      });
      if (saved) refreshJob(saved);
    } catch (error) {
      await deleteRow("photos", id);
      throw error;
    }
    return { ok: "Added." };
  });
}

export async function removePhotoAction(reference: string, id: string): Promise<Result> {
  return run(async () => {
    const { staff, job } = await jobFor(reference);
    if (!job.photos?.some((p) => p.id === id)) throw new Stop("That photo has already gone.");
    const saved = await editJob(reference, staff.name, "Deleted a photo", (j) => ({ ...j, photos: (j.photos ?? []).filter((p) => p.id !== id) }));
    await deleteRow("photos", id);
    if (saved) refreshJob(saved);
    return { ok: "Deleted." };
  });
}

/** Something the customer picked up in the van. They've said yes in person, so it goes straight on the bill. */
export async function sellShelfAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    const id = String(form.get("item"));
    const item = (await getRow<StockItem>("stock", id))?.data;
    if (!item?.shelf || item.quantity <= 0) throw new Stop("That's no longer on the shelf.");
    const saved = await editJob(reference, staff.name, `Sold ${item.name} from the van shop, ${formatGBP(item.pence)}`, (j) => {
      if (j.status === "done" || j.status === "cancelled") throw new JobError("This visit is closed.");
      if (j.paid) throw new JobError("This visit is already marked as paid, so its total can't change.");
      return { ...j, parts: [...j.parts, { id: crypto.randomUUID(), name: item.name, reason: "Bought from the van shop.", pence: item.pence, status: "approved", answeredAt: new Date().toISOString(), answeredBy: staff.name, stockId: id, retail: true }] };
    });
    if (!saved) throw new Stop("That visit no longer exists.");
    refreshJob(saved);
    return { ok: "Added to the bill." };
  });
}

/** For a yes or no given in person or on the phone. */
export async function partAnswerAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff, job } = await jobFor(reference);
    const id = String(form.get("part"));
    const answer = String(form.get("answer"));
    const name = job.parts.find((p) => p.id === id)?.name ?? "part";
    const what = answer === "remove" ? `Took ${name} off the list` : `Customer said ${answer} to ${name} in person`;
    const saved = await editJob(reference, staff.name, what, (j) => {
      if (answer !== "remove") return answerPart(j, id, answer === "yes", staff.name);
      const part = j.parts.find((p) => p.id === id);
      if (j.status === "done" || j.status === "cancelled") throw new JobError("This visit is closed.");
      // They only pay for shop things they still want on the day.
      if (part?.status !== "asked" && !part?.retail) throw new JobError("The customer has already answered that one.");
      return { ...j, parts: j.parts.filter((p) => p.id !== id) };
    });
    if (saved) refreshJob(saved);
    return { ok: "Saved." };
  });
}

const workSchema = z.object({
  bike: z.coerce.number().int().min(0).max(59),
  chain: z.string().trim().max(40),
  frontPads: z.string().trim().max(40),
  rearPads: z.string().trim().max(40),
  tyres: z.string().trim().max(40),
  workDone: z.string().trim().max(1500),
  dueNext: z.string().trim().max(300),
  dueDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Check the date.")]),
  dueService: z.string().max(60),
});

/** An engineer's answer on a fault a rider reported. Kept until the visit is finished. */
export async function answerFaultAction(reference: string, id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff, job } = await jobFor(reference);
    if (job.status !== "in_progress") throw new Stop("Start work first.");
    const { answer, note } = read(z.object({ answer: z.enum(["fixed", "not"]), note: z.string().trim().max(300) }), form);
    if (answer === "not" && note.length < 3) throw new Stop("Say why it isn't fixed, so the customer knows what's next.");
    await answerFault(reference, id, staff.name, answer === "fixed", note);
    refreshJob(job);
    return { ok: "Saved." };
  });
}

export async function saveWorkAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    const { bike, workDone, dueNext, dueDate, dueService, ...readings } = read(workSchema, form);
    if (Boolean(dueDate) !== Boolean(dueService)) throw new Stop("For a reminder, pick both the date and the service.");
    if (dueService && !getServiceBySlug(dueService)) throw new Stop("Pick a service from the list.");
    if (dueDate && dueDate <= today()) throw new Stop("The reminder date has to be after today.");
    const saved = await editJob(reference, staff.name, `Updated the work on bike ${bike + 1}`, (j) => {
      const known = checksFor(getServiceBySlug(j.bikes[bike]?.serviceSlug ?? ""), j.bikes[bike]?.extraIds ?? []);
      const checksDone = form.getAll("check").map(String).filter((c) => known.includes(c));
      return { ...j, bikes: j.bikes.map((b, i) => (i === bike ? { ...b, checksDone, readings, workDone, dueNext, dueDate: dueDate || undefined, dueService: dueService || undefined } : b)) };
    });
    if (saved) {
      if (saved.status === "done") await writePassports(saved);
      refreshJob(saved);
    }
    return { ok: "Saved." };
  });
}

export async function addNoteAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    const { text } = read(z.object({ text: z.string().trim().min(1, "Write something first.").max(1000) }), form);
    const saved = await updateRow<Job>("jobs", reference, (j) => ({ ...j, notes: [{ at: new Date().toISOString(), who: staff.name, text }, ...j.notes] }));
    if (saved) refreshJob(saved);
    return { ok: "Added." };
  });
}

/** Records a payment taken elsewhere, such as on a card reader. It doesn't move any money. */
export async function markPaidAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff, job } = await jobFor(reference);
    const p = read(z.object({ method: z.enum(["Card", "Cash", "Bank transfer", "Invoice"]), price: pence("The amount") }), form);
    if (job.paid) throw new Stop("A payment is already recorded.");
    // So they can't pay online as well.
    await closeCheckout(job);
    const due = amountDue(job);
    const saved = await editJob(reference, staff.name, `Recorded ${formatGBP(p.price)} paid by ${p.method.toLowerCase()}${!due || p.price === due ? "" : ` (${formatGBP(due)} was due)`}`, (j) => {
      if (j.paid) throw new JobError("A payment is already recorded.");
      return { ...j, paid: { method: p.method, pence: p.price, at: new Date().toISOString() } };
    });
    if (saved) refreshJob(saved);
    return { ok: "Recorded." };
  });
}

export async function phoneBookingAction(_: Result, form: FormData): Promise<Result> {
  let reference = "";
  const result = await run(async () => {
    const staff = await requireStaff("jobs_all");
    if (form.get("agreed") !== "on") throw new Stop("Read the customer the terms and tick the box to say they agreed.");
    const noReminders = form.get("noReminders") === "on";
    const parsed = bookingRequestSchema.safeParse({
      ...Object.fromEntries(form),
      bikes: [{ bicycleType: form.get("bicycleType"), makeAndModel: form.get("makeAndModel"), serviceSlug: form.get("serviceSlug"), extraIds: form.getAll("extra").map(String) }],
      acceptedTerms: true,
      requestedEarlyStart: true,
      acceptedAdditionalWorkPolicy: true,
      source: undefined,
      noReminders,
      nearbyPrice: undefined,
    });
    if (!parsed.success) throw new Stop(parsed.error.issues[0].message);
    const bike = parsed.data.bikes[0];
    const service = getServiceBySlug(bike.serviceSlug)!;
    if (!service.eligibleBicycleTypes.includes(bike.bicycleType)) throw new Stop(`${service.name} isn't available for that type of bike.`);
    const joined = (await findNearbyDays(parsed.data.postcode, parsed.data.customerEmail)).some((d) => d.date === parsed.data.preferredDate);
    const record = await createBookingRecord(parsed.data, "phone", { joined });
    if (!record.estimatedSubtotalPence) throw new Stop("Pick at least one job from the extras.");
    await saveIntake("booking", record.reference, record);
    if (noReminders) await setReminders(parsed.data.customerEmail, false).catch(() => {});
    if (!(await addJob(record, "phone"))) throw new Stop(`Saved as ${record.reference}, but it isn't on the board yet. Open Visits to try again.`);
    await notifyBooking(record, `${SITE_URL}${visitPath({ reference: record.reference, visitKey: record.visitKey! })}`);
    await logActivity(staff.name, `Added phone booking ${record.reference}`);
    reference = record.reference;
    revalidatePath("/admin", "layout");
    return {};
  });
  if (result.error) return result;
  redirect(`/admin/jobs/${reference}`);
}

/** Takes off a late fee that was added by mistake, or once the slot's been filled. */
export async function dropFeeAction(reference: string): Promise<Result> {
  return run(async () => {
    const { staff, job } = await jobFor(reference);
    if (!can(staff, "jobs_all")) throw new Stop("Only a manager can do that.");
    await closeCheckout(job);
    const saved = await editJob(reference, staff.name, "Took the late fee off", (j) => {
      if (j.paid) throw new JobError("They've already paid it. Refund it in Stripe if it was taken online.");
      return { ...j, lateFeePence: undefined };
    });
    if (saved) refreshJob(saved);
    return { ok: "Taken off. Let the customer know." };
  });
}

/* Gift cards */

export async function issueGiftAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("jobs_all");
    const g = read(
      z.object({
        price: pence("The amount").pipe(z.number().min(GIFT_MIN, `The least is ${formatGBP(GIFT_MIN)}.`).max(GIFT_MAX, `The most is ${formatGBP(GIFT_MAX)}.`)),
        method: z.enum(["Card", "Cash", "Bank transfer", "Free"]),
        to: text(60),
        from: text(60),
        message: text(300),
        name: z.string().trim().min(2, "Who bought it?").max(120),
        email: z.string().trim().email("Check the email address."),
      }),
      form,
    );
    const { id, gift } = await issueGift({ pence: g.price, to: g.to, from: g.from, message: g.message, buyer: { name: g.name, email: g.email.toLowerCase() } }, staff.name, g.method);
    const [emailed] = await notifyGift(gift, giftPath(id));
    await logActivity(staff.name, `Made a ${formatGBP(g.price)} gift card (${g.method.toLowerCase()})`);
    revalidateDesks();
    return emailed ? { ok: "Made, and emailed to them." } : { ok: "Made. The email didn't go, so send them this link yourself.", link: `${SITE_URL}${giftPath(id)}` };
  });
}

/** Stops a lost or refunded card being used, or turns it back on. */
export async function stopGiftAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("jobs_all");
    const on = form.get("to") === "on";
    const saved = await updateRow<Gift>("gifts", id, (g) => {
      if (g.status !== (on ? "stopped" : "active")) throw new Stop("That card has changed since you opened this page. Refresh it.");
      return { ...g, status: on ? "active" : "stopped" };
    });
    if (!saved) throw new Stop("That card no longer exists.");
    await logActivity(staff.name, `${on ? "Turned on" : "Stopped"} a gift card ending ${saved.code?.slice(-4)}`);
    revalidateDesks();
    return { ok: on ? "It works again." : "Stopped. If they're owed a refund, make it in Stripe." };
  });
}

/* The van, stock and time off */

const stockSchema = z.object({
  name: z.string().trim().min(2, "Name the part.").max(80),
  code: z.string().trim().max(40),
  price: pence("The price"),
  quantity: z.coerce.number().int("Use a whole number.").min(0).max(9999),
  lowAt: z.coerce.number().int("Use a whole number.").min(0).max(999),
  shelf: z.enum(["", ...SHELF_IDS]).transform((v) => v || undefined),
  about: z.string().trim().max(200),
});

export async function addStockAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("jobs_all");
    const { price, ...s } = read(stockSchema, form);
    if ((await listStock()).some((r) => r.data.name.toLowerCase() === s.name.toLowerCase())) throw new Stop("That's already on the list.");
    await insertRow<StockItem>("stock", crypto.randomUUID(), { ...s, pence: price });
    await logActivity(staff.name, `Added ${s.name} to the stock list`);
    revalidateDesks();
    return { ok: "Added." };
  });
}

export async function updateStockAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("jobs_all");
    if (form.get("do") === "delete") {
      const gone = (await getRow<StockItem>("stock", id))?.data.name;
      await deleteRow("stock", id);
      await logActivity(staff.name, `Took ${gone ?? "a part"} off the stock list`);
    } else {
      const { price, ...s } = read(stockSchema, form);
      await updateRow<StockItem>("stock", id, () => ({ ...s, pence: price }));
      await logActivity(staff.name, `Changed ${s.name} on the stock list`);
    }
    revalidateDesks();
    return { ok: "Saved." };
  });
}

/** One used or one put back. Anyone working from the van can do this. */
export async function countStockAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    await requireStaff("jobs_own", "jobs_all");
    const by = form.get("by") === "1" ? 1 : -1;
    const saved = await updateRow<StockItem>("stock", id, (s) => ({ ...s, quantity: Math.max(0, s.quantity + by) }));
    if (!saved) throw new Stop("That part is no longer on the list.");
    revalidateDesks();
    return {};
  });
}

export async function vanCheckAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("jobs_own", "jobs_all");
    const v = read(z.object({ van: z.string().trim().min(2, "Enter the van's registration.").max(12), mileage: z.coerce.number({ invalid_type_error: "Enter the mileage." }).int().min(1, "Enter the mileage.").max(999_999), note: z.string().trim().max(500) }), form);
    if (VAN_ITEMS.some((_item, i) => !form.get(`item-${i}`))) throw new Stop("Mark every line as fine or a problem.");
    const problems = VAN_ITEMS.filter((_item, i) => form.get(`item-${i}`) === "problem");
    if (problems.length && v.note.length < 3) throw new Stop("Say what the problem is.");
    const date = today();
    const record: VanCheck = { ...v, van: v.van.toUpperCase(), date, staffId: staff.id, who: staff.name, problems, at: new Date().toISOString() };
    await putRow<VanCheck>("vanchecks", vanCheckId(date, staff.id), record);
    revalidateDesks();
    return { ok: problems.length ? "Saved. The office can see the problem. Don't drive it if it isn't safe." : "Saved. The van's good to go." };
  });
}

export async function sortVanAction(id: string): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("jobs_all");
    await updateRow<VanCheck>("vanchecks", id, (v) => ({ ...v, sorted: { who: staff.name, at: new Date().toISOString() } }));
    await logActivity(staff.name, "Marked a van problem as sorted");
    revalidateDesks();
    return { ok: "Saved." };
  });
}

export async function askTimeOffAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff();
    const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the first and last day.");
    const t = read(z.object({ from: day, to: day, note: z.string().trim().max(200) }), form);
    if (t.from < today()) throw new Stop("Pick a day that hasn't passed.");
    if (t.to < t.from) throw new Stop("The last day is before the first.");
    if (t.to > addDays(t.from, 60)) throw new Stop("Ask for up to 60 days at a time.");
    await updateRow<StaffRecord>("staff", staff.id, (s) => ({ ...s, timeOff: [...(s.timeOff ?? []), { id: crypto.randomUUID(), ...t, status: "asked" }] }));
    revalidateDesks();
    return { ok: "Sent to the office." };
  });
}

export async function cancelTimeOffAction(id: string): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff();
    await updateRow<StaffRecord>("staff", staff.id, (s) => ({ ...s, timeOff: (s.timeOff ?? []).filter((t) => t.id !== id) }));
    revalidateDesks();
    return { ok: "Taken off." };
  });
}

export async function answerTimeOffAction(staffId: string, id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("jobs_all");
    const status = form.get("answer") === "yes" ? "approved" : "declined";
    const saved = await updateRow<StaffRecord>("staff", staffId, (s) => ({ ...s, timeOff: (s.timeOff ?? []).map((t) => (t.id === id ? { ...t, status } : t)) }));
    await logActivity(staff.name, `${status === "approved" ? "Approved" : "Declined"} time off for ${saved?.name ?? "someone"}`);
    revalidateDesks();
    return { ok: "Saved." };
  });
}

export async function staffPasswordAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff();
    const p = read(z.object({ current: z.string().max(200), next: z.string().min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters.`).max(200) }), form);
    const result = await changeStaffPassword(staff.id, p.current, p.next);
    if (result.error) return result;
    await logActivity(staff.name, "Changed their password");
    return { ok: "Changed. Anywhere else you were signed in has been signed out." };
  });
}

/* Clients */

/** For customers who'd like an account, or can't get their email link. The link proves who they are, so it only goes to them. */
export async function inviteClientAction(email: string): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("customers");
    if (!z.string().email().safeParse(email).success) throw new Stop("That customer has no email address.");
    const link = (await makeClientLink(email, { force: true }))!;
    const url = `${SITE_URL}${link.path}`;
    const sent = await notifyClientLink(email, url, link.isNew);
    await logActivity(staff.name, `Sent ${email} an account link`);
    revalidateDesks();
    return sent ? { ok: `We've emailed ${email} a link.` } : { ok: "Email isn't set up, so send this link to the customer yourself. It works once and lasts a day.", link: url };
  });
}

export async function replyToClientAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("enquiries");
    const { text: words } = read(z.object({ text: z.string().trim().min(1, "Write something first.").max(2000) }), form);
    const saved = await addMessage(id, "team", staff.name, words);
    if (!saved) throw new Stop("That account has been closed.");
    const sent = await notifyTeamReply(saved.email, id, saved.messages.at(-1)!.at);
    revalidateDesks();
    return { ok: sent ? "Sent, and we've emailed them to say so." : "Sent. They'll see it when they sign in." };
  });
}

export async function readClientAction(id: string): Promise<void> {
  await requireStaff("enquiries");
  await updateRow<ClientRecord>("clients", id, (c) => ({ ...c, teamReadAt: new Date().toISOString() }));
  revalidateDesks();
}

/* Enquiries */

export async function enquiryStatusAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("enquiries");
    const { status } = read(z.object({ status: z.enum(["new", "contacted", "closed"]) }), form);
    await setIntakeStatus(reference, status);
    await logActivity(staff.name, `Marked ${reference} ${status === "contacted" ? "replied" : status}`);
    revalidatePath("/admin", "layout");
    return { ok: "Saved." };
  });
}

/* Website and settings */

async function saveSettings(change: (s: SiteSettings) => SiteSettings, what: string): Promise<Result> {
  const staff = await requireStaff("site");
  const current = await getSettings();
  await putRow<SiteSettings>("settings", "site", change({ ...DEFAULT_SETTINGS, ...current }));
  await logActivity(staff.name, what);
  revalidatePath("/", "layout");
  return { ok: "Saved. The website is updated." };
}

const text = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters.`);

export async function bannerAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const b = read(z.object({ text: text(140), href: z.string().trim().regex(/^(\/[^/\\]\S*|\/)?$/, "Link to a page on this site, starting with /.") }), form);
    const on = form.get("on") === "on";
    if (on && !b.text) throw new Stop("Write the message first.");
    return saveSettings((s) => ({ ...s, banner: { on, ...b } }), on ? "Put a message at the top of the site" : "Turned the top message off");
  });
}

export async function businessAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const business = read(
      z.object({ legalName: text(120), companyNumber: z.string().trim().regex(/^([A-Z]{2}\d{6}|\d{8})?$/i, "A company number has 8 characters."), address: text(200), phone: z.string().trim().regex(/^(\+?[\d\s()]{9,20})?$/, "Check the phone number."), email: z.union([z.literal(""), z.string().trim().email("Check the email address.")]) }),
      form,
    );
    return saveSettings((s) => ({ ...s, business }), "Changed the business details");
  });
}

export async function bookingRulesAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const b = read(
      z.object({
        pausedMessage: text(240).pipe(z.string().min(10, "Write what customers should see when booking is paused.")),
        noticeDays: z.coerce.number().int().min(1, "Give yourself at least one day's notice.").max(60),
        maxVisitsPerDay: z.coerce.number().int().min(0).max(50),
        closedDates: z.string().max(4000),
        opens: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Set when you start."),
        closes: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Set when you finish."),
        gap: z.coerce.number().int().min(0).max(180),
        vans: z.coerce.number().int().min(1, "You need at least one van.").max(50),
      }),
      form,
    );
    if (b.closes <= b.opens) throw new Stop("The day has to finish after it starts.");
    const closedDates = [...new Set(b.closedDates.split(/[\s,]+/).filter(Boolean))].sort();
    const bad = closedDates.find((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d)));
    if (bad) throw new Stop(`"${bad}" isn't a date. Write them like 2027-04-02.`);
    return saveSettings((s) => ({ ...s, bookings: { ...b, closedDates, paused: form.get("paused") === "on", sundays: form.get("sundays") === "on", times: form.get("times") === "on", autoConfirm: form.get("autoConfirm") === "on" } }), "Changed the booking rules");
  });
}

export async function growthSettingsAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { maxNeighbours } = read(z.object({ maxNeighbours: z.coerce.number().int().min(1).max(20) }), form);
    return saveSettings((s) => ({ ...s, growth: { maxNeighbours, streetDays: form.get("streetDays") === "on", autoOffers: form.get("autoOffers") === "on" } }), "Changed Street Days and service offers");
  });
}

export async function chatSettingsAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const c = read(z.object({ name: z.string().trim().regex(/^[\p{L}][\p{L} '-]{1,19}$/u, "Use a first name, up to 20 letters."), greeting: text(300).pipe(z.string().min(5, "Write a greeting.")), facts: text(3000), dailyLimit: z.coerce.number().int().min(0).max(5000) }), form);
    return saveSettings((s) => ({ ...s, chat: { ...c, on: form.get("on") === "on", upsell: form.get("upsell") === "on" } }), "Changed the chat settings");
  });
}

export async function addEventAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("site");
    const e = read(
      z.object({ title: z.string().trim().min(3, "Give it a name.").max(100), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a day."), time: text(40), place: z.string().trim().min(3, "Say where it is.").max(140), about: z.string().trim().min(10, "Say what happens.").max(800), places: z.coerce.number().int().min(0).max(1000), price: z.union([z.literal("").transform(() => 0), pence("The price")]) }),
      form,
    );
    await insertRow<EventRecord>("events", crypto.randomUUID(), { ...e, published: true });
    await logActivity(staff.name, `Added the event ${e.title}`);
    revalidatePath("/", "layout");
    return { ok: "Added. It's on the Events page now." };
  });
}

export async function eventAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("site");
    const what = String(form.get("do"));
    if (what === "delete") await deleteRow("events", id);
    else await updateRow<EventRecord>("events", id, (e) => ({ ...e, published: what === "show" }));
    await logActivity(staff.name, `${what === "delete" ? "Deleted" : what === "show" ? "Showed" : "Hid"} an event`);
    revalidatePath("/", "layout");
    return { ok: "Saved." };
  });
}

export async function reviewStatusAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("site");
    const what = String(form.get("do"));
    if (what === "delete") await deleteRow("reviews", id);
    else await updateRow<ReviewRecord>("reviews", id, (r) => ({ ...r, published: what === "show" }));
    await logActivity(staff.name, `${what === "delete" ? "Deleted" : what === "show" ? "Published" : "Hid"} a review`);
    revalidatePath("/", "layout");
    return { ok: "Saved." };
  });
}

/* Team */

const readPermissions = (form: FormData) => form.getAll("permission").map(String).filter((p): p is Permission => ALL_PERMISSIONS.includes(p as Permission));

/** Nobody can hand out more than they have, and only an owner can touch an owner. */
function guardGrant(by: Staff, role: StaffRole, permissions: Permission[]) {
  if (by.role === "owner") return;
  if (role === "owner") throw new Stop("Only an owner can do that.");
  if (permissions.some((p) => !can(by, p))) throw new Stop("You can't give someone access you don't have.");
}

async function invite(id: string, email: string): Promise<Result> {
  const link = `${SITE_URL}/admin/join#${await makeInvite(id)}`;
  const sent = await notifyInvite(email, link);
  return sent ? { ok: `We've emailed ${email} a link to choose a password.` } : { ok: "Email isn't set up, so send them this link yourself. It works once and lasts three days.", link };
}

export async function addStaffAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("team");
    const p = read(z.object({ name: z.string().trim().min(2, "Enter their name.").max(80), email: z.string().trim().toLowerCase().email("Enter a valid email."), role: z.enum(["owner", "manager", "technician"]) }), form);
    const permissions = ROLES[p.role].permissions;
    guardGrant(staff, p.role, permissions);
    if ((await listRows<StaffRecord>("staff")).some((r) => r.data.email === p.email)) throw new Stop("Someone already has that email.");
    const id = crypto.randomUUID();
    await insertRow<StaffRecord>("staff", id, { ...p, permissions, active: true, sessionVersion: 1 });
    await logActivity(staff.name, `Added ${p.name} as ${ROLES[p.role].label.toLowerCase()}`);
    revalidatePath("/admin/team");
    return invite(id, p.email);
  });
}

export async function updateStaffAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("team");
    const team = await listRows<StaffRecord>("staff");
    const target = team.find((r) => r.id === id);
    if (!target) throw new Stop("They're no longer on the team.");
    if (id === staff.id) throw new Stop("You can't change your own access. Ask another owner.");
    guardGrant(staff, target.data.role, permissionsOf(target.data));
    const what = String(form.get("do"));

    if (what === "invite") {
      if (!target.data.active) throw new Stop("Turn their access back on first.");
      await logActivity(staff.name, `Sent ${target.data.name} a new password link`);
      return invite(id, target.data.email);
    }

    const { role } = read(z.object({ role: z.enum(["owner", "manager", "technician"]) }), form);
    const active = what === "off" ? false : what === "on" ? true : target.data.active;
    const roleChanged = role !== target.data.role;
    const permissions = roleChanged ? ROLES[role].permissions : readPermissions(form);
    guardGrant(staff, role, permissions);
    const otherOwners = team.some((r) => r.id !== id && r.data.role === "owner" && r.data.active && r.data.passwordHash);
    if (target.data.role === "owner" && (role !== "owner" || !active) && !otherOwners) throw new Stop("This is the only owner, so they have to stay one.");
    await updateRow<StaffRecord>("staff", id, (s) => ({ ...s, role, permissions, active, sessionVersion: s.sessionVersion + 1, ...(active ? {} : { inviteHash: undefined, inviteExpires: undefined }) }));
    await logActivity(staff.name, active ? `Changed what ${target.data.name} can do` : `Turned off ${target.data.name}'s access`);
    revalidatePath("/admin/team");
    return { ok: active ? "Saved. They'll need to sign in again." : "Their access is off, and they've been signed out." };
  });
}

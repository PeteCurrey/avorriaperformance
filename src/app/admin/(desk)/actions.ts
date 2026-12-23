"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { answerPart, addJob, editJob, getJob, jobTotal, JobError, moveJob, STATUS_LABEL, visitPath, writePassports, type Job, type JobStatus } from "@/lib/control/jobs";
import { ALL_PERMISSIONS, ROLES, type Permission, type StaffRole } from "@/lib/control/permissions";
import { DEFAULT_SETTINGS, getSettings, type SiteSettings } from "@/lib/control/settings";
import { can, logActivity, makeInvite, permissionsOf, requireStaff, type Staff, type StaffRecord } from "@/lib/control/staff";
import { ControlUnavailableError, deleteRow, insertRow, listRows, putRow, updateRow } from "@/lib/control/store";
import type { EventRecord, ReviewRecord } from "@/lib/control/content";
import { IntakeUnavailableError, saveIntake, setIntakeStatus } from "@/lib/intake";
import { niceDate } from "@/lib/dates";
import { notifyBooking, notifyInvite, notifyVisit } from "@/lib/notify";
import { SITE_URL } from "@/lib/site";
import { createBookingRecord } from "@/lib/store";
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

function refreshJob(job: Job) {
  revalidatePath("/admin", "layout");
  revalidatePath(visitPath(job));
}

const told = (sent: boolean) => (sent ? "Saved, and the customer has been emailed." : "Saved. The customer wasn't emailed, so please tell them yourself.");

const scheduleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a day."),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Set an arrival time."),
  assignedTo: z.string().max(80).optional(),
});

export async function confirmVisitAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    if (!can(staff, "jobs_all")) throw new Stop("Only a manager can set the day.");
    const s = read(scheduleSchema, form);
    const window = s.time < "11:30" ? "morning" : s.time < "14:30" ? "midday" : "afternoon";
    const saved = await editJob(reference, staff.name, `Confirmed for ${niceDate(s.date)} at ${s.time}`, (j) => ({ ...moveJob(j, "confirmed"), date: s.date, time: s.time, window, assignedTo: s.assignedTo || undefined }));
    if (!saved) throw new Stop("That visit no longer exists.");
    const sent = await notifyVisit(saved, "confirmed", visitPath(saved));
    refreshJob(saved);
    return { ok: told(sent) };
  });
}

export async function assignAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    if (!can(staff, "jobs_all")) throw new Stop("Only a manager can do that.");
    const id = String(form.get("assignedTo") ?? "");
    const person = (await listRows<StaffRecord>("staff")).find((r) => r.id === id && r.data.active);
    if (id && !person) throw new Stop("Pick someone on the team.");
    const saved = await editJob(reference, staff.name, person ? `Gave it to ${person.data.name}` : "Took the technician off", (j) => ({ ...j, assignedTo: id || undefined }));
    if (saved) refreshJob(saved);
    return { ok: "Saved." };
  });
}

export async function moveVisitAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    const to = read(z.object({ to: z.enum(["new", "in_progress", "done", "cancelled"]) }), form).to as JobStatus;
    if ((to === "cancelled" || to === "new") && !can(staff, "jobs_all")) throw new Stop("Only a manager can do that.");
    let saved = await editJob(reference, staff.name, `Marked ${STATUS_LABEL[to].toLowerCase()}`, (j) => moveJob(j, to));
    if (!saved) throw new Stop("That visit no longer exists.");
    if (to === "done") {
      const withPassports = await writePassports(saved);
      saved = (await updateRow<Job>("jobs", reference, (j) => ({ ...j, bikes: j.bikes.map((b, i) => ({ ...b, passportId: withPassports.bikes[i]?.passportId })) }))) ?? saved;
    }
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
      if (j.parts.find((p) => p.id === id)?.status !== "asked") throw new JobError("The customer has already answered that one.");
      return { ...j, parts: j.parts.filter((p) => p.id !== id) };
    });
    if (saved) refreshJob(saved);
    return { ok: "Saved." };
  });
}

const workSchema = z.object({
  bike: z.coerce.number().int().min(0).max(5),
  chain: z.string().trim().max(40),
  frontPads: z.string().trim().max(40),
  rearPads: z.string().trim().max(40),
  tyres: z.string().trim().max(40),
  workDone: z.string().trim().max(1500),
  dueNext: z.string().trim().max(300),
});

export async function saveWorkAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const { staff } = await jobFor(reference);
    const { bike, workDone, dueNext, ...readings } = read(workSchema, form);
    const saved = await editJob(reference, staff.name, `Updated the work on bike ${bike + 1}`, (j) => {
      const known = getServiceBySlug(j.bikes[bike]?.serviceSlug ?? "")?.includedChecks ?? [];
      const checksDone = form.getAll("check").map(String).filter((c) => known.includes(c));
      return { ...j, bikes: j.bikes.map((b, i) => (i === bike ? { ...b, checksDone, readings, workDone, dueNext } : b)) };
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
    const saved = await editJob(reference, staff.name, `Recorded ${formatGBP(p.price)} paid by ${p.method.toLowerCase()}${p.price === jobTotal(job) ? "" : ` (total was ${formatGBP(jobTotal(job))})`}`, (j) => ({ ...j, paid: { method: p.method, pence: p.price, at: new Date().toISOString() } }));
    if (saved) refreshJob(saved);
    return { ok: "Recorded." };
  });
}

export async function phoneBookingAction(_: Result, form: FormData): Promise<Result> {
  let reference = "";
  const result = await run(async () => {
    const staff = await requireStaff("jobs_all");
    if (form.get("agreed") !== "on") throw new Stop("Read the customer the terms and tick the box to say they agreed.");
    const parsed = bookingRequestSchema.safeParse({
      ...Object.fromEntries(form),
      bikes: [{ bicycleType: form.get("bicycleType"), makeAndModel: form.get("makeAndModel"), serviceSlug: form.get("serviceSlug"), extraIds: form.getAll("extra").map(String) }],
      acceptedTerms: true,
      requestedEarlyStart: true,
      acceptedAdditionalWorkPolicy: true,
      source: undefined,
    });
    if (!parsed.success) throw new Stop(parsed.error.issues[0].message);
    const bike = parsed.data.bikes[0];
    const service = getServiceBySlug(bike.serviceSlug)!;
    if (!service.eligibleBicycleTypes.includes(bike.bicycleType)) throw new Stop(`${service.name} isn't available for that type of bike.`);
    const record = await createBookingRecord(parsed.data, "phone");
    if (!record.estimatedSubtotalPence) throw new Stop("Pick at least one job from the extras.");
    await saveIntake("booking", record.reference, record);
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
      }),
      form,
    );
    const closedDates = [...new Set(b.closedDates.split(/[\s,]+/).filter(Boolean))].sort();
    const bad = closedDates.find((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d)));
    if (bad) throw new Stop(`"${bad}" isn't a date. Write them like 2027-04-02.`);
    return saveSettings((s) => ({ ...s, bookings: { ...b, closedDates, paused: form.get("paused") === "on", sundays: form.get("sundays") === "on" } }), "Changed the booking rules");
  });
}

export async function chatSettingsAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const c = read(z.object({ greeting: text(300).pipe(z.string().min(5, "Write a greeting.")), facts: text(3000), dailyLimit: z.coerce.number().int().min(0).max(5000) }), form);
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

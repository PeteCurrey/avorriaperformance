"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { BIKE_LABEL } from "@/lib/chat/types";
import { addMessage, changeClientPassword, checkClientPassword, endClientSession, MIN_CLIENT_PASSWORD, requireClient, type Client, type ClientRecord } from "@/lib/control/clients";
import { placeBooking } from "@/lib/control/bookings";
import { bookFaults, closeFault, forgetFleet, makeTags, replaceTag, retireBike, withBike } from "@/lib/control/fleet";
import { editJob, getJob, JobError, jobsForEmail, visitPath } from "@/lib/control/jobs";
import { setReminders } from "@/lib/control/reminders";
import { getAvailability } from "@/lib/control/settings";
import { findNearbyDays } from "@/lib/control/street";
import { FLEET_SERVICES, MAX_VISIT_MINUTES } from "@/lib/fleet-limits";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { dayProblem, niceDate } from "@/lib/dates";
import { IntakeUnavailableError } from "@/lib/intake";
import { SITE_URL } from "@/lib/site";
import { createBookingRecord } from "@/lib/store";
import { ControlUnavailableError, deleteRow, updateRow } from "@/lib/control/store";
import { notifyBooking, notifyClientMessage, notifyVisitReply } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";
import { ukPostcodeRegex } from "@/lib/validation";
import { calculateBookingQuote, normalisePostcode } from "@/lib/booking-calculator";
import type { BicycleType } from "@/types/domain";

export interface Result {
  ok?: string;
  error?: string;
}

class Stop extends Error {}

/** Every change is made to the signed-in client's own record, never to an id from the form. */
async function forClient(work: (client: Client) => Promise<string>): Promise<Result> {
  const client = await requireClient();
  if (!checkRateLimit(`client:${client.id}`, 40, 60_000).allowed) return { error: "That's a lot at once. Wait a minute, then try again." };
  try {
    const ok = await work(client);
    revalidatePath("/account", "layout");
    return { ok };
  } catch (error) {
    if (error instanceof Stop || error instanceof JobError) return { error: error.message };
    if (error instanceof ControlUnavailableError || error instanceof IntakeUnavailableError) return { error: "That didn't save. Try again in a moment." };
    throw error;
  }
}

function read<S extends z.ZodTypeAny>(schema: S, form: FormData): z.output<S> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) throw new Stop(parsed.error.issues[0].message);
  return parsed.data;
}

const change = (client: Client, edit: (c: ClientRecord) => ClientRecord) => updateRow<ClientRecord>("clients", client.id, edit);

export async function clientSignOutAction() {
  await endClientSession();
  redirect("/login");
}

const TYPES = Object.keys(BIKE_LABEL) as [BicycleType, ...BicycleType[]];
const MAX_BIKES = 200;

export async function addBikesAction(_: Result, form: FormData): Promise<Result> {
  return forClient(async (client) => {
    const { names, type, label } = read(z.object({ names: z.string().max(8000), type: z.enum(TYPES), label: z.string().trim().max(60).optional() }), form);
    // One bike per line, with an optional tag after a comma, so a business can paste its list.
    const lines = names.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) throw new Stop("Enter the make and model.");
    const bikes = lines.map((line) => {
      const [name, ...tag] = line.split(",");
      return { id: crypto.randomUUID(), name: name.trim().slice(0, 120), type, label: (tag.join(",").trim() || label || "").slice(0, 60) };
    });
    if (bikes.some((b) => b.name.length < 2)) throw new Stop("Each bike needs a make and model.");
    if (client.bikes.length + bikes.length > MAX_BIKES) throw new Stop(`You can save up to ${MAX_BIKES} bikes.`);
    await change(client, (c) => ({ ...c, bikes: [...c.bikes, ...bikes] }));
    return bikes.length === 1 ? "Bike added." : `${bikes.length} bikes added.`;
  });
}

export async function editBikeAction(id: string, _: Result, form: FormData): Promise<Result> {
  return forClient(async (client) => {
    if (form.get("do") === "remove") {
      await retireBike(client, id);
      await change(client, (c) => ({ ...c, bikes: c.bikes.filter((b) => b.id !== id) }));
      return "Removed.";
    }
    const b = read(z.object({ name: z.string().trim().min(2, "Enter the make and model.").max(120), type: z.enum(TYPES), label: z.string().trim().max(60) }), form);
    await change(client, (c) => ({ ...c, bikes: c.bikes.map((x) => (x.id === id ? { ...x, ...b } : x)) }));
    return "Saved.";
  });
}

export async function makeTagsAction(): Promise<Result> {
  return forClient(async (client) => {
    const made = await makeTags(client);
    return made === 1 ? "Tag made. Print it below." : `${made} tags made. Print them below.`;
  });
}

export async function replaceTagAction(bikeId: string): Promise<Result> {
  return forClient(async (client) => {
    await replaceTag(client, bikeId);
    return "Done. Print the new one.";
  });
}

export async function closeFaultAction(id: string, _: Result, form: FormData): Promise<Result> {
  return forClient(async (client) => {
    const { how } = read(z.object({ how: z.string().trim().min(3, "Say what was done.").max(200) }), form);
    if (!(await closeFault(client.id, id, client.name, how))) throw new Stop("That report has gone.");
    return "Closed.";
  });
}

/** Puts one more bike on a visit they've already booked, for an Essential Check. */
export async function addToVisitAction(bikeId: string, reference: string): Promise<Result> {
  return forClient(async (client) => {
    const bike = client.bikes.find((b) => b.id === bikeId);
    if (!bike || (await getJob(reference))?.customer.email !== client.email) throw new Stop("We can't find that bike or visit.");
    const what = `Added ${bike.label || bike.name} to the visit`;
    const saved = await editJob(reference, "Customer", what, (j) => withBike(j, bike, "essential-check"));
    if (!saved) throw new Stop("That visit no longer exists.");
    await bookFaults(client.id, [bikeId], reference);
    await notifyVisitReply(saved, what);
    revalidatePath("/admin", "layout");
    return `Added to your visit on ${niceDate(saved.date)}.`;
  });
}

const fleetBookingSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a day."),
  window: z.enum(["morning", "midday", "afternoon"]),
  address: z.string().trim().min(4, "Enter the address.").max(200),
  postcode: z.string().trim().regex(ukPostcodeRegex, "Enter a full postcode, like S10 3AB."),
  place: z.enum(["home", "workplace", "other"]),
  phone: z.string().trim().min(7, "Check the phone number.").max(30),
  po: z.string().trim().max(40),
  notes: z.string().trim().max(800),
  shown: z.coerce.number().int(),
});

/** One visit for as many of their saved bikes as fit in a day. */
export async function bookFleetAction(_: Result, form: FormData): Promise<Result> {
  let path = "";
  const result = await forClient(async (client) => {
    if (form.get("agree") !== "on") throw new Stop("Tick the box to agree to the booking terms.");
    const b = read(fleetBookingSchema, form);
    const bikes = client.bikes.flatMap((bike) => {
      const serviceSlug = form.get(`bike-${bike.id}`);
      if (typeof serviceSlug !== "string") return [];
      if (!FLEET_SERVICES.includes(serviceSlug) || !getServiceBySlug(serviceSlug)?.eligibleBicycleTypes.includes(bike.type)) throw new Stop(`Pick a service that suits ${bike.label || bike.name}.`);
      return [{ bicycleType: bike.type, makeAndModel: bike.name, serviceSlug, extraIds: [], savedBikeId: bike.id, label: bike.label }];
    });
    if (!bikes.length) throw new Stop("Pick at least one bike.");
    const availability = await getAvailability();
    if (availability.paused) throw new Stop(availability.pausedMessage);
    const problem = dayProblem(b.date, availability);
    if (problem) throw new Stop(problem);
    if (!checkRateLimit(`fleet-booking:${client.id}`, 5, 10 * 60_000).allowed) throw new Stop("That's a lot of bookings at once. Wait ten minutes, or send us a message.");
    const joined = (await findNearbyDays(b.postcode, client.email)).some((d) => d.date === b.date);
    const quote = calculateBookingQuote(b.postcode, bikes, { waiveVisitCharges: joined });
    if (!quote.meetsMinimumBooking) throw new Stop(`The smallest booking we take in ${quote.areaName} is ${formatGBP(quote.minimumShortfallPence)} more than this. Add a bike or pick a bigger service.`);
    const noReminders = form.get("noReminders") === "on";
    const record = await createBookingRecord(
      {
        postcode: b.postcode, serviceLocation: b.place, addressLine: b.address, bikes, additionalNotes: b.notes || undefined, preferredDate: b.date, preferredWindow: b.window,
        customerName: client.name, customerEmail: client.email, customerPhone: b.phone, acceptedTerms: true, requestedEarlyStart: true, acceptedAdditionalWorkPolicy: true, noReminders,
      },
      "fleet",
      { joined, po: b.po || undefined },
    );
    if (record.estimatedDurationMinutes > MAX_VISIT_MINUTES) throw new Stop("That's more than we can do in one day. Take some off and book them as a second visit.");
    if (record.estimatedTotalPence > b.shown) throw new Stop("The price has changed since you opened this page, so nothing was booked. Refresh to see the new total.");
    const job = await placeBooking(record);
    await bookFaults(client.id, bikes.map((x) => x.savedBikeId), record.reference);
    if (noReminders) await setReminders(client.email, false).catch(() => {});
    path = visitPath(job);
    await notifyBooking(record, `${SITE_URL}${path}`);
    revalidatePath("/admin", "layout");
    return "Sent.";
  });
  if (path) redirect(path);
  return result;
}

export async function sendMessageAction(_: Result, form: FormData): Promise<Result> {
  return forClient(async (client) => {
    const { text } = read(z.object({ text: z.string().trim().min(2, "Write your message first.").max(2000) }), form);
    if (!checkRateLimit(`client-message:${client.id}`, 10, 10 * 60_000).allowed) throw new Stop("That's a lot of messages. Give us a few minutes to catch up.");
    const saved = await addMessage(client.id, "client", client.name, text);
    if (saved) await notifyClientMessage(client, text, saved.messages.at(-1)!.at);
    return "Sent. We'll reply here.";
  });
}

export async function readMessagesAction(): Promise<void> {
  const client = await requireClient();
  await change(client, (c) => ({ ...c, clientReadAt: new Date().toISOString() }));
  revalidatePath("/account", "layout");
}

const detailsSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  phone: z.union([z.literal(""), z.string().trim().min(7, "Check the phone number.").max(30)]),
  company: z.string().trim().max(120),
  address: z.string().trim().max(200),
  postcode: z.union([z.literal(""), z.string().trim().regex(ukPostcodeRegex, "Enter a full postcode, like S10 3AB.")]),
  place: z.enum(["home", "workplace", "other"]),
});

export async function saveDetailsAction(_: Result, form: FormData): Promise<Result> {
  return forClient(async (client) => {
    const d = read(detailsSchema, form);
    await change(client, (c) => ({ ...c, ...d, postcode: d.postcode && normalisePostcode(d.postcode) }));
    return "Saved. We'll fill these in when you book.";
  });
}

export async function remindersAction(_: Result, form: FormData): Promise<Result> {
  return forClient(async (client) => {
    const on = form.get("on") === "yes";
    await setReminders(client.email, on);
    if (on) for (const j of await jobsForEmail(client.email)) if (j.reminders !== true) await editJob(j.reference, "Customer", "Said yes to service reminders", (x) => ({ ...x, reminders: true }));
    return on ? "On." : "Off. We won't send any more.";
  });
}

export async function clientPasswordChangeAction(_: Result, form: FormData): Promise<Result> {
  return forClient(async (client) => {
    const p = read(z.object({ current: z.string().max(200), next: z.string().min(MIN_CLIENT_PASSWORD, `Use at least ${MIN_CLIENT_PASSWORD} characters.`).max(200) }), form);
    if (!checkRateLimit(`client-password:${client.id}`, 6, 15 * 60_000).allowed) throw new Stop("Too many tries. Wait 15 minutes.");
    const result = await changeClientPassword(client, p.current, p.next);
    if (result.error) throw new Stop(result.error);
    return "Changed. Anywhere else you were signed in has been signed out.";
  });
}

/** Removes the login, saved bikes and messages. Visit records stay, because we need them for tax and the guarantee. */
export async function closeAccountAction(_: Result, form: FormData): Promise<Result> {
  const result = await forClient(async (client) => {
    if (!checkRateLimit(`client-password:${client.id}`, 6, 15 * 60_000).allowed) throw new Stop("Too many tries. Wait 15 minutes.");
    if (!checkClientPassword(client, String(form.get("password") ?? ""))) throw new Stop("That password isn't right.");
    await forgetFleet(client.id);
    await deleteRow("clients", client.id);
    return "Closed.";
  });
  if (result.error) return result;
  await endClientSession();
  redirect("/");
}

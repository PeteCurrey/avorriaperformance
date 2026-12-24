"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { BIKE_LABEL } from "@/lib/chat/types";
import { addMessage, changeClientPassword, checkClientPassword, endClientSession, MIN_CLIENT_PASSWORD, requireClient, type Client, type ClientRecord } from "@/lib/control/clients";
import { ControlUnavailableError, deleteRow, updateRow } from "@/lib/control/store";
import { notifyClientMessage } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";
import { ukPostcodeRegex } from "@/lib/validation";
import { normalisePostcode } from "@/lib/booking-calculator";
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
    if (error instanceof Stop) return { error: error.message };
    if (error instanceof ControlUnavailableError) return { error: "That didn't save. Try again in a moment." };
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
      await change(client, (c) => ({ ...c, bikes: c.bikes.filter((b) => b.id !== id) }));
      return "Removed.";
    }
    const b = read(z.object({ name: z.string().trim().min(2, "Enter the make and model.").max(120), type: z.enum(TYPES), label: z.string().trim().max(60) }), form);
    await change(client, (c) => ({ ...c, bikes: c.bikes.map((x) => (x.id === id ? { ...x, ...b } : x)) }));
    return "Saved.";
  });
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
    await deleteRow("clients", client.id);
    return "Closed.";
  });
  if (result.error) return result;
  await endClientSession();
  redirect("/");
}

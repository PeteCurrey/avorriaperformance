import crypto from "crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as webhook } from "@/app/api/stripe/webhook/route";
import { invoiceCheckout, settleInvoice } from "@/lib/control/invoice-payments";
import { amountDue, getJob, type Job } from "@/lib/control/jobs";
import { DEFAULT_MONEY, incomeOf, type Invoice } from "@/lib/control/money";
import { getInvoice, payInvoice, voidInvoice } from "@/lib/control/office";
import { closeCheckout, visitCheckout } from "@/lib/control/payments";
import { checkReader, connectReader, disconnectReader, listReaders, startReader, stopReader } from "@/lib/control/reader";
import { addDays, today } from "@/lib/control/settings";
import { deleteRow, getRow, insertRow, putRow, type Collection } from "@/lib/control/store";

/** A small stand-in for Stripe that keeps the rules we rely on: paid things can't be cancelled, and repeats don't make copies. */
const fake = {
  sessions: new Map<string, Record<string, unknown>>(),
  intents: new Map<string, Record<string, unknown>>(),
  readers: new Map<string, { id: string; status: string; action: Record<string, unknown> | null }>(),
  keys: new Map<string, unknown>(),
  asked: [] as string[],
  bank: true,
  dead: "",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const no = (code: string) => reply({ error: { code } }, 400);
let made_ = 0;
async function stripe(url: string, init: RequestInit) {
  const path = new URL(url).pathname.replace("/v1/", "");
  const form = new URLSearchParams(String(init.body ?? ""));
  const key = (init.headers as Record<string, string>)["Idempotency-Key"];
  fake.asked.push(`${init.method} ${path}`);
  if (fake.dead && path.endsWith(fake.dead)) throw new Error("No signal");
  if (key && fake.keys.has(key)) return reply(fake.keys.get(key));
  const [a, b, c, d] = path.split("/");
  const keepIt = (o: Record<string, unknown>) => (key && fake.keys.set(key, o), reply(o));
  if (a === "checkout") {
    if (init.method === "POST" && !c) {
      if (form.get("allowed_payment_method_types[1]") === "pay_by_bank" && !fake.bank) return no("payment_method_unactivated");
      const id = `cs_${++made_}_${run}`;
      const s = { id, url: `https://checkout.stripe.com/${id}`, status: "open", payment_status: "unpaid", amount_total: Number(form.get("line_items[0][price_data][unit_amount]")), currency: "gbp", payment_intent: null, metadata: { kind: form.get("metadata[kind]"), invoice: form.get("metadata[invoice]"), reference: form.get("metadata[reference]") } };
      fake.sessions.set(id, s);
      return keepIt(s);
    }
    const s = fake.sessions.get(c)!;
    if (d === "expire") s.status = "expired";
    return reply(s);
  }
  if (a === "payment_intents") {
    if (init.method === "POST" && !b) {
      const p = { id: `pi_${++made_}_${run}`, status: "requires_payment_method", amount: Number(form.get("amount")), amount_received: 0, currency: "gbp", metadata: { kind: form.get("metadata[kind]"), reference: form.get("metadata[reference]") } };
      fake.intents.set(p.id, p);
      return keepIt(p);
    }
    const p = fake.intents.get(b)!;
    if (c === "cancel") {
      if (p.status === "succeeded") return no("payment_intent_unexpected_state");
      p.status = "canceled";
    }
    return reply(p);
  }
  if (path === "terminal/locations") return reply({ id: "tml_1" });
  if (path === "terminal/readers") {
    if (form.get("registration_code") === "wrong") return no("resource_missing");
    const r = { id: `tmr_${++made_}`, status: "online", action: null };
    fake.readers.set(r.id, r);
    return reply(r);
  }
  const r = fake.readers.get(c);
  if (!r) return no("resource_missing");
  if (init.method === "DELETE") fake.readers.delete(c);
  if (d === "process_payment_intent") r.action = { type: d, status: "in_progress", failure_message: null, process_payment_intent: { payment_intent: form.get("payment_intent") } };
  if (d === "cancel_action") r.action = null;
  return reply(r);
}
const onReader = (id: string) => fake.readers.get(id)!.action as { status: string; failure_message: string | null; process_payment_intent: { payment_intent: string } } | null;
function tap(id: string, ok = true) {
  const action = onReader(id)!;
  action.status = ok ? "succeeded" : "failed";
  if (!ok) return void (action.failure_message = "Your card was declined.");
  const p = fake.intents.get(action.process_payment_intent.payment_intent)!;
  Object.assign(p, { status: "succeeded", amount_received: p.amount });
  return p;
}

const SECRET = "whsec_test_only";
function send(type: string, object: unknown) {
  const body = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, type, data: { object } });
  const ts = Math.floor(Date.now() / 1000);
  return webhook(new NextRequest("http://localhost/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": `t=${ts},v1=${crypto.createHmac("sha256", SECRET).update(`${ts}.${body}`).digest("hex")}` }, body }));
}
/** What Stripe would send once the page has been paid. */
const paid = (id: string) => Object.assign(fake.sessions.get(id)!, { status: "complete", payment_status: "paid", payment_intent: `pi_for_${id}` });

const run = crypto.randomBytes(3).toString("hex").toUpperCase();
const made: Array<[Collection, string]> = [];
let before: unknown;
let n = 0;
async function visit(over: Partial<Job> = {}): Promise<Job> {
  const job: Job = {
    reference: `AV-S${run}${++n}`, visitKey: crypto.randomBytes(24).toString("base64url"), source: "website", status: "done", date: today(), window: "morning", customer: { name: "Pat", email: "pat@example.test", phone: "0" },
    address: "1 Lane", postcode: "S10 3AB", areaName: "Sheffield", place: "home", bikes: [], labourPence: 5600, callOutPence: 1500, travelFeePence: 0, minutes: 60, parts: [], notes: [], history: [], ...over,
  };
  await insertRow("jobs", job.reference, job);
  made.push(["jobs", job.reference]);
  return job;
}
async function invoice(over: Partial<Invoice> = {}) {
  const id = crypto.randomBytes(24).toString("base64url");
  await insertRow<Invoice>("invoices", id, { number: `INV-${run}-${++n}`, status: "sent", customer: { name: "Sam", company: "Acme", email: "sam@example.test", phone: "", address: "2 Road" }, title: "Fleet day", lines: [{ text: "Fleet day", qty: 1, pence: 10000 }], vat: "add", note: "", po: "", date: today(), due: addDays(today(), 14), jobs: [], payments: [], history: [], ...over });
  made.push(["invoices", id]);
  return id;
}
const page = async (id: string) => (await getInvoice(id))!.checkout!.id;

beforeAll(async () => {
  before = (await getRow("settings", "readers"))?.data;
});
beforeEach(async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_not_real");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
  vi.stubGlobal("fetch", vi.fn(stripe));
  Object.assign(fake, { asked: [], bank: true, dead: "" });
  await putRow("settings", "readers", { items: [] });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
afterAll(async () => {
  for (const [c, id] of made) await deleteRow(c, id);
  await (before ? putRow("settings", "readers", before) : deleteRow("settings", "readers"));
});

describe("invoices paid online", () => {
  it("ask for the total with VAT, and count one payment once", async () => {
    const id = await invoice();
    const url = await invoiceCheckout(id);
    expect(await invoiceCheckout(id)).toBe(url);
    expect(fake.sessions.get(await page(id))!.amount_total).toBe(12000);
    const s = paid(await page(id));
    for (let i = 0; i < 3; i++) expect((await send("checkout.session.completed", s)).status).toBe(200);
    const i = (await getInvoice(id))!;
    expect(i.payments).toHaveLength(1);
    expect(i.payments[0]).toMatchObject({ pence: 12000, method: "Online" });
    await expect(invoiceCheckout(id)).rejects.toThrow(/nothing left/);
  });
  it("still take cards if paying by bank isn't switched on", async () => {
    fake.bank = false;
    expect(await invoiceCheckout(await invoice())).toContain("checkout.stripe.com");
  });
  it("wait for a slow bank payment", async () => {
    const id = await invoice();
    await invoiceCheckout(id);
    const s = fake.sessions.get(await page(id))!;
    await send("checkout.session.completed", { ...s, status: "complete" });
    expect((await getInvoice(id))!.payments).toEqual([]);
    await send("checkout.session.async_payment_succeeded", paid(s.id as string));
    expect((await getInvoice(id))!.payments).toHaveLength(1);
  });
  it("can be tried again after a bank payment fails", async () => {
    const id = await invoice();
    const first = await invoiceCheckout(id);
    const s = Object.assign(fake.sessions.get(await page(id))!, { status: "complete", payment_intent: `pi_bank_${run}` });
    fake.intents.set(`pi_bank_${run}`, { status: "processing" });
    await expect(payInvoice(id, { pence: 12000, date: today(), method: "Cash" }, "Jo")).rejects.toThrow(/going through/);
    fake.intents.set(s.payment_intent, { status: "requires_payment_method" });
    await payInvoice(id, { pence: 2000, date: today(), method: "Cash" }, "Jo");
    expect(await invoiceCheckout(id)).not.toBe(first);
    expect(fake.sessions.get(await page(id))!.amount_total).toBe(10000);
  });
  it("shut the page before it's voided, and refuse if it's just been paid", async () => {
    const [a, b] = [await invoice(), await invoice()];
    for (const id of [a, b]) await invoiceCheckout(id);
    const open = await page(a);
    await voidInvoice(a, "Wrong", "Jo");
    expect(fake.sessions.get(open)!.status).toBe("expired");
    paid(await page(b));
    await expect(voidInvoice(b, "Wrong", "Jo")).rejects.toThrow(/going through/);
    expect((await getInvoice(b))!.status).toBe("sent");
  });
  it("keep and flag money that wasn't owed", async () => {
    const id = await invoice({ status: "void" });
    await settleInvoice(id, { ref: "cs_late", pence: 12000 });
    await settleInvoice(id, { ref: "cs_late", pence: 12000 });
    expect(await getInvoice(id)).toMatchObject({ payments: [], extra: [{ pence: 12000 }] });
  });
  it("settle the visits on them, and shut those visits' own pages", async () => {
    const job = await visit();
    await visitCheckout(job);
    const own = (await getJob(job.reference))!.checkout!.id;
    const id = await invoice({ jobs: [job.reference], vat: "included", lines: [{ text: "Visit", qty: 1, pence: 7100 }] });
    await invoiceCheckout(id);
    expect(fake.sessions.get(own)!.status).toBe("expired");
    // And the other way round.
    const inv = await page(id);
    await visitCheckout((await getJob(job.reference))!);
    expect(fake.sessions.get(inv)!.status).toBe("expired");
    await invoiceCheckout(id);
    await send("checkout.session.completed", paid(await page(id)));
    expect((await getJob(job.reference))!.paid).toMatchObject({ method: "Invoice", ref: `invoice:${id}` });
  });
  it("take refunds off what was earned, once, with their VAT", async () => {
    const id = await invoice();
    await settleInvoice(id, { ref: "cs_r", pence: 12000, intent: `pi_r_${run}` });
    const refund = (amount_refunded: number) => send("charge.refunded", { payment_intent: `pi_r_${run}`, amount_refunded, metadata: { kind: "invoice", invoice: id } });
    for (const total of [3000, 3000, 12000]) expect((await refund(total)).status).toBe(200);
    const data = (await getInvoice(id))!;
    expect(data.refunds!.map((r) => r.pence)).toEqual([3000, 9000]);
    const rows = incomeOf({ jobs: [], invoices: [{ id, data, version: 1, createdAt: "" }], money: DEFAULT_MONEY });
    expect([rows.reduce((s, r) => s + r.pence, 0), rows.reduce((s, r) => s + r.vatPence, 0)]).toEqual([0, 0]);
  });
  it("aren't believed for an invoice we don't have", async () => {
    expect((await send("checkout.session.completed", { id: "cs_x", payment_status: "paid", currency: "gbp", amount_total: 100, metadata: { kind: "invoice", invoice: "nope" } })).status).toBe(500);
  });
});

describe("card readers", () => {
  const ready = async () => {
    await connectReader("three-little-words", "Van 1", { line1: "1 Yard", city: "Sheffield", postcode: "S1 1AA" });
    return (await listReaders())[0].id;
  };
  it("connect, ask for the address once, and can be removed", async () => {
    await expect(connectReader("a", "Van 1")).rejects.toThrow(/address/);
    const id = await ready();
    await expect(connectReader("wrong", "Van 2")).rejects.toThrow(/didn't accept/);
    await connectReader("b", "Van 2");
    expect(fake.asked.filter((x) => x === "POST terminal/locations")).toHaveLength(1);
    await disconnectReader(id);
    expect((await listReaders()).map((r) => r.label)).toEqual(["Van 2"]);
  });
  it("take what's owed, and record it once however we hear", async () => {
    const id = await ready();
    const { reference } = await visit();
    await startReader(reference, id);
    expect(await checkReader(reference)).toEqual({ state: "waiting" });
    const p = tap(id);
    expect(await checkReader(reference)).toEqual({ state: "paid" });
    expect((await send("payment_intent.succeeded", p)).status).toBe(200);
    const job = (await getJob(reference))!;
    expect(job.paid).toMatchObject({ method: "Card reader", pence: 7100 });
    expect(job.extra).toBeUndefined();
    expect(job.history).toHaveLength(1);
    await send("charge.refunded", { payment_intent: p!.id, amount_refunded: 1000 });
    expect((await getJob(reference))!.paid!.refundedPence).toBe(1000);
  });
  it("still record it if the phone never hears back", async () => {
    const id = await ready();
    const { reference } = await visit();
    fake.dead = "process_payment_intent";
    await startReader(reference, id);
    expect((await getJob(reference))!.reader!.pence).toBe(7100);
    fake.dead = "";
    const p = fake.intents.get((await getJob(reference))!.reader!.intent)!;
    await send("payment_intent.succeeded", Object.assign(p, { status: "succeeded", amount_received: 7100 }));
    expect((await getJob(reference))!.paid!.pence).toBe(7100);
  });
  it("say when a card's declined, and let them try another", async () => {
    const id = await ready();
    const { reference } = await visit();
    await startReader(reference, id);
    tap(id, false);
    expect(await checkReader(reference)).toEqual({ state: "failed", why: "Your card was declined." });
    const old = (await getJob(reference))!.reader!.intent;
    fake.readers.get(id)!.action = null;
    await startReader(reference, id);
    expect(fake.intents.get(old)!.status).toBe("canceled");
    tap(id);
    expect(await checkReader(reference)).toEqual({ state: "paid" });
  });
  it("stop when asked, unless the card's already gone through", async () => {
    const id = await ready();
    const [a, b] = [await visit(), await visit()];
    await startReader(a.reference, id);
    expect(await stopReader(a.reference)).toEqual({ state: "stopped" });
    expect(onReader(id)).toBeNull();
    expect(amountDue((await getJob(a.reference))!)).toBe(7100);
    await startReader(b.reference, id);
    tap(id);
    expect(await stopReader(b.reference)).toEqual({ state: "paid" });
  });
  it("don't take over from another visit, or an unfinished or paid one", async () => {
    const id = await ready();
    const [a, b, c, d] = [await visit(), await visit(), await visit({ status: "confirmed" }), await visit({ paid: { method: "Cash", pence: 7100, at: "" } })];
    await startReader(a.reference, id);
    await expect(startReader(b.reference, id)).rejects.toThrow(/busy/);
    for (const x of [c, d]) await expect(startReader(x.reference, id)).rejects.toThrow(/nothing to pay/);
    fake.readers.get(id)!.status = "offline";
    await expect(startReader(b.reference, id)).rejects.toThrow(/no signal/);
  });
  it("and payment pages can't both be open", async () => {
    const id = await ready();
    const { reference } = await visit();
    await visitCheckout((await getJob(reference))!);
    const web = (await getJob(reference))!.checkout!.id;
    await startReader(reference, id);
    expect(fake.sessions.get(web)!.status).toBe("expired");
    await visitCheckout((await getJob(reference))!);
    expect(onReader(id)).toBeNull();
    await startReader(reference, id);
    tap(id);
    await expect(closeCheckout((await getJob(reference))!)).rejects.toThrow(/going through/);
  });
});

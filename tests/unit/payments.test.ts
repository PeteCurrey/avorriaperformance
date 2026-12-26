import crypto from "crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as demoPay } from "@/app/api/pay/demo/route";
import { POST as webhook } from "@/app/api/stripe/webhook/route";
import { getGift, giftByCode, isUsable, issueGift, newGiftCode, tidyCode, type Gift } from "@/lib/control/gifts";
import { amountDue, getJob, moveJob, visitPath, type Job } from "@/lib/control/jobs";
import { canPayOnline, useGift as spendGift, visitCheckout } from "@/lib/control/payments";
import { addDays, today } from "@/lib/control/settings";
import { claimTime, dropHold, fits, freeTimes } from "@/lib/control/slots";
import { deleteRow, insertRow, updateRow, type Collection } from "@/lib/control/store";
import { bookingRequestSchema } from "@/lib/validation";

const made: Array<[Collection, string]> = [];
afterAll(async () => {
  for (const [c, id] of made) await deleteRow(c, id);
});

const run = crypto.randomBytes(3).toString("hex").toUpperCase();
let n = 0;
async function visit(over: Partial<Job> = {}): Promise<Job> {
  const job: Job = {
    reference: `AV-P${run}${++n}`, visitKey: crypto.randomBytes(24).toString("base64url"), source: "website", status: "done", date: today(), window: "morning", customer: { name: "Pat", email: "pat@example.test", phone: "0" },
    address: "1 Lane", postcode: "S10 3AB", areaName: "Sheffield", place: "home", bikes: [], labourPence: 5600, callOutPence: 1500, travelFeePence: 0, minutes: 60, parts: [], notes: [], history: [], ...over,
  };
  await insertRow("jobs", job.reference, job);
  made.push(["jobs", job.reference]);
  return job;
}
async function card(pence: number) {
  const { id, gift } = await issueGift({ pence, to: "", from: "", message: "", buyer: { name: "B", email: "b@example.test" } }, "Test", "Cash");
  made.push(["gifts", id]);
  return { id, code: gift.code! };
}

const SECRET = "whsec_test_only";
function send(type: string, object: object, { ts = Math.floor(Date.now() / 1000), secret = SECRET, extra = "" } = {}) {
  const body = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, type, data: { object } });
  const sig = crypto.createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex");
  return webhook(new NextRequest("http://localhost/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": `t=${ts},${extra}v1=${sig}` }, body }));
}
const session = (reference: string, pence: number, over: object = {}) => ({ id: `cs_${reference}`, payment_status: "paid", currency: "gbp", amount_total: pence, payment_intent: `pi_${reference}`, metadata: { kind: "visit", reference }, ...over });

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_not_real");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("No network in tests"))));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("free times", () => {
  const rules = { opens: "08:30", closes: "17:30", gap: 30, vans: 1 };
  const taken = [{ date: "2027-03-01", time: "10:00", minutes: 60 }];
  it("leave room to drive, and finish inside working hours", () => {
    const free = freeTimes(taken, "2027-03-01", 60, rules);
    expect(free[0]).toBe("08:30");
    for (const t of ["09:00", "10:00", "11:00"]) expect(free).not.toContain(t);
    expect(free).toContain("11:30");
    expect(free.at(-1)).toBe("16:30");
    expect(freeTimes(taken, "2027-03-02", 541, rules)).toEqual([]);
  });
  it("count every van", () => {
    const want = { date: "2027-03-01", time: "10:00", minutes: 60 };
    expect(fits(taken, want, rules, 2)).toBe(true);
    expect(fits([...taken, ...taken], want, rules, 2)).toBe(false);
    // Two short visits one after the other only ever need one van.
    expect(fits([{ date: "2027-03-01", time: "09:00", minutes: 30 }, { date: "2027-03-01", time: "10:30", minutes: 30 }], { ...want, time: "09:00", minutes: 120 }, rules, 2)).toBe(true);
    expect(fits([], want, rules, 0)).toBe(false);
  });
  it("go to one person when two ask at once", async () => {
    const date = addDays(today(), 400 + (Number.parseInt(run, 16) % 900));
    made.push(["holds", date]);
    const got = await Promise.all(["A", "B", "C"].map((r) => claimTime({ date, time: "10:00", minutes: 60 }, `T-${run}-${r}`)));
    expect(got.filter(Boolean)).toHaveLength(1);
    await dropHold(date, `T-${run}-${"ABC"[got.indexOf(true)]}`);
    expect(await claimTime({ date, time: "10:00", minutes: 60 }, `T-${run}-D`)).toBe(true);
  });
});

describe("no need to be home", () => {
  it("needs to know where the bike is", () => {
    const issues = (over: object) => {
      const r = bookingRequestSchema.safeParse({ handover: "leave", ...over });
      return r.success ? [] : r.error.issues.map((i) => i.path[0]);
    };
    const full = { postcode: "S10 3AB", serviceLocation: "home", addressLine: "1 Test Lane", bikes: [{ bicycleType: "road", makeAndModel: "Trek", serviceSlug: "essential-service", extraIds: [] }], preferredDate: "2027-03-01", preferredWindow: "morning", customerName: "Pat", customerEmail: "pat@example.test", customerPhone: "07700900123", acceptedTerms: true, requestedEarlyStart: true, acceptedAdditionalWorkPolicy: true };
    expect(issues(full)).toContain("handoverNote");
    expect(issues({ ...full, handoverNote: "Green shed" })).toEqual([]);
    expect(issues({ ...full, handover: "meet" })).toEqual([]);
  });
  it("can't start or finish without a photo", async () => {
    const job = await visit({ status: "confirmed", handover: { how: "leave", note: "Green shed" } });
    const shot = (label: string) => ({ id: label, label, url: "", at: "", by: "" }) as unknown as NonNullable<Job["photos"]>[number];
    expect(() => moveJob(job, "in_progress")).toThrow(/Arrival photo/);
    const started = moveJob({ ...job, photos: [shot("Arrival")] }, "in_progress");
    expect(() => moveJob(started, "done")).toThrow(/Returned photo/);
    expect(moveJob({ ...started, photos: [shot("Arrival"), shot("Returned")] }, "done").status).toBe("done");
    expect(moveJob({ ...job, handover: undefined }, "in_progress").status).toBe("in_progress");
  });
});

describe("card payments", () => {
  it("are only owed once the work is done, or for a late fee", async () => {
    const job = await visit();
    expect(amountDue(job)).toBe(7100);
    expect(amountDue({ ...job, status: "in_progress" })).toBe(0);
    expect(amountDue({ ...job, status: "cancelled" })).toBe(0);
    expect(amountDue({ ...job, status: "cancelled", lateFeePence: 2000 })).toBe(2000);
    await expect(visitCheckout({ ...job, status: "confirmed" })).rejects.toThrow(/nothing to pay/);
  });
  it("are recorded once, however often Stripe says so", async () => {
    const { reference } = await visit();
    for (let i = 0; i < 3; i++) expect((await send("checkout.session.completed", session(reference, 7100))).status).toBe(200);
    const job = (await getJob(reference))!;
    expect(job.paid).toMatchObject({ method: "Card online", pence: 7100, ref: `cs_${reference}` });
    expect(job.history).toHaveLength(1);
    expect(amountDue(job)).toBe(0);
  });
  it("are recorded when the money arrives after the checkout", async () => {
    const { reference } = await visit();
    await send("checkout.session.completed", session(reference, 7100, { payment_status: "unpaid" }));
    expect((await getJob(reference))!.paid).toBeUndefined();
    await send("checkout.session.async_payment_succeeded", session(reference, 7100));
    expect((await getJob(reference))!.paid).toMatchObject({ pence: 7100 });
  });
  it("keep and flag a second payment", async () => {
    const { reference } = await visit({ paid: { method: "Cash", pence: 7100, at: "2027-01-01" } });
    await send("checkout.session.completed", session(reference, 7100));
    const job = (await getJob(reference))!;
    expect(job.paid!.method).toBe("Cash");
    expect(job.extra).toHaveLength(1);
  });
  it("ignore unpaid sessions, and refuse forged, old or unknown ones", async () => {
    const { reference } = await visit();
    await send("checkout.session.completed", session(reference, 7100, { payment_status: "unpaid" }));
    expect((await send("checkout.session.completed", session(reference, 7100), { secret: "whsec_wrong" })).status).toBe(400);
    expect((await send("checkout.session.completed", session(reference, 7100), { ts: Math.floor(Date.now() / 1000) - 900 })).status).toBe(400);
    expect((await send("checkout.session.completed", session(reference, 7100, { currency: "usd" }))).status).toBe(500);
    expect((await getJob(reference))!.paid).toBeUndefined();
    expect((await send("checkout.session.completed", session("AV-NOBODY", 7100))).status).toBe(500);
    // While a secret is being changed, the right signature can come second.
    expect((await send("checkout.session.completed", session(reference, 7100), { extra: `v1=${"0".repeat(64)},` })).status).toBe(200);
    expect((await getJob(reference))!.paid).toBeTruthy();
  });
  it("show refunds made in Stripe", async () => {
    const { reference } = await visit();
    await send("checkout.session.completed", session(reference, 7100));
    await send("charge.refunded", { payment_intent: `pi_${reference}`, amount_refunded: 2000, refunded: false });
    expect((await getJob(reference))!.paid!.refundedPence).toBe(2000);
  });
  it("send our price to Stripe, and reuse the page if it's opened again", async () => {
    const job = await visit();
    const ask = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response(JSON.stringify({ id: "cs_1", url: "https://checkout.stripe.com/c/1" })));
    vi.stubGlobal("fetch", ask);
    expect(await visitCheckout(job)).toBe("https://checkout.stripe.com/c/1");
    const [, init] = ask.mock.calls[0];
    const form = new URLSearchParams(String(init.body));
    expect(form.get("line_items[0][price_data][unit_amount]")).toBe("7100");
    expect(form.get("allowed_payment_method_types[0]")).toBe("card");
    // Stripe refuses the whole request if this old name is sent.
    expect([...form.keys()].some((k) => k.startsWith("payment_method_types"))).toBe(false);
    expect(form.get("metadata[reference]")).toBe(job.reference);
    expect((init.headers as Record<string, string>)["Idempotency-Key"]).toContain(job.reference);
    expect(await visitCheckout((await getJob(job.reference))!)).toBe("https://checkout.stripe.com/c/1");
    expect(ask).toHaveBeenCalledTimes(1);
  });
  it("can never be faked on a hosted site", async () => {
    const job = await visit();
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    vi.stubEnv("AVORRIA_DEMO_MODE", "1");
    vi.stubEnv("VERCEL", "1");
    expect(canPayOnline()).toBe(false);
    const res = await demoPay(new NextRequest(`http://localhost/api/pay/demo?kind=visit&id=${visitPath(job).replace("/visit/", "")}`));
    expect(res.status).toBe(404);
    vi.unstubAllEnvs();
    expect((await getJob(job.reference))!.paid).toBeUndefined();
  });
  it("stays off on a hosted site that doesn't know its own address", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_x");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(canPayOnline()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.test");
    expect(canPayOnline()).toBe(true);
  });
});

describe("gift cards", () => {
  it("have codes that survive being typed badly", () => {
    const code = newGiftCode();
    expect(code).toMatch(/^AV-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(tidyCode(` ${code.toLowerCase().replaceAll("-", " ")} `)).toBe(code);
    expect(tidyCode(code.slice(3))).toBe(code);
    expect(tidyCode("AV-1234")).toBeNull();
  });
  it("only work once Stripe says they're paid", async () => {
    const id = crypto.randomBytes(24).toString("base64url");
    made.push(["gifts", id]);
    await insertRow<Gift>("gifts", id, { status: "pending", pence: 5000, balance: 0, to: "", from: "", message: "", buyer: { name: "B", email: "b@example.test" }, at: new Date().toISOString(), uses: [] });
    const s = session("x", 5000, { id: `cs_${id}`, payment_intent: `pi_${id}`, metadata: { kind: "gift", gift: id } });
    expect((await send("checkout.session.completed", { ...s, amount_total: 100 })).status).toBe(500);
    expect((await getGift(id))!.code).toBeUndefined();
    await send("checkout.session.completed", s);
    const first = (await getGift(id))!;
    expect(isUsable(first)).toBe(true);
    await send("checkout.session.completed", s);
    expect((await getGift(id))!.code).toBe(first.code);
    await send("charge.refunded", { payment_intent: `pi_${id}`, amount_refunded: 5000, refunded: true });
    expect(isUsable((await getGift(id))!)).toBe(false);
  });
  it("come off what's owed, and keep what's left", async () => {
    const [job, small, big] = await Promise.all([visit(), card(3000), card(10000)]);
    const one = await spendGift(job, small.code);
    expect(one.left).toBe(4100);
    expect(one.job.paid).toBeUndefined();
    await expect(spendGift(one.job, small.code)).rejects.toThrow(/already on this visit/);
    const two = await spendGift(one.job, big.code);
    expect(two.job.paid).toMatchObject({ method: "Gift card", pence: 0 });
    expect((await giftByCode(big.code))!.data.balance).toBe(5900);
  });
  it("can't be spent twice at the same moment", async () => {
    const [a, b, c] = await Promise.all([visit(), visit(), card(7100)]);
    const tries = await Promise.allSettled([spendGift(a, c.code), spendGift(b, c.code)]);
    expect(tries.filter((t) => t.status === "fulfilled")).toHaveLength(1);
    expect((await giftByCode(c.code))!.data.balance).toBe(0);
  });
  it("give the money back if the visit has changed", async () => {
    const [job, c] = await Promise.all([visit(), card(7100)]);
    await updateRow<Job>("jobs", job.reference, (j) => ({ ...j, paid: { method: "Cash", pence: 7100, at: "" } }));
    await expect(spendGift(job, c.code)).rejects.toThrow(/just changed/);
    expect((await giftByCode(c.code))!.data).toMatchObject({ balance: 7100, uses: [] });
  });
  it("don't work before the job's done, or once stopped or out of date", async () => {
    const [job, c] = await Promise.all([visit(), card(5000)]);
    await expect(spendGift({ ...job, status: "confirmed" }, c.code)).rejects.toThrow(/once the work is done/);
    await updateRow<Gift>("gifts", c.id, (g) => ({ ...g, until: "2020-01-01" }));
    await expect(spendGift(job, c.code)).rejects.toThrow(/run out/);
    await updateRow<Gift>("gifts", c.id, (g) => ({ ...g, status: "stopped" }));
    await expect(spendGift(job, c.code)).rejects.toThrow(/can't find/);
  });
});

import crypto from "crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as cron } from "@/app/api/cron/office/route";
import { clientId } from "@/lib/control/clients";
import { getCustomer } from "@/lib/control/customers";
import type { StockItem } from "@/lib/control/field";
import { amountDue, getJob, type Job } from "@/lib/control/jobs";
import { addMonths, DEFAULT_MONEY, incomeOf, invoiceState, monthRange, owedList, postRegular, profitAndLoss, pulse, regularDate, totals, visitLines, type Cost, type Invoice, type MoneySettings } from "@/lib/control/money";
import { addCost, addLead, answerQuote, getInvoice, getQuote, invoiceFromQuote, invoiceVisits, issueInvoice, makeInvoice, makeOrder, makeQuote, openBooks, payInvoice, receiveOrder, renew, saveRegular, sendQuote, voidInvoice, changeOrder, type Order, type Renewal } from "@/lib/control/office";
import { ALL_PERMISSIONS, ROLES } from "@/lib/control/permissions";
import { DEFAULT_SETTINGS, addDays, today } from "@/lib/control/settings";
import { signalsFor } from "@/lib/control/signals";
import type { Staff } from "@/lib/control/staff";
import { deleteRow, getRow, insertRow, listAll, putRow, type Collection } from "@/lib/control/store";
import { gbp } from "@/lib/gbp";
import { builtInReply } from "@/lib/office/built-in";
import { morganReply, runOfficeTool, toolsFor } from "@/lib/office/morgan";
import { applyProposal } from "@/lib/office/proposals";

const run = crypto.randomBytes(3).toString("hex").toUpperCase();
const made: Array<[Collection, string]> = [];
const kept = new Map<string, unknown>();
const KEEP = ["site", "money", "regular"];
const owner: Staff = { id: "o1", name: "Jo Test", email: "jo@example.test", role: "owner", permissions: ALL_PERMISSIONS };
const engineer: Staff = { ...owner, id: "e1", role: "technician", permissions: ROLES.technician.permissions };

beforeAll(async () => {
  for (const id of KEEP) kept.set(id, (await getRow("settings", id))?.data);
  await putRow("settings", "site", { business: { ...DEFAULT_SETTINGS.business, legalName: "Test Trading", address: "1 Yard" } });
});
beforeEach(() => putRow("settings", "money", { ...DEFAULT_MONEY, termsDays: 14 }));
afterEach(() => vi.unstubAllEnvs());
afterAll(async () => {
  for (const [c, id] of made) await deleteRow(c, id);
  for (const c of await listAll<Cost>("costs")) if (c.data.what.includes(run)) await deleteRow("costs", c.id);
  for (const id of KEEP) await (kept.get(id) ? putRow("settings", id, kept.get(id)) : deleteRow("settings", id));
});
const keep = (c: Collection) => (id: string) => (made.push([c, id]), id);

let n = 0;
const blank = (over: Partial<Job> = {}): Job => ({
  reference: `AV-F${run}${++n}`, visitKey: crypto.randomBytes(24).toString("base64url"), source: "website", status: "done", date: today(), window: "morning", customer: { name: `Pat ${run}`, email: `pat-${run.toLowerCase()}@example.test`, phone: "07700 900123" },
  address: "1 Lane", postcode: "S10 3AB", areaName: "Sheffield", place: "home", bikes: [], labourPence: 5600, callOutPence: 1500, travelFeePence: 0, minutes: 60, parts: [], notes: [], history: [], ...over,
});
async function visit(over: Partial<Job> = {}) {
  const job = blank(over);
  await insertRow("jobs", job.reference, job);
  made.push(["jobs", job.reference]);
  return job;
}
const customer = { name: `Sam ${run}`, company: `Acme ${run}`, email: `sam-${run.toLowerCase()}@example.test`, phone: "", address: "2 Road" };
const lines = [{ text: "Service", qty: 2, pence: 5000 }, { text: "Discount", qty: 1, pence: -1000 }];

describe("sums", () => {
  it("adds, includes or leaves out VAT", () => {
    expect(totals({ lines, vat: "none" })).toEqual({ net: 9000, vat: 0, total: 9000 });
    expect(totals({ lines, vat: "add" })).toEqual({ net: 9000, vat: 1800, total: 10800 });
    expect(totals({ lines, vat: "included" })).toEqual({ net: 7500, vat: 1500, total: 9000 });
  });
  it("writes money plainly", () => expect([gbp(123456), gbp(-1250), gbp(0), gbp(500000)]).toEqual(["£1,234.56", "−£12.50", "£0", "£5,000"]));
  it("keeps month ends, and comes back to the 31st", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(regularDate({ every: "month", start: "2027-01-31" }, 2)).toBe("2027-03-31");
    expect(monthRange("2028-02")).toEqual(["2028-02-01", "2028-02-29"]);
  });
  it("makes a visit's lines add up to the visit", () => {
    const job = blank({ travelFeePence: 900, parts: [{ id: "1", name: "Chain", reason: "", pence: 3400, status: "approved" }, { id: "2", name: "Tyre", reason: "", pence: 9900, status: "declined" }] as Job["parts"] });
    expect(visitLines(job).reduce((s, l) => s + l.pence, 0)).toBe(5600 + 1500 + 900 + 3400);
  });
  it("counts income once, before VAT, less refunds, and costs net only when VAT can be claimed", () => {
    const job = blank({ date: "2026-05-10", paid: { method: "Card", pence: 7100, at: "2026-05-10T10:00:00Z", refundedPence: 1100 } });
    const inv = (over: Partial<Invoice>): Invoice => ({ number: "INV-1", status: "sent", customer, title: "", lines: [{ text: "x", qty: 1, pence: 12000 }], vat: "add", note: "", po: "", date: "2026-05-12", due: "2026-05-26", jobs: [], payments: [], history: [], ...over });
    const row = <T,>(id: string, data: T) => ({ id, data, version: 1, createdAt: "" });
    const invoices = [row("a", inv({})), row("b", inv({ jobs: [job.reference] })), row("c", inv({ status: "void" })), row("d", inv({ status: "draft" }))];
    const costs = [row<Cost>("c1", { date: "2026-05-02", what: "Tyres", supplier: "", category: "Parts and stock", pence: 6000, vatPence: 1000, method: "Card", who: "" })];
    const money: MoneySettings = { ...DEFAULT_MONEY, vat: true, vatFrom: "2026-01-01" };
    const may = profitAndLoss({ jobs: [job], invoices, costs, money }, "2026-05-01", "2026-05-31");
    expect(may).toMatchObject({ inPence: 5000 + 12000, vatOut: 1000 + 2400, outPence: 5000, vatIn: 1000, profit: 12000, visits: 1 });
    expect(profitAndLoss({ jobs: [job], invoices, costs, money: DEFAULT_MONEY }, "2026-05-01", "2026-05-31").outPence).toBe(6000);
    expect(incomeOf({ jobs: [blank({ status: "cancelled" }), blank({ status: "confirmed" })], invoices: [], money })).toEqual([]);
  });
  it("measures the van's days", () => {
    const p = pulse([blank({ date: "2026-05-10" }), blank({ date: "2026-05-10", minutes: 120 }), blank({ date: "2026-05-11" })], "2026-05-12");
    expect(p).toMatchObject({ vanDays: 2, hoursPerDay: 2, takePerDay: 10650, returning: 100, customers: 1 });
    expect(pulse([], "2026-05-12")).toMatchObject({ vanDays: 0, takePerDay: 0, returning: 0 });
  });
});

describe("quotes and invoices", () => {
  it("goes from quote to accepted to one invoice, however many times it's asked", async () => {
    const lead = keep("leads")(await addLead({ customer, what: "Fleet", valuePence: 0, next: "", nextDate: "", source: "" }, "Jo"));
    const id = keep("quotes")(await makeQuote({ customer, title: "Fleet", lines, note: "", leadId: lead }, "Jo"));
    await expect(answerQuote(id, true, "Sam", "Customer")).rejects.toThrow(/already been answered/);
    await expect(invoiceFromQuote(id, "Jo")).rejects.toThrow(/accept/);
    await sendQuote(id, "Jo");
    expect((await getRow<{ stage: string }>("leads", lead))!.data.stage).toBe("quoted");
    await answerQuote(id, true, "Sam", "Customer");
    await expect(answerQuote(id, false, "Sam", "Customer")).rejects.toThrow();
    expect((await getRow<{ stage: string }>("leads", lead))!.data.stage).toBe("won");
    const [a, b] = await Promise.all([invoiceFromQuote(id, "Jo"), invoiceFromQuote(id, "Jo")]);
    keep("invoices")(a);
    expect(a).toBe(b);
    expect((await listAll<Invoice>("invoices")).filter((i) => i.data.quoteId === id)).toHaveLength(1);
    expect((await getQuote(id))!.status).toBe("accepted");
  });

  it("numbers in order, takes part payments, and never more than is owed", async () => {
    const ids = await Promise.all([1, 2].map(() => makeInvoice({ customer, title: "", lines, note: "" }, "Jo")));
    ids.forEach(keep("invoices"));
    await expect(payInvoice(ids[0], { pence: 100, date: today(), method: "Cash" }, "Jo")).rejects.toThrow(/Issue/);
    const done = await Promise.all(ids.map((i) => issueInvoice(i, "Jo")));
    const numbers = done.map((i) => Number(i.number!.slice(4))).sort((a, b) => a - b);
    expect(numbers[1] - numbers[0]).toBe(1);
    expect(done[0]).toMatchObject({ due: addDays(today(), 14), from: { legalName: "Test Trading", vatNumber: "" } });
    await expect(issueInvoice(ids[0], "Jo")).rejects.toThrow(/already/);
    await payInvoice(ids[0], { pence: 4000, date: today(), method: "Bank transfer" }, "Jo");
    await expect(payInvoice(ids[0], { pence: 5001, date: today(), method: "Bank transfer" }, "Jo")).rejects.toThrow(/£50 is owed/);
    await expect(voidInvoice(ids[0], "Wrong", "Jo")).rejects.toThrow(/Money has been recorded/);
    await payInvoice(ids[0], { pence: 5000, date: today(), method: "Bank transfer" }, "Jo");
    expect(invoiceState(ids[0], (await getInvoice(ids[0]))!, new Map()).state).toBe("paid");
    await voidInvoice(ids[1], "Wrong", "Jo");
    expect(owedList(await openBooks()).some((o) => o.who === customer.company)).toBe(false);
  });

  it("bills visits once, marks them paid, and never counts them twice", async () => {
    const [a, b, other, open] = [await visit(), await visit(), await visit({ customer: { name: "Else", email: `else-${run}@example.test`, phone: "" } }), await visit({ status: "confirmed" })];
    await expect(invoiceVisits([a.reference, other.reference], "Jo")).rejects.toThrow(/different customers/);
    await expect(invoiceVisits([open.reference], "Jo")).rejects.toThrow(/isn't finished/);
    const id = keep("invoices")(await invoiceVisits([a.reference, b.reference], "Jo"));
    await expect(invoiceVisits([a.reference], "Jo")).rejects.toThrow(/already on an invoice/);
    await issueInvoice(id, "Jo");
    const mine = owedList(await openBooks()).filter((o) => o.who === a.customer.name);
    expect(mine).toHaveLength(1);
    expect(mine[0].pence).toBe(14200);
    await expect(payInvoice(id, { pence: 7100, date: today(), method: "Bank transfer" }, "Jo")).rejects.toThrow(/in one go/);
    await payInvoice(id, { pence: 14200, date: today(), method: "Bank transfer" }, "Jo");
    const paid = (await getJob(a.reference))!;
    expect(paid.paid).toMatchObject({ method: "Invoice", pence: 7100 });
    expect(amountDue(paid)).toBe(0);
    const books = await openBooks();
    expect(invoiceState(id, (await getInvoice(id))!, new Map(books.jobs.map((j) => [j.reference, j]))).state).toBe("paid");
    expect(incomeOf(books).filter((i) => i.customer === a.customer.name)).toHaveLength(2);
  });

  it("won't issue without a business name, or a VAT invoice without a number", async () => {
    await putRow("settings", "money", { ...DEFAULT_MONEY, vat: true, vatFrom: "2020-01-01" });
    const id = keep("invoices")(await makeInvoice({ customer, title: "", lines, note: "" }, "Jo"));
    expect((await getInvoice(id))!.vat).toBe("add");
    await expect(issueInvoice(id, "Jo")).rejects.toThrow(/VAT number/);
  });
});

describe("costs, orders and renewals", () => {
  it("records a regular cost once for each date", async () => {
    const id = `r-${run}`;
    await saveRegular((items) => [...items, { id, what: `Phone ${run}`, supplier: "", category: "Software", pence: 1000, vatPence: 0, method: "Direct debit", every: "month", start: addMonths(today(), -2), posted: 0 }]);
    await Promise.all([postRegular(), postRegular()]);
    await postRegular();
    expect((await listAll<Cost>("costs")).filter((c) => c.data.what === `Phone ${run}`)).toHaveLength(3);
    await saveRegular((items) => items.filter((i) => i.id !== id));
  });
  it("turns a delivery into stock and a cost, and won't take in too many", async () => {
    const [supplier, stock] = [`s-${run}`, `k-${run}`];
    await insertRow("suppliers", supplier, { name: `Parts ${run}`, email: "", phone: "", account: "", website: "", note: "" });
    await insertRow<StockItem>("stock", stock, { name: `Chain ${run}`, code: "", pence: 3400, quantity: 1, lowAt: 2 });
    made.push(["suppliers", supplier], ["stock", stock]);
    const id = keep("orders")(await makeOrder(supplier, [{ stockId: stock, name: `Chain ${run}`, qty: 4, pence: 1200 }], "Jo"));
    const bill = { vatPence: 480, carriagePence: 100, method: "Card" };
    const line = (await getRow<Order>("orders", id))!.data.lines[0].id;
    await expect(receiveOrder(id, { [line]: 2 }, bill, "Jo")).rejects.toThrow(/ordered first/);
    await changeOrder(id, (o) => ({ ...o, status: "ordered" }), "Jo", "Ordered");
    await expect(receiveOrder(id, { [line]: 5 }, bill, "Jo")).rejects.toThrow(/only waiting for 4/);
    expect((await receiveOrder(id, { [line]: 2 }, bill, "Jo")).status).toBe("ordered");
    expect((await receiveOrder(id, { [line]: 2 }, { ...bill, carriagePence: 0 }, "Jo")).status).toBe("received");
    expect((await getRow<StockItem>("stock", stock))!.data).toMatchObject({ quantity: 5, costPence: 1200, supplierId: supplier });
    const costs = (await listAll<Cost>("costs")).filter((c) => c.data.source === `order:${id}`);
    costs.forEach((c) => made.push(["costs", c.id]));
    expect(costs.map((c) => c.data.pence).sort()).toEqual([2880, 2980]);
  });
  it("rolls a renewal on, or takes a one-off away", async () => {
    const r: Renewal = { what: `MOT ${run}`, kind: "Van", about: "", due: "2027-03-01", remindDays: 30, everyMonths: 12, note: "", history: [] };
    const [yearly, once] = [`a-${run}`, `b-${run}`];
    await insertRow("renewals", yearly, r);
    await insertRow("renewals", once, { ...r, everyMonths: 0 });
    made.push(["renewals", yearly]);
    expect((await renew(yearly, "Jo", ""))!.due).toBe("2028-03-01");
    await expect(renew(yearly, "Jo", "2027-01-01")).rejects.toThrow(/after/);
    expect(await renew(once, "Jo", "")).toBeNull();
    expect(await getRow("renewals", once)).toBeNull();
  });
});

describe("what needs you", () => {
  it("shows each person only what their account covers", async () => {
    await visit({ status: "new" });
    expect((await signalsFor(owner)).some((s) => s.href === "/admin/jobs?show=waiting")).toBe(true);
    expect((await signalsFor(engineer)).some((s) => /jobs|invoices|enquiries/.test(s.href))).toBe(false);
  });
  it("only runs the morning job with the secret", async () => {
    const call = (auth?: string) => cron(new NextRequest("http://localhost/api/cron/office", { headers: auth ? { authorization: auth } : {} }));
    expect((await call("Bearer ")).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "s".repeat(32));
    expect((await call()).status).toBe(401);
    expect((await call(`Bearer ${"s".repeat(32)}`)).status).toBe(200);
  });
});

describe("Morgan", () => {
  const reply = (stop_reason: string, content: unknown[]) => ({ on: vi.fn(), finalMessage: async () => ({ stop_reason, content }) });
  const fake = (...turns: ReturnType<typeof reply>[]) => {
    const stream = vi.fn();
    turns.forEach((t) => stream.mockReturnValueOnce(t));
    return { client: { beta: { messages: { stream } } } as never, stream };
  };
  const names = (staff: Staff) => toolsFor(staff).map((t) => ("name" in t ? t.name : ""));

  it("only gets the tools the person's account allows", async () => {
    expect(names(owner)).toEqual(expect.arrayContaining(["money_report", "who_owes", "prepare_invoice", "prepare_email"]));
    const talker: Staff = { ...owner, role: "manager", permissions: ["enquiries"] };
    expect(names(talker)).not.toEqual(expect.arrayContaining(["money_report"]));
    expect(names(talker).some((t) => /money|owes|invoice|cost|confirm/.test(t))).toBe(false);
    expect((await runOfficeTool("who_owes", {}, talker)).error).toBe(true);
    expect((await runOfficeTool("prepare_cost", { date: today(), what: "Fuel", category: "Fuel", total_pounds: 10 }, talker)).error).toBe(true);
    expect((await runOfficeTool("constructor", {}, owner)).error).toBe(true);
    await expect(applyProposal(talker, "cost", { date: today(), what: "Fuel", category: "Fuel", total_pounds: 10 })).rejects.toThrow(/can't do that/);
  });

  it("looks things up, then puts up a card without saving anything", async () => {
    const before = (await listAll("tasks")).length;
    const { client, stream } = fake(
      reply("tool_use", [{ type: "tool_use", id: "t1", name: "business_snapshot", input: {} }, { type: "tool_use", id: "t2", name: "prepare_task", input: { what: `Ring Pat ${run}`, due: today() } }]),
      reply("end_turn", [{ type: "text", text: "It's ready for you to check." }]),
    );
    const r = await morganReply([{ role: "user", text: "remind me" }], { staff: owner }, client);
    expect(r).toMatchObject({ source: "ai", text: "It's ready for you to check.", cards: [{ kind: "task", button: "Add it" }] });
    const sent = stream.mock.calls[1][0].messages.at(-1).content;
    expect(sent.map((c: { tool_use_id: string }) => c.tool_use_id)).toEqual(["t1", "t2"]);
    expect(sent[1].content).toContain("isn't saved yet");
    expect((await listAll("tasks")).length).toBe(before);
    expect((await applyProposal(owner, "task", r.cards[0].data)).ok).toBeTruthy();
    const saved = (await listAll<{ what: string }>("tasks")).filter((t) => t.data.what === `Ring Pat ${run}`);
    saved.forEach((t) => made.push(["tasks", t.id]));
    expect(saved).toHaveLength(1);
  });

  it("never passes on contact details", async () => {
    const job = await visit({ customerNotes: "Ring me on 07700 900456 or me@home.test", notes: [{ at: "", who: "Jo", text: "Their mobile is 07700 900457" }] });
    const id = clientId(job.customer.email);
    const all = (await Promise.all([runOfficeTool("visit_details", { reference: job.reference }, owner), runOfficeTool("find_customers", { search: `Pat ${run}` }, owner), runOfficeTool("customer_record", { customer_id: id }, owner), runOfficeTool("find_visits", { search: `Pat ${run}` }, owner)])).map((r) => r.result).join("\n");
    expect(all).toContain(`Pat ${run}`);
    expect(all).not.toMatch(/@|07700/);
    expect((await getCustomer(id))!.party.email).toBe(job.customer.email);
    expect(await getCustomer("nonsense")).toBeNull();
  });

  it("says what's wrong instead of guessing", async () => {
    for (const [tool, input, words] of [
      ["prepare_cost", { date: "2099-01-01", what: "Fuel", category: "Fuel", total_pounds: 10 }, /future/],
      ["prepare_cost", { what: "Fuel" }, /aren't valid/],
      ["prepare_quote", { title: "Fleet", lines: [{ text: "x", qty: 1, price_pounds: 10 }] }, /who it's for/],
      ["prepare_order", { supplier: "Nobody at all", lines: [{ part: "Chain", qty: 1 }] }, /supplier/],
      ["prepare_confirm", { reference: "AV-NOPE", date: today(), time: "09:00" }, /no visit/],
    ] as const) expect(await runOfficeTool(tool, input, owner)).toMatchObject({ error: true, result: expect.stringMatching(words) });
  });

  it("hands over to the built-in answers when it's cut off, and stops when it declines", async () => {
    await expect(morganReply([{ role: "user", text: "x" }], { staff: owner }, fake(reply("max_tokens", [{ type: "text", text: "Half" }])).client)).rejects.toThrow();
    expect((await morganReply([{ role: "user", text: "x" }], { staff: owner }, fake(reply("refusal", [])).client)).text).toContain("can't help");
  });

  it("answers the everyday questions with no AI at all", async () => {
    await visit({ date: addDays(today(), -30) });
    expect((await builtInReply("Who owes us money?", owner)).text).toMatch(/owed in total/);
    expect((await builtInReply("How did we do last month?", owner)).text).toMatch(/earned.*spent.*profit/);
    expect((await builtInReply("What needs doing first?", owner)).text).toContain("Needs attention");
    expect((await builtInReply("What do I need to reorder?", owner)).text).toMatch(/low|left/);
    expect((await builtInReply("Remind me to ring the tyre supplier tomorrow", owner)).cards[0]).toMatchObject({ kind: "task", data: { due: addDays(today(), 1) } });
    expect((await builtInReply("Who owes us money?", { ...owner, role: "manager", permissions: ["enquiries"] })).text).not.toMatch(/owed in total/);
  });
});

it("won't record more VAT than was paid", () => expect(addCost({ date: today(), what: `Bad ${run}`, supplier: "", category: "Other", pence: 100, vatPence: 200, method: "Card" }, "Jo")).rejects.toThrow(/more than the total/));

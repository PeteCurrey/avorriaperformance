"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { draftReply, readReceipt, type ReceiptGuess } from "@/lib/ai/office-drafts";
import { isClaudeConfigured } from "@/lib/ai/claude";
import { redact } from "@/lib/chat/redact";
import { takeAiTurn } from "@/lib/chat/log";
import { readEnquiry, type EnquiryRow } from "@/lib/control/enquiries";
import { day, optionalDay, pence, read, run, Stop, words, type Result } from "@/lib/control/form";
import { isJpeg } from "@/lib/control/labels";
import { CATEGORIES, getMoney, gbp, invoicePath, invoiceState, byRef, PAY_METHODS, quotePath, totals, type Invoice, type Line, type MoneySettings, type Quote } from "@/lib/control/money";
import {
  addCost, addCustomerNote, addLead, addTask, answerQuote, changeInvoice, changeOrder, changeQuote, editFile, getInvoice, getQuote, invoiceFromQuote, invoiceVisits, issueInvoice, makeInvoice, makeOrder, makeQuote, moveLead, payInvoice, receiveOrder, renew, RENEWAL_KINDS, saveRegular, sendQuote, STAGES, voidInvoice,
  type Lead, type Order, type Renewal, type Stage, type Supplier, type Task,
} from "@/lib/control/office";
import { getJob, type Job } from "@/lib/control/jobs";
import { getSettings, today } from "@/lib/control/settings";
import { ALL_PERMISSIONS } from "@/lib/control/permissions";
import { logActivity, requireStaff } from "@/lib/control/staff";
import { deleteRow, getRow, insertRow, putRow, updateRow } from "@/lib/control/store";
import { listIntake, setIntakeStatus } from "@/lib/intake";
import { notifyInvoice, notifyOrder, notifyQuote, notifyWritten } from "@/lib/notify";
import { applyProposal } from "@/lib/office/proposals";
import { SITE_URL } from "@/lib/site";

const refresh = () => revalidatePath("/admin", "layout");
/** Anyone who works from the office, rather than only from the van. */
const office = () => requireStaff(...ALL_PERMISSIONS.filter((p) => p !== "jobs_own"));
const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const name = (what: string, max = 120) => words(max).pipe(z.string().min(2, what));
const email = z.string().trim().toLowerCase().email("Check the email address.").max(200);

/* Tasks */

const taskSchema = z.object({ what: name("Say what needs doing.", 200), note: words(1000).default(""), due: optionalDay.default(""), owner: z.string().max(80).default("") });

export async function addTaskAction(about: Task["about"] | null, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await office();
    await addTask({ ...read(taskSchema, form), about: about ?? undefined }, staff.name);
    refresh();
    return { ok: "Added." };
  });
}

export async function changeTaskAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await office();
    const to = text(form, "do");
    if (to === "delete") await deleteRow("tasks", id);
    else {
      const t = to === "save" ? read(taskSchema, form) : {};
      await updateRow<Task>("tasks", id, (old) => ({ ...old, ...t, done: to === "done" ? { at: new Date().toISOString(), who: staff.name } : to === "reopen" ? undefined : old.done }));
    }
    refresh();
    return { ok: "Saved." };
  });
}

/* Sales */

const party = z.object({ name: name("Add the customer's name."), company: words(120).default(""), email: z.union([z.literal(""), email]).default(""), phone: words(40).default(""), address: words(400).default("") });
const optionalPence = z.union([z.literal("").transform(() => 0), pence("The price")]).default("");

const leadSchema = z.object({ what: name("Say what they're after.", 1500), value: optionalPence, next: words(200).default(""), nextDate: optionalDay.default(""), source: words(60).default("") });

export async function addLeadAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("enquiries");
    const customer = read(party, form);
    const { value, ...rest } = read(leadSchema, form);
    const id = await addLead({ ...rest, customer, valuePence: value }, staff.name);
    refresh();
    redirect(`/admin/sales/${id}`);
  });
}

export async function enquiryToLeadAction(reference: string): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("enquiries");
    const e = await findEnquiry(reference);
    const id = await addLead({ customer: { name: e.name, company: e.company, email: e.email.toLowerCase(), phone: e.phone, address: "" }, what: [e.body, e.extra].filter(Boolean).join("\n").slice(0, 1500) || "Asked about our services", valuePence: 0, next: "", nextDate: "", source: e.company ? "Business enquiry" : "Website enquiry", enquiry: reference }, staff.name);
    refresh();
    redirect(`/admin/sales/${id}`);
  });
}

export async function changeLeadAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("enquiries");
    if (text(form, "do") === "delete") {
      await deleteRow("leads", id);
      refresh();
      redirect("/admin/sales");
    }
    const s = read(leadSchema.omit({ source: true }).extend({ stage: z.enum(Object.keys(STAGES) as [Stage, ...Stage[]]), note: words(1000).default("") }), form);
    await moveLead(id, { stage: s.stage, next: s.next, nextDate: s.nextDate, what: s.what, valuePence: s.value }, staff.name, s.note);
    refresh();
    return { ok: "Saved." };
  });
}

export async function leadCustomerAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    await requireStaff("enquiries");
    const customer = read(party, form);
    await updateRow<Lead>("leads", id, (l) => ({ ...l, customer }));
    refresh();
    return { ok: "Saved." };
  });
}

/* Customers */

export async function customerNoteAction(address: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("customers");
    const n = read(z.object({ what: name("Write something first.", 2000), kind: z.enum(["note", "call", "email", "visit"]) }), form);
    await addCustomerNote(address, staff.name, n.what, n.kind);
    refresh();
    return { ok: "Added." };
  });
}

export async function customerTagsAction(address: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    await requireStaff("customers");
    const tags = [...new Set(text(form, "tags").split(",").map((t) => t.trim().slice(0, 30)).filter(Boolean))].slice(0, 12);
    await editFile(address, (f) => ({ ...f, tags }));
    refresh();
    return { ok: "Saved." };
  });
}

export async function deleteCustomerNoteAction(address: string, at: string): Promise<Result> {
  return run(async () => {
    await requireStaff("customers");
    await editFile(address, (f) => ({ ...f, notes: f.notes.filter((n) => n.at !== at) }));
    refresh();
    return { ok: "Deleted." };
  });
}

/* Enquiries */

async function findEnquiry(reference: string) {
  const rows = [...(await listIntake<never>("enquiry")), ...(await listIntake<never>("care_interest"))] as EnquiryRow[];
  const row = rows.find((r) => r.reference === reference);
  if (!row) throw new Stop("That enquiry no longer exists.");
  return readEnquiry(row);
}

/** Never blocks: with no key, a cut-off or a busy day, there's a plain draft to edit instead. */
async function aiTurn() {
  return isClaudeConfigured() && (await takeAiTurn(`office-${today()}`, 300));
}

export async function draftReplyAction(reference: string, steer: string): Promise<{ text?: string; ai?: boolean; error?: string }> {
  let out = {};
  const r = await run(async () => {
    const staff = await requireStaff("enquiries");
    const e = await findEnquiry(reference);
    out = await draftReply({ name: e.name, company: e.company, body: redact([e.body, e.extra].filter(Boolean).join("\n")) }, steer.slice(0, 500), staff.name, await aiTurn());
    return {};
  });
  return { ...out, ...(r.error ? { error: r.error } : {}) };
}

export async function replyEnquiryAction(reference: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("enquiries");
    const { reply } = read(z.object({ reply: name("Write your reply first.", 4000) }), form);
    const e = await findEnquiry(reference);
    if (!(await notifyWritten(e.email, `Your message to Avorria Performance (${reference})`, reply, `${reference}/${crypto.randomUUID()}`))) return { error: "The email didn't go, so this is still marked as new. Copy your reply and send it yourself, or check that email is set up on the Today page." };
    await setIntakeStatus(reference, "contacted");
    await addCustomerNote(e.email, staff.name, `Replied to ${reference}: ${reply}`, "email").catch(() => {});
    await logActivity(staff.name, `Replied to enquiry ${reference}`);
    refresh();
    return { ok: "Sent, and marked as replied." };
  });
}

/* Quotes and invoices */

function readLines(form: FormData): Line[] {
  const [texts, qtys, prices] = ["lineText", "lineQty", "linePrice"].map((k) => form.getAll(k).map((v) => String(v).trim()));
  const lines = texts.flatMap((t, i): Line[] => {
    if (!t && !prices[i]) return [];
    if (!t) throw new Stop("Say what each line is for.");
    if (t.length > 400) throw new Stop("Keep each line under 400 characters.");
    if (!/^\d{1,4}(\.\d{1,2})?$/.test(qtys[i] ?? "") || !Number(qtys[i])) throw new Stop("Check the quantities. They should be numbers, like 1 or 2.5.");
    if (!/^-?£?\d{1,6}(\.\d{1,2})?$/.test(prices[i] ?? "")) throw new Stop("Check the prices. They should look like 34 or 34.50. Use a minus for a discount.");
    return [{ text: t, qty: Number(qtys[i]), pence: Math.round(Number(prices[i].replace("£", "")) * 100) }];
  });
  if (!lines.length) throw new Stop("Add at least one line with a price.");
  if (lines.length > 60) throw new Stop("Keep it to 60 lines.");
  if (totals({ lines, vat: "none" }).total <= 0) throw new Stop("The total has to be more than zero.");
  return lines;
}

const docSchema = party.extend({ title: words(120).default(""), note: words(2000).default("") });
function readDoc(form: FormData) {
  const { title, note, ...customer } = read(docSchema, form);
  return { customer, title, note, lines: readLines(form) };
}

export async function saveQuoteAction(id: string | null, leadId: string | null, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    const doc = readDoc(form);
    const until = read(z.object({ until: day("a date to answer by") }), form).until;
    const to = id ?? (await makeQuote({ ...doc, leadId: leadId ?? undefined }, staff.name));
    await changeQuote(to, (q) => {
      if (q.status !== "draft") throw new Stop("This quote has been sent. Change it back to a draft first.");
      return { ...q, ...doc, until };
    }, staff.name, "Saved");
    refresh();
    if (!id) redirect(`/admin/quotes/${to}`);
    return { ok: "Saved." };
  });
}

export async function quoteAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    const to = text(form, "do");
    const q = await getQuote(id);
    if (!q) throw new Stop("That quote no longer exists.");
    revalidatePath(quotePath(id));
    if (to === "send") {
      if (!q.customer.email) throw new Stop("Add their email address first.");
      const saved = await sendQuote(id, staff.name);
      const sent = await notifyQuote(saved, quotePath(id));
      await logActivity(staff.name, `Sent quote ${q.number} for ${gbp(totals(saved).total)}`);
      refresh();
      return sent ? { ok: "Sent." } : { ok: "Ready, but the email didn't go. Send them this link yourself.", link: `${SITE_URL}${quotePath(id)}` };
    }
    if (to === "accept" || to === "decline") {
      const saved = await answerQuote(id, to === "accept", q.customer.name, staff.name);
      await logActivity(staff.name, `Marked quote ${saved.number} as ${saved.status}`);
      refresh();
      return { ok: "Saved." };
    }
    if (to === "edit") {
      if (q.invoiceId) throw new Stop("This quote has already been invoiced.");
      await changeQuote(id, (x) => ({ ...x, status: "draft", answeredBy: undefined }), staff.name, "Changed back to a draft");
    } else if (to === "withdraw") {
      await changeQuote(id, (x) => {
        if (x.status !== "sent") throw new Stop("Only a quote that's been sent can be withdrawn.");
        return { ...x, status: "withdrawn" };
      }, staff.name, "Withdrawn");
    } else if (to === "invoice") {
      const invoice = await invoiceFromQuote(id, staff.name);
      refresh();
      redirect(`/admin/invoices/${invoice}`);
    } else if (to === "delete") {
      if (q.status !== "draft") throw new Stop("Only a draft can be deleted.");
      await deleteRow("quotes", id);
      refresh();
      redirect("/admin/sales");
    }
    refresh();
    return { ok: "Saved." };
  });
}

export async function saveInvoiceAction(id: string | null, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    const old = id ? await getInvoice(id) : null;
    // What's on a visit's invoice comes from the visit, so only who it's to can change here.
    const doc = old?.jobs.length ? (({ title, note, ...customer }) => ({ customer, title, note }))(read(docSchema, form)) : readDoc(form);
    const { po } = read(z.object({ po: words(60).default("") }), form);
    if (!id) {
      const to = await makeInvoice({ ...(doc as ReturnType<typeof readDoc>), po }, staff.name);
      refresh();
      redirect(`/admin/invoices/${to}`);
    }
    await changeInvoice(id, (i) => {
      if (i.status !== "draft") throw new Stop("This invoice has been issued, so it can't be changed.");
      return { ...i, ...doc, po };
    }, staff.name, "Saved");
    refresh();
    return { ok: "Saved." };
  });
}

export async function invoiceVisitsAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    const id = await invoiceVisits(form.getAll("visit").map(String), staff.name);
    refresh();
    redirect(`/admin/invoices/${id}`);
  });
}

async function owing(i: Invoice, id: string) {
  const jobs = (await Promise.all(i.jobs.map(getJob))).filter((j): j is Job => Boolean(j));
  return invoiceState(id, i, byRef(jobs));
}

export async function invoiceAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    const to = text(form, "do");
    const before = await getInvoice(id);
    if (!before) throw new Stop("That invoice no longer exists.");
    const link = `${SITE_URL}${invoicePath(id)}`;
    if (to === "issue" || to === "send" || to === "chase") {
      if (!before.customer.email) throw new Stop("Add their email address first.");
      let i = to === "issue" ? await issueInvoice(id, staff.name) : before;
      const { left, state } = await owing(i, id);
      if (to === "chase" && state !== "overdue") throw new Stop("This one isn't overdue.");
      if (to !== "issue") i = await changeInvoice(id, (x) => (to === "chase" ? { ...x, chasedAt: new Date().toISOString() } : x), staff.name, to === "chase" ? "Sent a reminder" : "Sent again");
      const sent = await notifyInvoice(i, invoicePath(id), left, to === "chase");
      await logActivity(staff.name, `${to === "issue" ? "Issued" : to === "chase" ? "Chased" : "Resent"} invoice ${i.number}, ${gbp(left)}`);
      refresh();
      return sent ? { ok: "Sent." } : { ok: `${to === "issue" ? "Issued" : "Saved"}, but the email didn't go. Send them this link yourself.`, link };
    }
    if (to === "pay") {
      const p = read(z.object({ price: pence("The amount"), date: day("the day it was paid"), method: z.enum(PAY_METHODS) }), form);
      if (p.date > today()) throw new Stop("That date hasn't happened yet.");
      const i = await payInvoice(id, { pence: p.price, date: p.date, method: p.method }, staff.name);
      await logActivity(staff.name, `Recorded ${gbp(p.price)} on invoice ${i.number}`);
      refresh();
      return { ok: "Recorded." };
    }
    if (to === "void") {
      const { reason } = read(z.object({ reason: name("Say why you're voiding it.", 200) }), form);
      const i = await voidInvoice(id, reason, staff.name);
      if (i.quoteId) await updateRow<Quote>("quotes", i.quoteId, (q) => ({ ...q, invoiceId: undefined }));
      await logActivity(staff.name, `Voided invoice ${i.number}`);
      refresh();
      return { ok: "Voided." };
    }
    if (to === "delete") {
      if (before.status !== "draft") throw new Stop("An issued invoice can't be deleted. Void it instead.");
      await deleteRow("invoices", id);
      if (before.quoteId) await updateRow<Quote>("quotes", before.quoteId, (q) => ({ ...q, invoiceId: undefined }));
      refresh();
      redirect("/admin/invoices");
    }
    return {};
  });
}

/* Costs */

const costSchema = z.object({ what: name("Say what it was for.", 200), supplier: words(120).default(""), category: z.enum(CATEGORIES), price: pence("The total"), vat: optionalPence, method: z.enum(PAY_METHODS) });

export async function addCostAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    const { price, vat, ...c } = read(costSchema.extend({ date: day("the date on the receipt") }), form);
    if (c.date > today()) throw new Stop("That date hasn't happened yet.");
    const jpeg = text(form, "receipt");
    if (jpeg && !isJpeg(jpeg)) throw new Stop("That file isn't a photo we can use.");
    const receipt = jpeg ? crypto.randomUUID() : undefined;
    if (receipt) await insertRow("photos", receipt, { cost: true, jpeg });
    try {
      await addCost({ ...c, pence: price, vatPence: vat, receipt }, staff.name);
    } catch (error) {
      if (receipt) await deleteRow("photos", receipt);
      throw error;
    }
    refresh();
    return { ok: "Added." };
  });
}

export async function deleteCostAction(id: string): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    const cost = (await getRow<{ what: string; pence: number; receipt?: string }>("costs", id))?.data;
    if (!cost) return { ok: "Deleted." };
    await deleteRow("costs", id);
    if (cost.receipt) await deleteRow("photos", cost.receipt);
    await logActivity(staff.name, `Deleted a cost: ${cost.what}, ${gbp(cost.pence)}`);
    refresh();
    return { ok: "Deleted." };
  });
}

/** Reads a receipt photo into the form. A person still checks it and saves it. */
export async function readReceiptAction(jpeg: string): Promise<{ guess?: ReceiptGuess; error?: string }> {
  let guess: ReceiptGuess | undefined;
  const r = await run(async () => {
    await requireStaff("money");
    if (!isJpeg(jpeg)) throw new Stop("That file isn't a photo we can use.");
    if (!isClaudeConfigured()) throw new Stop("The photo's attached. Fill in the details yourself, because AI isn't switched on yet.");
    if (!(await aiTurn())) throw new Stop("The photo's attached. AI has reached today's limit, so fill in the details yourself.");
    try {
      guess = await readReceipt(jpeg);
    } catch {
      throw new Stop("The photo's attached, but it couldn't be read. Fill in the details yourself.");
    }
    return {};
  });
  return { guess, error: r.error };
}

export async function addRegularAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    const { price, vat, ...c } = read(costSchema.extend({ every: z.enum(["week", "month", "quarter", "year"]), start: day("the first date") }), form);
    if (vat > price) throw new Stop("The VAT can't be more than the total.");
    await saveRegular((items) => [...items, { ...c, pence: price, vatPence: vat, id: crypto.randomUUID(), posted: 0 }]);
    await logActivity(staff.name, `Added a regular cost: ${c.what}`);
    refresh();
    return { ok: "Added. It'll record itself each time it falls due." };
  });
}

export async function deleteRegularAction(id: string): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    await saveRegular((items) => items.filter((i) => i.id !== id));
    await logActivity(staff.name, "Stopped a regular cost");
    refresh();
    return { ok: "Stopped." };
  });
}

export async function moneySettingsAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    const s = read(z.object({
      vatNumber: words(20).default(""), vatFrom: optionalDay.default(""), termsDays: z.coerce.number().int().min(0).max(90), payee: words(80).default(""),
      sortCode: z.union([z.literal(""), z.string().trim().regex(/^\d{2}-?\d{2}-?\d{2}$/, "A sort code has six digits.")]).default(""),
      account: z.union([z.literal(""), z.string().trim().regex(/^\d{8}$/, "An account number has eight digits.")]).default(""),
      vanDay: optionalPence, target: optionalPence,
    }), form);
    const vat = form.get("vat") === "on";
    if (vat && !/^(GB)?\s?\d{3}\s?\d{4}\s?\d{2}$/i.test(s.vatNumber)) throw new Stop("Add your VAT number. It has nine digits.");
    if (vat && !s.vatFrom) throw new Stop("Add the day your VAT registration started.");
    const before = await getMoney();
    const next: MoneySettings = { vat, vatNumber: s.vatNumber, vatFrom: s.vatFrom, termsDays: s.termsDays, payee: s.payee, sortCode: s.sortCode.replace(/-/g, "").replace(/(\d{2})(?=\d)/g, "$1-"), account: s.account, vanDayPence: s.vanDay, monthTargetPence: s.target, morningEmail: form.get("morningEmail") === "on" };
    await putRow("settings", "money", next);
    // Where customers send money is worth being able to trace.
    const bank = before.sortCode !== next.sortCode || before.account !== next.account || before.payee !== next.payee;
    await logActivity(staff.name, bank ? "Changed the bank details shown on invoices" : "Changed the money settings");
    refresh();
    return { ok: "Saved." };
  });
}

/* Suppliers and orders */

const supplierSchema = z.object({ name: name("Add the supplier's name."), email: z.union([z.literal(""), email]).default(""), phone: words(40).default(""), account: words(60).default(""), website: z.union([z.literal(""), z.string().trim().url("The website should start with https://").refine((u) => /^https?:/.test(u), "The website should start with https://")]).default(""), note: words(500).default("") });

export async function saveSupplierAction(id: string | null, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    await requireStaff("money");
    if (id && text(form, "do") === "delete") await deleteRow("suppliers", id);
    else await putRow<Supplier>("suppliers", id ?? crypto.randomUUID(), read(supplierSchema, form));
    refresh();
    return { ok: "Saved." };
  });
}

function readOrderLines(form: FormData) {
  const [ids, names, qtys, prices] = ["orderStock", "orderName", "orderQty", "orderPrice"].map((k) => form.getAll(k).map((v) => String(v).trim()));
  return names.flatMap((n, i) => {
    if (!n || !qtys[i] || qtys[i] === "0") return [];
    if (!/^\d{1,4}$/.test(qtys[i])) throw new Stop(`Check how many of ${n} you want.`);
    if (prices[i] && !/^£?\d{1,5}(\.\d{1,2})?$/.test(prices[i])) throw new Stop(`Check the price of ${n}.`);
    return [{ stockId: ids[i] || undefined, name: n.slice(0, 120), qty: Number(qtys[i]), pence: Math.round(Number((prices[i] || "0").replace("£", "")) * 100) }];
  });
}

export async function makeOrderAction(_: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    const id = await makeOrder(text(form, "supplierId"), readOrderLines(form), staff.name);
    refresh();
    redirect(`/admin/orders/${id}`);
  });
}

export async function orderAction(id: string, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("money");
    const to = text(form, "do");
    if (to === "email" || to === "ordered") {
      const order = (await getRow<Order>("orders", id))?.data;
      if (!order) throw new Stop("That order no longer exists.");
      if (order.status === "received" || order.status === "cancelled") throw new Stop("This order is closed.");
      const [supplier, { business }] = await Promise.all([getRow<Supplier>("suppliers", order.supplierId), getSettings()]);
      if (to === "email") {
        if (!supplier?.data.email) throw new Stop("Add the supplier's email address first.");
        if (!(await notifyOrder(supplier.data.email, order, business.legalName || "Avorria Performance"))) return { error: "The email didn't go. Place the order yourself, then mark it as ordered." };
      }
      await changeOrder(id, (o) => ({ ...o, status: "ordered" }), staff.name, to === "email" ? "Emailed to the supplier" : "Marked as ordered");
      await logActivity(staff.name, `Ordered ${order.number} from ${order.supplier}`);
      refresh();
      return { ok: to === "email" ? "Sent." : "Saved." };
    }
    if (to === "receive") {
      const b = read(z.object({ vat: optionalPence, carriage: optionalPence, method: z.enum(PAY_METHODS) }), form);
      const got: Record<string, number> = {};
      for (const [key, value] of form.entries()) if (key.startsWith("got-") && String(value)) got[key.slice(4)] = z.coerce.number().int().min(0).max(9999).catch(0).parse(value);
      const o = await receiveOrder(id, got, { vatPence: b.vat, carriagePence: b.carriage, method: b.method }, staff.name);
      await logActivity(staff.name, `Booked in a delivery on ${o.number}`);
      refresh();
      return { ok: o.status === "received" ? "All in. The stock and costs are up to date." : "Booked in. The rest is still on order." };
    }
    if (to === "cancel") {
      await changeOrder(id, (o) => {
        if (o.status === "received") throw new Stop("This order has already arrived.");
        return { ...o, status: "cancelled" };
      }, staff.name, "Cancelled");
      refresh();
      return { ok: "Cancelled here. If you've sent it, tell the supplier too." };
    }
    return {};
  });
}

/* Renewals */

const renewalSchema = z.object({ what: name("Say what it is.", 120), kind: z.enum(RENEWAL_KINDS), about: words(80).default(""), due: day("the date it's due"), remindDays: z.coerce.number().int().min(0).max(365), everyMonths: z.coerce.number().int().min(0).max(120), note: words(500).default("") });

export async function saveRenewalAction(id: string | null, _: Result, form: FormData): Promise<Result> {
  return run(async () => {
    const staff = await requireStaff("jobs_all");
    const to = text(form, "do");
    if (id && to === "delete") await deleteRow("renewals", id);
    else if (id && to === "renew") {
      const saved = await renew(id, staff.name, text(form, "next") && read(z.object({ next: day("the new date") }), form).next);
      refresh();
      return { ok: saved ? "Renewed." : "Done, and taken off the list." };
    } else {
      const r = read(renewalSchema, form);
      if (id) await updateRow<Renewal>("renewals", id, (old) => ({ ...old, ...r }));
      else await insertRow<Renewal>("renewals", crypto.randomUUID(), { ...r, history: [] });
    }
    refresh();
    return { ok: "Saved." };
  });
}

/* Morgan */

/** The only way something Morgan suggests gets saved: a person pressed the button, and has the permission. */
export async function applyProposalAction(kind: string, data: unknown): Promise<Result> {
  return run(async () => {
    const staff = await office();
    const result = await applyProposal(staff, kind, data);
    refresh();
    return result;
  });
}

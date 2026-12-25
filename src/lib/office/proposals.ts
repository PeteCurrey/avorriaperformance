import crypto from "crypto";
import { z } from "zod/v4";
import { confirmVisitAction } from "@/app/admin/(desk)/actions";
import { getCustomer } from "@/lib/control/customers";
import { readEnquiry, type EnquiryRow } from "@/lib/control/enquiries";
import type { StockItem } from "@/lib/control/field";
import { Stop, type Result } from "@/lib/control/form";
import { getJob, jobTotal } from "@/lib/control/jobs";
import { CATEGORIES, gbp, PAY_METHODS, type Party } from "@/lib/control/money";
import { addCost, addCustomerNote, addLead, addTask, invoiceVisits, makeOrder, makeQuote, type Supplier } from "@/lib/control/office";
import type { Permission } from "@/lib/control/permissions";
import { today } from "@/lib/control/settings";
import { can, logActivity, type Staff, type StaffRecord } from "@/lib/control/staff";
import { listAll, listRows } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";
import { listIntake, setIntakeStatus } from "@/lib/intake";
import { notifyWritten } from "@/lib/notify";
import type { Proposal } from "@/lib/office/types";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((v) => !Number.isNaN(Date.parse(v)) && new Date(`${v}T12:00:00Z`).toISOString().startsWith(v), "Not a real date").describe("YYYY-MM-DD");
const pounds = z.number().min(-99_999).max(99_999);
const toPence = (n: number) => Math.round(n * 100);
const full = (iso: string) => niceDate(iso, { weekday: "short", day: "numeric", month: "short", year: "numeric" });

const who = {
  customer_id: z.string().max(60).optional().describe("From find_customers, for someone we already know"),
  name: z.string().max(120).optional().describe("Only for someone new"),
  company: z.string().max(120).optional().describe("Only for someone new"),
};

async function partyOf(d: { customer_id?: string; name?: string; company?: string }): Promise<Party> {
  if (d.customer_id) {
    const c = await getCustomer(d.customer_id);
    if (!c) throw new Stop("There's no customer with that id. Use find_customers first.");
    return c.party;
  }
  if (!d.name && !d.company) throw new Stop("Say who it's for: a customer id, or a name for someone new.");
  return { name: d.name || d.company!, company: d.company ?? "", email: "", phone: "", address: "" };
}

async function findPerson(name: string | undefined) {
  if (!name) return undefined;
  const team = (await listRows<StaffRecord>("staff")).filter((s) => s.data.active);
  const found = team.filter((s) => s.data.name.toLowerCase().includes(name.toLowerCase()));
  if (found.length !== 1) throw new Stop(`${found.length ? "More than one person matches" : "There's nobody on the team called"} ${name}. The team is ${team.map((t) => t.data.name).join(", ")}.`);
  return { id: found[0].id, name: found[0].data.name };
}

async function emailTo(d: { customer_id?: string; enquiry?: string }) {
  if (d.enquiry) {
    const row = ((await listIntake("enquiry")) as EnquiryRow[]).find((e) => e.reference === d.enquiry);
    if (!row) throw new Stop("There's no enquiry with that reference.");
    const e = readEnquiry(row);
    return { name: e.company || e.name, email: e.email };
  }
  const { email, name } = await partyOf({ customer_id: d.customer_id });
  if (!email) throw new Stop("We don't have an email address for them.");
  return { name, email };
}

async function orderLines(d: { supplier: string; lines: Array<{ part: string; qty: number }> }) {
  const [suppliers, stock] = await Promise.all([listAll<Supplier>("suppliers"), listAll<StockItem>("stock")]);
  const supplier = suppliers.find((s) => s.data.name.toLowerCase() === d.supplier.toLowerCase()) ?? suppliers.find((s) => s.data.name.toLowerCase().includes(d.supplier.toLowerCase()));
  if (!supplier) throw new Stop(suppliers.length ? `We don't have a supplier called that. We have ${suppliers.map((s) => s.data.name).join(", ")}.` : "There are no suppliers yet. Add one on the Orders page first.");
  const lines = d.lines.map((l) => {
    const item = stock.find((s) => s.data.name.toLowerCase() === l.part.toLowerCase());
    return { stockId: item?.id, name: item?.data.name ?? l.part, qty: l.qty, pence: item?.data.costPence ?? 0 };
  });
  return { supplier, lines };
}

interface Kind<S extends z.ZodType> {
  permission: Permission | null;
  description: string;
  schema: S;
  /** Checks it against the records, and says what the card should show. */
  show: (d: z.infer<S>) => Promise<Omit<Proposal, "kind" | "data">>;
  apply: (d: z.infer<S>, staff: Staff) => Promise<Result>;
}
const kind = <S extends z.ZodType>(k: Kind<S>) => k;

const quoteLines = z.array(z.object({ text: z.string().min(1).max(400), qty: z.number().positive().max(9999), price_pounds: pounds.describe("For one. Negative for a discount") })).min(1).max(40);

export const KINDS = {
  task: kind({
    permission: null,
    description: "Prepare a task or reminder for the team.",
    schema: z.object({ what: z.string().min(2).max(200), due: date.optional(), note: z.string().max(1000).optional(), owner: z.string().max(80).optional().describe("Someone's name, if it's for one person") }),
    show: async (d) => ({ title: "Add a task", button: "Add it", rows: [["Task", d.what], ...(d.due ? [["Due", full(d.due)] as [string, string]] : []), ...(d.owner ? [["For", (await findPerson(d.owner))!.name] as [string, string]] : []), ...(d.note ? [["Note", d.note] as [string, string]] : [])] }),
    apply: async (d, staff) => {
      await addTask({ what: d.what, note: d.note ?? "", due: d.due ?? "", owner: (await findPerson(d.owner))?.id ?? "" }, staff.name);
      return { ok: "Added to your tasks." };
    },
  }),
  lead: kind({
    permission: "enquiries",
    description: "Prepare a new sale to follow up.",
    schema: z.object({ ...who, what: z.string().min(2).max(300), value_pounds: z.number().min(0).max(99_999).optional().describe("A guess at what it's worth in a year, only if they've said something to base it on"), next: z.string().max(200).optional(), next_date: date.optional() }),
    show: async (d) => {
      const p = await partyOf(d);
      return { title: "Add a sale", button: "Add it", rows: [["Customer", p.company || p.name], ["They want", d.what], ...(d.value_pounds ? [["Worth about", gbp(toPence(d.value_pounds))] as [string, string]] : []), ...(d.next ? [["Next", `${d.next}${d.next_date ? `, ${full(d.next_date)}` : ""}`] as [string, string]] : [])] };
    },
    apply: async (d, staff) => ({ ok: "Added.", link: `/admin/sales/${await addLead({ customer: await partyOf(d), what: d.what, valuePence: toPence(d.value_pounds ?? 0), next: d.next ?? "", nextDate: d.next_date ?? "", source: "Morgan" }, staff.name)}` }),
  }),
  quote: kind({
    permission: "money",
    description: "Prepare a draft quote. Use prices from the service list, or ones the staff member gives you. It's saved as a draft for them to check and send.",
    schema: z.object({ ...who, title: z.string().min(2).max(120), lines: quoteLines, note: z.string().max(1000).optional(), lead_id: z.string().max(80).optional() }),
    show: async (d) => {
      const p = await partyOf(d);
      return { title: `Draft quote for ${p.company || p.name}`, button: "Save the draft", rows: [["For", d.title], ...d.lines.map((l): [string, string] => [l.text, `${l.qty} × ${gbp(toPence(l.price_pounds))}`]), ["Total before any VAT", gbp(d.lines.reduce((n, l) => n + Math.round(l.qty * toPence(l.price_pounds)), 0))]] };
    },
    apply: async (d, staff) => ({ ok: "Saved as a draft.", link: `/admin/quotes/${await makeQuote({ customer: await partyOf(d), title: d.title, lines: d.lines.map((l) => ({ text: l.text, qty: l.qty, pence: toPence(l.price_pounds) })), note: d.note ?? "", leadId: d.lead_id }, staff.name)}` }),
  }),
  invoice: kind({
    permission: "money",
    description: "Prepare one draft invoice for a customer's finished, unpaid visits.",
    schema: z.object({ references: z.array(z.string().max(40)).min(1).max(40).describe("Visit references, all for the same customer") }),
    show: async (d) => {
      const jobs = await Promise.all(d.references.map(getJob));
      if (jobs.some((j) => !j)) throw new Stop("One of those visits doesn't exist.");
      return { title: `Draft invoice for ${jobs[0]!.customer.name}`, button: "Save the draft", rows: [...jobs.map((j): [string, string] => [`Visit ${j!.reference}, ${full(j!.date)}`, gbp(jobTotal(j!))]), ["Total", gbp(jobs.reduce((n, j) => n + jobTotal(j!), 0))]] };
    },
    apply: async (d, staff) => ({ ok: "Saved as a draft.", link: `/admin/invoices/${await invoiceVisits(d.references, staff.name)}` }),
  }),
  cost: kind({
    permission: "money",
    description: "Prepare a cost to record. Only with an amount the staff member has given you.",
    schema: z.object({ date, what: z.string().min(2).max(200), supplier: z.string().max(120).optional(), category: z.enum(CATEGORIES), total_pounds: z.number().positive().max(99_999).describe("What was paid, VAT included"), vat_pounds: z.number().min(0).max(99_999).optional().describe("Only if they told you"), method: z.enum(PAY_METHODS).optional() }),
    show: async (d) => {
      if (d.date > today()) throw new Stop("A cost can't be dated in the future.");
      return { title: "Record a cost", button: "Record it", rows: [["For", d.what], ...(d.supplier ? [["Supplier", d.supplier] as [string, string]] : []), ["Total", gbp(toPence(d.total_pounds))], ...(d.vat_pounds ? [["VAT in that", gbp(toPence(d.vat_pounds))] as [string, string]] : []), ["Type", d.category], ["Date", full(d.date)], ["Paid by", d.method ?? "Card"]] };
    },
    apply: async (d, staff) => {
      await addCost({ date: d.date, what: d.what, supplier: d.supplier ?? "", category: d.category, pence: toPence(d.total_pounds), vatPence: toPence(d.vat_pounds ?? 0), method: d.method ?? "Card" }, staff.name);
      return { ok: "Recorded." };
    },
  }),
  email: kind({
    permission: "enquiries",
    description: "Write an email to a customer or a reply to an enquiry. The staff member can change the words, and sends it themselves.",
    schema: z.object({ customer_id: who.customer_id, enquiry: z.string().max(40).optional().describe("The enquiry's reference, if it's a reply to one"), subject: z.string().min(2).max(150), text: z.string().min(2).max(4000).describe("The whole email, with a greeting and a sign-off in the staff member's name") }),
    show: async (d) => ({ title: `Email to ${(await emailTo(d)).name}`, button: "Send it", rows: [["Subject", d.subject]], editable: d.text }),
    apply: async (d, staff) => {
      const to = await emailTo(d);
      if (!(await notifyWritten(to.email, d.subject, d.text, `morgan/${crypto.randomUUID()}`))) return { error: "The email didn't go. Copy the words and send it yourself, or check that email is set up on the Today page." };
      if (d.enquiry) await setIntakeStatus(d.enquiry, "contacted");
      await addCustomerNote(to.email, staff.name, `${d.subject}\n\n${d.text}`, "email").catch(() => {});
      await logActivity(staff.name, `Emailed ${to.name}`);
      return { ok: "Sent." };
    },
  }),
  confirm: kind({
    permission: "jobs_all",
    description: "Prepare to confirm or move a visit to a day and arrival time. Check free_times first. Saving it emails the customer.",
    schema: z.object({ reference: z.string().max(40), date, time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).describe("HH:MM"), engineer: z.string().max(80).optional() }),
    show: async (d) => {
      const job = await getJob(d.reference);
      if (!job) throw new Stop("There's no visit with that reference.");
      if (job.status !== "new" && job.status !== "confirmed") throw new Stop(`That visit can't be moved, because it's ${job.status === "in_progress" ? "under way" : job.status}.`);
      if (d.date < today()) throw new Stop("That day has already passed.");
      return { title: job.status === "new" ? "Confirm a visit" : "Move a visit", button: "Save and tell the customer", rows: [["Visit", `${job.customer.name}, ${job.postcode} (${job.reference})`], ["Arriving", `${full(d.date)} at ${d.time}`], ["Engineer", (await findPerson(d.engineer))?.name ?? "No one yet"]] };
    },
    apply: async (d) => {
      const form = new FormData();
      form.set("date", d.date);
      form.set("time", d.time);
      const job = await getJob(d.reference);
      form.set("assignedTo", (await findPerson(d.engineer))?.id ?? job?.assignedTo ?? "");
      return confirmVisitAction(d.reference, {}, form);
    },
  }),
  order: kind({
    permission: "money",
    description: "Prepare a draft order of parts from a supplier we already have.",
    schema: z.object({ supplier: z.string().min(2).max(120), lines: z.array(z.object({ part: z.string().min(1).max(120).describe("Exactly as it's named in stock, if it's there"), qty: z.number().int().positive().max(999) })).min(1).max(40) }),
    show: async (d) => {
      const { supplier, lines } = await orderLines(d);
      return { title: `Draft order from ${supplier.data.name}`, button: "Save the draft", rows: lines.map((l) => [l.name, `${l.qty}${l.pence ? ` at ${gbp(l.pence)}` : ""}`]) };
    },
    apply: async (d, staff) => {
      const { supplier, lines } = await orderLines(d);
      return { ok: "Saved as a draft.", link: `/admin/orders/${await makeOrder(supplier.id, lines, staff.name)}` };
    },
  }),
  note: kind({
    permission: "customers",
    description: "Prepare a note for a customer's record, such as what was said on a call.",
    schema: z.object({ customer_id: z.string().max(60), text: z.string().min(2).max(2000), about: z.enum(["note", "call", "email", "visit"]).optional() }),
    show: async (d) => ({ title: `Note on ${(await partyOf(d)).name}`, button: "Save the note", rows: [], editable: d.text }),
    apply: async (d, staff) => {
      const p = await partyOf(d);
      if (!p.email) throw new Stop("There's no email address on their record to save it under.");
      await addCustomerNote(p.email, staff.name, d.text, d.about ?? "note");
      return { ok: "Saved to their record.", link: `/admin/customers/${d.customer_id}` };
    },
  }),
};

export type KindName = keyof typeof KINDS;
const isKind = (k: string): k is KindName => Object.hasOwn(KINDS, k);
const asKind = (k: KindName) => KINDS[k] as unknown as Kind<z.ZodType<Record<string, unknown>>>;

export const allowed = (staff: Staff, k: KindName) => {
  const { permission } = KINDS[k];
  return !permission || can(staff, permission);
};

function check(staff: Staff, name: string, raw: unknown) {
  if (!isKind(name)) throw new Stop("That isn't something Morgan can do.");
  if (!allowed(staff, name)) throw new Stop("Your account can't do that. Ask an owner if you need it.");
  const parsed = asKind(name).schema.safeParse(raw);
  if (!parsed.success) throw new Stop(`Those details aren't valid: ${parsed.error.issues[0].path.join(".")} ${parsed.error.issues[0].message}`);
  return { k: asKind(name), data: parsed.data };
}

export async function propose(staff: Staff, name: string, raw: unknown): Promise<Proposal> {
  const { k, data } = check(staff, name, raw);
  return { kind: name, data, ...(await k.show(data)) };
}

/** Everything's checked again here, because the card has been to the browser and back. */
export async function applyProposal(staff: Staff, name: string, raw: unknown): Promise<Result> {
  const { k, data } = check(staff, name, raw);
  await k.show(data);
  return k.apply(data, staff);
}

import crypto from "crypto";
import { clientId } from "@/lib/control/clients";
import type { StockItem } from "@/lib/control/field";
import { amountDue, editJob, getJob, JobError, jobTotal, type Job } from "@/lib/control/jobs";
import { addMonths, byRef, getMoney, gbp, incomeOf, invoiceState, isDocId, listRegular, newDocId, nextNumber, quoteOpen, received, totals, visitLines, vatOn, type Cost, type Invoice, type Line, type Mark, type Party, type Payment, type Quote, type Regular } from "@/lib/control/money";
import { closeCheckout, closeInvoiceCheckout } from "@/lib/control/payments";
import { addDays, getSettings, today } from "@/lib/control/settings";
import { AlreadyExistsError, deleteRow, getRow, insertRow, listAll, listRowsBy, updateRow, type Row } from "@/lib/control/store";
import type { ClientRecord } from "@/lib/control/clients";

/** The office side of the business. The forms and the assistant both come through here, so the same rules apply to each. */

const now = () => new Date().toISOString();
const mark = (who: string, what: string): Mark => ({ at: now(), who, what });

/* Tasks */

export interface Task {
  what: string;
  note: string;
  due: string;
  owner: string;
  about?: { label: string; href: string };
  by: string;
  done?: { at: string; who: string };
}

export async function addTask(t: Omit<Task, "by" | "done">, by: string) {
  const id = crypto.randomUUID();
  await insertRow<Task>("tasks", id, { ...t, by });
  return id;
}

export const openTasks = (rows: Row<Task>[]) => rows.filter((t) => !t.data.done).sort((a, b) => (a.data.due || "9999").localeCompare(b.data.due || "9999"));

/* Sales */

export const STAGES = { new: "New", talking: "Talking", quoted: "Quoted", won: "Won", lost: "Lost" } as const;
export type Stage = keyof typeof STAGES;

export interface Lead {
  customer: Party;
  what: string;
  /** A best guess at what it's worth in a year. */
  valuePence: number;
  stage: Stage;
  next: string;
  nextDate: string;
  source: string;
  enquiry?: string;
  history: Mark[];
}

export const isLive = (l: Lead) => l.stage !== "won" && l.stage !== "lost";

export async function addLead(l: Omit<Lead, "history" | "stage">, who: string) {
  // One per enquiry, however many times the button's pressed.
  const id = l.enquiry ? `enquiry-${l.enquiry}` : crypto.randomUUID();
  await insertRow<Lead>("leads", id, { ...l, stage: "new", history: [mark(who, "Added")] }).catch((e) => {
    if (!(e instanceof AlreadyExistsError)) throw e;
  });
  return id;
}

export async function moveLead(id: string, change: Partial<Pick<Lead, "stage" | "next" | "nextDate" | "valuePence" | "what">>, who: string, note = "") {
  const saved = await updateRow<Lead>("leads", id, (l) => {
    const said = [change.stage && change.stage !== l.stage && `Moved to ${STAGES[change.stage].toLowerCase()}`, note].filter(Boolean).join(". ");
    return { ...l, ...change, history: said ? [mark(who, said), ...l.history] : l.history };
  });
  if (!saved) throw new JobError("That lead no longer exists.");
  return saved;
}

/* Customer notes */

export interface CustomerFile {
  email: string;
  tags: string[];
  notes: Array<Mark & { kind: "note" | "call" | "email" | "visit" }>;
}

export const getFile = async (id: string) => (await getRow<CustomerFile>("crm", id))?.data ?? null;

export async function editFile(email: string, change: (f: CustomerFile) => CustomerFile) {
  const id = clientId(email);
  await insertRow<CustomerFile>("crm", id, { email: email.toLowerCase(), tags: [], notes: [] }).catch((e) => {
    if (!(e instanceof AlreadyExistsError)) throw e;
  });
  return updateRow<CustomerFile>("crm", id, change);
}

export const addCustomerNote = (email: string, who: string, what: string, kind: CustomerFile["notes"][number]["kind"] = "note") => editFile(email, (f) => ({ ...f, notes: [{ ...mark(who, what), kind }, ...f.notes] }));

/** Business details for a document: from their account if they have one, or their latest visit. */
export async function partyFor(job: Job): Promise<Party> {
  const account = (await getRow<ClientRecord>("clients", clientId(job.customer.email)).catch(() => null))?.data;
  return { name: job.customer.name, company: account?.company ?? "", email: job.customer.email, phone: job.customer.phone, address: `${job.address}\n${job.postcode}` };
}

/* Quotes */

export type DocInput = { customer: Party; title: string; lines: Line[]; note: string };

const vatFor = async (customer: Party) => (vatOn(await getMoney(), today()) ? (customer.company ? ("add" as const) : ("included" as const)) : ("none" as const));

export async function makeQuote(d: DocInput & { leadId?: string }, who: string) {
  if (!d.lines.length) throw new JobError("Add at least one line with a price.");
  const id = newDocId();
  await insertRow<Quote>("quotes", id, { ...d, number: await nextNumber("quote"), status: "draft", vat: await vatFor(d.customer), until: addDays(today(), 30), history: [mark(who, "Made")] });
  return id;
}

export const getQuote = async (id: string) => (isDocId(id) ? ((await getRow<Quote>("quotes", id))?.data ?? null) : null);

export async function changeQuote(id: string, change: (q: Quote) => Quote, who: string, what: string) {
  const saved = await updateRow<Quote>("quotes", id, (q) => {
    const next = change(q);
    return { ...next, history: [mark(who, what), ...next.history] };
  });
  if (!saved) throw new JobError("That quote no longer exists.");
  return saved;
}

export async function sendQuote(id: string, who: string) {
  const saved = await changeQuote(id, (q) => {
    if (q.status !== "draft" && q.status !== "sent") throw new JobError("This quote has been closed.");
    if (q.until < today()) throw new JobError("Set a later date to answer by first.");
    return { ...q, status: "sent" };
  }, who, "Sent to the customer");
  if (saved.leadId) await moveLead(saved.leadId, { stage: "quoted" }, who).catch(() => {});
  return saved;
}

/** The customer's own answer, or one they gave us by phone. */
export async function answerQuote(id: string, yes: boolean, name: string, by: string) {
  const saved = await changeQuote(id, (q) => {
    if (q.status !== "sent") throw new JobError("This quote has already been answered or closed.");
    if (!quoteOpen(q)) throw new JobError("This quote has run out. Ask us for a fresh one.");
    return { ...q, status: yes ? "accepted" : "declined", answeredBy: name };
  }, by, yes ? `Accepted by ${name}` : `Turned down by ${name}`);
  if (saved.leadId) await moveLead(saved.leadId, { stage: yes ? "won" : "lost" }, by, `Quote ${saved.number} ${yes ? "accepted" : "turned down"}`).catch(() => {});
  return saved;
}

/* Invoices */

const blankInvoice = { status: "draft" as const, po: "", date: "", due: "", jobs: [], payments: [] };

export async function makeInvoice(d: DocInput & Partial<Pick<Invoice, "po" | "quoteId" | "vat">>, who: string) {
  if (!d.lines.length) throw new JobError("Add at least one line with a price.");
  const id = newDocId();
  await insertRow<Invoice>("invoices", id, { ...blankInvoice, ...d, vat: d.vat ?? (await vatFor(d.customer)), history: [mark(who, "Made")] });
  return id;
}

export async function invoiceFromQuote(quoteId: string, who: string) {
  const q = await getQuote(quoteId);
  if (q?.status !== "accepted") throw new JobError("The customer needs to accept the quote first.");
  if (q.invoiceId) return q.invoiceId;
  const id = await makeInvoice({ customer: q.customer, title: q.title, lines: q.lines, note: "", vat: q.vat, quoteId }, who);
  let mine = true;
  await changeQuote(quoteId, (x) => {
    mine = !x.invoiceId;
    return mine ? { ...x, invoiceId: id } : x;
  }, who, "Turned into an invoice");
  if (mine) return id;
  await deleteRow("invoices", id);
  return (await getQuote(quoteId))!.invoiceId!;
}

/** Bills one customer for finished visits that haven't been paid for. */
export async function invoiceVisits(references: string[], who: string) {
  if (!references.length) throw new JobError("Pick at least one visit.");
  const found = await Promise.all([...new Set(references)].map(getJob));
  const jobs = found.filter((j): j is Job => Boolean(j)).sort((a, b) => a.date.localeCompare(b.date));
  if (jobs.length !== new Set(references).size) throw new JobError("One of those visits no longer exists.");
  if (jobs.some((j) => j.customer.email !== jobs[0].customer.email)) throw new JobError("Those visits are for different customers. Make one invoice for each.");
  const live = (await listAll<Invoice>("invoices")).filter((i) => i.data.status !== "void");
  for (const j of jobs) {
    if (j.status !== "done") throw new JobError(`Visit ${j.reference} isn't finished yet.`);
    if (amountDue(j) <= 0) throw new JobError(`There's nothing to pay on visit ${j.reference}.`);
    if (live.some((i) => i.data.jobs.includes(j.reference))) throw new JobError(`Visit ${j.reference} is already on an invoice.`);
  }
  const money = await getMoney();
  const applies = jobs.map((j) => vatOn(money, j.date));
  if (new Set(applies).size > 1) throw new JobError("Some of those visits were before you registered for VAT. Put them on separate invoices.");
  const id = newDocId();
  await insertRow<Invoice>("invoices", id, {
    ...blankInvoice,
    customer: await partyFor(jobs[0]),
    title: jobs.length > 1 ? `${jobs.length} visits` : `Visit ${jobs[0].reference}`,
    // The price they agreed when booking already has any VAT in it.
    vat: applies[0] ? "included" : "none",
    lines: jobs.flatMap(visitLines),
    note: "",
    po: jobs.find((j) => j.po)?.po ?? "",
    jobs: jobs.map((j) => j.reference),
    history: [mark(who, "Made")],
  });
  return id;
}

export const getInvoice = async (id: string) => (isDocId(id) ? ((await getRow<Invoice>("invoices", id))?.data ?? null) : null);

export async function changeInvoice(id: string, change: (i: Invoice) => Invoice, who: string, what: string) {
  const saved = await updateRow<Invoice>("invoices", id, (i) => {
    const next = change(i);
    return { ...next, history: [mark(who, what), ...next.history] };
  });
  if (!saved) throw new JobError("That invoice no longer exists.");
  return saved;
}

/** Gives it a number and fixes it. After this it can be paid or voided, never edited. */
export async function issueInvoice(id: string, who: string) {
  const before = await getInvoice(id);
  if (before?.status !== "draft") throw new JobError("This invoice has already been issued.");
  const [money, { business }] = await Promise.all([getMoney(), getSettings()]);
  if (!business.legalName) throw new JobError("Add your registered or trading name in Settings first. It has to be on every invoice.");
  if (!business.address) throw new JobError("Add your business address in Settings first. It has to be on every invoice.");
  if (before.vat !== "none" && !money.vatNumber) throw new JobError("Add your VAT number in Money settings first.");
  for (const ref of before.jobs) {
    const job = await getJob(ref);
    if (!job || jobTotal(job) !== visitLines(job).reduce((n, l) => n + l.pence, 0)) throw new JobError(`Visit ${ref} has changed. Delete this draft and make a new one.`);
    // So they can't pay the old way as well.
    await closeCheckout(job);
  }
  const number = await nextNumber("invoice");
  const date = today();
  const { vatNumber, payee, sortCode, account, termsDays } = money;
  const { legalName, address, companyNumber, email, phone } = business;
  return changeInvoice(id, (i) => {
    if (i.status !== "draft") throw new JobError("This invoice has already been issued.");
    return { ...i, status: "sent", number, date, due: addDays(date, termsDays), from: { legalName, address, companyNumber, email, phone, vatNumber: i.vat === "none" ? "" : vatNumber, payee, sortCode, account } };
  }, who, `Issued as ${number}`);
}

export async function payInvoice(id: string, p: Omit<Payment, "id" | "who">, who: string) {
  const before = await getInvoice(id);
  if (!before) throw new JobError("That invoice no longer exists.");
  await closeInvoiceCheckout(id, before);
  const found = (await Promise.all(before.jobs.map(getJob))).filter((j): j is Job => Boolean(j));
  const refs = byRef(found);
  const saved = await changeInvoice(id, (i) => {
    const { state, left } = invoiceState(id, i, refs);
    if (state !== "owed" && state !== "overdue") throw new JobError(state === "paid" ? "This invoice is already paid." : "Issue the invoice first.");
    if (p.pence <= 0) throw new JobError("Enter what they paid.");
    if (p.pence > left) throw new JobError(`Only ${gbp(left)} is owed on this one.`);
    // The visits can also be paid by card, in full, so part of the money here could lead to paying twice.
    if (i.jobs.length && p.pence !== left) throw new JobError(`An invoice for visits is paid in one go. ${gbp(left)} is owed.`);
    return { ...i, payments: [...i.payments, { ...p, id: crypto.randomUUID(), who }] };
  }, who, `Recorded ${gbp(p.pence)} by ${p.method.toLowerCase()}`);
  await settleVisitsOn(id, saved, found, who);
  return saved;
}

/** Once an invoice is paid in full, so are the visits on it. Safe to run twice. */
export async function settleVisitsOn(id: string, saved: Invoice, found: Job[], who: string) {
  if (invoiceState(id, saved, byRef(found)).state === "paid") {
    for (const j of found) {
      if (!j.paid) await editJob(j.reference, who, `Paid on invoice ${saved.number}`, (x) => (x.paid ? x : { ...x, paid: { method: "Invoice", pence: amountDue(x), at: now(), ref: `invoice:${id}` } }));
    }
  }
}

export async function voidInvoice(id: string, reason: string, who: string) {
  const before = await getInvoice(id);
  if (before) await closeInvoiceCheckout(id, before);
  return changeInvoice(id, (i) => {
    if (i.status !== "sent") throw new JobError("Only an issued invoice can be voided.");
    if (i.payments.length) throw new JobError("Money has been recorded on this one, so it can't be voided. Ask your accountant about a credit note.");
    return { ...i, status: "void" };
  }, who, `Voided: ${reason}`);
}

/* Costs */

export async function addCost(c: Omit<Cost, "who">, who: string) {
  if (c.vatPence > c.pence) throw new JobError("The VAT can't be more than the total.");
  const id = crypto.randomUUID();
  await insertRow<Cost>("costs", id, { ...c, who });
  return id;
}

export async function saveRegular(change: (items: Regular[]) => Regular[]) {
  await insertRow("settings", "regular", { items: await listRegular() }).catch((e) => {
    if (!(e instanceof AlreadyExistsError)) throw e;
  });
  await updateRow<{ items: Regular[] }>("settings", "regular", (s) => ({ items: change(s.items) }));
}

/* Suppliers and orders */

export interface Supplier {
  name: string;
  email: string;
  phone: string;
  account: string;
  website: string;
  note: string;
}

export interface OrderLine {
  id: string;
  stockId?: string;
  name: string;
  qty: number;
  /** For one, before VAT. */
  pence: number;
  got: number;
}

export interface Order {
  number: string;
  supplierId: string;
  supplier: string;
  lines: OrderLine[];
  status: "draft" | "ordered" | "received" | "cancelled";
  history: Mark[];
}

export const orderTotal = (o: Pick<Order, "lines">) => o.lines.reduce((n, l) => n + l.qty * l.pence, 0);

export async function makeOrder(supplierId: string, lines: Array<Omit<OrderLine, "id" | "got">>, who: string) {
  const supplier = (await getRow<Supplier>("suppliers", supplierId))?.data;
  if (!supplier) throw new JobError("Pick a supplier.");
  if (!lines.length) throw new JobError("Add at least one part.");
  const id = crypto.randomUUID();
  await insertRow<Order>("orders", id, { number: await nextNumber("order"), supplierId, supplier: supplier.name, status: "draft", lines: lines.map((l) => ({ ...l, id: crypto.randomUUID(), got: 0 })), history: [mark(who, "Made")] });
  return id;
}

export async function changeOrder(id: string, change: (o: Order) => Order, who: string, what: string) {
  const saved = await updateRow<Order>("orders", id, (o) => {
    const next = change(o);
    return { ...next, history: [mark(who, what), ...next.history] };
  });
  if (!saved) throw new JobError("That order no longer exists.");
  return saved;
}

/** Books in what's arrived: onto the shelf, with its cost, and into the accounts. */
export async function receiveOrder(id: string, got: Record<string, number>, bill: { vatPence: number; carriagePence: number; method: string }, who: string) {
  let arrived: OrderLine[] = [];
  const saved = await changeOrder(id, (o) => {
    if (o.status !== "ordered") throw new JobError("Mark it as ordered first.");
    arrived = o.lines.flatMap((l) => {
      const n = got[l.id] ?? 0;
      if (n < 0 || n > l.qty - l.got) throw new JobError(`You're only waiting for ${l.qty - l.got} of ${l.name}.`);
      return n ? [{ ...l, got: n }] : [];
    });
    if (!arrived.length) throw new JobError("Enter how many of something arrived.");
    const lines = o.lines.map((l) => ({ ...l, got: l.got + (got[l.id] ?? 0) }));
    return { ...o, lines, status: lines.every((l) => l.got >= l.qty) ? "received" : "ordered" };
  }, who, "Booked in a delivery");
  for (const l of arrived) {
    if (l.stockId) await updateRow<StockItem>("stock", l.stockId, (s) => ({ ...s, quantity: s.quantity + l.got, costPence: l.pence, supplierId: saved.supplierId }));
  }
  const net = arrived.reduce((n, l) => n + l.got * l.pence, 0) + bill.carriagePence;
  if (net + bill.vatPence > 0) await addCost({ date: today(), what: `Order ${saved.number}`, supplier: saved.supplier, category: "Parts and stock", pence: net + bill.vatPence, vatPence: bill.vatPence, method: bill.method, source: `order:${id}` }, who);
  return saved;
}

/** Enough to get back above the warning level, with some to spare. */
export const suggestQty = (s: StockItem) => Math.max(1, Math.max(s.lowAt, 1) * 2 + 1 - s.quantity);

/* Renewals */

export const RENEWAL_KINDS = ["Van", "Insurance", "Training and certificates", "Equipment", "Legal and tax", "Contract"] as const;

export interface Renewal {
  what: string;
  kind: (typeof RENEWAL_KINDS)[number];
  /** The van, the person or the policy it's for. */
  about: string;
  due: string;
  remindDays: number;
  /** 0 if it doesn't repeat. */
  everyMonths: number;
  note: string;
  history: Mark[];
}

export async function renew(id: string, who: string, next: string) {
  const row = (await getRow<Renewal>("renewals", id))?.data;
  if (!row) throw new JobError("That's no longer on the list.");
  const due = next || (row.everyMonths ? addMonths(row.due, row.everyMonths) : "");
  if (!due) {
    await deleteRow("renewals", id);
    return null;
  }
  if (due <= row.due) throw new JobError("The new date has to be after the old one.");
  return updateRow<Renewal>("renewals", id, (r) => ({ ...r, due, history: [mark(who, `Renewed. It was due ${r.due.split("-").reverse().join("/")}`), ...r.history] }));
}

/* Everything for the money pages */

export async function openBooks() {
  const [jobs, invoices, costs, money] = await Promise.all([listAll<Job>("jobs"), listAll<Invoice>("invoices"), listAll<Cost>("costs"), getMoney()]);
  return { jobs: jobs.map((j) => j.data), invoices, costs, money };
}

export const invoicesFor = async (email: string) => (await listRowsBy<Invoice>("invoices", ["customer", "email"], email)).filter((i) => i.data.status !== "void");
export const quotesFor = (email: string) => listRowsBy<Quote>("quotes", ["customer", "email"], email);

export { incomeOf, received, totals };

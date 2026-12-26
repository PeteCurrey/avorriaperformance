import crypto from "crypto";
import { getServiceBySlug } from "@/data/services";
import { chargeableExtras } from "@/lib/booking-calculator";
import { amountDue, bikeTitle, giftPence, jobTotal, paidPence, type Job } from "@/lib/control/jobs";
import { addDays, today, type SiteSettings } from "@/lib/control/settings";
import { gbp } from "@/lib/gbp";
import { getRow, insertRow, AlreadyExistsError, updateRow, type Row } from "@/lib/control/store";

/**
 * Quotes, invoices, costs and the sums. Everything here that adds up is a plain function of the records,
 * so the pages, the export and the assistant can never disagree about a figure.
 */

export interface MoneySettings {
  vat: boolean;
  vatNumber: string;
  /** The first day VAT applies. */
  vatFrom: string;
  termsDays: number;
  payee: string;
  sortCode: string;
  account: string;
  /** What one van costs to run for a day, for judging whether a day paid. */
  vanDayPence: number;
  monthTargetPence: number;
  morningEmail: boolean;
}

export const DEFAULT_MONEY: MoneySettings = { vat: false, vatNumber: "", vatFrom: "", termsDays: 14, payee: "", sortCode: "", account: "", vanDayPence: 0, monthTargetPence: 0, morningEmail: false };

export const getMoney = async (): Promise<MoneySettings> => ({ ...DEFAULT_MONEY, ...(await getRow<Partial<MoneySettings>>("settings", "money"))?.data });

export const vatOn = (m: MoneySettings, date: string) => m.vat && date >= m.vatFrom;

/** Turnover over 12 months at which a UK business has to register for VAT. */
export const VAT_THRESHOLD = 9_000_000;

export interface Line {
  text: string;
  qty: number;
  pence: number;
}

/** none: not registered. add: prices are before VAT, as businesses expect. included: VAT is inside the price. */
export type VatMode = "none" | "add" | "included";

export interface Party {
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
}

export function totals(doc: { lines: Line[]; vat: VatMode }) {
  const sum = doc.lines.reduce((n, l) => n + Math.round(l.qty * l.pence), 0);
  if (doc.vat === "add") {
    const vat = Math.round(sum * 0.2);
    return { net: sum, vat, total: sum + vat };
  }
  const vat = doc.vat === "included" ? Math.round(sum / 6) : 0;
  return { net: sum - vat, vat, total: sum };
}

export const newDocId = () => crypto.randomBytes(24).toString("base64url");
export const isDocId = (id: string) => /^[\w-]{32}$/.test(id);

/** The next number in an unbroken run. */
export async function nextNumber(kind: "invoice" | "quote" | "order"): Promise<string> {
  await insertRow("settings", "counters", {}).catch((e) => {
    if (!(e instanceof AlreadyExistsError)) throw e;
  });
  const saved = await updateRow<Record<string, number>>("settings", "counters", (c) => ({ ...c, [kind]: (c[kind] ?? 0) + 1 }));
  return `${{ invoice: "INV", quote: "Q", order: "PO" }[kind]}-${String(saved![kind]).padStart(4, "0")}`;
}

export interface Mark {
  at: string;
  who: string;
  what: string;
}

export interface Quote {
  number: string;
  status: "draft" | "sent" | "accepted" | "declined" | "withdrawn";
  customer: Party;
  title: string;
  lines: Line[];
  vat: VatMode;
  note: string;
  until: string;
  leadId?: string;
  invoiceId?: string;
  answeredBy?: string;
  history: Mark[];
}

export const quotePath = (id: string) => `/quote/${id}`;
export const invoicePath = (id: string) => `/invoice/${id}`;
export const quoteOpen = (q: Quote, day = today()) => q.status === "sent" && q.until >= day;

export interface Payment {
  id: string;
  date: string;
  pence: number;
  method: string;
  who: string;
  /** Set when it was paid online, so it's only ever counted once and a refund can be matched. */
  ref?: string;
  intent?: string;
}

export interface Invoice {
  /** Only given once it's issued, so numbers have no gaps. */
  number?: string;
  status: "draft" | "sent" | "void";
  customer: Party;
  title: string;
  lines: Line[];
  vat: VatMode;
  note: string;
  po: string;
  date: string;
  due: string;
  /** Visits it covers. Their totals are the invoice's total. */
  jobs: string[];
  quoteId?: string;
  payments: Payment[];
  /** Who we were on the day it was issued. */
  from?: Pick<SiteSettings["business"], "legalName" | "address" | "companyNumber" | "email" | "phone"> & { vatNumber: string; payee: string; sortCode: string; account: string };
  chasedAt?: string;
  /** An online payment page that may still be open. */
  checkout?: { id: string; url: string; pence: number; at: string };
  /** Money that came in online after it was settled or voided, to be refunded. */
  extra?: Array<{ ref: string; pence: number; intent?: string; at: string }>;
  /** Refunds made in Stripe. */
  refunds?: Array<{ intent: string; pence: number; at: string }>;
  history: Mark[];
}

/** What's come in: payments on the invoice, and anything paid directly on the visits it covers. */
export function received(id: string, inv: Invoice, jobs: Map<string, Job>): number {
  return (
    inv.payments.reduce((n, p) => n + p.pence, 0) +
    inv.jobs.reduce((n, ref) => {
      const job = jobs.get(ref);
      return n + (job ? (job.paid?.ref === `invoice:${id}` ? giftPence(job) : paidPence(job)) : 0);
    }, 0)
  );
}

export type InvoiceState = "draft" | "void" | "paid" | "overdue" | "owed";

export function invoiceState(id: string, inv: Invoice, jobs: Map<string, Job>, day = today()): { state: InvoiceState; total: number; left: number } {
  const { total } = totals(inv);
  const left = Math.max(0, total - received(id, inv, jobs));
  const state = inv.status !== "sent" ? inv.status : left === 0 ? "paid" : inv.due < day ? "overdue" : "owed";
  return { state, total, left: inv.status === "sent" ? left : 0 };
}

export const byRef = (jobs: Job[]) => new Map(jobs.map((j) => [j.reference, j]));

/** The lines of an invoice for finished visits, which always add up to the visits' own totals. */
export function visitLines(job: Job): Line[] {
  const about = job.bikes.map((b) => {
    const s = getServiceBySlug(b.serviceSlug);
    return `${bikeTitle(b)}: ${s ? [s.name, ...chargeableExtras(s, b.extraIds).map((x) => x.name)].join(", ") : b.serviceSlug}`;
  });
  return [
    { text: `Visit ${job.reference}, ${job.date.split("-").reverse().join("/")}. ${about.join(". ")}`, qty: 1, pence: job.labourPence },
    ...(job.callOutPence ? [{ text: "Call-out", qty: 1, pence: job.callOutPence }] : []),
    ...(job.travelFeePence ? [{ text: "Travel", qty: 1, pence: job.travelFeePence }] : []),
    ...job.parts.filter((p) => p.status === "approved").map((p) => ({ text: p.name, qty: 1, pence: p.pence })),
  ];
}

export const CATEGORIES = ["Parts and stock", "Van", "Fuel", "Insurance", "Wages", "Tools and equipment", "Marketing", "Software", "Training", "Bank and card fees", "Professional fees", "Other"] as const;
export type Category = (typeof CATEGORIES)[number];
export const PAY_METHODS = ["Card", "Bank transfer", "Direct debit", "Cash"] as const;

export interface Cost {
  date: string;
  what: string;
  supplier: string;
  category: Category;
  /** What was paid, VAT and all. */
  pence: number;
  vatPence: number;
  method: string;
  receipt?: string;
  who: string;
  /** Made by an order arriving or a regular cost falling due. */
  source?: string;
}

export interface Regular {
  id: string;
  what: string;
  supplier: string;
  category: Category;
  pence: number;
  vatPence: number;
  method: string;
  every: "week" | "month" | "quarter" | "year";
  start: string;
  /** How many have been recorded. */
  posted: number;
}

export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const last = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last), 12)).toISOString().slice(0, 10);
}

/** Counted from the first one, so a cost on the 31st goes back to the 31st after February. */
export const regularDate = (r: Pick<Regular, "every" | "start">, n: number) => (r.every === "week" ? addDays(r.start, 7 * n) : addMonths(r.start, n * { month: 1, quarter: 3, year: 12 }[r.every]));

export const listRegular = async () => (await getRow<{ items: Regular[] }>("settings", "regular"))?.data.items ?? [];

/** Records every regular cost that has fallen due. Each has a fixed id, so running twice adds nothing. */
export async function postRegular(day = today()): Promise<number> {
  let added = 0;
  for (const r of await listRegular()) {
    let n = r.posted;
    for (; n < r.posted + 60 && regularDate(r, n) <= day; n++) {
      const date = regularDate(r, n);
      const { what, supplier, category, pence, vatPence, method } = r;
      try {
        await insertRow<Cost>("costs", `regular-${r.id}-${date}`, { date, what, supplier, category, pence, vatPence, method, who: "Regular cost", source: "regular" });
        added++;
      } catch (e) {
        if (!(e instanceof AlreadyExistsError)) throw e;
      }
    }
    if (n > r.posted) await updateRow<{ items: Regular[] }>("settings", "regular", (s) => ({ items: s.items.map((x) => (x.id === r.id ? { ...x, posted: Math.max(x.posted, n) } : x)) }));
  }
  return added;
}

export interface Income {
  date: string;
  what: string;
  customer: string;
  ref: string;
  pence: number;
  vatPence: number;
}

export interface Books {
  jobs: Job[];
  invoices: Row<Invoice>[];
  costs: Row<Cost>[];
  money: MoneySettings;
}

/** What's been earned, dated when the work was done. A visit on an invoice counts once, as the visit. */
export function incomeOf({ jobs, invoices, money }: Pick<Books, "jobs" | "invoices" | "money">): Income[] {
  const inside = (pence: number, date: string) => (vatOn(money, date) ? Math.round(pence / 6) : 0);
  const visits = jobs.flatMap((j): Income[] => {
    const late = j.status === "cancelled";
    if (!late && j.status !== "done") return [];
    const pence = (late ? (j.paid?.pence ?? 0) : jobTotal(j)) - (j.paid?.refundedPence ?? 0);
    if (!pence) return [];
    const date = late ? j.paid!.at.slice(0, 10) : j.date;
    return [{ date, what: late ? "Late cancellation fee" : "Visit", customer: j.customer.name, ref: j.reference, pence, vatPence: inside(pence, date) }];
  });
  const billed = invoices.filter(({ data: i }) => i.status === "sent" && !i.jobs.length).map(({ data: i }): Income => {
    const { total, vat } = totals(i);
    return { date: i.date, what: i.title || "Invoice", customer: i.customer.company || i.customer.name, ref: i.number ?? "", pence: total, vatPence: vat };
  });
  const refunds = invoices.flatMap(({ data: i }) => (i.refunds ?? []).map((r): Income => {
    const { total, vat } = totals(i);
    return { date: r.at.slice(0, 10), what: "Refund", customer: i.customer.company || i.customer.name, ref: i.number ?? "", pence: -r.pence, vatPence: total ? -Math.round((vat * r.pence) / total) : 0 };
  }));
  return [...visits, ...billed, ...refunds].sort((a, b) => b.date.localeCompare(a.date));
}

export function profitAndLoss(books: Books, from: string, to: string) {
  const within = (d: string) => d >= from && d <= to;
  const income = incomeOf(books).filter((i) => within(i.date));
  const costs = books.costs.map((c) => c.data).filter((c) => within(c.date));
  const reclaim = (c: Cost) => (vatOn(books.money, c.date) ? c.vatPence : 0);
  const byCategory = new Map<Category, number>();
  for (const c of costs) byCategory.set(c.category, (byCategory.get(c.category) ?? 0) + c.pence - reclaim(c));
  const vatOut = income.reduce((n, i) => n + i.vatPence, 0);
  const vatIn = costs.reduce((n, c) => n + reclaim(c), 0);
  const inPence = income.reduce((n, i) => n + i.pence, 0) - vatOut;
  const outPence = costs.reduce((n, c) => n + c.pence, 0) - vatIn;
  return { inPence, outPence, profit: inPence - outPence, vatOut, vatIn, byCategory: [...byCategory].sort((a, b) => b[1] - a[1]), visits: income.filter((i) => i.what === "Visit").length };
}

/** Turnover for the VAT threshold: the last 12 months, before VAT. */
export const yearTurnover = (books: Books, day = today()) => profitAndLoss(books, addDays(addMonths(day, -12), 1), day).inPence;

export interface Owed {
  who: string;
  what: string;
  href: string;
  pence: number;
  since: string;
  overdue: boolean;
  invoiceId?: string;
}

/** Everyone who owes us money, oldest first. */
export function owedList({ jobs, invoices }: Pick<Books, "jobs" | "invoices">, day = today()): Owed[] {
  const refs = byRef(jobs);
  const live = invoices.filter((i) => i.data.status === "sent");
  const billed = new Set(live.flatMap((i) => i.data.jobs));
  const direct = jobs.filter((j) => amountDue(j) > 0 && !billed.has(j.reference)).map((j): Owed => ({ who: j.customer.name, what: `Visit ${j.reference}`, href: `/admin/jobs/${j.reference}`, pence: amountDue(j), since: j.date, overdue: j.date < addDays(day, -7) }));
  const invoiced = live.flatMap(({ id, data: i }): Owed[] => {
    const { left, state } = invoiceState(id, i, refs, day);
    return left ? [{ who: i.customer.company || i.customer.name, what: i.number!, href: `/admin/invoices/${id}`, pence: left, since: i.due, overdue: state === "overdue", invoiceId: id }] : [];
  });
  return [...direct, ...invoiced].sort((a, b) => a.since.localeCompare(b.since));
}

export const monthRange = (month: string): [string, string] => [`${month}-01`, addDays(addMonths(`${month}-01`, 1), -1)];

/** The numbers worth watching each week, over the last 28 days. */
export function pulse(jobs: Job[], day = today()) {
  const from = addDays(day, -27);
  const done = jobs.filter((j) => j.status === "done");
  const recent = done.filter((j) => j.date >= from && j.date <= day);
  const vanDays = new Set(recent.map((j) => `${j.date}:${j.assignedTo ?? ""}`)).size;
  const year = done.filter((j) => j.date > addMonths(day, -12));
  const visits = new Map<string, Set<string>>();
  for (const j of year) visits.set(j.customer.email, (visits.get(j.customer.email) ?? new Set()).add(j.date));
  const ahead = jobs.filter((j) => j.status === "confirmed" && j.date >= day && j.date <= addDays(day, 28));
  return {
    vanDays,
    hoursPerDay: vanDays ? recent.reduce((n, j) => n + j.minutes, 0) / 60 / vanDays : 0,
    takePerDay: vanDays ? Math.round(recent.reduce((n, j) => n + jobTotal(j), 0) / vanDays) : 0,
    average: recent.length ? Math.round(recent.reduce((n, j) => n + jobTotal(j), 0) / recent.length) : 0,
    businessDays: new Set(ahead.filter((j) => j.place === "workplace" || j.source === "fleet").map((j) => j.date)).size,
    returning: visits.size ? Math.round(([...visits.values()].filter((d) => d.size > 1).length / visits.size) * 100) : 0,
    customers: visits.size,
  };
}

export { gbp };

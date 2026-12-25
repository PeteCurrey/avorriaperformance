import { unreadForTeam, type ClientRecord } from "@/lib/control/clients";
import { isLow, type StockItem, type VanCheck } from "@/lib/control/field";
import { byTime, type Job } from "@/lib/control/jobs";
import { gbp, owedList, quoteOpen, VAT_THRESHOLD, yearTurnover, type Quote } from "@/lib/control/money";
import { isLive, openBooks, openTasks, type Lead, type Order, type Renewal, type Task } from "@/lib/control/office";
import { addDays, today } from "@/lib/control/settings";
import { can, isOff, type Staff, type StaffRecord } from "@/lib/control/staff";
import { listAll, listRows, type Collection, type Row } from "@/lib/control/store";
import { listIntake } from "@/lib/intake";
import { niceDate } from "@/lib/dates";

/** One thing that needs a person. Worked out from the records, never by AI, so nothing is made up or missed. */
export interface Signal {
  /** Today already shows these in full, with their buttons. */
  onToday?: boolean;
  /** 1 needs doing now, 2 today, 3 soon. */
  level: 1 | 2 | 3;
  text: string;
  detail: string;
  href: string;
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const names = (list: string[]) => `${list.slice(0, 3).join(", ")}${list.length > 3 ? ` and ${list.length - 3} more` : ""}`;
const short = (iso: string) => niceDate(iso, { day: "numeric", month: "short" });

/** A list that's still empty because its table isn't ready shouldn't take the whole page down. */
const soft = <T,>(collection: Collection): Promise<Row<T>[]> => listAll<T>(collection).catch(() => []);

export async function signalsFor(staff: Staff, day = today()): Promise<Signal[]> {
  const jobsAll = can(staff, "jobs_all");
  const money = can(staff, "money");
  const talk = can(staff, "enquiries");
  const [jobs, team, books, tasks, leads, quotes, stock, orders, renewals, vans, enquiries, clients] = await Promise.all([
    jobsAll ? listAll<Job>("jobs") : [],
    jobsAll ? listRows<StaffRecord>("staff") : [],
    money ? openBooks().catch(() => null) : null,
    soft<Task>("tasks"),
    talk ? soft<Lead>("leads") : [],
    money ? soft<Quote>("quotes") : [],
    jobsAll ? soft<StockItem>("stock") : [],
    money ? soft<Order>("orders") : [],
    jobsAll ? soft<Renewal>("renewals") : [],
    jobsAll ? listRows<VanCheck>("vanchecks", 60).catch(() => []) : [],
    talk ? listIntake("enquiry").catch(() => []) : [],
    talk ? soft<ClientRecord>("clients") : [],
  ]);
  const out: Signal[] = [];
  const add = (level: Signal["level"], text: string, detail: string, href: string, onToday = false) => out.push({ level, text, detail, href, onToday });

  const all = jobs.map((j) => j.data).sort(byTime);
  const waiting = all.filter((j) => j.status === "new" || (j.request && j.status !== "cancelled" && j.status !== "done"));
  if (waiting.length) add(1, `${count(waiting.length, "visit")} to confirm or change`, names(waiting.map((j) => `${j.customer.name}, ${short(j.date)}`)), "/admin/jobs?show=waiting", true);
  const stuck = all.filter((j) => j.status === "confirmed" && j.date < day);
  if (stuck.length) add(1, `${count(stuck.length, "visit")} still open after the day has passed`, names(stuck.map((j) => `${j.customer.name}, ${short(j.date)}`)), "/admin/jobs?show=confirmed", true);
  const ahead = all.filter((j) => j.status === "confirmed" && j.date >= day && j.date <= addDays(day, 7));
  const nobody = ahead.filter((j) => !j.assignedTo || team.some((t) => t.id === j.assignedTo && isOff(t.data, j.date)));
  if (nobody.length) add(1, `${count(nobody.length, "visit")} this week with nobody to do ${nobody.length === 1 ? "it" : "them"}`, names(nobody.map((j) => `${j.customer.name}, ${short(j.date)}`)), "/admin/diary");
  const parts = all.filter((j) => j.status !== "done" && j.status !== "cancelled" && j.parts.some((p) => p.status === "asked"));
  if (parts.length) add(2, `${count(parts.length, "customer")} still to answer about parts`, names(parts.map((j) => j.customer.name)), `/admin/jobs/${parts[0].reference}`);
  const broken = vans.filter((v) => v.data.problems.length && !v.data.sorted);
  if (broken.length) add(1, count(broken.length, "van problem"), names(broken.map((v) => `${v.data.van}: ${v.data.problems.join(", ")}`)), "/admin/stock", true);

  const newEnquiries = enquiries.filter((e) => e.status === "new");
  if (newEnquiries.length) add(newEnquiries.some((e) => e.createdAt < new Date(Date.now() - 86_400_000).toISOString()) ? 1 : 2, `${count(newEnquiries.length, "enquiry", "enquiries")} to answer`, `The oldest came in on ${short(newEnquiries.at(-1)!.createdAt)}`, "/admin/enquiries");
  const unread = clients.filter((c) => unreadForTeam(c.data));
  if (unread.length) add(2, `${count(unread.length, "client")} waiting for a reply`, names(unread.map((c) => c.data.name || c.data.email)), "/admin/messages");
  const follow = leads.filter((l) => isLive(l.data) && l.data.nextDate && l.data.nextDate <= day);
  if (follow.length) add(2, `${count(follow.length, "sale")} to follow up`, names(follow.map((l) => l.data.customer.company || l.data.customer.name)), "/admin/sales");

  const mine = openTasks(tasks).filter((t) => (!t.data.owner || t.data.owner === staff.id) && t.data.due && t.data.due <= day);
  if (mine.length) add(2, `${count(mine.length, "task")} due`, names(mine.map((t) => t.data.what)), "/admin/tasks");

  if (books) {
    const late = owedList(books, day).filter((o) => o.overdue);
    if (late.length) add(2, `${gbp(late.reduce((n, o) => n + o.pence, 0))} is late being paid`, names(late.map((o) => `${o.who}, ${gbp(o.pence)}`)), "/admin/invoices");
    if (!books.money.vat) {
      const turnover = yearTurnover(books, day);
      if (turnover >= VAT_THRESHOLD * 0.8) add(turnover >= VAT_THRESHOLD ? 1 : 3, turnover >= VAT_THRESHOLD ? "You've passed the VAT threshold" : "You're close to the VAT threshold", `${gbp(turnover)} in the last 12 months. You have to register at ${gbp(VAT_THRESHOLD)}, so speak to your accountant.`, "/admin/money");
    }
  }
  const accepted = quotes.filter((q) => q.data.status === "accepted" && !q.data.invoiceId);
  if (accepted.length) add(2, `${count(accepted.length, "accepted quote")} to invoice`, names(accepted.map((q) => q.data.customer.company || q.data.customer.name)), "/admin/sales");
  const ending = quotes.filter((q) => quoteOpen(q.data, day) && q.data.until <= addDays(day, 5));
  if (ending.length) add(3, `${count(ending.length, "quote")} about to run out`, names(ending.map((q) => `${q.data.number}, ${q.data.customer.company || q.data.customer.name}`)), "/admin/sales");

  const low = stock.filter((s) => isLow(s.data));
  const coming = new Set(orders.filter((o) => o.data.status === "ordered" || o.data.status === "draft").flatMap((o) => o.data.lines.filter((l) => l.got < l.qty).map((l) => l.stockId)));
  const toOrder = low.filter((s) => !coming.has(s.id));
  if (toOrder.length) add(toOrder.some((s) => s.data.quantity <= 0) ? 2 : 3, `${count(toOrder.length, "part")} to reorder`, names(toOrder.map((s) => s.data.name)), money ? "/admin/orders" : "/admin/stock");
  for (const { data: r } of renewals) {
    if (r.due <= addDays(day, r.remindDays)) add(r.due < day ? 1 : r.due <= addDays(day, 7) ? 2 : 3, `${r.what}${r.about ? ` for ${r.about}` : ""} ${r.due < day ? "has run out" : r.due === day ? "is due today" : `is due ${short(r.due)}`}`, r.note, "/admin/renewals");
  }
  return out.sort((a, b) => a.level - b.level);
}

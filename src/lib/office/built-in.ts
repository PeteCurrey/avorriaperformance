import { readDate } from "@/lib/chat/guide";
import { Stop } from "@/lib/control/form";
import { addMonths, monthRange } from "@/lib/control/money";
import { addDays, today } from "@/lib/control/settings";
import type { Staff } from "@/lib/control/staff";
import { propose } from "@/lib/office/proposals";
import { mayUse, runLookup, type ToolName } from "@/lib/office/tools";
import type { OfficeReply } from "@/lib/office/types";

/** Answers the everyday questions from the same lookups, for when AI is off, busy or has hit its limit. */

function period(text: string, day: string): [string, string] {
  const month = day.slice(0, 7);
  if (/last month/.test(text)) return monthRange(addMonths(`${month}-01`, -1).slice(0, 7));
  if (/last week/.test(text)) return [addDays(day, -7), addDays(day, -1)];
  if (/this week|7 days/.test(text)) return [addDays(day, -6), day];
  if (/\byear\b|12 months/.test(text)) return [addDays(addMonths(day, -12), 1), day];
  if (/quarter|3 months|three months/.test(text)) return [addDays(addMonths(day, -3), 1), day];
  return [monthRange(month)[0], day];
}

const RULES: Array<[RegExp, ToolName, (text: string, day: string) => unknown]> = [
  [/\bow(e|es|ed|ing)\b|unpaid|overdue|late pay|chase/, "who_owes", () => ({})],
  [/profit|earn|made|making|turnover|income|spen[dt]|costs?\b|money|vat\b|takings/, "money_report", (t, d) => (([from, to]) => ({ from, to }))(period(t, d))],
  [/reorder|stock|\bparts?\b|supplier|running low|on order/, "stock_and_suppliers", (t) => ({ low_only: /low|reorder|need|buy/.test(t) })],
  [/enquir|message|inbox/, "enquiries", () => ({})],
  [/free|available|fit (someone|them|a) in|\bslots?\b/, "free_times", (t, d) => ({ date: readDate(t, d) ?? addDays(d, 1) })],
  [/quote|\bsales?\b|\bleads?\b|pipeline/, "sales", () => ({})],
  [/task|to do|to-do|renew|\bmot\b|insurance|certificate/, "tasks_and_renewals", () => ({})],
  [/quiet|haven't (been|booked)|lapsed|not been back/, "find_customers", () => ({ quiet_months: 6 })],
  [/customers?/, "find_customers", () => ({})],
  [/average|per day|van day|busy|numbers/, "weekly_numbers", () => ({})],
  [/visit|diary|booked|booking|schedule|\bjobs?\b|tomorrow|this week/, "find_visits", (t, d) => {
    const on = readDate(t, d) ?? (/today/.test(t) ? d : undefined);
    return on ? { from: on, to: on } : { from: d, to: addDays(d, 7) };
  }],
];

export async function builtInReply(said: string, staff: Staff, day = today()): Promise<OfficeReply> {
  const text = said.trim().toLowerCase();
  const remind = said.trim().match(/^(?:please )?(?:remind (?:me|us) to|add a task(?: to|:)?|task:)\s+(.{3,})$/i);
  if (remind) {
    const due = readDate(remind[1], day) ?? (/\btoday\b/i.test(remind[1]) ? day : undefined);
    try {
      return { text: "Here it is. Check it, then add it.", cards: [await propose(staff, "task", { what: remind[1].replace(/[.!]+$/, "").replace(/^./, (c) => c.toUpperCase()).slice(0, 200), ...(due ? { due } : {}) })], source: "built-in" };
    } catch (error) {
      if (!(error instanceof Stop)) throw error;
    }
  }
  const rule = RULES.find(([words, tool]) => words.test(text) && mayUse(staff, tool));
  if (rule) return { text: await runLookup(rule[1], rule[2](text, day), staff), cards: [], source: "built-in" };
  const general = /how|what|where|morning|hello|hi\b|help|today|now|first/.test(text);
  return { text: `${general ? "" : "I didn't follow that one, but here's where things stand. You can ask me about visits, free times, money, who owes you, sales, stock, enquiries, customers and tasks.\n\n"}${await runLookup("business_snapshot", {}, staff)}`, cards: [], source: "built-in" };
}

import type { Metadata } from "next";
import Link from "next/link";
import { QUOTE_TAG, RowLink, Stats, Tag } from "@/components/admin/office";
import { Box, Empty, Title } from "@/components/admin/ui";
import { gbp, quoteOpen, totals, type Quote } from "@/lib/control/money";
import { isLive, STAGES, type Lead, type Stage } from "@/lib/control/office";
import { today } from "@/lib/control/settings";
import { can, requireStaff } from "@/lib/control/staff";
import { listAll } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Sales" };

const short = (iso: string) => niceDate(iso, { day: "numeric", month: "short" });

export default async function SalesPage() {
  const staff = await requireStaff("enquiries", "money");
  const [talk, money] = [can(staff, "enquiries"), can(staff, "money")];
  const [leads, quotes] = await Promise.all([talk ? listAll<Lead>("leads") : [], money ? listAll<Quote>("quotes") : []]);
  const day = today();
  const live = leads.filter((l) => isLive(l.data)).sort((a, b) => (a.data.nextDate || "9999").localeCompare(b.data.nextDate || "9999"));
  const closed = leads.filter((l) => !isLive(l.data));
  const won = closed.filter((l) => l.data.stage === "won").length;
  const waiting = quotes.filter((q) => quoteOpen(q.data, day));
  return (
    <>
      <Title sub="Businesses and bigger jobs you're trying to win, and the quotes you've sent." action={<div className="flex flex-wrap gap-3">{money && <Link href="/admin/quotes/new" className="btn btn-outline">New quote</Link>}{talk && <Link href="/admin/sales/new" className="btn btn-primary">Add a sale</Link>}</div>}>Sales</Title>
      <Stats items={[
        ...(talk ? [{ label: "Being worked on", value: live.length }, { label: "Worth a year, if won", value: gbp(live.reduce((n, l) => n + l.data.valuePence, 0)) }, { label: "Won", value: closed.length ? `${Math.round((won / closed.length) * 100)}%` : "None yet", note: closed.length ? `${won} of ${closed.length} closed` : undefined }] : []),
        ...(money ? [{ label: "Quotes waiting", value: gbp(waiting.reduce((n, q) => n + totals(q.data).total, 0)), note: `${waiting.length} sent` }] : []),
      ]} />
      <div className="grid gap-6">
        {talk && (["new", "talking", "quoted"] as Stage[]).map((stage) => {
          const these = live.filter((l) => l.data.stage === stage);
          return (
            <Box key={stage} title={`${STAGES[stage]} (${these.length})`}>
              {these.length === 0 && <Empty>{stage === "new" ? "Nothing new. Turn an enquiry into a sale from the Enquiries page, or add one here." : "None."}</Empty>}
              <ul>{these.map(({ id, data: l }) => <RowLink key={id} href={`/admin/sales/${id}`} main={l.customer.company || l.customer.name} sub={l.next ? `${l.next}${l.nextDate ? `, ${short(l.nextDate)}` : ""}` : "No next step set"} end={<>{l.nextDate && l.nextDate <= day && <Tag tone={l.nextDate < day ? "bad" : "wait"}>{l.nextDate < day ? "Follow-up late" : "Today"}</Tag>}{l.valuePence > 0 && <span>{gbp(l.valuePence)}</span>}</>} />)}</ul>
            </Box>
          );
        })}
        {money && (
          <Box title="Quotes">
            {quotes.length === 0 && <Empty>No quotes yet.</Empty>}
            <ul>{quotes.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 60).map(({ id, data: q }) => {
              const [tone, label] = QUOTE_TAG[q.status];
              const out = q.status === "sent" && !quoteOpen(q, day);
              return <RowLink key={id} href={`/admin/quotes/${id}`} main={`${q.customer.company || q.customer.name}, ${q.title || q.number}`} sub={`${q.number}. Good until ${short(q.until)}`} end={<><Tag tone={out ? "quiet" : tone}>{out ? "Run out" : q.invoiceId ? "Invoiced" : label}</Tag><span>{gbp(totals(q).total)}</span></>} />;
            })}</ul>
          </Box>
        )}
        {closed.length > 0 && <details className="rounded-card border border-line bg-raised p-5"><summary className="cursor-pointer">Won and lost ({closed.length})</summary><ul className="mt-4">{closed.map(({ id, data: l }) => <RowLink key={id} href={`/admin/sales/${id}`} main={l.customer.company || l.customer.name} end={<Tag tone={l.stage === "won" ? "good" : "quiet"}>{STAGES[l.stage]}</Tag>} />)}</ul></details>}
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { invoiceAction, invoiceVisitsAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { INVOICE_TAG, RowLink, Stats, Tag } from "@/components/admin/office";
import { Box, Empty, Title } from "@/components/admin/ui";
import { amountDue, type Job } from "@/lib/control/jobs";
import { byRef, gbp, invoiceState, owedList } from "@/lib/control/money";
import { openBooks } from "@/lib/control/office";
import { addDays, today } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Invoices" };

const short = (iso: string) => niceDate(iso, { day: "numeric", month: "short", year: "numeric" });

export default async function InvoicesPage() {
  await requireStaff("money");
  const books = await openBooks();
  const day = today();
  const refs = byRef(books.jobs);
  const owed = owedList(books, day);
  const late = owed.filter((o) => o.overdue);
  const list = books.invoices.map((i) => ({ ...i, ...invoiceState(i.id, i.data, refs, day) })).sort((a, b) => (b.data.number ?? "~").localeCompare(a.data.number ?? "~"));
  const billed = new Set(books.invoices.filter((i) => i.data.status !== "void").flatMap((i) => i.data.jobs));
  const unbilled = new Map<string, Job[]>();
  for (const j of books.jobs.filter((x) => x.status === "done" && amountDue(x) > 0 && !billed.has(x.reference)).sort((a, b) => a.date.localeCompare(b.date))) unbilled.set(j.customer.email, [...(unbilled.get(j.customer.email) ?? []), j]);
  const chase = list.filter((i) => i.state === "overdue");
  return (
    <>
      <Title sub="What you've billed, what's been paid and who to chase." action={<Link href="/admin/invoices/new" className="btn btn-primary">New invoice</Link>}>Invoices</Title>
      <Stats items={[
        { label: "Owed to you", value: gbp(owed.reduce((n, o) => n + o.pence, 0)), note: `${owed.length} to be paid` },
        { label: "Late", value: gbp(late.reduce((n, o) => n + o.pence, 0)), note: late.length ? `The oldest from ${short(late[0].since)}` : "Nothing late" },
        { label: "Finished, not billed", value: gbp([...unbilled.values()].flat().reduce((n, j) => n + amountDue(j), 0)) },
        { label: "Drafts", value: list.filter((i) => i.state === "draft").length },
      ]} />
      <div className="grid gap-6">
        {chase.length > 0 && (
          <Box title="To chase" className="border-l-4 border-l-livery">
            <ul>{chase.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-3">
                <span><Link href={`/admin/invoices/${i.id}`} className="underline underline-offset-4">{i.data.customer.company || i.data.customer.name}, {i.data.number}</Link><span className="block text-sm text-muted">{gbp(i.left)}, due {short(i.data.due)}.{i.data.chasedAt ? ` Reminded ${short(i.data.chasedAt)}.` : ""}</span></span>
                {i.data.chasedAt && i.data.chasedAt.slice(0, 10) > addDays(day, -5) ? <span className="text-sm text-muted">Reminded lately</span> : <ActionForm action={invoiceAction.bind(null, i.id)}><SubmitButton kind="outline" name="do" value="chase">Send a reminder</SubmitButton></ActionForm>}
              </li>
            ))}</ul>
          </Box>
        )}
        {unbilled.size > 0 && (
          <Box title="Finished visits to bill">
            <p className="mb-4 text-muted">Most customers pay from their visit page. For anyone who needs an invoice, such as a business, tick their visits and put them on one.</p>
            {[...unbilled.values()].map((jobs) => (
              <ActionForm key={jobs[0].customer.email} action={invoiceVisitsAction} className="flex flex-wrap items-end justify-between gap-4 border-t border-line py-4">
                <fieldset className="min-w-0"><legend>{jobs[0].customer.name}</legend>{jobs.map((j) => <label key={j.reference} className="flex min-h-11 items-center gap-3"><input type="checkbox" name="visit" value={j.reference} defaultChecked className="h-5 w-5 shrink-0 accent-[var(--accent)]" /> {short(j.date)}, {j.reference}, {gbp(amountDue(j))}</label>)}</fieldset>
                <SubmitButton kind="outline">Make an invoice</SubmitButton>
              </ActionForm>
            ))}
          </Box>
        )}
        <Box title="All invoices">
          {list.length === 0 && <Empty>None yet.</Empty>}
          <ul>{list.slice(0, 200).map((i) => <RowLink key={i.id} href={`/admin/invoices/${i.id}`} main={`${i.data.customer.company || i.data.customer.name}${i.data.title ? `, ${i.data.title}` : ""}`} sub={i.data.number ? `${i.data.number}, ${short(i.data.date)}` : "Not issued yet"} end={<><Tag tone={INVOICE_TAG[i.state][0]}>{INVOICE_TAG[i.state][1]}</Tag><span>{gbp(i.total)}</span></>} />)}</ul>
        </Box>
      </div>
    </>
  );
}

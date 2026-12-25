import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { inviteClientAction } from "@/app/admin/(desk)/actions";
import { addTaskAction, customerNoteAction, customerTagsAction, deleteCustomerNoteAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Back, INVOICE_TAG, QUOTE_TAG, RowLink, Stats, Tag, when } from "@/components/admin/office";
import { Box, Empty, JobRow, Labelled, Title } from "@/components/admin/ui";
import { getCustomer, spentBy } from "@/lib/control/customers";
import { amountDue } from "@/lib/control/jobs";
import { byRef, gbp, invoiceState, owedList, totals } from "@/lib/control/money";
import { STAGES } from "@/lib/control/office";
import { can, requireStaff } from "@/lib/control/staff";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Customer" };

const KIND = { note: "Note", call: "Call", email: "Email", visit: "Visit" };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff("customers");
  const { id } = await params;
  const c = await getCustomer(id);
  if (!c) notFound();
  const { party: p, jobs, file, account } = c;
  const [money, talk, reports] = [can(staff, "money"), can(staff, "enquiries"), can(staff, "reports")];
  const done = jobs.filter((j) => j.status === "done");
  const refs = byRef(jobs);
  const owed = money ? owedList({ jobs, invoices: c.invoices }).reduce((n, o) => n + o.pence, 0) : jobs.reduce((n, j) => n + amountDue(j), 0);
  const bikes = new Map(jobs.flatMap((j) => j.bikes).map((b) => [b.name.toLowerCase(), b]));
  for (const b of jobs.flatMap((j) => j.bikes)) if (b.passportId) bikes.set(b.name.toLowerCase(), b);
  return (
    <>
      <Back href="/admin/customers">Customers</Back>
      <Title sub={<>{p.company && <>{p.company}. </>}{file.tags.map((t) => <span key={t} className="mr-2"><Tag>{t}</Tag></span>)}</>} action={money && <div className="flex flex-wrap gap-3"><Link href={`/admin/quotes/new?customer=${id}`} className="btn btn-outline">Write a quote</Link><Link href={`/admin/invoices/new?customer=${id}`} className="btn btn-outline">Make an invoice</Link></div>}>{p.name}</Title>
      <Stats items={[{ label: "Visits done", value: done.length }, ...(reports ? [{ label: "Spent with you", value: gbp(spentBy(c)) }, { label: "Average visit", value: done.length ? gbp(Math.round(spentBy(c) / done.length)) : "None yet" }] : []), ...(reports || money ? [{ label: "Owes you", value: gbp(owed) }] : [])]} />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-6">
          <Box title="Notes">
            <ActionForm action={customerNoteAction.bind(null, p.email)} reset className="mb-5 grid gap-4 sm:grid-cols-[1fr_9rem]">
              <Labelled id="what" label="Add a note"><textarea id="what" name="what" rows={3} required maxLength={2000} placeholder="What was said or agreed" className="field" /></Labelled>
              <div className="grid content-start gap-4"><Labelled id="kind" label="Type"><select id="kind" name="kind" className="field">{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Labelled><SubmitButton>Add</SubmitButton></div>
            </ActionForm>
            {file.notes.length === 0 && <Empty>No notes yet.</Empty>}
            <ul>{file.notes.map((n) => <li key={n.at} className="flex items-start justify-between gap-4 border-t border-line py-3"><span className="min-w-0 [overflow-wrap:anywhere]"><span className="whitespace-pre-line">{n.what}</span><span className="block text-sm text-muted">{KIND[n.kind]}, {n.who}, {when(n.at)}</span></span><ActionForm action={deleteCustomerNoteAction.bind(null, p.email, n.at)} confirm="Delete this note? This can't be undone."><button className="min-h-11 text-sm text-muted underline underline-offset-4">Delete</button></ActionForm></li>)}</ul>
          </Box>
          <Box title="Visits">{jobs.length ? <ul>{jobs.map((j) => <JobRow key={j.reference} job={j} />)}</ul> : <Empty>None yet.</Empty>}</Box>
          {money && (c.quotes.length > 0 || c.invoices.length > 0) && <Box title="Quotes and invoices"><ul>
            {c.invoices.map((i) => { const s = invoiceState(i.id, i.data, refs); return <RowLink key={i.id} href={`/admin/invoices/${i.id}`} main={i.data.number ? `Invoice ${i.data.number}` : "Draft invoice"} sub={i.data.title} end={<><Tag tone={INVOICE_TAG[s.state][0]}>{INVOICE_TAG[s.state][1]}</Tag>{gbp(s.total)}</>} />; })}
            {c.quotes.map((q) => <RowLink key={q.id} href={`/admin/quotes/${q.id}`} main={`Quote ${q.data.number}`} sub={q.data.title} end={<><Tag tone={QUOTE_TAG[q.data.status][0]}>{QUOTE_TAG[q.data.status][1]}</Tag>{gbp(totals(q.data).total)}</>} />)}
          </ul></Box>}
          {talk && c.leads.length > 0 && <Box title="Sales"><ul>{c.leads.map((l) => <RowLink key={l.id} href={`/admin/sales/${l.id}`} main={l.data.what.slice(0, 120)} end={<Tag>{STAGES[l.data.stage]}</Tag>} />)}</ul></Box>}
        </div>
        <div className="grid content-start gap-6">
          <Box title="Contact">
            <p><a href={`mailto:${p.email}`} className="inline-block py-2 underline underline-offset-4 [overflow-wrap:anywhere]">{p.email}</a></p>
            {p.phone && <p><a href={`tel:${p.phone}`} className="inline-block py-2 underline underline-offset-4">{p.phone}</a></p>}
            {p.address && <p className="mt-2 whitespace-pre-line text-muted">{p.address}</p>}
            <div className="mt-4 flex flex-wrap items-start gap-3">{account && talk && <Link href={`/admin/messages/${id}`} className="btn btn-outline">Message</Link>}<ActionForm action={inviteClientAction.bind(null, p.email)}><SubmitButton kind="outline">{account ? "Send a password link" : "Send an account link"}</SubmitButton></ActionForm></div>
          </Box>
          <Box title="Bikes">{bikes.size ? <ul>{[...bikes.values()].map((b) => <li key={b.name} className="border-t border-line py-3">{b.passportId ? <Link href={`/passport/${b.passportId}`} className="underline underline-offset-4">{b.name}</Link> : b.name}{b.dueDate && <span className="block text-sm text-muted">Due {niceDate(b.dueDate)}</span>}</li>)}</ul> : <Empty>None yet.</Empty>}</Box>
          <Box title="Tags"><ActionForm action={customerTagsAction.bind(null, p.email)} className="grid gap-3"><Labelled id="tags" label="Separate them with commas"><input id="tags" name="tags" defaultValue={file.tags.join(", ")} placeholder="Business, commuter, club" className="field" /></Labelled><div><SubmitButton kind="outline">Save</SubmitButton></div></ActionForm></Box>
          <Box title="Set a task"><ActionForm action={addTaskAction.bind(null, { label: p.name, href: `/admin/customers/${id}` })} reset className="grid gap-4"><Labelled id="t-what" label="What needs doing"><input id="t-what" name="what" required maxLength={200} className="field" /></Labelled><Labelled id="t-due" label="By (optional)"><input id="t-due" name="due" type="date" className="field" /></Labelled><div><SubmitButton kind="outline">Add</SubmitButton></div></ActionForm></Box>
        </div>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addTaskAction, changeLeadAction, leadCustomerAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Back, Marks, PartyFields, QUOTE_TAG, RowLink, Tag } from "@/components/admin/office";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { clientId } from "@/lib/control/clients";
import { gbp, totals, type Quote } from "@/lib/control/money";
import { STAGES, type Lead } from "@/lib/control/office";
import { can, requireStaff } from "@/lib/control/staff";
import { getRow, listAll } from "@/lib/control/store";

export const metadata: Metadata = { title: "Sale" };

export default async function SalePage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff("enquiries");
  const { id } = await params;
  const row = await getRow<Lead>("leads", id);
  if (!row) notFound();
  const l = row.data;
  const money = can(staff, "money");
  const quotes = money ? (await listAll<Quote>("quotes")).filter((q) => q.data.leadId === id) : [];
  const who = l.customer.company || l.customer.name;
  return (
    <>
      <Back href="/admin/sales">Sales</Back>
      <Title sub={[l.customer.company && l.customer.name, l.source].filter(Boolean).join(". ")} action={money && <Link href={`/admin/quotes/new?lead=${id}`} className="btn btn-primary">Write a quote</Link>}>{who}</Title>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-6">
          <Box title="Where it's up to">
            <ActionForm action={changeLeadAction.bind(null, id)} className="grid gap-4 sm:grid-cols-2"><Fragment key={row.version}>
              <Labelled id="stage" label="Stage"><select id="stage" name="stage" defaultValue={l.stage} className="field">{Object.entries(STAGES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Labelled>
              <Labelled id="value" label="Worth a year (£)"><input id="value" name="value" inputMode="decimal" defaultValue={l.valuePence ? (l.valuePence / 100).toFixed(2) : ""} className="field" /></Labelled>
              <Labelled id="next" label="Next step"><input id="next" name="next" maxLength={200} defaultValue={l.next} className="field" /></Labelled>
              <Labelled id="nextDate" label="By"><input id="nextDate" name="nextDate" type="date" defaultValue={l.nextDate} className="field" /></Labelled>
              <div className="sm:col-span-2"><Labelled id="what" label="What they're after"><textarea id="what" name="what" rows={4} required maxLength={1500} defaultValue={l.what} className="field" /></Labelled></div>
              <div className="sm:col-span-2"><Labelled id="note" label="What happened (optional)"><textarea id="note" name="note" rows={2} maxLength={1000} className="field" /></Labelled></div>
              <div className="sm:col-span-2"><SubmitButton name="do" value="save">Save</SubmitButton></div>
            </Fragment></ActionForm>
          </Box>
          {money && <Box title="Quotes">{quotes.length ? <ul>{quotes.map(({ id: q, data }) => <RowLink key={q} href={`/admin/quotes/${q}`} main={data.title || data.number} sub={data.number} end={<><Tag tone={QUOTE_TAG[data.status][0]}>{QUOTE_TAG[data.status][1]}</Tag>{gbp(totals(data).total)}</>} />)}</ul> : <Empty>None yet.</Empty>}</Box>}
          <Box title="What's happened"><Marks items={l.history} /></Box>
        </div>
        <div className="grid content-start gap-6">
          <Box title="Contact">
            <p className="flex flex-wrap gap-x-6">{l.customer.email && <a href={`mailto:${l.customer.email}`} className="py-2 underline underline-offset-4 [overflow-wrap:anywhere]">{l.customer.email}</a>}{l.customer.phone && <a href={`tel:${l.customer.phone}`} className="py-2 underline underline-offset-4">{l.customer.phone}</a>}</p>
            {l.customer.email && can(staff, "customers") && <Link href={`/admin/customers/${clientId(l.customer.email)}`} className="btn btn-outline mt-3">Open their record</Link>}
            <details className="mt-4"><summary className="min-h-11 cursor-pointer py-2 text-muted underline underline-offset-4">Change their details</summary><ActionForm action={leadCustomerAction.bind(null, id)} className="mt-3 grid gap-4"><PartyFields party={l.customer} /><div><SubmitButton>Save</SubmitButton></div></ActionForm></details>
          </Box>
          <Box title="Set a task"><ActionForm action={addTaskAction.bind(null, { label: who, href: `/admin/sales/${id}` })} reset className="grid gap-4"><Labelled id="t-what" label="What needs doing"><input id="t-what" name="what" required maxLength={200} className="field" /></Labelled><Labelled id="t-due" label="By (optional)"><input id="t-due" name="due" type="date" className="field" /></Labelled><div><SubmitButton kind="outline">Add</SubmitButton></div></ActionForm></Box>
          <ActionForm action={changeLeadAction.bind(null, id)} confirm={`Delete ${who} from your sales? This can't be undone.`}><SubmitButton kind="outline" name="do" value="delete">Delete this sale</SubmitButton></ActionForm>
        </div>
      </div>
    </>
  );
}

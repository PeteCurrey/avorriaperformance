import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { invoiceAction, saveInvoiceAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { DocForm } from "@/components/admin/DocForm";
import { Back, INVOICE_TAG, Marks, Tag } from "@/components/admin/office";
import { Box, Labelled, Title } from "@/components/admin/ui";
import { InvoicePaper } from "@/components/InvoicePaper";
import { longDate } from "@/components/Paper";
import { getJob, type Job } from "@/lib/control/jobs";
import { byRef, gbp, invoicePath, invoiceState, PAY_METHODS } from "@/lib/control/money";
import { getInvoice } from "@/lib/control/office";
import { today } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";

export const metadata: Metadata = { title: "Invoice" };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("money");
  const { id } = await params;
  const i = await getInvoice(id);
  if (!i) notFound();
  const jobs = (await Promise.all(i.jobs.map(getJob))).filter((j): j is Job => Boolean(j));
  const { state, total, left } = invoiceState(id, i, byRef(jobs));
  const act = invoiceAction.bind(null, id);
  return (
    <>
      <Back href="/admin/invoices">Invoices</Back>
      <Title sub={`${i.customer.company || i.customer.name}. ${gbp(total)}${i.number && state !== "void" ? `, due ${longDate(i.due)}` : ""}.`} action={<Tag tone={INVOICE_TAG[state][0]}>{INVOICE_TAG[state][1]}</Tag>}>{i.number ? `Invoice ${i.number}` : "Draft invoice"}</Title>
      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div>
          {i.status === "draft" ? (
            <DocForm
              action={saveInvoiceAction.bind(null, id)}
              doc={i}
              vat={i.vat}
              save="Save changes"
              locked={i.jobs.length > 0 && <div><p className="mb-3 text-muted">These come from the visits, so change the visit if something's wrong.</p><ul>{i.lines.map((l, n) => <li key={n} className="flex justify-between gap-6 border-t border-line py-3"><span className="min-w-0 [overflow-wrap:anywhere]">{l.text}</span><span>{gbp(l.pence)}</span></li>)}</ul><p className="flex justify-between border-t border-ink py-3 text-xl"><span>Total{i.vat === "included" && ", VAT included"}</span><span>{gbp(total)}</span></p></div>}
            >
              <Labelled id="po" label="Their order number (optional)"><input id="po" name="po" maxLength={60} defaultValue={i.po} className="field" /></Labelled>
            </DocForm>
          ) : <InvoicePaper id={id} invoice={i} jobs={jobs} />}
        </div>
        <div className="grid content-start gap-6">
          <Box title="Next step">
            {state === "draft" && <div className="grid justify-items-start gap-3"><p className="text-muted">Save any changes first. Issuing gives it the next number, and it can't be changed after that.</p><ActionForm action={act} confirm="Issue this invoice and email it? It can't be changed afterwards."><SubmitButton name="do" value="issue">Issue and send</SubmitButton></ActionForm><ActionForm action={act} confirm="Delete this draft?"><SubmitButton kind="outline" name="do" value="delete">Delete</SubmitButton></ActionForm></div>}
            {(state === "owed" || state === "overdue") && (
              <>
                <p className="mb-4">{gbp(left)} still to come.</p>
                <ActionForm action={act} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                  <Labelled id="price" label="They paid (£)"><input id="price" name="price" inputMode="decimal" required readOnly={i.jobs.length > 0} defaultValue={(left / 100).toFixed(2)} className="field" /></Labelled>
                  <Labelled id="date" label="On"><input id="date" name="date" type="date" required defaultValue={today()} max={today()} className="field" /></Labelled>
                  <Labelled id="method" label="By"><select id="method" name="method" defaultValue="Bank transfer" className="field">{PAY_METHODS.map((m) => <option key={m}>{m}</option>)}</select></Labelled>
                  <div className="self-end"><SubmitButton name="do" value="pay">Record the payment</SubmitButton></div>
                </ActionForm>
                <ActionForm action={act} className="mt-5 flex flex-wrap gap-3 border-t border-line pt-5"><SubmitButton kind="outline" name="do" value="send">Send it again</SubmitButton>{state === "overdue" && <SubmitButton kind="outline" name="do" value="chase">Send a reminder</SubmitButton>}</ActionForm>
              </>
            )}
            {i.extra?.map((x) => <p key={x.ref} className="mb-3 border-l-4 border-red-600 pl-3">{gbp(x.pence)} more than was owed came in online on {longDate(x.at.slice(0, 10))}. Refund it in Stripe.</p>)}
            {state === "paid" && <p>Paid in full.</p>}
            {state === "void" && <p>This invoice was voided, so nothing's owed on it.</p>}
            {i.number && <a href={invoicePath(id)} target="_blank" rel="noreferrer" className="mt-3 inline-block py-2 underline underline-offset-4">See what they see</a>}
          </Box>
          {i.jobs.length > 0 && <Box title="Visits">{jobs.map((j) => <Link key={j.reference} href={`/admin/jobs/${j.reference}`} className="block border-t border-line py-3 underline underline-offset-4">{j.reference}, {longDate(j.date)}</Link>)}</Box>}
          <Box title="History"><Marks items={i.history} /></Box>
          {i.status === "sent" && !i.payments.length && state !== "paid" && <details className="rounded-card border border-line bg-raised p-5"><summary className="cursor-pointer">Issued by mistake?</summary><ActionForm action={act} confirm="Void this invoice? Its number stays used, and nothing will be owed on it." className="mt-4 grid gap-4"><Labelled id="reason" label="Why"><input id="reason" name="reason" required maxLength={200} className="field" /></Labelled><div><SubmitButton kind="outline" name="do" value="void">Void it</SubmitButton></div></ActionForm></details>}
        </div>
      </div>
    </>
  );
}

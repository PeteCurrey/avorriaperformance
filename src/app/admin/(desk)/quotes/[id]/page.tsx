import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { quoteAction, saveQuoteAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { DocForm } from "@/components/admin/DocForm";
import { Back, Marks, QUOTE_TAG, Tag } from "@/components/admin/office";
import { Box, Labelled, Title } from "@/components/admin/ui";
import { longDate, Paper } from "@/components/Paper";
import { gbp, getMoney, quoteOpen, quotePath, totals } from "@/lib/control/money";
import { getQuote } from "@/lib/control/office";
import { getSettings } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";

export const metadata: Metadata = { title: "Quote" };

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("money");
  const { id } = await params;
  const [q, money, { business }] = await Promise.all([getQuote(id), getMoney(), getSettings()]);
  if (!q) notFound();
  const act = quoteAction.bind(null, id);
  const who = q.customer.company || q.customer.name;
  const out = q.status === "sent" && !quoteOpen(q);
  return (
    <>
      <Back href={q.leadId ? `/admin/sales/${q.leadId}` : "/admin/sales"}>{q.leadId ? "Back to the sale" : "Sales"}</Back>
      <Title sub={`${who}. ${gbp(totals(q).total)}, good until ${longDate(q.until)}.`} action={<Tag tone={out ? "quiet" : QUOTE_TAG[q.status][0]}>{out ? "Run out" : QUOTE_TAG[q.status][1]}</Tag>}>Quote {q.number}</Title>
      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div>
          {q.status === "draft" ? (
            <DocForm action={saveQuoteAction.bind(null, id, null)} doc={q} vat={q.vat} save="Save changes"><Labelled id="until" label="Good until"><input id="until" name="until" type="date" required defaultValue={q.until} className="field" /></Labelled></DocForm>
          ) : (
            <Paper kind="Quote" number={q.number} facts={[["Good until", longDate(q.until)]]} from={{ ...business, vatNumber: q.vat === "none" ? "" : money.vatNumber }} doc={q} />
          )}
        </div>
        <div className="grid content-start gap-6">
          <Box title="Next step">
            <div className="grid justify-items-start gap-3">
              {q.status === "draft" && <><p className="text-muted">Save any changes first, then send it. They can say yes or no online.</p><ActionForm action={act}><SubmitButton name="do" value="send">Send to {q.customer.name.split(" ")[0]}</SubmitButton></ActionForm><ActionForm action={act} confirm="Delete this draft?"><SubmitButton kind="outline" name="do" value="delete">Delete</SubmitButton></ActionForm></>}
              {q.status === "sent" && !out && <><ActionForm action={act} className="flex flex-wrap gap-3"><SubmitButton name="do" value="accept">They've said yes</SubmitButton><SubmitButton kind="outline" name="do" value="decline">They've said no</SubmitButton><SubmitButton kind="outline" name="do" value="send">Send again</SubmitButton></ActionForm></>}
              {q.status === "accepted" && !q.invoiceId && <><p className="text-muted">Accepted by {q.answeredBy}. Book the work in, then bill it.</p><ActionForm action={act}><SubmitButton name="do" value="invoice">Make the invoice</SubmitButton></ActionForm><Link href="/admin/jobs/new" className="btn btn-outline">Book a visit</Link></>}
              {q.invoiceId && <Link href={`/admin/invoices/${q.invoiceId}`} className="btn btn-primary">Open the invoice</Link>}
              {q.status !== "draft" && !q.invoiceId && <ActionForm action={act} className="flex flex-wrap gap-3 border-t border-line pt-4"><SubmitButton kind="outline" name="do" value="edit">Change it</SubmitButton>{q.status === "sent" && <SubmitButton kind="outline" name="do" value="withdraw">Withdraw it</SubmitButton>}</ActionForm>}
              {q.status !== "draft" && <a href={quotePath(id)} target="_blank" rel="noreferrer" className="py-2 underline underline-offset-4">See what they see</a>}
            </div>
          </Box>
          <Box title="History"><Marks items={q.history} /></Box>
        </div>
      </div>
    </>
  );
}

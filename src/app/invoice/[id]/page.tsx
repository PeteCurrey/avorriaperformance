import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/dash/PrintButton";
import { payInvoiceAction } from "@/app/invoice/[id]/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { InvoicePaper } from "@/components/InvoicePaper";
import { getJob, type Job } from "@/lib/control/jobs";
import { byRef, gbp, invoiceState } from "@/lib/control/money";
import { getInvoice } from "@/lib/control/office";
import { canPayOnline } from "@/lib/control/payments";

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false }, referrer: "same-origin" };
export const dynamic = "force-dynamic";

/** Private to whoever holds the link. A draft isn't theirs to see yet. */
export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string }> }) {
  const { id } = await params;
  const invoice = await getInvoice(id).catch(() => null);
  if (!invoice || invoice.status === "draft") notFound();
  const jobs = (await Promise.all(invoice.jobs.map(getJob))).filter((j): j is Job => Boolean(j));
  const { left } = invoiceState(id, invoice, byRef(jobs));
  const back = Boolean((await searchParams).paid);
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-8 print:max-w-none print:p-0">
      <div className="mb-6 print:hidden"><PrintButton /></div>
      {back && left > 0 && <p role="status" className="mb-6 border-l-4 border-livery pl-3 print:hidden">We're waiting for your payment to come through. It usually takes a few seconds, so refresh this page. Please don't pay twice.</p>}
      <InvoicePaper
        id={id}
        invoice={invoice}
        jobs={jobs}
        pay={left > 0 && !back && canPayOnline() && (
          <div className="mt-4 print:hidden">
            <ActionForm action={payInvoiceAction.bind(null, id)} go><SubmitButton>Pay {gbp(left)} online</SubmitButton></ActionForm>
            <p className="mt-2 text-sm text-muted">By card or straight from your bank, on Stripe's secure page.{invoice.from?.sortCode && " Or send a bank transfer to:"}</p>
          </div>
        )}
      />
    </main>
  );
}

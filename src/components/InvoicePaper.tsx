import type { ReactNode } from "react";
import { longDate, Paper } from "@/components/Paper";
import type { Job } from "@/lib/control/jobs";
import { byRef, gbp, invoiceState, received, type Invoice } from "@/lib/control/money";

export function InvoicePaper({ id, invoice: i, jobs, pay }: { id: string; invoice: Invoice; jobs: Job[]; pay?: ReactNode }) {
  const refs = byRef(jobs);
  const { state, total, left } = invoiceState(id, i, refs);
  const paid = Math.min(total, received(id, i, refs));
  const from = i.from!;
  return (
    <Paper kind="Invoice" number={i.number!} facts={[["Date", longDate(i.date)], ["Due", longDate(i.due)], ...(i.po ? [["Your order", i.po] as [string, string]] : [])]} from={from} doc={i}>
      {state === "void" && <p className="mt-6 border-l-4 border-livery pl-3 text-xl">This invoice has been cancelled. There's nothing to pay.</p>}
      {state === "paid" && <p className="mt-6 border-l-4 border-livery pl-3 text-xl">Paid in full. Thank you.</p>}
      {(state === "owed" || state === "overdue") && (
        <div className="mt-6 border-t border-ink pt-6">
          {paid > 0 && <p>Paid so far: {gbp(paid)}</p>}
          <p className="font-display text-2xl">{gbp(left)} to pay by {longDate(i.due)}</p>
          {pay}
          {from.sortCode && from.account
            ? <dl className="mt-4 grid gap-4 sm:grid-cols-4">{[["Pay to", from.payee || from.legalName], ["Sort code", from.sortCode], ["Account", from.account], ["Use this reference", i.number!]].map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd>{v}</dd></div>)}</dl>
            : !pay && <p className="mt-3 text-muted">Reply to our email and we'll tell you how to pay.</p>}
        </div>
      )}
    </Paper>
  );
}

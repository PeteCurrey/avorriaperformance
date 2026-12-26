import type { ReactNode } from "react";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";
import { totals, type Invoice, type Line, type Party, type VatMode, gbp } from "@/lib/control/money";
import { niceDate } from "@/lib/dates";

export const FULL = { day: "numeric", month: "long", year: "numeric" } as const;

/** A quote or invoice as the customer sees it, on screen and on paper. */
export function Paper({ kind, number, facts, from, doc, children }: {
  kind: string;
  number: string;
  facts: Array<[string, string]>;
  from: Partial<NonNullable<Invoice["from"]>>;
  doc: { customer: Party; title: string; lines: Line[]; vat: VatMode; note: string };
  children?: ReactNode;
}) {
  const t = totals(doc);
  return (
    <article className="rounded-card border border-line bg-raised p-6 sm:p-10 print:border-0 print:p-0">
      <div className="flex flex-wrap justify-between gap-6">
        <div><AvorriaWordmark className="h-5" /><p className="mt-4 whitespace-pre-line text-muted">{[from.legalName, from.address, from.companyNumber && `Company number ${from.companyNumber}`, from.vatNumber && `VAT number ${from.vatNumber}`, from.email, from.phone].filter(Boolean).join("\n")}</p></div>
        <div className="sm:text-right">
          <h1 className="font-display text-3xl">{kind}</h1>
          <dl className="mt-2 text-muted">{[["Number", number] as [string, string], ...facts].map(([k, v]) => <div key={k}><dt className="inline">{k}: </dt><dd className="inline">{v}</dd></div>)}</dl>
        </div>
      </div>
      <p className="mt-8 whitespace-pre-line [overflow-wrap:anywhere]">{[doc.customer.company, doc.customer.name, doc.customer.address].filter(Boolean).join("\n")}</p>
      {doc.title && <h2 className="font-display mt-8 text-2xl">{doc.title}</h2>}
      <table className="mt-6 w-full text-left">
        <thead><tr className="text-sm text-muted"><th scope="col" className="py-2 pr-4 font-light">What</th><th scope="col" className="py-2 pr-4 text-right font-light">Each</th><th scope="col" className="py-2 text-right font-light">Total</th></tr></thead>
        <tbody>
          {doc.lines.map((l, i) => <tr key={i} className="border-t border-line align-top"><td className="py-3 pr-4 [overflow-wrap:anywhere]">{l.qty !== 1 && `${l.qty} × `}{l.text}</td><td className="whitespace-nowrap py-3 pr-4 text-right text-muted">{l.qty !== 1 && gbp(l.pence)}</td><td className="whitespace-nowrap py-3 text-right">{gbp(Math.round(l.qty * l.pence))}</td></tr>)}
          {doc.vat !== "none" && <><tr className="border-t border-ink"><td colSpan={2} className="py-2">Before VAT</td><td className="py-2 text-right">{gbp(t.net)}</td></tr><tr><td colSpan={2} className="py-2">VAT at 20%</td><td className="py-2 text-right">{gbp(t.vat)}</td></tr></>}
          <tr className="border-t border-ink text-xl"><td colSpan={2} className="py-4">Total</td><td className="whitespace-nowrap py-4 text-right">{gbp(t.total)}</td></tr>
        </tbody>
      </table>
      {doc.note && <p className="mt-2 whitespace-pre-line [overflow-wrap:anywhere]">{doc.note}</p>}
      {children}
    </article>
  );
}

export const longDate = (iso: string) => niceDate(iso, FULL);

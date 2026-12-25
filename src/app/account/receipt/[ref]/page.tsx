import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/dash/PrintButton";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { chargeableExtras } from "@/lib/booking-calculator";
import { clientArea } from "@/lib/control/client-area";
import { canPayOnline } from "@/lib/control/payments";
import { amountDue, bikeTitle, giftPence, howPaid, jobTotal, visitPath } from "@/lib/control/jobs";
import { getSettings } from "@/lib/control/settings";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Receipt" };

const FULL = { day: "numeric", month: "long", year: "numeric" } as const;

export default async function ReceiptPage({ params }: { params: Promise<{ ref: string }> }) {
  const [{ ref }, { client, jobs }, { business }] = await Promise.all([params, clientArea(), getSettings()]);
  // Only from this client's own list, so a guessed reference finds nothing.
  const job = jobs.find((j) => j.reference === ref);
  if (!job || (job.status !== "done" && !job.paid && !amountDue(job))) notFound();
  const late = job.status === "cancelled" && job.lateFeePence;
  const lines: Array<[string, number | null]> = late ? [["Cancelled with less than 24 hours' notice", late]] : [
    ...job.bikes.map((b): [string, null] => {
      const s = getServiceBySlug(b.serviceSlug);
      return [`${bikeTitle(b)}: ${s ? [s.name, ...chargeableExtras(s, b.extraIds).map((x) => x.name)].join(", ") : b.serviceSlug}`, null];
    }),
    ["Labour", job.labourPence],
    ...(job.callOutPence ? [["Call-out", job.callOutPence] as [string, number]] : []),
    ...(job.travelFeePence ? [["Travel", job.travelFeePence] as [string, number]] : []),
    ...job.parts.filter((p) => p.status === "approved").map((p): [string, number] => [p.retail ? p.name : `${p.name}, fitted`, p.pence]),
  ];
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden"><Link href="/account/payments" className="text-muted underline underline-offset-4">Payments</Link><div className="flex flex-wrap gap-3">{amountDue(job) > 0 && canPayOnline() && <Link href={visitPath(job)} className="btn btn-primary">Pay {formatGBP(amountDue(job))}</Link>}<PrintButton /></div></div>
      <article className="rounded-card max-w-3xl border border-line bg-raised p-6 sm:p-10 print:border-0 print:p-0">
        <div className="flex flex-wrap justify-between gap-6">
          <div><AvorriaWordmark className="h-5" /><p className="mt-4 whitespace-pre-line text-muted">{[business.legalName, business.address, business.companyNumber && `Company number ${business.companyNumber}`, business.email, business.phone].filter(Boolean).join("\n")}</p></div>
          <div className="sm:text-right"><h1 className="font-display text-3xl">{job.paid ? "Receipt" : "To pay"}</h1><p className="mt-2 text-muted">{job.reference}{job.po && <><br />Your order {job.po}</>}<br />{niceDate(job.date, FULL)}</p></div>
        </div>
        <p className="mt-8 whitespace-pre-line">{[client.company, job.customer.name, job.address, job.postcode].filter(Boolean).join("\n")}</p>
        <table className="mt-8 w-full text-left">
          <tbody>
            {lines.map(([label, pence], i) => <tr key={i} className="border-t border-line"><td className="py-3 pr-4">{label}</td><td className="py-3 text-right">{pence === null ? "" : formatGBP(pence)}</td></tr>)}
            <tr className="border-t border-ink text-xl"><td className="py-4">Total</td><td className="py-4 text-right">{formatGBP(late || jobTotal(job))}</td></tr>
            {giftPence(job) > 0 && <tr><td className="py-3">Gift card</td><td className="py-3 text-right">−{formatGBP(giftPence(job))}</td></tr>}
          </tbody>
        </table>
        <p>{job.paid ? `Paid ${howPaid(job)} on ${niceDate(job.paid.at, FULL)}.` : `${formatGBP(amountDue(job))} to pay.`}</p>
      </article>
    </>
  );
}

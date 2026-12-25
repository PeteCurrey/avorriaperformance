import type { Metadata } from "next";
import Link from "next/link";
import { Box, Empty, Title } from "@/components/admin/ui";
import { servicesOf } from "@/components/dash/ClientParts";
import { formatGBP } from "@/data/services";
import { clientArea } from "@/lib/control/client-area";
import { amountDue, howPaid, jobTotal, paidPence } from "@/lib/control/jobs";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Payments" };

export default async function PaymentsPage() {
  const { jobs } = await clientArea();
  const bills = jobs.filter((j) => j.status === "done" || j.paid || amountDue(j) > 0);
  const owed = bills.reduce((n, j) => n + amountDue(j), 0);
  const year = new Date().getFullYear().toString();
  const paid = bills.filter((j) => j.paid && j.date.startsWith(year)).reduce((n, j) => n + paidPence(j), 0);
  return (
    <>
      <Title sub="What each visit came to, with a copy to print or save.">Payments</Title>
      <dl className="mb-6 grid grid-cols-2 gap-4">
        {[["Still to pay", formatGBP(owed)], [`Paid in ${year}`, formatGBP(paid)]].map(([k, v]) => <div key={k} className="rounded-card border border-line bg-raised p-5"><dt className="text-muted">{k}</dt><dd className="font-display mt-1 text-3xl">{v}</dd></div>)}
      </dl>
      <Box>
        {bills.length ? (
          <ul>
            {bills.map((j) => (
              <li key={j.reference} className="border-t border-line first:border-0">
                <Link href={`/account/receipt/${j.reference}`} className="grid gap-x-6 gap-y-1 py-4 transition-colors hover:bg-panel/60 sm:grid-cols-[9.5rem_1fr_auto] sm:items-center sm:px-2">
                  <span>{niceDate(j.date, { day: "numeric", month: "short", year: "numeric" })}</span>
                  <span>{servicesOf(j)}<span className="block text-sm text-muted">{j.reference}</span></span>
                  <span className="sm:text-right">{formatGBP(j.paid ? paidPence(j) : amountDue(j) || jobTotal(j))}<span className="block text-sm text-muted">{j.paid ? (j.credit ? `Paid ${howPaid(j)}` : `Paid by ${j.paid.method.toLowerCase()}`) : "To pay"}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <Empty>Nothing yet. You pay once the work is done.</Empty>}
      </Box>
    </>
  );
}

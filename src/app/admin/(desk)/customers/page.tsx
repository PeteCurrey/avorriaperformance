import type { Metadata } from "next";
import Link from "next/link";
import { Box, Empty, JobRow, Title } from "@/components/admin/ui";
import { formatGBP } from "@/data/services";
import { jobTotal, listJobs, type Job } from "@/lib/control/jobs";
import { can, requireStaff } from "@/lib/control/staff";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const staff = await requireStaff("customers");
  const { q = "" } = await searchParams;
  const people = new Map<string, Job[]>();
  for (const job of (await listJobs()).sort((a, b) => b.date.localeCompare(a.date))) {
    people.set(job.customer.email, [...(people.get(job.customer.email) ?? []), job]);
  }
  const find = q.trim().toLowerCase();
  const list = [...people.values()].filter((jobs) => !find || jobs.some((j) => [j.customer.name, j.customer.email, j.customer.phone, j.postcode, ...j.bikes.map((b) => b.name)].some((v) => v.toLowerCase().includes(find))));

  return (
    <>
      <Title sub="Everyone who has asked for a visit, with their bikes and history.">Customers</Title>
      <Box>
        <form className="mb-5 flex max-w-md gap-2"><label htmlFor="q" className="sr-only">Search customers</label><input id="q" name="q" type="search" defaultValue={q} placeholder="Name, email, phone, bike" className="field" /><button className="btn btn-outline">Search</button></form>
        {list.length === 0 && <Empty>{find ? "No customers match that." : "No customers yet."}</Empty>}
        {list.slice(0, 200).map((jobs) => {
          const c = jobs[0].customer;
          const done = jobs.filter((j) => j.status === "done");
          const bikes = new Map(jobs.flatMap((j) => j.bikes).map((b) => [b.name.toLowerCase(), b]));
          for (const b of jobs.flatMap((j) => j.bikes)) if (b.passportId) bikes.set(b.name.toLowerCase(), b);
          return (
            <details key={c.email} className="border-t border-line">
              <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4 hover:bg-panel/60 sm:px-2">
                <span>{c.name} <span className="text-muted">{jobs[0].postcode}</span></span>
                <span className="text-muted">{done.length} {done.length === 1 ? "visit" : "visits"} done{can(staff, "reports") && done.length > 0 && `, ${formatGBP(done.reduce((s, j) => s + jobTotal(j), 0))}`}. Latest {niceDate(jobs[0].date, { day: "numeric", month: "short", year: "numeric" })}</span>
              </summary>
              <div className="pb-6 sm:px-2">
                <p className="flex flex-wrap gap-x-6 gap-y-1"><a href={`mailto:${c.email}`} className="underline underline-offset-4">{c.email}</a><a href={`tel:${c.phone}`} className="underline underline-offset-4">{c.phone}</a></p>
                <p className="mt-3">Bikes: {[...bikes.values()].map((b, i) => <span key={b.name}>{i > 0 && ", "}{b.passportId ? <Link href={`/passport/${b.passportId}`} className="underline underline-offset-4">{b.name}</Link> : b.name}</span>)}</p>
                <ul className="mt-4">{jobs.map((j) => <JobRow key={j.reference} job={j} />)}</ul>
              </div>
            </details>
          );
        })}
      </Box>
    </>
  );
}

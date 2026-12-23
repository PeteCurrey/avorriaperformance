import type { Metadata } from "next";
import Link from "next/link";
import { Box, Empty, JobRow, Title } from "@/components/admin/ui";
import { listJobs, STATUS_LABEL, type JobStatus } from "@/lib/control/jobs";
import { can, requireStaff, type StaffRecord } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";

export const metadata: Metadata = { title: "Visits" };

const FILTERS = [["open", "Open"], ["waiting", "Needs you"], ["confirmed", "Confirmed"], ["in_progress", "In progress"], ["done", "Done"], ["cancelled", "Cancelled"], ["all", "All"]] as const;

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ show?: string; q?: string }> }) {
  const staff = await requireStaff("jobs_own", "jobs_all");
  const { show = "open", q = "" } = await searchParams;
  const all = can(staff, "jobs_all");
  const [jobs, team] = await Promise.all([listJobs(), listRows<StaffRecord>("staff")]);
  const find = q.trim().toLowerCase();
  const list = jobs
    .filter((j) => all || j.assignedTo === staff.id)
    .filter((j) => {
      if (find) return [j.reference, j.customer.name, j.customer.email, j.customer.phone, j.postcode, ...j.bikes.map((b) => b.name)].some((v) => v.toLowerCase().includes(find));
      if (show === "all") return true;
      if (show === "open") return j.status !== "done" && j.status !== "cancelled";
      if (show === "waiting") return j.status === "new" || Boolean(j.request);
      return j.status === show;
    })
    .sort((a, b) => (show === "done" || show === "all" || find ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));

  return (
    <>
      <Title action={all && <Link href="/admin/jobs/new" className="btn btn-primary">Add a phone booking</Link>}>{all ? "Visits" : "My visits"}</Title>
      <Box>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <ul className="flex flex-wrap gap-1">
            {FILTERS.map(([key, label]) => (
              <li key={key}><Link href={`/admin/jobs?show=${key}`} aria-current={!find && show === key ? "true" : undefined} className={`inline-flex min-h-10 items-center border-b-2 px-3 ${!find && show === key ? "border-livery" : "border-transparent text-muted hover:text-ink"}`}>{label}</Link></li>
            ))}
          </ul>
          <form className="flex w-full gap-2 sm:w-auto"><label htmlFor="q" className="sr-only">Search visits</label><input id="q" name="q" type="search" defaultValue={q} placeholder="Name, postcode, reference" className="field" /><button className="btn btn-outline">Search</button></form>
        </div>
        {list.length ? <ul>{list.slice(0, 200).map((j) => <JobRow key={j.reference} job={j} who={team.find((t) => t.id === j.assignedTo)?.data.name} />)}</ul> : <Empty>{find ? "No visits match that." : show in STATUS_LABEL ? `No visits marked ${STATUS_LABEL[show as JobStatus].toLowerCase()}.` : "No visits here."}</Empty>}
      </Box>
    </>
  );
}

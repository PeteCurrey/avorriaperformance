import Link from "next/link";
import { Box, Empty, JobRow, Title } from "@/components/admin/ui";
import { formatGBP } from "@/data/services";
import { siteChecks } from "@/lib/control/checks";
import { jobTotal, listJobs } from "@/lib/control/jobs";
import { addDays, today } from "@/lib/control/settings";
import { can, requireStaff, type StaffRecord } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";
import { listIntake } from "@/lib/intake";
import { niceDate } from "@/lib/dates";

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requireStaff();
  const { denied } = await searchParams;
  const all = can(staff, "jobs_all");
  const [jobs, team, enquiries, checks] = await Promise.all([
    listJobs(),
    listRows<StaffRecord>("staff"),
    can(staff, "enquiries") ? listIntake("enquiry") : [],
    can(staff, "site") ? siteChecks() : [],
  ]);
  const mine = all ? jobs : jobs.filter((j) => j.assignedTo === staff.id);
  const name = (id?: string) => team.find((t) => t.id === id)?.data.name;
  const day = today();
  const byTime = (a: { date: string; time?: string; window: string }, b: typeof a) =>
    `${a.date}${a.time ?? { morning: "08:30", midday: "11:30", afternoon: "14:30" }[a.window]}`.localeCompare(`${b.date}${b.time ?? { morning: "08:30", midday: "11:30", afternoon: "14:30" }[b.window]}`);
  const active = mine.filter((j) => j.status === "confirmed" || j.status === "in_progress");
  const todays = active.filter((j) => j.date === day || j.status === "in_progress").sort(byTime);
  const soon = active.filter((j) => j.date > day && j.date <= addDays(day, 7) && j.status === "confirmed").sort(byTime);
  const overdue = active.filter((j) => j.date < day && j.status === "confirmed").sort(byTime);
  const waiting = all ? jobs.filter((j) => j.status === "new" || j.request).sort(byTime) : [];
  const unassigned = all ? soon.concat(todays).filter((j) => !j.assignedTo).length : 0;
  const missing = checks.filter((c) => !c.ok);
  const newEnquiries = enquiries.filter((e) => e.status === "new").length;

  return (
    <>
      <Title sub={niceDate(day)} action={all && <Link href="/admin/jobs/new" className="btn btn-primary">Add a phone booking</Link>}>Hello, {staff.name.split(" ")[0]}</Title>
      {denied && <p role="alert" className="mb-6 border-l-4 border-red-600 pl-3">Your account can't open that page. Ask an owner if you need it.</p>}

      {missing.length > 0 && (
        <Box title={`${missing.length} ${missing.length === 1 ? "thing" : "things"} left to switch on`} className="mb-6 border-l-4 border-l-livery">
          <ul className="space-y-3">
            {missing.map((c) => <li key={c.name}>{c.name}: not yet<span className="block text-sm text-muted">{c.fix}</span></li>)}
          </ul>
        </Box>
      )}

      {all && (
        <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            ["To confirm", waiting.length, "/admin/jobs?show=waiting"],
            ["New enquiries", newEnquiries, "/admin/enquiries"],
            ["Without a technician", unassigned, "/admin/diary"],
            ["Booked, next 7 days", can(staff, "reports") ? formatGBP(soon.concat(todays).reduce((s, j) => s + jobTotal(j), 0)) : soon.length + todays.length, "/admin/diary"],
          ].map(([label, value, href]) => (
            <Link key={label} href={String(href)} className="rounded-card border border-line bg-raised p-5 transition-colors hover:border-accent">
              <dt className="text-muted">{label}</dt>
              <dd className="font-display mt-1 text-3xl">{value}</dd>
            </Link>
          ))}
        </dl>
      )}

      <div className="grid gap-6">
        {overdue.length > 0 && <Box title="The day has passed, but these are still open"><ul>{overdue.map((j) => <JobRow key={j.reference} job={j} who={name(j.assignedTo)} />)}</ul></Box>}
        <Box title="Today">{todays.length ? <ul>{todays.map((j) => <JobRow key={j.reference} job={j} who={name(j.assignedTo)} />)}</ul> : <Empty>No visits today.</Empty>}</Box>
        {all && <Box title="Waiting for you">{waiting.length ? <ul>{waiting.map((j) => <JobRow key={j.reference} job={j} who={name(j.assignedTo)} />)}</ul> : <Empty>Nothing to confirm.</Empty>}</Box>}
        <Box title="Next 7 days">{soon.length ? <ul>{soon.map((j) => <JobRow key={j.reference} job={j} who={name(j.assignedTo)} />)}</ul> : <Empty>Nothing confirmed yet.</Empty>}</Box>
      </div>
    </>
  );
}

import Link from "next/link";
import { answerTimeOffAction, sortVanAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { AskBox } from "@/components/admin/AskBox";
import { Stats, Tag } from "@/components/admin/office";
import { Box, Empty, JobRow, Title } from "@/components/admin/ui";
import { formatGBP } from "@/data/services";
import { siteChecks } from "@/lib/control/checks";
import type { VanCheck } from "@/lib/control/field";
import { byTime, jobTotal, listJobs } from "@/lib/control/jobs";
import { gbp, monthRange, owedList, profitAndLoss } from "@/lib/control/money";
import { openBooks } from "@/lib/control/office";
import { signalsFor } from "@/lib/control/signals";
import { addDays, today } from "@/lib/control/settings";
import { can, isOff, requireStaff, type StaffRecord } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";
import { listIntake } from "@/lib/intake";
import { niceDate } from "@/lib/dates";

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requireStaff();
  const { denied } = await searchParams;
  const all = can(staff, "jobs_all");
  const [jobs, team, enquiries, checks, vans] = await Promise.all([
    listJobs(),
    listRows<StaffRecord>("staff"),
    can(staff, "enquiries") ? listIntake("enquiry") : [],
    can(staff, "site") ? siteChecks() : [],
    all ? listRows<VanCheck>("vanchecks", 60).catch(() => []) : [],
  ]);
  const [needs, money] = await Promise.all([signalsFor(staff), can(staff, "money") ? openBooks().catch(() => null) : null]);
  const signals = needs.filter((s) => !s.onToday);
  const month = money && profitAndLoss(money, ...monthRange(today().slice(0, 7)));
  const owed = money ? owedList(money) : [];
  const late = owed.filter((o) => o.overdue).reduce((n, o) => n + o.pence, 0);
  const mine = all ? jobs : jobs.filter((j) => j.assignedTo === staff.id);
  const name = (id?: string) => team.find((t) => t.id === id)?.data.name;
  const day = today();
  const active = mine.filter((j) => j.status === "confirmed" || j.status === "in_progress");
  const todays = active.filter((j) => j.date === day || j.status === "in_progress").sort(byTime);
  const soon = active.filter((j) => j.date > day && j.date <= addDays(day, 7) && j.status === "confirmed").sort(byTime);
  const overdue = active.filter((j) => j.date < day && j.status === "confirmed").sort(byTime);
  const waiting = all ? jobs.filter((j) => j.status === "new" || j.request).sort(byTime) : [];
  const unassigned = all ? soon.concat(todays).filter((j) => !j.assignedTo).length : 0;
  // Time off approved after the visit was given out.
  const givenToOff = all ? active.filter((j) => j.date >= day && team.some((t) => t.id === j.assignedTo && isOff(t.data, j.date))) : [];
  const missing = checks.filter((c) => !c.ok);
  const problems = vans.filter((v) => v.data.problems.length > 0 && !v.data.sorted);
  const asking = all ? team.filter((t) => t.data.active).flatMap((t) => (t.data.timeOff ?? []).filter((o) => o.status === "asked" && o.to >= day).map((o) => ({ ...o, staffId: t.id, who: t.data.name }))) : [];
  const newEnquiries = enquiries.filter((e) => e.status === "new").length;

  return (
    <>
      <Title sub={niceDate(day)} action={all && <Link href="/admin/jobs/new" className="btn btn-primary">Add a phone booking</Link>}>Hello, {staff.name.split(" ")[0]}</Title>
      {denied && <p role="alert" className="mb-6 border-l-4 border-red-600 pl-3">Your account can't open that page. Ask an owner if you need it.</p>}

      <AskBox />

      {signals.length > 0 && (
        <Box title="Needs you" className="mb-6">
          <ul>
            {signals.map((s) => (
              <li key={s.text} className="border-t border-line first:border-0">
                <Link href={s.href} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3 transition-colors hover:bg-panel/60 sm:px-2">
                  <span className="min-w-0 [overflow-wrap:anywhere]">{s.text}{s.detail && <span className="block text-sm text-muted">{s.detail}</span>}</span>
                  <Tag tone={s.level === 1 ? "bad" : s.level === 2 ? "wait" : "quiet"}>{["", "Now", "Today", "Soon"][s.level]}</Tag>
                </Link>
              </li>
            ))}
          </ul>
        </Box>
      )}

      {month && (
        <Stats items={[
          { label: "Earned this month", value: gbp(month.inPence), note: money?.money.monthTargetPence ? `${Math.round((month.inPence / money.money.monthTargetPence) * 100)}% of your ${gbp(money.money.monthTargetPence)} target` : `${month.visits} ${month.visits === 1 ? "visit" : "visits"} done`, href: "/admin/money" },
          { label: "Spent this month", value: gbp(month.outPence), href: "/admin/costs" },
          { label: "Profit this month", value: gbp(month.profit), href: "/admin/money" },
          { label: "Owed to you", value: gbp(owed.reduce((n, o) => n + o.pence, 0)), note: late ? `${gbp(late)} of it late` : undefined, href: "/admin/invoices" },
        ]} />
      )}

      {all && !month && (
        <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            ["To confirm", waiting.length, "/admin/jobs?show=waiting"],
            ["New enquiries", newEnquiries, "/admin/enquiries"],
            ["Without an engineer", unassigned, "/admin/diary"],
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
        {problems.length > 0 && (
          <Box title="Van problems" className="border-l-4 border-l-livery">
            <ul>
              {problems.map(({ id, data: v }) => (
                <li key={id} className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-3">
                  <span>{v.van}: {v.problems.join(", ")}<span className="block text-sm text-muted">{v.note} {v.who}, {niceDate(v.date)}</span></span>
                  <ActionForm action={sortVanAction.bind(null, id)}><SubmitButton kind="outline">Mark as sorted</SubmitButton></ActionForm>
                </li>
              ))}
            </ul>
          </Box>
        )}
        {givenToOff.length > 0 && <Box title="Given to someone who's off that day" className="border-l-4 border-l-livery"><ul>{givenToOff.map((j) => <JobRow key={j.reference} job={j} who={name(j.assignedTo)} />)}</ul></Box>}
        {asking.length > 0 && (
          <Box title="Time off to answer">
            <ul>
              {asking.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-3">
                  <span>{o.who}: {niceDate(o.from)}{o.to !== o.from && ` to ${niceDate(o.to)}`}{o.note && <span className="block text-sm text-muted">{o.note}</span>}</span>
                  <ActionForm action={answerTimeOffAction.bind(null, o.staffId, o.id)} className="flex gap-2"><SubmitButton name="answer" value="yes">Approve</SubmitButton><SubmitButton name="answer" value="no" kind="outline">Decline</SubmitButton></ActionForm>
                </li>
              ))}
            </ul>
          </Box>
        )}
        {overdue.length > 0 && <Box title="The day has passed, but these are still open"><ul>{overdue.map((j) => <JobRow key={j.reference} job={j} who={name(j.assignedTo)} />)}</ul></Box>}
        <Box title="Today">{todays.length ? <ul>{todays.map((j) => <JobRow key={j.reference} job={j} who={name(j.assignedTo)} />)}</ul> : <Empty>No visits today.</Empty>}</Box>
        {all && <Box title="Waiting for you">{waiting.length ? <ul>{waiting.map((j) => <JobRow key={j.reference} job={j} who={name(j.assignedTo)} />)}</ul> : <Empty>Nothing to confirm.</Empty>}</Box>}
        <Box title="Next 7 days">{soon.length ? <ul>{soon.map((j) => <JobRow key={j.reference} job={j} who={name(j.assignedTo)} />)}</ul> : <Empty>Nothing confirmed yet.</Empty>}</Box>
      </div>

      {missing.length > 0 && (
        <Box title={`${missing.length} ${missing.length === 1 ? "thing" : "things"} left to switch on`} className="mt-6 border-l-4 border-l-livery">
          <ul className="space-y-3">
            {missing.map((c) => <li key={c.name}>{c.name}: not yet<span className="block text-sm text-muted">{c.fix}</span></li>)}
          </ul>
        </Box>
      )}
    </>
  );
}

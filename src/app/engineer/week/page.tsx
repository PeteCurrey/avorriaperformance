import type { Metadata } from "next";
import Link from "next/link";
import { Box, Empty, JobRow, Title } from "@/components/admin/ui";
import { hours, requireEngineer, visitsFor } from "@/lib/control/engineer";
import { addDays, today } from "@/lib/control/settings";
import { isOff, type StaffRecord } from "@/lib/control/staff";
import { getRow } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "My visits" };

export default async function MyVisitsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const staff = await requireEngineer();
  const past = (await searchParams).show === "done";
  const [jobs, me] = await Promise.all([visitsFor(staff), getRow<StaffRecord>("staff", staff.id)]);
  const day = today();
  const done = jobs.filter((j) => j.status === "done").reverse();
  const month = done.filter((j) => j.date.slice(0, 7) === day.slice(0, 7));
  const days = Array.from({ length: 14 }, (_, i) => addDays(day, i));
  return (
    <>
      <Title sub={past ? `${month.length} finished this month, ${hours(month.reduce((n, j) => n + j.minutes, 0))} of booked work.` : "The next two weeks."} action={<div className="flex gap-2"><Link href="/engineer/week" aria-current={past ? undefined : "page"} className={`btn ${past ? "btn-outline" : "btn-primary"}`}>Coming up</Link><Link href="/engineer/week?show=done" aria-current={past ? "page" : undefined} className={`btn ${past ? "btn-primary" : "btn-outline"}`}>Finished</Link></div>}>My visits</Title>
      {past ? (
        <Box>{done.length ? <ul>{done.slice(0, 100).map((j) => <JobRow key={j.reference} job={j} area="/engineer" />)}</ul> : <Empty>Nothing finished yet.</Empty>}</Box>
      ) : (
        <ol className="grid gap-3">
          {days.map((d) => {
            const list = jobs.filter((j) => j.date === d && j.status !== "done");
            const off = me && isOff(me.data, d);
            if (!list.length && !off) return null;
            return (
              <li key={d}><Box title={d === day ? `Today, ${niceDate(d)}` : niceDate(d)}>{off && <p className="text-muted">You're off.</p>}{list.length > 0 && <ul>{list.map((j) => <JobRow key={j.reference} job={j} area="/engineer" />)}</ul>}</Box></li>
            );
          })}
          {!jobs.some((j) => j.date >= day && j.status !== "done") && <li><Box><Empty>Nothing booked for you yet.</Empty></Box></li>}
        </ol>
      )}
    </>
  );
}

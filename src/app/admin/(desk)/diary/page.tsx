import type { Metadata } from "next";
import Link from "next/link";
import { Status, Title } from "@/components/admin/ui";
import { listJobs } from "@/lib/control/jobs";
import { addDays, getSettings, today } from "@/lib/control/settings";
import { can, isOff, requireStaff, type StaffRecord } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Diary" };

const SLOTS = ["morning", "midday", "afternoon"];

export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const staff = await requireStaff("jobs_own", "jobs_all");
  const { from } = await searchParams;
  const day = today();
  const anchor = /^\d{4}-\d{2}-\d{2}$/.test(from ?? "") && !Number.isNaN(Date.parse(from!)) ? from! : day;
  const start = addDays(anchor, -((new Date(`${anchor}T12:00:00Z`).getUTCDay() + 6) % 7));
  const [jobs, team, { bookings }] = await Promise.all([listJobs(), listRows<StaffRecord>("staff"), getSettings()]);
  const mine = jobs.filter((j) => j.status !== "cancelled" && (can(staff, "jobs_all") || j.assignedTo === staff.id));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  return (
    <>
      <Title
        sub={`Week of ${niceDate(start, { day: "numeric", month: "long", year: "numeric" })}`}
        action={
          <div className="flex gap-2">
            <Link href={`/admin/diary?from=${addDays(start, -7)}`} className="btn btn-outline">Back a week</Link>
            <Link href="/admin/diary" className="btn btn-outline">This week</Link>
            <Link href={`/admin/diary?from=${addDays(start, 7)}`} className="btn btn-outline">Next week</Link>
          </div>
        }
      >
        Diary
      </Title>
      <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
        {days.map((d) => {
          const list = mine.filter((j) => j.date === d).sort((a, b) => (SLOTS.indexOf(a.window) - SLOTS.indexOf(b.window)) || (a.time ?? "").localeCompare(b.time ?? ""));
          const closed = bookings.closedDates.includes(d) || (!bookings.sundays && new Date(`${d}T12:00:00Z`).getUTCDay() === 0);
          const off = team.filter((t) => t.data.active && isOff(t.data, d) && (can(staff, "jobs_all") || t.id === staff.id));
          return (
            <li key={d} className={`rounded-card min-h-32 border p-3 ${d === day ? "border-accent" : "border-line"} ${closed ? "bg-panel" : "bg-raised"}`}>
              <h2 className="text-base">{niceDate(d, { weekday: "short", day: "numeric", month: "short" })}</h2>
              {closed && <p className="text-sm text-muted">Closed</p>}
              {off.length > 0 && <p className="text-sm text-muted">Off: {off.map((t) => t.data.name).join(", ")}</p>}
              <ul className="mt-2 space-y-2">
                {list.map((j) => (
                  <li key={j.reference}>
                    <Link href={`/admin/jobs/${j.reference}`} className="rounded-card block border border-line bg-page p-2.5 text-[15px] leading-snug transition-colors hover:border-accent">
                      {j.time ?? j.window}
                      <span className="block">{j.customer.name}</span>
                      <span className="block text-sm text-muted">{j.postcode}, {Math.round(j.minutes / 6) / 10} hr</span>
                      <span className="block text-sm text-muted">{team.find((t) => t.id === j.assignedTo)?.data.name ?? "No engineer"}</span>
                      <span className="mt-1.5 block [&>span]:whitespace-normal"><Status status={j.status} /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </>
  );
}

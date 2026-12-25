import Link from "next/link";
import { HandoverNote } from "@/components/admin/JobSheet";
import { Box, Empty, JobRow, Status, Title } from "@/components/admin/ui";
import { VisitSteps } from "@/components/dash/VisitSteps";
import { bikeTitle } from "@/lib/control/jobs";
import { getServiceBySlug } from "@/data/services";
import { chargeableExtras } from "@/lib/booking-calculator";
import { hours, requireEngineer, routeLink, visitsFor } from "@/lib/control/engineer";
import { vanCheckId, type VanCheck } from "@/lib/control/field";
import { today } from "@/lib/control/settings";
import { getRow } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export default async function EngineerToday({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const staff = await requireEngineer();
  const { denied } = await searchParams;
  const day = today();
  const [jobs, check] = await Promise.all([visitsFor(staff), getRow<VanCheck>("vanchecks", vanCheckId(day, staff.id)).catch(() => null)]);
  const run = jobs.filter((j) => j.date === day || j.status === "in_progress");
  const left = run.filter((j) => j.status !== "done");
  const next = left.find((j) => j.status === "in_progress") ?? left[0];
  const late = jobs.filter((j) => j.date < day && j.status === "confirmed");
  const upcoming = jobs.filter((j) => j.date > day && j.status === "confirmed");
  const route = routeLink(left.filter((j) => j.status === "confirmed"));
  const work = left.flatMap((j) => j.bikes.map((b, i) => {
    const s = getServiceBySlug(b.serviceSlug);
    return { key: `${j.reference}-${i}`, bike: bikeTitle(b), type: b.type, job: s ? [s.name, ...chargeableExtras(s, b.extraIds).map((x) => x.name)].join(", ") : b.serviceSlug, parts: j.parts.filter((p) => p.status === "approved").map((p) => p.name) };
  }));

  return (
    <>
      <Title sub={niceDate(day)} action={route && <a href={route} target="_blank" rel="noreferrer" className="btn btn-outline">Open today's route</a>}>Hello, {staff.name.split(" ")[0]}</Title>
      {denied && <p role="alert" className="mb-6 border-l-4 border-red-600 pl-3">Your account can't open that page. Ask the office if you need it.</p>}
      {!check && run.length > 0 && (
        <Box className="mb-6 border-l-4 border-l-livery" title="Check the van before you set off"><p className="text-muted">It takes a couple of minutes, and the office sees any problem straight away.</p><Link href="/engineer/van" className="btn btn-primary mt-4">Start the van check</Link></Box>
      )}

      <dl className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
        {[["Left today", String(left.length)], ["Finished", String(run.length - left.length)], ["Work left", hours(left.reduce((n, j) => n + j.minutes, 0))]].map(([k, v]) => (
          <div key={k} className="rounded-card border border-line bg-raised p-4 sm:p-5"><dt className="text-sm text-muted sm:text-base">{k}</dt><dd className="font-display mt-1 text-2xl sm:text-3xl">{v}</dd></div>
        ))}
      </dl>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-6">
          {next ? (
            <section className="theme-dark rounded-card bg-panel p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-muted">{next.status === "in_progress" ? "Working on now" : next.date < day ? "Still open" : "Next stop"}</p><Status status={next.status} /></div>
              <h2 className="font-display mt-3 text-3xl sm:text-4xl">{next.time ?? next.window}, {next.customer.name}</h2>
              <p className="mt-2 text-lg">{next.address}, {next.postcode}</p>
              <p className="mt-1 text-muted">{next.bikes.map((b) => `${bikeTitle(b)}: ${getServiceBySlug(b.serviceSlug)?.name ?? b.serviceSlug}`).join(". ")}. About {hours(next.minutes)}.</p>
              <HandoverNote job={next} />
              {next.customerNotes && <p className="mt-4 whitespace-pre-line border-l-2 border-livery pl-3">{next.customerNotes}</p>}
              <div className="mt-6"><VisitSteps job={next} /></div>
              <Link href={`/engineer/jobs/${next.reference}`} className="mt-5 inline-block py-2 underline underline-offset-4 hover:text-accent">Open the job sheet</Link>
            </section>
          ) : (
            <Box title={run.length ? "That's today done" : "No visits today"}><p className="text-muted">{upcoming[0] ? `Your next one is ${niceDate(upcoming[0].date)} at ${upcoming[0].time ?? upcoming[0].window}, ${upcoming[0].postcode}.` : "Nothing else is booked for you yet."}</p></Box>
          )}
          {late.length > 0 && <Box title="The day has passed, but these are still open"><ul>{late.map((j) => <JobRow key={j.reference} job={j} area="/engineer" />)}</ul></Box>}
          <Box title="Today's run">{run.length ? <ul>{run.map((j) => <JobRow key={j.reference} job={j} area="/engineer" />)}</ul> : <Empty>Nothing booked.</Empty>}</Box>
        </div>
        <Box title="What you'll need" className="self-start">
          {work.length ? (
            <ul>{work.map((w) => <li key={w.key} className="border-t border-line py-3">{w.bike} <span className="text-muted">({w.type})</span><span className="block text-muted">{w.job}</span>{w.parts.length > 0 && <span className="block">Bring: {w.parts.join(", ")}</span>}</li>)}</ul>
          ) : <Empty>Nothing to load.</Empty>}
        </Box>
      </div>
    </>
  );
}

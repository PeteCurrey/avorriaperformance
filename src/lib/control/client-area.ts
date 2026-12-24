import { cache } from "react";
import { garage, requireClient } from "@/lib/control/clients";
import { byTime, jobsForEmail, passportsForEmail } from "@/lib/control/jobs";

/** Everything the client dashboard shows, read once per page. */
export const clientArea = cache(async () => {
  const client = await requireClient();
  const [jobs, passports] = await Promise.all([jobsForEmail(client.email), passportsForEmail(client.email)]);
  const upcoming = jobs.filter((j) => j.status === "new" || j.status === "confirmed" || j.status === "in_progress").sort(byTime);
  return {
    client,
    jobs,
    upcoming,
    past: jobs.filter((j) => j.status === "done" || j.status === "cancelled"),
    toAnswer: upcoming.flatMap((job) => job.parts.filter((p) => p.status === "asked").map((part) => ({ job, part }))),
    bikes: garage(client, jobs, passports),
  };
});

/** The bike's most recent visit with us, and whether it has one booked. */
export function bikeStatus(bike: { name: string; type: string }, jobs: Awaited<ReturnType<typeof clientArea>>["jobs"]) {
  const mine = jobs.filter((j) => j.bikes.some((b) => b.type === bike.type && b.name.trim().toLowerCase() === bike.name.trim().toLowerCase()));
  return { last: mine.find((j) => j.status === "done"), next: mine.find((j) => j.status === "new" || j.status === "confirmed" || j.status === "in_progress") };
}

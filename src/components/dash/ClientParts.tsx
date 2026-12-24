import Link from "next/link";
import { answerPartAction } from "@/app/(site)/visit/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Status } from "@/components/admin/ui";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { bikeTitle, jobTotal, visitPath, type Job, type JobPart } from "@/lib/control/jobs";
import { niceDate } from "@/lib/dates";

export const servicesOf = (job: Job) => job.bikes.length > 3 ? `${job.bikes.length} bikes` : job.bikes.map((b) => `${bikeTitle(b)}: ${getServiceBySlug(b.serviceSlug)?.name ?? b.serviceSlug}`).join(", ");

export function VisitRow({ job }: { job: Job }) {
  return (
    <li className="border-t border-line">
      <Link href={visitPath(job)} className="grid gap-x-6 gap-y-1 py-4 transition-colors hover:bg-panel/60 sm:grid-cols-[9.5rem_1fr_auto] sm:items-center sm:px-2">
        <span>{niceDate(job.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}<span className="block text-sm text-muted">{job.time ?? job.window}</span></span>
        <span>{servicesOf(job)}<span className="block text-sm text-muted">{job.reference}, {job.postcode}</span></span>
        <span className="flex items-center gap-4"><span>{formatGBP(jobTotal(job))}</span><Status status={job.status} /></span>
      </Link>
    </li>
  );
}

/** Uses the same answer as the private visit page, so a part can be approved from either. */
export function PartQuestion({ job, part }: { job: Job; part: JobPart }) {
  return (
    <li className="rounded-card border-l-4 border-livery bg-raised p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-4"><h3 className="font-display text-xl">{part.name}</h3><span className="text-xl">{formatGBP(part.pence)}</span></div>
      <p className="mt-2 text-muted">{part.reason}</p>
      <ActionForm action={answerPartAction.bind(null, `${job.reference}.${job.visitKey}`)} className="mt-5 flex flex-wrap gap-3">
        <input type="hidden" name="part" value={part.id} />
        <SubmitButton name="answer" value="yes">Yes, fit it</SubmitButton>
        <SubmitButton name="answer" value="no" kind="outline">No, leave it</SubmitButton>
      </ActionForm>
    </li>
  );
}

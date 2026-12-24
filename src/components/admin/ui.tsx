import Link from "next/link";
import type { ReactNode } from "react";
import { getServiceBySlug } from "@/data/services";
import { STATUS_LABEL, type Job, type JobStatus } from "@/lib/control/jobs";
import { niceDate } from "@/lib/dates";

export function Title({ children, sub, action }: { children: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl">{children}</h1>
        {sub && <p className="mt-2 max-w-2xl text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Box({ title, children, className = "", id }: { title?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`rounded-card border border-line bg-raised p-5 sm:p-6 ${className}`}>
      {title && <h2 className="font-display mb-4 text-xl">{title}</h2>}
      {children}
    </section>
  );
}

const TONE: Record<JobStatus, string> = {
  new: "bg-[#f3e3c3] text-[#4a3305]",
  confirmed: "bg-[#dfe6cd] text-[#2f3a12]",
  in_progress: "bg-[#d5e3ea] text-[#143a4c]",
  done: "bg-panel text-ink",
  cancelled: "bg-panel text-muted line-through",
};

export const Status = ({ status }: { status: JobStatus }) => (
  <span className={`rounded-card inline-block whitespace-nowrap px-2.5 py-0.5 text-sm ${TONE[status]}`}>{STATUS_LABEL[status]}</span>
);

export { Labelled } from "@/components/admin/Labelled";

export const Empty = ({ children }: { children: ReactNode }) => <p className="border-t border-line py-5 text-muted">{children}</p>;

export function JobRow({ job, who, area = "/admin" }: { job: Job; who?: string; area?: "/admin" | "/engineer" }) {
  const names = job.bikes.map((b) => getServiceBySlug(b.serviceSlug)?.name ?? b.serviceSlug);
  const services = [...new Set(names)].map((n) => (names.length > 1 ? `${names.filter((x) => x === n).length} × ${n}` : n)).join(", ");
  return (
    <li className="border-t border-line">
      <Link href={`${area}/jobs/${job.reference}`} className="grid gap-x-6 gap-y-1 py-4 transition-colors hover:bg-panel/60 sm:grid-cols-[9.5rem_1fr_auto] sm:items-center sm:px-2">
        <span>
          {niceDate(job.date, { weekday: "short", day: "numeric", month: "short" })}
          <span className="block text-sm text-muted">{job.time ?? job.window}</span>
        </span>
        <span>
          {job.customer.name}, {job.postcode}
          <span className="block text-sm text-muted">{services}{who && ` · ${who}`}</span>
        </span>
        <span className="flex flex-wrap items-center gap-2">
          {job.joined && <span className="rounded-card border border-line px-2.5 py-0.5 text-sm">Street Day</span>}
          {job.request && <span className="rounded-card bg-[#f1d3cb] px-2.5 py-0.5 text-sm text-[#5b1d0e]">Wants to {job.request.kind}</span>}
          <Status status={job.status} />
        </span>
      </Link>
    </li>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BikeWork, CustomerBox, FaultsBox, HistoryBox, NotesBox, PartsBox, PhotosBox, PriceBox } from "@/components/admin/JobSheet";
import { Box, Status, Title } from "@/components/admin/ui";
import { VisitSteps } from "@/components/dash/VisitSteps";
import { hours, requireEngineer } from "@/lib/control/engineer";
import { faultsForJob } from "@/lib/control/fleet";
import { listStock } from "@/lib/control/field";
import { getJob, unattended } from "@/lib/control/jobs";
import { niceDate, WINDOW_LABEL } from "@/lib/dates";

type Props = { params: Promise<{ ref: string }> };

export const metadata: Metadata = { title: "Job sheet" };

export default async function EngineerJobPage({ params }: Props) {
  const staff = await requireEngineer();
  const [job, stock] = await Promise.all([getJob((await params).ref), listStock()]);
  if (!job || job.assignedTo !== staff.id) notFound();
  const faults = await faultsForJob(job.reference);
  const open = job.status === "confirmed" || job.status === "in_progress";
  const undone = [
    job.bikes.some((b) => !b.workDone.trim()) && "Write what was done on each bike",
    faults.some((f) => f.data.status === "booked" && !f.data.answer) && "Say whether each reported fault is fixed",
    job.parts.some((p) => p.status === "asked") && "Get a yes or no on every part",
    !job.paid && !unattended(job) && !job.parts.some((p) => p.retail) && stock.some((s) => s.data.shelf && s.data.quantity > 0) && "Show them the shelf, if something on it suits their riding",
    unattended(job) && !job.photos?.some((p) => p.label === "Returned") && "Put the bike back and add a Returned photo",
    !job.paid && "Record the payment, if they're paying now",
  ].filter(Boolean);

  return (
    <>
      <p className="mb-2"><Link href="/engineer" className="text-muted underline underline-offset-4">Today</Link></p>
      <Title sub={<>{niceDate(job.date)}, {job.time ? `arriving ${job.time}` : WINDOW_LABEL[job.window].toLowerCase()}. About {hours(job.minutes)}. {job.reference}.</>} action={<Status status={job.status} />}>{job.customer.name}, {job.postcode}</Title>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid content-start gap-6">
          {open && (
            <Box title="Next step">
              <VisitSteps job={job} />
              {job.status === "in_progress" && undone.length > 0 && <><p className="mt-5 text-muted">Before you finish:</p><ul className="mt-1 list-disc pl-5">{undone.map((u) => <li key={String(u)}>{u}</li>)}</ul></>}
            </Box>
          )}
          <FaultsBox job={job} faults={faults} />
          <BikeWork job={job} />
          <PhotosBox job={job} />
          <PartsBox job={job} stock={stock} />
        </div>
        <div className="grid content-start gap-6">
          <CustomerBox job={job} />
          <PriceBox job={job} />
          <NotesBox job={job} />
          <HistoryBox job={job} />
        </div>
      </div>
    </>
  );
}

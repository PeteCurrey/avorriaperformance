import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { BikeWork, CustomerBox, FaultsBox, HistoryBox, NotesBox, PartsBox, PhotosBox, PriceBox, stamp } from "@/components/admin/JobSheet";
import { Box, Labelled, Status, Title } from "@/components/admin/ui";
import { assignAction, confirmVisitAction, keepVisitAction, moveVisitAction } from "@/app/admin/(desk)/actions";
import { invoiceVisitsAction } from "@/app/admin/(desk)/office-actions";
import { formatGBP } from "@/data/services";
import { LATE_FEE_PENCE } from "@/data/terms";
import { faultsForJob } from "@/lib/control/fleet";
import { listStock } from "@/lib/control/field";
import { amountDue, getJob, SOURCE_LABEL, START, type Job } from "@/lib/control/jobs";
import type { Invoice } from "@/lib/control/money";
import { can, isOff, permissionsOf, requireStaff, type StaffRecord } from "@/lib/control/staff";
import { listAll, listRows } from "@/lib/control/store";
import { niceDate, WINDOW_LABEL } from "@/lib/dates";

/** Bills this visit on its own, or opens the invoice it's already on. */
async function JobInvoice({ job }: { job: Job }) {
  if (job.status !== "done") return null;
  const on = (await listAll<Invoice>("invoices")).find((i) => i.data.status !== "void" && i.data.jobs.includes(job.reference));
  if (!on && amountDue(job) <= 0) return null;
  return <Box title="Invoice">{on ? <Link href={`/admin/invoices/${on.id}`} className="underline underline-offset-4">Open {on.data.number ?? "the draft"}</Link> : <><p className="mb-3 text-muted">For customers who need one, such as businesses.</p><ActionForm action={invoiceVisitsAction}><input type="hidden" name="visit" value={job.reference} /><SubmitButton kind="outline">Make an invoice</SubmitButton></ActionForm></>}</Box>;
}

type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Visit ${(await params).ref}` };
}

export default async function JobPage({ params }: Props) {
  const staff = await requireStaff("jobs_own", "jobs_all");
  const { ref } = await params;
  const job = await getJob(ref);
  const manage = can(staff, "jobs_all");
  if (!job || (!manage && job.assignedTo !== staff.id)) notFound();
  const [staffRows, stock, faults] = await Promise.all([listRows<StaffRecord>("staff"), listStock(), faultsForJob(ref)]);
  const team = staffRows.filter((t) => t.data.active && permissionsOf(t.data).includes("jobs_own"));
  const open = job.status !== "done" && job.status !== "cancelled";
  const who = (
    <select id="assignedTo" name="assignedTo" defaultValue={job.assignedTo ?? ""} className="field">
      <option value="">No one yet</option>
      {team.map((t) => <option key={t.id} value={t.id}>{t.data.name}{isOff(t.data, job.date) ? " (off that day)" : ""}</option>)}
    </select>
  );

  return (
    <>
      <p className="mb-2"><Link href="/admin/jobs" className="text-muted underline underline-offset-4">Visits</Link></p>
      <Title
        sub={<>{niceDate(job.date)}, {job.time ? `arriving ${job.time}` : WINDOW_LABEL[job.window].toLowerCase()}. About {job.minutes} minutes. {SOURCE_LABEL[job.source]}{job.joined ? ", on a day we were already nearby" : ""}.</>}
        action={<Status status={job.status} />}
      >
        {job.customer.name}, {job.postcode}
      </Title>

      {job.request && (
        <Box className="mb-6 border-l-4 border-l-livery" title={`The customer wants to ${job.request.kind} this visit`}>
          {job.request.text && <p className="whitespace-pre-line">"{job.request.text}"</p>}
          <p className="mt-2 text-sm text-muted">Sent {stamp(job.request.at)}. {job.request.kind === "move" ? "Confirm a new day below, or clear this if you've agreed to keep it." : "Cancel it below, or clear this if they've changed their mind."}</p>
          {manage && <ActionForm action={keepVisitAction.bind(null, ref)} className="mt-4"><SubmitButton kind="outline">Clear this request</SubmitButton></ActionForm>}
        </Box>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="grid content-start gap-6">
          {manage && (job.status === "new" || job.status === "confirmed") && (
            <Box title={job.status === "new" ? "Confirm the visit" : "Move the visit"}>
              <ActionForm action={confirmVisitAction.bind(null, ref)} className="grid gap-4 sm:grid-cols-3">
                <Labelled id="date" label="Day"><input id="date" name="date" type="date" required defaultValue={job.date} className="field" /></Labelled>
                <Labelled id="time" label="Arrival time"><input id="time" name="time" type="time" required defaultValue={job.time ?? START[job.window]} className="field" /></Labelled>
                <Labelled id="assignedTo" label="Engineer">{who}</Labelled>
                <div className="sm:col-span-3"><SubmitButton>{job.status === "new" ? "Confirm and tell the customer" : "Save and tell the customer"}</SubmitButton></div>
              </ActionForm>
            </Box>
          )}
          {manage && job.status === "in_progress" && (
            <Box title="Engineer">
              <ActionForm action={assignAction.bind(null, ref)} className="flex flex-wrap items-end gap-3"><Labelled id="assignedTo" label="Working on it">{who}</Labelled><SubmitButton kind="outline">Save</SubmitButton></ActionForm>
            </Box>
          )}

          <FaultsBox job={job} faults={faults} />
          <BikeWork job={job} />

          <PhotosBox job={job} />
          <PartsBox job={job} stock={stock} />
        </div>

        <div className="grid content-start gap-6">
          {(open || (manage && job.status === "cancelled")) && (
            <Box title="Next step">
              <div className="flex flex-wrap gap-3">
                {job.status === "confirmed" && <ActionForm action={moveVisitAction.bind(null, ref)}><SubmitButton name="to" value="in_progress">Start work</SubmitButton></ActionForm>}
                {job.status === "in_progress" && <ActionForm action={moveVisitAction.bind(null, ref)}><SubmitButton name="to" value="done">Finish and tell the customer</SubmitButton></ActionForm>}
                {manage && open && <ActionForm action={moveVisitAction.bind(null, ref)} confirm={`Cancel this visit and tell ${job.customer.name}?`} className="grid w-full gap-3 border-t border-line pt-4"><label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="lateFee" className="h-5 w-5 shrink-0 accent-[var(--accent)]" /> Charge the {formatGBP(LATE_FEE_PENCE)} late fee</label><p className="text-sm text-muted">Only with less than 24 hours' notice, after their 14 days to cancel, and if you can't fill the slot.</p><div><SubmitButton kind="outline" name="to" value="cancelled">Cancel visit</SubmitButton></div></ActionForm>}
                {manage && job.status === "cancelled" && <ActionForm action={moveVisitAction.bind(null, ref)}><SubmitButton kind="outline" name="to" value="new">Reopen</SubmitButton></ActionForm>}
              </div>
              {job.status === "new" && <p className="mt-3 text-sm text-muted">Confirm the day first, then you can start work.</p>}
            </Box>
          )}

          <CustomerBox job={job} />

          <PriceBox job={job} />

          {can(staff, "money") && <JobInvoice job={job} />}

          <NotesBox job={job} />

          <HistoryBox job={job} />
        </div>
      </div>
    </>
  );
}

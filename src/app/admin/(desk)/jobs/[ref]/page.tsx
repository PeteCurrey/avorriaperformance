import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, Labelled, Status, Title } from "@/components/admin/ui";
import { addNoteAction, addPartAction, assignAction, confirmVisitAction, keepVisitAction, markPaidAction, moveVisitAction, partAnswerAction, saveWorkAction } from "@/app/admin/(desk)/actions";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { chargeableExtras } from "@/lib/booking-calculator";
import { getJob, jobTotal, READING_LABEL, visitPath, type Readings } from "@/lib/control/jobs";
import { can, permissionsOf, requireStaff, type StaffRecord } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";
import { niceDate, WINDOW_LABEL } from "@/lib/dates";

type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Visit ${(await params).ref}` };
}

const stamp = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
const START = { morning: "08:30", midday: "11:30", afternoon: "14:30" } as Record<string, string>;

export default async function JobPage({ params }: Props) {
  const staff = await requireStaff("jobs_own", "jobs_all");
  const { ref } = await params;
  const job = await getJob(ref);
  const manage = can(staff, "jobs_all");
  if (!job || (!manage && job.assignedTo !== staff.id)) notFound();
  const team = (await listRows<StaffRecord>("staff")).filter((t) => t.data.active && permissionsOf(t.data).includes("jobs_own"));
  const open = job.status !== "done" && job.status !== "cancelled";
  const total = jobTotal(job);
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${job.address}, ${job.postcode}`)}`;
  const who = (
    <select id="assignedTo" name="assignedTo" defaultValue={job.assignedTo ?? ""} className="field">
      <option value="">No one yet</option>
      {team.map((t) => <option key={t.id} value={t.id}>{t.data.name}</option>)}
    </select>
  );

  return (
    <>
      <p className="mb-2"><Link href="/admin/jobs" className="text-muted underline underline-offset-4">Visits</Link></p>
      <Title
        sub={<>{niceDate(job.date)}, {job.time ? `arriving ${job.time}` : WINDOW_LABEL[job.window].toLowerCase()}. About {job.minutes} minutes. {{ website: "Booked on the website", chat: "Booked in the chat", phone: "Booked by phone" }[job.source]}.</>}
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
                <Labelled id="assignedTo" label="Technician">{who}</Labelled>
                <div className="sm:col-span-3"><SubmitButton>{job.status === "new" ? "Confirm and tell the customer" : "Save and tell the customer"}</SubmitButton></div>
              </ActionForm>
            </Box>
          )}
          {manage && job.status === "in_progress" && (
            <Box title="Technician">
              <ActionForm action={assignAction.bind(null, ref)} className="flex flex-wrap items-end gap-3"><Labelled id="assignedTo" label="Working on it">{who}</Labelled><SubmitButton kind="outline">Save</SubmitButton></ActionForm>
            </Box>
          )}

          {job.bikes.map((b, i) => {
            const s = getServiceBySlug(b.serviceSlug);
            return (
              <Box key={i} title={b.name}>
                <p className="text-muted">{s ? [s.name, ...chargeableExtras(s, b.extraIds).map((x) => x.name)].join(", ") : b.serviceSlug} · {b.type}</p>
                {job.status === "new" || job.status === "cancelled" ? null : (
                  <ActionForm action={saveWorkAction.bind(null, ref)} className="mt-5 grid gap-5">
                    <input type="hidden" name="bike" value={i} />
                    {s && s.includedChecks.length > 0 && (
                      <fieldset>
                        <legend className="mono-label mb-2">Checklist</legend>
                        {s.includedChecks.map((c) => (
                          <label key={c} className="flex min-h-11 items-center gap-3 border-t border-line py-2">
                            <input type="checkbox" name="check" value={c} defaultChecked={b.checksDone.includes(c)} className="h-5 w-5 shrink-0 accent-[var(--accent)]" /> {c}
                          </label>
                        ))}
                      </fieldset>
                    )}
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                      {(Object.keys(READING_LABEL) as Array<keyof Readings>).map((k) => (
                        <Labelled key={k} id={`${k}-${i}`} label={READING_LABEL[k]}><input id={`${k}-${i}`} name={k} defaultValue={b.readings[k] ?? ""} maxLength={40} className="field" /></Labelled>
                      ))}
                    </div>
                    <Labelled id={`work-${i}`} label="What was done" hint="The customer sees this, and it goes in the Passport."><textarea id={`work-${i}`} name="workDone" rows={3} maxLength={1500} defaultValue={b.workDone} className="field" /></Labelled>
                    <Labelled id={`due-${i}`} label="Due next"><input id={`due-${i}`} name="dueNext" maxLength={300} defaultValue={b.dueNext} className="field" /></Labelled>
                    <div className="flex flex-wrap items-center gap-4"><SubmitButton kind="outline">Save this bike</SubmitButton>{b.passportId && <Link href={`/passport/${b.passportId}`} className="underline underline-offset-4">Open Passport</Link>}</div>
                  </ActionForm>
                )}
              </Box>
            );
          })}

          <Box title="Parts to approve">
            {job.parts.length > 0 && (
              <ul className="mb-5">
                {job.parts.map((p) => (
                  <li key={p.id} className="border-t border-line py-4">
                    <div className="flex items-baseline justify-between gap-4"><span>{p.name}</span><span>{formatGBP(p.pence)}</span></div>
                    <p className="text-sm text-muted">{p.reason}</p>
                    {p.status === "asked" ? (
                      <ActionForm action={partAnswerAction.bind(null, ref)} className="mt-3 flex flex-wrap items-center gap-2">
                        <input type="hidden" name="part" value={p.id} />
                        <span className="mr-2 text-sm">Waiting for an answer. Did they tell you?</span>
                        <SubmitButton kind="outline" name="answer" value="yes">Said yes</SubmitButton>
                        <SubmitButton kind="outline" name="answer" value="no">Said no</SubmitButton>
                        <SubmitButton kind="outline" name="answer" value="remove">Remove</SubmitButton>
                      </ActionForm>
                    ) : (
                      <p className="mt-1 text-sm">{p.status === "approved" ? "Approved" : "Declined"} by {p.answeredBy === "Customer" ? "the customer online" : `the customer, noted by ${p.answeredBy}`}, {p.answeredAt && stamp(p.answeredAt)}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {open ? (
              <ActionForm action={addPartAction.bind(null, ref)} reset className="grid gap-4 sm:grid-cols-[1fr_8rem]">
                <Labelled id="part-name" label="Part"><input id="part-name" name="name" required maxLength={80} className="field" /></Labelled>
                <Labelled id="part-price" label="Price, fitted (£)"><input id="part-price" name="price" required inputMode="decimal" className="field" /></Labelled>
                <div className="sm:col-span-2"><Labelled id="part-reason" label="Why it needs doing" hint="Include the reading if you have one. The customer sees this."><input id="part-reason" name="reason" required maxLength={300} className="field" /></Labelled></div>
                <div className="sm:col-span-2"><SubmitButton kind="outline">Ask the customer</SubmitButton></div>
              </ActionForm>
            ) : job.parts.length === 0 && <Empty>No parts were quoted.</Empty>}
          </Box>
        </div>

        <div className="grid content-start gap-6">
          {(open || (manage && job.status === "cancelled")) && (
            <Box title="Next step">
              <div className="flex flex-wrap gap-3">
                {job.status === "confirmed" && <ActionForm action={moveVisitAction.bind(null, ref)}><SubmitButton name="to" value="in_progress">Start work</SubmitButton></ActionForm>}
                {job.status === "in_progress" && <ActionForm action={moveVisitAction.bind(null, ref)}><SubmitButton name="to" value="done">Finish and tell the customer</SubmitButton></ActionForm>}
                {manage && open && <ActionForm action={moveVisitAction.bind(null, ref)} confirm={`Cancel this visit and tell ${job.customer.name}?`}><SubmitButton kind="outline" name="to" value="cancelled">Cancel visit</SubmitButton></ActionForm>}
                {manage && job.status === "cancelled" && <ActionForm action={moveVisitAction.bind(null, ref)}><SubmitButton kind="outline" name="to" value="new">Reopen</SubmitButton></ActionForm>}
              </div>
              {job.status === "new" && <p className="mt-3 text-sm text-muted">Confirm the day first, then you can start work.</p>}
            </Box>
          )}

          <Box title="Customer">
            <ul className="space-y-2">
              <li><a href={`tel:${job.customer.phone.replace(/[^+\d]/g, "")}`} className="underline underline-offset-4">{job.customer.phone}</a></li>
              <li><a href={`mailto:${job.customer.email}`} className="break-all underline underline-offset-4">{job.customer.email}</a></li>
              <li><a href={map} target="_blank" rel="noreferrer" className="underline underline-offset-4">{job.address}, {job.postcode}</a> <span className="text-muted">({job.place})</span></li>
              <li><Link href={visitPath(job)} target="_blank" className="underline underline-offset-4">What the customer sees</Link></li>
            </ul>
            {job.customerNotes && <p className="mt-4 whitespace-pre-line border-l-2 border-livery pl-3">{job.customerNotes}</p>}
          </Box>

          <Box title="Price">
            <dl className="space-y-2">
              {([["Labour", job.labourPence], ["Call-out", job.callOutPence], ["Travel", job.travelFeePence], ["Approved parts", total - job.labourPence - job.callOutPence - job.travelFeePence]] as const).map(([k, v]) => v > 0 ? <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd>{formatGBP(v)}</dd></div> : null)}
              <div className="flex justify-between border-t border-line pt-2 text-lg"><dt>Total</dt><dd>{formatGBP(total)}</dd></div>
            </dl>
            {job.paid ? <p className="mt-3">Paid {formatGBP(job.paid.pence)} by {job.paid.method.toLowerCase()}, {stamp(job.paid.at)}</p> : job.status !== "new" && job.status !== "cancelled" && (
              <ActionForm action={markPaidAction.bind(null, ref)} className="mt-5 grid gap-3 border-t border-line pt-4">
                <div className="grid grid-cols-2 gap-3">
                  <Labelled id="method" label="Paid by"><select id="method" name="method" className="field"><option>Card</option><option>Cash</option><option>Bank transfer</option><option>Invoice</option></select></Labelled>
                  <Labelled id="paid" label="Amount (£)"><input id="paid" name="price" required inputMode="decimal" defaultValue={(total / 100).toFixed(2)} className="field" /></Labelled>
                </div>
                <div><SubmitButton kind="outline">Record payment</SubmitButton></div>
                <p className="text-sm text-muted">This is a record only. It doesn't take the money.</p>
              </ActionForm>
            )}
          </Box>

          <Box title="Team notes">
            <ActionForm action={addNoteAction.bind(null, ref)} reset className="grid gap-3">
              <label htmlFor="note" className="sr-only">Note</label>
              <textarea id="note" name="text" required rows={2} maxLength={1000} placeholder="Only the team sees these" className="field" />
              <div><SubmitButton kind="outline">Add note</SubmitButton></div>
            </ActionForm>
            <ul className="mt-4">{job.notes.map((n) => <li key={n.at} className="border-t border-line py-3"><span className="whitespace-pre-line">{n.text}</span><span className="block text-sm text-muted">{n.who}, {stamp(n.at)}</span></li>)}</ul>
          </Box>

          <Box title="History"><ul>{[...job.history].reverse().map((h, i) => <li key={i} className="border-t border-line py-2 first:border-0 first:pt-0">{h.what}<span className="block text-sm text-muted">{h.who}, {stamp(h.at)}</span></li>)}</ul></Box>
        </div>
      </div>
    </>
  );
}

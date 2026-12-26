import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { TakeCard } from "@/components/admin/TakeCard";
import { PhotoPicker } from "@/components/admin/PhotoPicker";
import { Box, Empty, Labelled } from "@/components/admin/ui";
import { answerFaultAction, dropFeeAction, addNoteAction, addPartAction, addStockPartAction, markPaidAction, partAnswerAction, removePhotoAction, saveWorkAction, sellShelfAction } from "@/app/admin/(desk)/actions";
import { formatGBP, getPublishedServices, getServiceBySlug } from "@/data/services";
import { checksFor } from "@/data/add-ons";
import { chargeableExtras } from "@/lib/booking-calculator";
import type { StockItem } from "@/lib/control/field";
import type { Fault } from "@/lib/control/fleet";
import { FAULT_KINDS, HANDOVER_LABEL } from "@/lib/control/labels";
import { listReaders } from "@/lib/control/reader";
import { addDays, today } from "@/lib/control/settings";
import { amountDue, bikeTitle, giftPence, howPaid, jobTotal, mapLink, READING_LABEL, unattended, visitPath, type Job, type Readings } from "@/lib/control/jobs";
import type { Row } from "@/lib/control/store";

/** The parts of a job sheet, shared by /admin and /engineer. */

export const stamp = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
const isOpen = (job: Job) => job.status !== "done" && job.status !== "cancelled";

export function BikeWork({ job }: { job: Job }) {
  return (
    <>
    {job.bikes.map((b, i) => {
      const s = getServiceBySlug(b.serviceSlug);
      return (
        <Box key={i} title={bikeTitle(b)}>
          <p className="text-muted">{s ? [s.name, ...chargeableExtras(s, b.extraIds).map((x) => x.name)].join(", ") : b.serviceSlug} · {b.type}</p>
          {job.status === "new" || job.status === "cancelled" ? null : (
            <ActionForm action={saveWorkAction.bind(null, job.reference)} className="mt-5 grid gap-5">
              <input type="hidden" name="bike" value={i} />
              {checksFor(s, b.extraIds).length > 0 && (
                <fieldset>
                  <legend className="mono-label mb-2">Checklist</legend>
                  {checksFor(s, b.extraIds).map((c) => (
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
              <fieldset className="grid gap-4 sm:grid-cols-2">
                <legend className="mb-2">Offer the next visit <span className="text-muted">(optional)</span></legend>
                <Labelled id={`dueDate-${i}`} label="Due by"><input id={`dueDate-${i}`} name="dueDate" type="date" min={addDays(today(), 1)} defaultValue={b.dueDate ?? ""} className="field" /></Labelled>
                <Labelled id={`dueService-${i}`} label="For"><select id={`dueService-${i}`} name="dueService" defaultValue={b.dueService ?? ""} className="field"><option value="">Nothing yet</option>{getPublishedServices().filter((x) => x.pricePence > 0 && x.eligibleBicycleTypes.includes(b.type)).map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select></Labelled>
                <p className="text-sm text-muted sm:col-span-2">When it comes round, we can offer them a day we're already nearby, at a set price.</p>
              </fieldset>
              <div className="flex flex-wrap items-center gap-4"><SubmitButton kind="outline">Save this bike</SubmitButton>{b.passportId && <Link href={`/passport/${b.passportId}`} className="underline underline-offset-4">Open Passport</Link>}</div>
            </ActionForm>
          )}
        </Box>
      );
    })}
    </>
  );
}

/** What riders reported from the bike's tag. Each one needs an answer before the visit can be finished. */
export function FaultsBox({ job, faults }: { job: Job; faults: Row<Fault>[] }) {
  if (!faults.length) return null;
  return (
    <Box title="Faults riders reported" className="border-l-4 border-l-livery">
      <ul>
        {faults.map(({ id, data: f }) => (
          <li key={id} className="border-t border-line py-4 first:border-0 first:pt-0">
            <p className="text-lg">{f.label || f.bike}: {FAULT_KINDS[f.kind]}{!f.rideable && <span className="rounded-card ml-3 bg-[#f1d3cb] px-2.5 py-0.5 text-sm text-[#5b1d0e]">Not being ridden</span>}</p>
            {f.text && <p className="mt-1 whitespace-pre-line">"{f.text}"</p>}
            <p className="mt-1 text-sm text-muted">{f.label && `${f.bike}. `}{f.reporter ? `${f.reporter}, ` : ""}{stamp(f.at)}</p>
            {f.photoId && (
              // eslint-disable-next-line @next/next/no-img-element -- private, so it can't go through the image optimiser
              <a href={`/api/photos/${f.photoId}?fault=${id}`} target="_blank" rel="noreferrer"><img src={`/api/photos/${f.photoId}?fault=${id}`} alt="The fault, taken by the rider" loading="lazy" className="rounded-card mt-3 h-40 w-56 object-cover" /></a>
            )}
            {f.answer && <p className="mt-3 border-l-4 border-livery pl-3">{f.answer.fixed ? "Fixed" : "Not fixed"}{f.answer.note && `: ${f.answer.note}`}</p>}
            {job.status === "in_progress" && f.status === "booked" && (
              <ActionForm action={answerFaultAction.bind(null, job.reference, id)} className="mt-3 flex flex-wrap items-end gap-3">
                <div className="min-w-56 flex-1"><Labelled id={`fault-${id}`} label="Note for the customer"><input id={`fault-${id}`} name="note" maxLength={300} defaultValue={f.answer?.note} className="field" /></Labelled></div>
                <SubmitButton name="answer" value="fixed">Fixed</SubmitButton>
                <SubmitButton name="answer" value="not" kind="outline">Not fixed</SubmitButton>
              </ActionForm>
            )}
          </li>
        ))}
      </ul>
    </Box>
  );
}

export function PartsBox({ job, stock }: { job: Job; stock: Row<StockItem>[] }) {
  const open = isOpen(job);
  const shelf = stock.filter((s) => s.data.shelf && s.data.quantity > 0);
  return (
    <Box title="Parts and van shop">
      {job.parts.length > 0 && (
        <ul className="mb-5">
          {job.parts.map((p) => (
            <li key={p.id} className="border-t border-line py-4">
              <div className="flex items-baseline justify-between gap-4"><span>{p.name}</span><span>{formatGBP(p.pence)}</span></div>
              <p className="text-sm text-muted">{p.reason}</p>
              {p.status === "asked" ? (
                <ActionForm action={partAnswerAction.bind(null, job.reference)} className="mt-3 flex flex-wrap items-center gap-2">
                  <input type="hidden" name="part" value={p.id} />
                  <span className="mr-2 text-sm">Waiting for an answer. Did they tell you?</span>
                  <SubmitButton kind="outline" name="answer" value="yes">Said yes</SubmitButton>
                  <SubmitButton kind="outline" name="answer" value="no">Said no</SubmitButton>
                  <SubmitButton kind="outline" name="answer" value="remove">Remove</SubmitButton>
                </ActionForm>
              ) : (
                <p className="mt-1 text-sm">{p.status === "approved" ? "Approved" : "Declined"} by {p.answeredBy === "Customer" ? "the customer online" : `the customer, noted by ${p.answeredBy}`}, {p.answeredAt && stamp(p.answeredAt)}</p>
              )}
              {p.retail && open && !job.paid && (
                <ActionForm action={partAnswerAction.bind(null, job.reference)} className="mt-2">
                  <input type="hidden" name="part" value={p.id} />
                  <SubmitButton kind="outline" name="answer" value="remove">They don't want it</SubmitButton>
                </ActionForm>
              )}
            </li>
          ))}
        </ul>
      )}
      {open ? (
        <>
        <ActionForm action={addPartAction.bind(null, job.reference)} reset className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <Labelled id="part-name" label="Part"><input id="part-name" name="name" required maxLength={80} className="field" /></Labelled>
          <Labelled id="part-price" label="Price, fitted (£)"><input id="part-price" name="price" required inputMode="decimal" className="field" /></Labelled>
          <div className="sm:col-span-2"><Labelled id="part-reason" label="Why it needs doing" hint="Include the reading if you have one. The customer sees this."><input id="part-reason" name="reason" required maxLength={300} className="field" /></Labelled></div>
          <div className="sm:col-span-2"><SubmitButton kind="outline">Ask the customer</SubmitButton></div>
        </ActionForm>
        {stock.length > 0 && (
          <details className="mt-6 border-t border-line pt-4">
            <summary className="min-h-11 cursor-pointer py-2 underline underline-offset-4">Quote something from the van</summary>
            <ActionForm action={addStockPartAction.bind(null, job.reference)} reset className="mt-3 grid gap-4">
              <Labelled id="stock-part" label="Part"><select id="stock-part" name="stock" required className="field">{stock.map((s) => <option key={s.id} value={s.id}>{s.data.name}, {formatGBP(s.data.pence)} ({s.data.quantity} left)</option>)}</select></Labelled>
              <Labelled id="stock-reason" label="Why it needs doing"><input id="stock-reason" name="reason" required maxLength={300} className="field" /></Labelled>
              <div><SubmitButton kind="outline">Ask the customer</SubmitButton></div>
            </ActionForm>
          </details>
        )}
        {shelf.length > 0 && !job.paid && (
          <details className="mt-4 border-t border-line pt-4">
            <summary className="min-h-11 cursor-pointer py-2 underline underline-offset-4">Sell something from the shelf</summary>
            <ActionForm action={sellShelfAction.bind(null, job.reference)} reset className="mt-3 grid gap-4">
              <Labelled id="shelf-item" label="What they're buying" hint="Only once they've said yes. It goes straight on the bill."><select id="shelf-item" name="item" required className="field">{shelf.map((s) => <option key={s.id} value={s.id}>{s.data.name}, {formatGBP(s.data.pence)} ({s.data.quantity} left)</option>)}</select></Labelled>
              <div><SubmitButton kind="outline">Add to the bill</SubmitButton></div>
            </ActionForm>
          </details>
        )}
        </>
      ) : job.parts.length === 0 && <Empty>No parts were quoted.</Empty>}
    </Box>
  );
}

export function PhotosBox({ job }: { job: Job }) {
  const photos = job.photos ?? [];
  return (
    <Box title="Photos">
      {photos.length > 0 && (
        <ul className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p) => (
            <li key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- private, so it can't go through the image optimiser */}
              <a href={`/api/photos/${p.id}?job=${job.reference}`} target="_blank" rel="noreferrer"><img src={`/api/photos/${p.id}?job=${job.reference}`} alt={`${p.label}, taken by ${p.who}`} loading="lazy" className="rounded-card aspect-[4/3] w-full object-cover" /></a>
              <div className="mt-1 flex items-center justify-between gap-2 text-sm">
                <span>{p.label}</span>
                {isOpen(job) && <ActionForm action={removePhotoAction.bind(null, job.reference, p.id)} confirm="Delete this photo?"><button type="submit" className="min-h-11 text-muted underline underline-offset-4 hover:text-ink">Delete</button></ActionForm>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {isOpen(job) && job.status !== "new" ? <PhotoPicker key={job.status} reference={job.reference} first={unattended(job) ? (job.status === "confirmed" ? "Arrival" : "Returned") : "Before"} /> : photos.length === 0 && <Empty>No photos.</Empty>}
      {isOpen(job) && job.status !== "new" && <p className="mt-3 text-sm text-muted">The customer sees these on their visit page. Keep people and house numbers out of them.</p>}
    </Box>
  );
}

/** Shown wherever an engineer looks before knocking on a door. */
export function HandoverNote({ job }: { job: Job }) {
  if (!job.handover || !unattended(job)) return null;
  return (
    <div className="mt-4 border-l-4 border-livery pl-3">
      <p>Nobody's handing it over. {HANDOVER_LABEL[job.handover.how]}.</p>
      <p className="mt-1">"{job.handover.note}"</p>
      <p className="mt-1 text-sm text-muted">Take an Arrival photo before you move it and a Returned photo when it's back. Ring them if you need a code.</p>
    </div>
  );
}

export function CustomerBox({ job }: { job: Job }) {
  return (
    <Box title="Customer">
      <ul className="space-y-2">
        <li><a href={`tel:${job.customer.phone.replace(/[^+\d]/g, "")}`} className="underline underline-offset-4">{job.customer.phone}</a></li>
        <li><a href={`mailto:${job.customer.email}`} className="break-all underline underline-offset-4">{job.customer.email}</a></li>
        <li><a href={mapLink(job)} target="_blank" rel="noreferrer" className="underline underline-offset-4">{job.address}, {job.postcode}</a> <span className="text-muted">({job.place})</span></li>
        <li><Link href={visitPath(job)} target="_blank" className="underline underline-offset-4">What the customer sees</Link></li>
      </ul>
      <HandoverNote job={job} />
      {job.customerNotes && <p className="mt-4 whitespace-pre-line border-l-2 border-livery pl-3">{job.customerNotes}</p>}
    </Box>
  );
}

export async function PriceBox({ job }: { job: Job }) {
  const readers = amountDue(job) > 0 ? await listReaders() : [];
  const total = jobTotal(job);
  const due = amountDue(job);
  const ask = due || total - giftPence(job);
  return (
    <Box title="Price">
      <dl className="space-y-2">
        {([["Labour", job.labourPence], ["Call-out", job.callOutPence], ["Travel", job.travelFeePence], ["Parts and shop", total - job.labourPence - job.callOutPence - job.travelFeePence]] as const).map(([k, v]) => v > 0 ? <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd>{formatGBP(v)}</dd></div> : null)}
        <div className="flex justify-between border-t border-line pt-2 text-lg"><dt>Total</dt><dd>{formatGBP(total)}</dd></div>
        {giftPence(job) > 0 && <div className="flex justify-between"><dt className="text-muted">Gift card</dt><dd>−{formatGBP(giftPence(job))}</dd></div>}
        {Boolean(job.lateFeePence) && <div className="flex justify-between"><dt>Late fee owed instead</dt><dd>{formatGBP(job.lateFeePence!)}</dd></div>}
      </dl>
      {job.extra?.map((x) => <p key={x.ref} className="mt-3 border-l-4 border-red-600 pl-3">A second payment of {formatGBP(x.pence)} came in {stamp(x.at)}. Refund it in Stripe.</p>)}
      {due > 0 && !job.paid && <p className="mt-3">{formatGBP(due)} to pay. The customer can pay from their visit page.</p>}
      {readers.length > 0 && <TakeCard reference={job.reference} price={formatGBP(due)} readers={readers} waiting={job.reader?.pence ? job.reader.reader : undefined} />}
      {Boolean(job.lateFeePence) && !job.paid && <ActionForm action={dropFeeAction.bind(null, job.reference)} className="mt-3"><SubmitButton kind="outline">Take the late fee off</SubmitButton></ActionForm>}
      {job.paid ? <p className="mt-3">Paid {howPaid(job)}, {stamp(job.paid.at)}</p> : job.status !== "new" && (job.status !== "cancelled" || due > 0) && (
        <ActionForm action={markPaidAction.bind(null, job.reference)} className="mt-5 grid gap-3 border-t border-line pt-4">
          <div className="grid grid-cols-2 gap-3">
            <Labelled id="method" label="Paid by"><select id="method" name="method" className="field"><option>Card</option><option>Cash</option><option>Bank transfer</option><option>Invoice</option></select></Labelled>
            <Labelled id="paid" label="Amount (£)"><input id="paid" name="price" required inputMode="decimal" defaultValue={(ask / 100).toFixed(2)} className="field" /></Labelled>
          </div>
          <div><SubmitButton kind="outline">Record payment</SubmitButton></div>
          <p className="text-sm text-muted">This is a record only, for money taken another way. It doesn't charge a card.</p>
        </ActionForm>
      )}
    </Box>
  );
}

export function NotesBox({ job }: { job: Job }) {
  return (
    <Box title="Team notes">
      <ActionForm action={addNoteAction.bind(null, job.reference)} reset className="grid gap-3">
        <label htmlFor="note" className="sr-only">Note</label>
        <textarea id="note" name="text" required rows={2} maxLength={1000} placeholder="Only the team sees these" className="field" />
        <div><SubmitButton kind="outline">Add note</SubmitButton></div>
      </ActionForm>
      <ul className="mt-4">{job.notes.map((n) => <li key={n.at} className="border-t border-line py-3"><span className="whitespace-pre-line">{n.text}</span><span className="block text-sm text-muted">{n.who}, {stamp(n.at)}</span></li>)}</ul>
    </Box>
  );
}

export function HistoryBox({ job }: { job: Job }) {
  return (
    <Box title="History"><ul>{[...job.history].reverse().map((h, i) => <li key={i} className="border-t border-line py-2 first:border-0 first:pt-0">{h.what}<span className="block text-sm text-muted">{h.who}, {stamp(h.at)}</span></li>)}</ul></Box>
  );
}

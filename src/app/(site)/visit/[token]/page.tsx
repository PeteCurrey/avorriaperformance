import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { answerPartAction, approveAllAction, giftCardAction, handoverAction, payAction, requestChangeAction, reviewAction } from "@/app/(site)/visit/actions";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { CANCEL_SHORT } from "@/data/terms";
import { chargeableExtras } from "@/lib/booking-calculator";
import { HandoverFields } from "@/components/booking/HandoverFields";
import { HANDOVER_LABEL } from "@/lib/control/labels";
import { canPayOnline } from "@/lib/control/payments";
import { amountDue, bikeTitle, getJobByLink, giftPence, howPaid, jobTotal, partsPence, unattended, type JobStatus } from "@/lib/control/jobs";
import { currentClient } from "@/lib/control/clients";
import { ShareDay } from "@/components/street/ShareDay";
import { getSettings, today } from "@/lib/control/settings";
import { niceDate, WINDOW_LABEL } from "@/lib/dates";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your visit", robots: { index: false, follow: false }, referrer: "same-origin" };

const HEADLINE: Record<JobStatus, string> = {
  new: "We've got your request",
  confirmed: "Your visit is booked",
  in_progress: "We're working on it",
  done: "All done",
  cancelled: "This visit is cancelled",
};
const STEPS: Array<[JobStatus, string]> = [["new", "Requested"], ["confirmed", "Confirmed"], ["in_progress", "In the stand"], ["done", "Done"]];

export default async function VisitPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ paid?: string }> }) {
  const [{ token }, { paid: back }] = await Promise.all([params, searchParams]);
  const job = await getJobByLink(decodeURIComponent(token)).catch(() => null);
  if (!job) notFound();
  const signedIn = (await currentClient().catch(() => null))?.email === job.customer.email;
  const photos = job.photos ?? [];
  const owed = amountDue(job);
  const late = job.status === "cancelled" && Boolean(job.lateFeePence);
  const due = job.onWay && new Date(Date.parse(job.onWay.at) + job.onWay.minutes * 60_000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

  const asked = job.parts.filter((p) => p.status === "asked");
  const answered = job.parts.filter((p) => p.status !== "asked");
  const reached = STEPS.findIndex(([s]) => s === job.status);
  const open = job.status === "new" || job.status === "confirmed";

  const share = job.status === "confirmed" && job.streetCode && job.date > today() && (await getSettings()).growth.streetDays;

  return (
    <div className="mx-auto max-w-[1000px] px-5 py-12 sm:px-8 lg:py-16">
      <p className="text-muted">{signedIn && <><Link href="/account/visits" className="underline underline-offset-4">Your visits</Link> / </>}Visit {job.reference}</p>
      <h1 className="font-display mt-2 text-4xl sm:text-5xl">{due && job.status === "confirmed" ? "We're on our way" : HEADLINE[job.status]}</h1>
      <p className="mt-4 text-xl">
        {niceDate(job.date)}, {job.time ? `${job.status === "new" ? "you asked for" : "arriving about"} ${job.time}` : WINDOW_LABEL[job.window].toLowerCase()}
      </p>
      {due && job.status === "confirmed" && <p className="mt-4 border-l-4 border-livery pl-3">We should be with you about {due}. Please leave us a parking space.</p>}
      {job.status === "new" && <p className="mt-2 text-muted">This is the day you asked for. It's booked once we confirm it.</p>}

      {back && (
        <p role="status" className="mt-6 border-l-4 border-livery pl-3">{job.paid ? "Thank you, that's paid. This page is your record of it." : "We're waiting for your card payment to come through. It usually takes a few seconds, so refresh this page. Please don't pay twice."}</p>
      )}

      {job.status !== "cancelled" && (
        <ol className="mt-8 grid grid-cols-4 gap-2" data-still>
          {STEPS.map(([key, label], i) => (
            <li key={key} aria-current={i === reached ? "step" : undefined} className={`border-t-4 pt-2 text-sm sm:text-base ${i <= reached ? "border-livery" : "border-line text-muted"}`}>
              {label}
            </li>
          ))}
        </ol>
      )}

      {asked.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl">We need a yes or no</h2>
          <ul className="mt-4 space-y-4">
            {asked.map((p) => (
              <li key={p.id} className="rounded-card border-l-4 border-livery bg-raised p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-xl">{p.name}</h3>
                  <span className="text-xl">{formatGBP(p.pence)}</span>
                </div>
                {p.reason && <p className="mt-2 text-muted">{p.reason}</p>}
                <ActionForm action={answerPartAction.bind(null, token)} className="mt-5 flex flex-wrap gap-3">
                  <input type="hidden" name="part" value={p.id} />
                  <SubmitButton name="answer" value="yes">Yes, fit it</SubmitButton>
                  <SubmitButton name="answer" value="no" kind="outline">No, leave it</SubmitButton>
                </ActionForm>
              </li>
            ))}
          </ul>
          {asked.length > 1 && (
            <ActionForm action={approveAllAction.bind(null, token)} className="mt-5">
              {asked.map((p) => <input key={p.id} type="hidden" name="part" value={p.id} />)}
              <SubmitButton kind="outline">Yes to all {asked.length}, {formatGBP(asked.reduce((n, p) => n + p.pence, 0))}</SubmitButton>
            </ActionForm>
          )}
        </section>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <section>
          <h2 className="font-display text-2xl">{job.bikes.length > 1 ? "The bikes" : "The bike"}</h2>
          <ul className="mt-4 border-t border-ink" data-still>
            {job.bikes.map((b, i) => {
              const s = getServiceBySlug(b.serviceSlug);
              return (
                <li key={i} className="border-b border-line py-5">
                  <h3 className="font-display text-xl">{bikeTitle(b)}</h3>
                  <p className="text-muted">{s ? [s.name, ...chargeableExtras(s, b.extraIds).map((x) => x.name)].join(", ") : b.serviceSlug}</p>
                  {job.status === "done" && b.workDone && <p className="mt-3 whitespace-pre-line">{b.workDone}</p>}
                  {job.status === "done" && b.passportId && <Link href={`/passport/${b.passportId}`} className="btn btn-outline mt-4">Open its Passport</Link>}
                </li>
              );
            })}
          </ul>
          {photos.length > 0 && (
            <>
              <h2 className="font-display mt-10 text-2xl">Photos from the visit</h2>
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((p) => {
                  const src = `/api/photos/${p.id}?visit=${encodeURIComponent(token)}`;
                  return (
                    <li key={p.id}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- private, so it can't go through the image optimiser */}
                      <a href={src} target="_blank" rel="noreferrer"><img src={src} alt={`Your bike: ${p.label.toLowerCase()}`} loading="lazy" className="rounded-card aspect-[4/3] w-full object-cover" /></a>
                      <p className="mt-1 text-sm text-muted">{p.label}</p>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <h2 className="font-display mt-10 text-2xl">Where</h2>
          <p className="mt-2">{job.address}, {job.postcode}</p>
          {job.handover && unattended(job) && <p className="mt-2 text-muted">You won't be there. {HANDOVER_LABEL[job.handover.how]}: {job.handover.note}</p>}
        </section>

        <section className="rounded-card self-start bg-raised p-6">
          <h2 className="font-display text-2xl">{owed > 0 ? "To pay" : "Price"}</h2>
          <dl className="mt-4 space-y-2">
            {late && <div className="flex justify-between"><dt className="text-muted">Cancelled with less than 24 hours' notice</dt><dd>{formatGBP(job.lateFeePence!)}</dd></div>}
            {!late && <>
            {([["Labour", job.labourPence], ["Call-out", job.callOutPence], ["Travel", job.travelFeePence]] as const).map(([k, v]) =>
              v > 0 ? <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd>{formatGBP(v)}</dd></div> : null,
            )}
            {answered.map((p) => (
              <div key={p.id} className="flex justify-between gap-4">
                <dt className="text-muted">{p.name}{p.status === "declined" && " (you said no)"}</dt>
                <dd>{p.status === "approved" ? formatGBP(p.pence) : "Not fitted"}</dd>
              </div>
            ))}
            <div className="flex justify-between border-t border-line pt-3 text-xl"><dt>{partsPence(job) || job.status === "done" ? "Total" : "Total before parts"}</dt><dd>{formatGBP(jobTotal(job))}</dd></div>
            {giftPence(job) > 0 && <div className="flex justify-between"><dt className="text-muted">Gift card</dt><dd>−{formatGBP(giftPence(job))}</dd></div>}
            {giftPence(job) > 0 && owed > 0 && <div className="flex justify-between border-t border-line pt-3 text-xl"><dt>Left to pay</dt><dd>{formatGBP(owed)}</dd></div>}
            </>}
          </dl>
          <p className="mt-3 text-sm text-muted">{job.paid ? `Paid ${howPaid(job)}.` : owed > 0 ? "" : job.status === "cancelled" ? "Nothing to pay." : "Nothing to pay until the work is done. You can use a card or a gift card here."}</p>
          {owed > 0 && canPayOnline() && !back && (
            <div className="mt-5 grid gap-5">
              <ActionForm action={payAction.bind(null, token)} go><SubmitButton>Pay {formatGBP(owed)} by card</SubmitButton></ActionForm>
              <p className="text-sm text-muted">You pay on Stripe's secure page. We never see your card number.</p>
            </div>
          )}
          {owed > 0 && !canPayOnline() && <p className="mt-3">Pay your technician, or <Link href="/contact" className="underline">send us a message</Link>.</p>}
          {owed > 0 && !late && !back && (
            <ActionForm action={giftCardAction.bind(null, token)} className="mt-6 grid gap-3 border-t border-line pt-5">
              <label htmlFor="gift-code" className="mono-label">Got a gift card?</label>
              <input id="gift-code" name="code" required maxLength={40} autoComplete="off" spellCheck={false} placeholder="AV-XXXX-XXXX-XXXX" className="field uppercase placeholder:normal-case" />
              <div><SubmitButton kind="outline">Use it</SubmitButton></div>
            </ActionForm>
          )}
        </section>
      </div>

      {share && <div className="mt-12"><ShareDay url={`${SITE_URL}/street/${job.streetCode}`} day={niceDate(job.date)} hasCallOut={job.callOutPence > 0} /></div>}

      {open && (
        <section className="mt-12 border-t border-line pt-8">
          <h2 className="font-display text-2xl">No need to be home</h2>
          <p className="mt-2 max-w-2xl text-muted">Tell us where the bike will be and we'll do the rest. You can change this until we start.</p>
          <ActionForm action={handoverAction.bind(null, token)} className="mt-5 grid max-w-xl gap-4">
            <HandoverFields key={job.handover?.how ?? "meet"} how={job.handover?.how} note={job.handover?.note} />
            <div><SubmitButton kind="outline">Save</SubmitButton></div>
          </ActionForm>
        </section>
      )}

      {open && (
        <section className="mt-12 border-t border-line pt-8">
          <h2 className="font-display text-2xl">Need to change it?</h2>
          <p className="mt-2 max-w-2xl text-muted">{CANCEL_SHORT} <Link href="/terms#cancelling" className="underline">How cancelling works</Link></p>
          {job.request ? (
            <p className="mt-5 border-l-4 border-livery pl-3">You've asked to {job.request.kind === "cancel" ? "cancel" : "move"} this visit. We'll confirm it with you.</p>
          ) : (
            <ActionForm action={requestChangeAction.bind(null, token)} className="mt-5 grid max-w-xl gap-4">
              <fieldset className="flex flex-wrap gap-6">
                <legend className="sr-only">What would you like to do?</legend>
                <label className="flex items-center gap-2"><input type="radio" name="kind" value="move" defaultChecked className="h-5 w-5 accent-[var(--accent)]" /> Move it</label>
                <label className="flex items-center gap-2"><input type="radio" name="kind" value="cancel" className="h-5 w-5 accent-[var(--accent)]" /> Cancel it</label>
              </fieldset>
              <div>
                <label htmlFor="change-text" className="mono-label">Days that suit you, or anything we should know</label>
                <textarea id="change-text" name="text" rows={3} maxLength={500} className="field mt-2" />
              </div>
              <div><SubmitButton kind="outline">Send</SubmitButton></div>
            </ActionForm>
          )}
        </section>
      )}

      {job.status === "done" && (
        <section className="mt-12 border-t border-line pt-8">
          <h2 className="font-display text-2xl">How did we do?</h2>
          <p className="mt-2 max-w-2xl text-muted">Good or bad, we'd like to know. If we put it on the site, only your name as you write it here and your area will show.</p>
          <ActionForm action={reviewAction.bind(null, token)} className="mt-5 grid max-w-xl gap-4">
            <div><label htmlFor="review-quote" className="mono-label">Your review</label><textarea id="review-quote" name="quote" required rows={4} maxLength={600} className="field mt-2" /></div>
            <div><label htmlFor="review-name" className="mono-label">Name to show</label><input id="review-name" name="name" required maxLength={60} className="field mt-2" /></div>
            <div><SubmitButton>Send review</SubmitButton></div>
          </ActionForm>
        </section>
      )}

      <p className="mt-12 text-muted">Something else? <Link href="/contact" className="underline">Send us a message</Link>. This page is private to you, so please don't share the link.</p>
      {!signedIn && <p className="mt-3 text-muted"><Link href="/login?as=client&new=1" className="underline underline-offset-4">Open an account</Link> with the email you booked with, to keep every visit and bike in one place.</p>}
    </div>
  );
}

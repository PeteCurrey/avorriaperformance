import type { Metadata } from "next";
import Link from "next/link";
import { sendOfferAction, withdrawOfferAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { isLive, offerPath, offerTotal, reminderDesk } from "@/lib/control/offers";
import { addDays, getSettings, today } from "@/lib/control/settings";
import { permissionsOf, requireStaff, type StaffRecord } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Service offers" };

const DAY = { weekday: "short", day: "numeric", month: "short" } as const;
const SAYS = { sent: "Not answered in time", taken: "Booked", declined: "Said not now", withdrawn: "Withdrawn" };

export default async function RemindersPage() {
  await requireStaff("jobs_all");
  const [{ due, offers }, staff, { growth }] = await Promise.all([reminderDesk(), listRows<StaffRecord>("staff"), getSettings()]);
  const team = staff.filter((t) => t.data.active && permissionsOf(t.data).includes("jobs_own"));
  const live = offers.filter((o) => isLive(o.data));
  const past = offers.filter((o) => !isLive(o.data)).slice(0, 20);
  const answered = offers.filter((o) => !isLive(o.data) && o.data.status !== "withdrawn");
  const taken = answered.filter((o) => o.data.status === "taken");
  return (
    <>
      <Title sub="Bikes coming due, each with a day the van is already nearby. The customer gets a set price and books it in one tap.">Service offers</Title>
      <p className="mb-6 text-muted">{growth.autoOffers ? "Offers go out by themselves each morning, when we're nearby. You can still send one here." : "Nothing is sent until you press Send. You can have them go out by themselves in Settings."}{answered.length > 0 && ` ${taken.length} of ${answered.length} offers booked so far, worth ${formatGBP(taken.reduce((n, o) => n + offerTotal(o.data), 0))} before parts.`}</p>
      <div className="grid gap-6">
        <Box title="Due now or soon">
          {!due.length && <Empty>Nothing is due. Engineers set the next date on the job sheet when they finish a bike.</Empty>}
          <ul>
            {due.map((d) => (
              <li key={d.passportId} className="grid gap-4 border-t border-line py-5 first:border-0 first:pt-0 xl:grid-cols-[1fr_1.4fr]">
                <div>
                  <h2 className="font-display text-xl">{d.last.customer.name}, {d.last.postcode}</h2>
                  <p>{d.passport.bike}: {getServiceBySlug(d.serviceSlug)!.name}</p>
                  <p className="text-muted">{d.dueDate < today() ? "Was due" : "Due"} {niceDate(d.dueDate, DAY)}. {d.why}</p>
                  <p className="text-sm"><Link href={`/passport/${d.passportId}`} className="underline underline-offset-4">Passport</Link></p>
                </div>
                {d.asked ? (
                  <ActionForm action={sendOfferAction.bind(null, d.passportId)} className="grid gap-3 sm:grid-cols-3">
                    <p className="text-muted sm:col-span-3">{d.slot ? `The van's ${d.slot.joined ? "in the same few streets" : `in ${d.last.postcode.split(" ")[0]}`} that day.${d.slot.joined ? " No call-out or travel." : ""}` : "No visit near them is booked yet. Pick a day yourself, or wait until one is."}</p>
                    <Labelled id={`date-${d.passportId}`} label="Day"><input id={`date-${d.passportId}`} name="date" type="date" required min={addDays(today(), 1)} defaultValue={d.slot?.date} className="field" /></Labelled>
                    <Labelled id={`time-${d.passportId}`} label="Arrive at"><input id={`time-${d.passportId}`} name="time" type="time" required defaultValue={d.slot?.time} className="field" /></Labelled>
                    <Labelled id={`who-${d.passportId}`} label="Engineer"><select id={`who-${d.passportId}`} name="assignedTo" defaultValue={d.slot?.assignedTo ?? ""} className="field"><option value="">No one yet</option>{team.map((t) => <option key={t.id} value={t.id}>{t.data.name}</option>)}</select></Labelled>
                    <div><SubmitButton>Send offer</SubmitButton></div>
                  </ActionForm>
                ) : (
                  <p className="text-muted">They booked before we asked about reminders, so we can't email them an offer. <a href={`tel:${d.last.customer.phone.replace(/[^+\d]/g, "")}`} className="text-ink underline underline-offset-4">Call {d.last.customer.phone}</a></p>
                )}
              </li>
            ))}
          </ul>
        </Box>
        <Box title="Waiting for an answer">
          {!live.length && <Empty>No offers are out.</Empty>}
          <ul>
            {live.map(({ id, data: o }) => (
              <li key={id} className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-4 first:border-0 first:pt-0">
                <span>{o.customer.name}: {niceDate(o.date, DAY)} at {o.time}, {formatGBP(offerTotal(o))}<span className="block text-sm text-muted">{o.bike.name}, {getServiceBySlug(o.serviceSlug)?.name}. {o.emailed ? `Emailed by ${o.who}` : `Made by ${o.who}. The email didn't go, so send them the link yourself`}. Open until {niceDate(o.until, DAY)}.</span></span>
                <span className="flex gap-2"><Link href={offerPath(id)} target="_blank" className="btn btn-outline">See it</Link><ActionForm action={withdrawOfferAction.bind(null, id)} confirm="Withdraw this offer?"><SubmitButton kind="outline">Withdraw</SubmitButton></ActionForm></span>
              </li>
            ))}
          </ul>
        </Box>
        {past.length > 0 && (
          <Box title="Answered">
            <ul>{past.map(({ id, data: o }) => <li key={id} className="flex flex-wrap justify-between gap-3 border-t border-line py-3 first:border-0 first:pt-0"><span>{o.customer.name}, {o.bike.name}<span className="block text-sm text-muted">For {niceDate(o.date, DAY)}</span></span><span>{o.jobRef ? <Link href={`/admin/jobs/${o.jobRef}`} className="underline underline-offset-4">{SAYS[o.status]}</Link> : SAYS[o.status]}</span></li>)}</ul>
          </Box>
        )}
      </div>
    </>
  );
}

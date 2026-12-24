import type { Metadata } from "next";
import Link from "next/link";
import { addToVisitAction, closeFaultAction } from "@/app/account/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { FaultLine, StateTag } from "@/components/fleet/Parts";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { fleetArea, STATE_LABEL, type FleetState } from "@/lib/control/fleet";
import { visitPath } from "@/lib/control/jobs";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Fleet" };

const DAY = { day: "numeric", month: "long", year: "numeric" } as const;
const CHECK = getServiceBySlug("essential-check")!;

export default async function FleetPage({ searchParams }: { searchParams: Promise<{ show?: string; q?: string }> }) {
  const [{ fleet, upcoming }, { show, q = "" }] = await Promise.all([fleetArea(), searchParams]);
  const states = Object.keys(STATE_LABEL) as FleetState[];
  const picked = states.find((s) => s === show);
  const find = q.trim().toLowerCase();
  const list = fleet.filter((b) => (!picked || b.state === picked) && (!find || `${b.label} ${b.name}`.toLowerCase().includes(find)));
  const waiting = fleet.filter((b) => !b.next && (b.active.some((f) => f.data.status === "open") || b.state !== "clear"));
  const tagged = fleet.filter((b) => b.code).length;
  const visit = upcoming.find((j) => j.status === "new" || j.status === "confirmed");

  if (!fleet.length) {
    return (
      <>
        <Title sub="Put a QR tag on each bike. Riders scan it to report a fault, and you see it here.">Fleet</Title>
        <Box><Empty>Add your bikes first. You can paste a whole list, one bike to a line.</Empty><Link href="/account/bikes" className="btn btn-primary">Add bikes</Link></Box>
      </>
    );
  }
  return (
    <>
      <Title
        sub={tagged < fleet.length ? `${tagged} of ${fleet.length} bikes have a tag. Riders scan it to report a fault, with no app or login.` : "Riders scan a bike's tag to report a fault, with no app or login."}
        action={<div className="flex flex-wrap gap-2"><Link href="/account/fleet/tags" className="btn btn-outline">Print tags</Link>{waiting.length > 0 && <Link href="/account/fleet/book" className="btn btn-primary">Book {waiting.length === 1 ? "one bike" : `${waiting.length} bikes`} in</Link>}</div>}
      >
        Fleet
      </Title>

      <nav aria-label="Show bikes that are" className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
        {states.map((s) => (
          <Link key={s} href={picked === s ? "/account/fleet" : `/account/fleet?show=${s}`} aria-current={picked === s ? "true" : undefined} className={`rounded-card border bg-raised p-4 transition-colors hover:border-accent sm:p-5 ${picked === s ? "border-accent" : "border-line"}`}>
            <span className="block text-sm text-muted sm:text-base">{STATE_LABEL[s]}</span>
            <span className="font-display mt-1 block text-3xl">{fleet.filter((b) => b.state === s).length}</span>
          </Link>
        ))}
      </nav>

      <Box>
        {fleet.length > 8 && <form className="mb-5 flex gap-2">{picked && <input type="hidden" name="show" value={picked} />}<label htmlFor="q" className="sr-only">Search the fleet</label><input id="q" name="q" type="search" defaultValue={q} placeholder="Name or tag" className="field" /><button className="btn btn-outline">Search</button></form>}
        {!list.length && <Empty>No bikes here.</Empty>}
        <ul>
          {list.map((b) => {
            const open = b.active.filter((f) => f.data.status === "open");
            return (
              <li key={b.key} className="border-t border-line py-5 first:border-0 first:pt-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl"><Link href={`/account/fleet/${b.savedId}`} className="underline-offset-4 hover:underline">{b.label || b.name}</Link></h2>
                    <p className="text-muted">{b.label && `${b.name}. `}{b.lastSeen ? `We last serviced it on ${niceDate(b.lastSeen.date, DAY)}` : "Not serviced by us yet"}</p>
                    {b.dueDate && <p className="text-muted">Due {niceDate(b.dueDate, DAY)}</p>}
                    {b.next && <p><Link href={visitPath(b.next)} className="underline underline-offset-4">{b.next.status === "new" ? "Asked for" : "Booked for"} {niceDate(b.next.date)}</Link></p>}
                  </div>
                  <StateTag state={b.state} />
                </div>
                {b.active.length > 0 && (
                  <ul className="mt-4 space-y-4 border-l-2 border-livery pl-4">
                    {b.active.map((f) => (
                      <li key={f.id}>
                        <FaultLine fault={f} />
                        <details className="mt-1">
                          <summary className="min-h-11 cursor-pointer py-2 text-muted underline underline-offset-4">Sorted it yourself?</summary>
                          <ActionForm action={closeFaultAction.bind(null, f.id)} className="mt-1 flex flex-wrap items-end gap-3">
                            <div className="min-w-56 flex-1"><Labelled id={`how-${f.id}`} label="What was done" hint="It stays on the bike's safety record."><input id={`how-${f.id}`} name="how" required minLength={3} maxLength={200} className="field" /></Labelled></div>
                            <SubmitButton kind="outline">Close this report</SubmitButton>
                          </ActionForm>
                        </details>
                      </li>
                    ))}
                  </ul>
                )}
                {open.length > 0 && visit && !b.next && (
                  <ActionForm action={addToVisitAction.bind(null, b.savedId, visit.reference)} className="mt-3" confirm={`Add this bike to your visit on ${niceDate(visit.date)}? It adds ${formatGBP(CHECK.pricePence)} for an ${CHECK.name}. Parts are extra, and only with your yes.`}>
                    <SubmitButton kind="outline">Add to the visit on {niceDate(visit.date, { day: "numeric", month: "long" })}, {formatGBP(CHECK.pricePence)}</SubmitButton>
                  </ActionForm>
                )}
              </li>
            );
          })}
        </ul>
      </Box>
      <p className="mt-6 text-muted">"No faults reported" means nobody has told us about one. It doesn't replace your own checks. <a download href="/account/export?type=fleet" className="text-ink underline underline-offset-4">Download the safety record</a></p>
    </>
  );
}

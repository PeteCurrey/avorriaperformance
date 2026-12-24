import type { Metadata } from "next";
import Link from "next/link";
import { addBikesAction, editBikeAction } from "@/app/account/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { BIKE_LABEL } from "@/lib/chat/types";
import { bikeStatus, clientArea } from "@/lib/control/client-area";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Bikes" };

const TypeSelect = ({ id, value = "road" }: { id: string; value?: string }) => (
  <select id={id} name="type" defaultValue={value} className="field">{Object.entries(BIKE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
);

export default async function BikesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [{ jobs, bikes }, { q = "" }] = await Promise.all([clientArea(), searchParams]);
  const find = q.trim().toLowerCase();
  const list = bikes.filter((b) => !find || `${b.name} ${b.label}`.toLowerCase().includes(find));
  return (
    <>
      <Title sub="Save your bikes to book them in two taps. Each one gets a Passport after its first visit." action={bikes.length > 0 && <a download href="/account/export?type=history" className="btn btn-outline">Download service history</a>}>Bikes</Title>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Box className="self-start">
          {bikes.length > 8 && <form className="mb-5 flex gap-2"><label htmlFor="q" className="sr-only">Search your bikes</label><input id="q" name="q" type="search" defaultValue={q} placeholder="Name or tag" className="field" /><button className="btn btn-outline">Search</button></form>}
          {list.length === 0 && <Empty>{find ? "No bikes match that." : "No bikes yet. Add your first one."}</Empty>}
          <ul>
            {list.map((b) => {
              const { last, next } = bikeStatus(b, jobs);
              const due = b.passport?.entries[0]?.dueNext;
              return (
                <li key={b.key} className="border-t border-line py-5 first:border-0 first:pt-0">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl">{b.name}</h2>
                      <p className="text-muted">{[BIKE_LABEL[b.type], b.label].filter(Boolean).join(", ")}</p>
                      <p className="mt-1">{next ? `Booked for ${niceDate(next.date)}` : last ? `Last seen ${niceDate(last.date, { day: "numeric", month: "long", year: "numeric" })}` : "Not seen yet"}</p>
                      {due && <p className="mt-1">Due next: {due}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {b.passportId && <Link href={`/passport/${b.passportId}`} className="btn btn-outline">Passport</Link>}
                      {!next && <Link href={`/book?bike=${encodeURIComponent(b.key)}`} className="btn btn-primary">Book it in</Link>}
                    </div>
                  </div>
                  {b.savedId && (
                    <details className="mt-2">
                      <summary className="min-h-11 cursor-pointer py-2 text-muted underline underline-offset-4">Change or remove</summary>
                      <ActionForm action={editBikeAction.bind(null, b.savedId)} className="mt-2 grid gap-4 sm:grid-cols-3">
                        <Labelled id={`name-${b.savedId}`} label="Make and model"><input id={`name-${b.savedId}`} name="name" defaultValue={b.name} required maxLength={120} className="field" /></Labelled>
                        <Labelled id={`type-${b.savedId}`} label="Type"><TypeSelect id={`type-${b.savedId}`} value={b.type} /></Labelled>
                        <Labelled id={`label-${b.savedId}`} label="Tag or colour"><input id={`label-${b.savedId}`} name="label" defaultValue={b.label} maxLength={60} className="field" /></Labelled>
                        <div className="flex gap-3 sm:col-span-3"><SubmitButton name="do" value="save">Save</SubmitButton><SubmitButton kind="outline" name="do" value="remove">Remove</SubmitButton></div>
                      </ActionForm>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        </Box>
        <Box title="Add bikes" className="self-start">
          <ActionForm action={addBikesAction} reset className="grid gap-4">
            <Labelled id="names" label="Make and model" hint="Adding a few? Put one on each line, with its tag after a comma: Trek Domane, Pool bike 4"><textarea id="names" name="names" rows={3} required maxLength={8000} className="field" /></Labelled>
            <Labelled id="new-type" label="Type"><TypeSelect id="new-type" /></Labelled>
            <Labelled id="new-label" label="Tag or colour (optional)"><input id="new-label" name="label" maxLength={60} className="field" /></Labelled>
            <div><SubmitButton>Add</SubmitButton></div>
          </ActionForm>
          {bikes.some((b) => b.savedId) && <p className="mt-5 border-t border-line pt-4 text-muted">Looking after bikes other people ride? <Link href="/account/fleet" className="text-ink underline underline-offset-4">Put a QR tag on each one</Link>, so riders can report faults to you, and book as many as you like in one visit.</p>}
        </Box>
      </div>
    </>
  );
}

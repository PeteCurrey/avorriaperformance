import type { Metadata } from "next";
import { Fragment } from "react";
import { saveRenewalAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Tag } from "@/components/admin/office";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { RENEWAL_KINDS, type Renewal } from "@/lib/control/office";
import { addDays, today } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";
import { listAll } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Renewals" };

const REPEATS = [[0, "Doesn't repeat"], [1, "Month"], [3, "Three months"], [6, "Six months"], [12, "Year"], [24, "Two years"], [36, "Three years"], [60, "Five years"]] as const;

function Fields({ id, r }: { id: string; r?: Renewal }) {
  return (
    <>
      <Labelled id={`${id}-what`} label="What"><input id={`${id}-what`} name="what" required maxLength={120} defaultValue={r?.what} placeholder="MOT" className="field" /></Labelled>
      <Labelled id={`${id}-about`} label="For (optional)"><input id={`${id}-about`} name="about" maxLength={80} defaultValue={r?.about} placeholder="The van, or a person" className="field" /></Labelled>
      <Labelled id={`${id}-kind`} label="Type"><select id={`${id}-kind`} name="kind" defaultValue={r?.kind} className="field">{RENEWAL_KINDS.map((k) => <option key={k}>{k}</option>)}</select></Labelled>
      <Labelled id={`${id}-due`} label="Due"><input id={`${id}-due`} name="due" type="date" required defaultValue={r?.due} className="field" /></Labelled>
      <Labelled id={`${id}-every`} label="Then every"><select id={`${id}-every`} name="everyMonths" defaultValue={r?.everyMonths ?? 12} className="field">{REPEATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Labelled>
      <Labelled id={`${id}-remind`} label="Remind me, days before"><input id={`${id}-remind`} name="remindDays" type="number" min={0} max={365} required defaultValue={r?.remindDays ?? 30} className="field" /></Labelled>
      <div className="col-span-full"><Labelled id={`${id}-note`} label="Note (optional)"><input id={`${id}-note`} name="note" maxLength={500} defaultValue={r?.note} placeholder="Policy number, who to call" className="field" /></Labelled></div>
    </>
  );
}

export default async function RenewalsPage() {
  await requireStaff("jobs_all");
  const rows = (await listAll<Renewal>("renewals")).sort((a, b) => a.data.due.localeCompare(b.data.due));
  const day = today();
  return (
    <>
      <Title sub="Dates you can't miss, for the van, insurance, training and paperwork. They show on Today when they're close.">Renewals</Title>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Box title="Coming up" className="self-start">
          {rows.length === 0 && <Empty>Nothing yet. Start with the van's MOT, tax and service, your van and liability insurance, first aid and any trade certificates.</Empty>}
          <ul>{rows.map(({ id, data: r, version }) => (
            <li key={id} className="border-t border-line py-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <span className="min-w-0 [overflow-wrap:anywhere]">{r.what}{r.about && `, ${r.about}`} {r.due < day ? <Tag tone="bad">Run out</Tag> : r.due <= addDays(day, r.remindDays) && <Tag tone="wait">Soon</Tag>}<span className="block text-sm text-muted">{niceDate(r.due, { day: "numeric", month: "long", year: "numeric" })}. {r.kind}{r.note && `. ${r.note}`}</span></span>
                <ActionForm action={saveRenewalAction.bind(null, id)} className="flex flex-wrap items-end gap-2">{r.everyMonths > 0 && <><label htmlFor={`${id}-next`} className="sr-only">New date for {r.what}, if it isn't the usual one</label><input id={`${id}-next`} name="next" type="date" className="field w-auto" /></>}<SubmitButton kind="outline" name="do" value="renew">{r.everyMonths ? "Renewed" : "Done"}</SubmitButton></ActionForm>
              </div>
              <details><summary className="min-h-11 cursor-pointer py-2 text-sm text-muted underline underline-offset-4">Change or remove</summary><ActionForm action={saveRenewalAction.bind(null, id)} className="mt-2 grid gap-4 sm:grid-cols-2"><Fragment key={version}><Fields id={id} r={r} /><div className="col-span-full flex gap-3"><SubmitButton name="do" value="save">Save</SubmitButton><SubmitButton kind="outline" name="do" value="delete">Remove</SubmitButton></div></Fragment></ActionForm></details>
            </li>
          ))}</ul>
        </Box>
        <Box title="Add one" className="self-start"><ActionForm action={saveRenewalAction.bind(null, null)} reset className="grid gap-4 sm:grid-cols-2"><Fields id="new" /><div className="col-span-full"><SubmitButton name="do" value="save">Add</SubmitButton></div></ActionForm></Box>
      </div>
    </>
  );
}

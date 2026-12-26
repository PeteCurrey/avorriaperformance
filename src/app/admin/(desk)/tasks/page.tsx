import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { addTaskAction, changeTaskAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Tag } from "@/components/admin/office";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { openTasks, type Task } from "@/lib/control/office";
import { today } from "@/lib/control/settings";
import { requireStaff, type StaffRecord } from "@/lib/control/staff";
import { listAll, listRows, type Row } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Tasks" };

function Fields({ id, task, team }: { id: string; task?: Task; team: Row<StaffRecord>[] }) {
  return (
    <>
      <div className="sm:col-span-2"><Labelled id={`${id}-what`} label="What needs doing"><input id={`${id}-what`} name="what" required maxLength={200} defaultValue={task?.what} className="field" /></Labelled></div>
      <Labelled id={`${id}-due`} label="By (optional)"><input id={`${id}-due`} name="due" type="date" defaultValue={task?.due} className="field" /></Labelled>
      <Labelled id={`${id}-owner`} label="Who's doing it"><select id={`${id}-owner`} name="owner" defaultValue={task?.owner ?? ""} className="field"><option value="">Anyone</option>{team.map((t) => <option key={t.id} value={t.id}>{t.data.name}</option>)}</select></Labelled>
      <div className="sm:col-span-2"><Labelled id={`${id}-note`} label="Note (optional)"><textarea id={`${id}-note`} name="note" rows={2} maxLength={1000} defaultValue={task?.note} className="field" /></Labelled></div>
    </>
  );
}

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const staff = await requireStaff();
  const { show } = await searchParams;
  const [rows, people] = await Promise.all([listAll<Task>("tasks"), listRows<StaffRecord>("staff")]);
  const team = people.filter((p) => p.data.active);
  const day = today();
  const open = openTasks(rows).filter((t) => show !== "mine" || t.data.owner === staff.id);
  const done = rows.filter((t) => t.data.done).sort((a, b) => b.data.done!.at.localeCompare(a.data.done!.at)).slice(0, 20);
  return (
    <>
      <Title sub="Jobs around the business that aren't visits.">Tasks</Title>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Box title={`To do (${open.length})`}>
          <p className="mb-4 flex gap-5">{[["", "Everyone's"], ["mine", "Mine"]].map(([k, l]) => <Link key={k} href={k ? `/admin/tasks?show=${k}` : "/admin/tasks"} aria-current={(show ?? "") === k ? "true" : undefined} className={`py-2 underline-offset-4 ${(show ?? "") === k ? "underline" : "text-muted"}`}>{l}</Link>)}</p>
          {open.length === 0 && <Empty>Nothing to do.</Empty>}
          <ul>
            {open.map(({ id, data: t, version }) => (
              <li key={id} className="border-t border-line py-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    <p>{t.what} {t.due && t.due < day && <Tag tone="bad">Late</Tag>} {t.due === day && <Tag tone="wait">Today</Tag>}</p>
                    <p className="text-sm text-muted">{[t.due && `By ${niceDate(t.due)}`, t.owner ? `For ${people.find((p) => p.id === t.owner)?.data.name ?? "someone who's left"}` : "For anyone"].filter(Boolean).join(". ")}</p>
                    {t.note && <p className="mt-1 whitespace-pre-line">{t.note}</p>}
                    {t.about && <Link href={t.about.href} className="inline-block py-1 underline underline-offset-4">{t.about.label}</Link>}
                  </div>
                  <ActionForm action={changeTaskAction.bind(null, id)}><SubmitButton kind="outline" name="do" value="done">Done</SubmitButton></ActionForm>
                </div>
                <details>
                  <summary className="min-h-11 cursor-pointer py-2 text-sm text-muted underline underline-offset-4">Change or delete</summary>
                  <ActionForm action={changeTaskAction.bind(null, id)} className="mt-2 grid gap-4 sm:grid-cols-2"><Fragment key={version}><Fields id={id} task={t} team={team} /><div className="col-span-full flex gap-3"><SubmitButton name="do" value="save">Save</SubmitButton><SubmitButton kind="outline" name="do" value="delete">Delete</SubmitButton></div></Fragment></ActionForm>
                </details>
              </li>
            ))}
          </ul>
        </Box>
        <div className="grid content-start gap-6">
          <Box title="Add a task"><ActionForm action={addTaskAction.bind(null, null)} reset className="grid gap-4 sm:grid-cols-2"><Fields id="new" team={team} /><div className="col-span-full"><SubmitButton>Add</SubmitButton></div></ActionForm></Box>
          {done.length > 0 && <Box title="Done lately"><ul>{done.map(({ id, data: t }) => <li key={id} className="flex items-start justify-between gap-4 border-t border-line py-3"><span className="min-w-0 [overflow-wrap:anywhere]">{t.what}<span className="block text-sm text-muted">{t.done!.who}, {niceDate(t.done!.at)}</span></span><ActionForm action={changeTaskAction.bind(null, id)}><SubmitButton kind="outline" name="do" value="reopen">Undo</SubmitButton></ActionForm></li>)}</ul></Box>}
        </div>
      </div>
    </>
  );
}

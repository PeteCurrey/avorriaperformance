import type { Metadata } from "next";
import { addRegularAction, deleteCostAction, deleteRegularAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { CostFields } from "@/components/admin/CostFields";
import { CostForm } from "@/components/admin/CostForm";
import { Stats } from "@/components/admin/office";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { isClaudeConfigured } from "@/lib/ai/claude";
import { addMonths, CATEGORIES, gbp, listRegular, monthRange, PAY_METHODS, postRegular, regularDate, type Cost } from "@/lib/control/money";
import { today } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";
import { listAll } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Costs" };

const EVERY = { week: "week", month: "month", quarter: "three months", year: "year" };
/** What a regular cost comes to in an average month. */
const A_MONTH = { week: 52 / 12, month: 1, quarter: 1 / 3, year: 1 / 12 };

export default async function CostsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requireStaff("money");
  const day = today();
  const asked = (await searchParams).month ?? "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) ? asked : day.slice(0, 7);
  // Brings regular costs up to date, in case the morning run isn't switched on.
  await postRegular(day).catch(() => console.error("Regular costs not recorded"));
  const [costs, regular] = await Promise.all([listAll<Cost>("costs"), listRegular()]);
  const [from, to] = monthRange(month);
  const these = costs.filter((c) => c.data.date >= from && c.data.date <= to).sort((a, b) => b.data.date.localeCompare(a.data.date));
  const last = monthRange(addMonths(from, -1).slice(0, 7));
  const sum = (rows: typeof costs) => rows.reduce((n, c) => n + c.data.pence, 0);
  const label = niceDate(from, { month: "long", year: "numeric" });
  return (
    <>
      <Title sub="Everything the business spends, so the profit is real.">Costs</Title>
      <Stats items={[{ label, value: gbp(sum(these)) }, { label: "The month before", value: gbp(sum(costs.filter((c) => c.data.date >= last[0] && c.data.date <= last[1]))) }, { label: "Regular costs a month", value: gbp(Math.round(regular.reduce((n, r) => n + r.pence * A_MONTH[r.every], 0))) }, { label: "Without a receipt", value: these.filter((c) => !c.data.receipt && !c.data.source).length }]} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Box title={label} className="self-start">
          <form className="mb-4 flex max-w-sm items-end gap-3"><Labelled id="month" label="Month"><input id="month" name="month" type="month" defaultValue={month} max={day.slice(0, 7)} className="field" /></Labelled><button className="btn btn-outline">Show</button></form>
          {these.length === 0 && <Empty>Nothing recorded.</Empty>}
          <ul>{these.map(({ id, data: c }) => (
            <li key={id} className="border-t border-line py-3">
              <div className="flex items-start justify-between gap-4"><span className="min-w-0 [overflow-wrap:anywhere]">{c.what}<span className="block text-sm text-muted">{[niceDate(c.date, { day: "numeric", month: "short" }), c.supplier, c.category, c.method].filter(Boolean).join(", ")}</span></span><span className="text-right">{gbp(c.pence)}{c.vatPence > 0 && <span className="block text-sm text-muted">{gbp(c.vatPence)} VAT</span>}</span></div>
              <div className="flex items-center gap-5 text-sm">{c.receipt && <a href={`/api/photos/${c.receipt}?cost`} target="_blank" rel="noreferrer" className="py-3 underline underline-offset-4">Receipt</a>}<details className="flex-1"><summary className="min-h-11 cursor-pointer py-3 text-muted underline underline-offset-4">Delete</summary><ActionForm action={deleteCostAction.bind(null, id)} confirm={`Delete ${c.what}, ${gbp(c.pence)}? This can't be undone.`} className="pb-2"><SubmitButton kind="outline">Delete this cost</SubmitButton></ActionForm></details></div>
            </li>
          ))}</ul>
        </Box>
        <div className="grid content-start gap-6">
          <Box title="Add a cost"><CostForm day={day} categories={CATEGORIES} methods={PAY_METHODS} ai={isClaudeConfigured()} /></Box>
          <Box title="Regular costs">
            <p className="mb-4 text-muted">Insurance, van finance, phone, software. Add each one once and it records itself when it's due.</p>
            <ul>{regular.map((r) => <li key={r.id} className="flex items-start justify-between gap-4 border-t border-line py-3"><span>{r.what}<span className="block text-sm text-muted">{gbp(r.pence)} every {EVERY[r.every]}, next {niceDate(regularDate(r, r.posted), { day: "numeric", month: "short", year: "numeric" })}</span></span><ActionForm action={deleteRegularAction.bind(null, r.id)} confirm={`Stop ${r.what}? What's already recorded stays.`}><SubmitButton kind="outline">Stop</SubmitButton></ActionForm></li>)}</ul>
            <details className="border-t border-line pt-3"><summary className="min-h-11 cursor-pointer py-2 underline underline-offset-4">Add a regular cost</summary>
              <ActionForm action={addRegularAction} reset className="mt-3 grid gap-4 sm:grid-cols-2">
                <CostFields id="regular" categories={CATEGORIES} methods={PAY_METHODS} method="Direct debit" />
                <Labelled id="every" label="Every"><select id="every" name="every" defaultValue="month" className="field">{Object.entries(EVERY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Labelled>
                <Labelled id="start" label="First payment" hint="Pick an earlier date to fill in past ones."><input id="start" name="start" type="date" required defaultValue={day} className="field" /></Labelled>
                <div className="sm:col-span-2"><SubmitButton>Add</SubmitButton></div>
              </ActionForm>
            </details>
          </Box>
        </div>
      </div>
    </>
  );
}

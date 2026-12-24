import type { Metadata } from "next";
import { vanCheckAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Labelled, Title } from "@/components/admin/ui";
import { requireEngineer } from "@/lib/control/engineer";
import { VAN_ITEMS, type VanCheck } from "@/lib/control/field";
import { today } from "@/lib/control/settings";
import { listRowsBy } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Van check" };

export default async function VanPage() {
  const staff = await requireEngineer();
  const mine = (await listRowsBy<VanCheck>("vanchecks", ["staffId"], staff.id).catch(() => [])).map((r) => r.data).sort((a, b) => b.date.localeCompare(a.date));
  const now = mine.find((c) => c.date === today());
  return (
    <>
      <Title sub={now ? "You've done today's. Save it again if something changes." : "Walk round it before the first job of the day."}>Van check</Title>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Box>
          <ActionForm action={vanCheckAction} className="grid gap-5">
            <div className="grid grid-cols-2 gap-4">
              <Labelled id="van" label="Registration"><input id="van" name="van" required maxLength={12} defaultValue={mine[0]?.van} className="field uppercase" /></Labelled>
              <Labelled id="mileage" label="Mileage"><input id="mileage" name="mileage" required inputMode="numeric" defaultValue={now?.mileage} className="field" /></Labelled>
            </div>
            <div>
              {VAN_ITEMS.map((item, i) => (
                <fieldset key={item} className="flex flex-wrap items-center justify-between gap-x-6 border-t border-line py-2">
                  <legend className="float-left contents">{item}</legend>
                  <span className="flex gap-5">
                    {[["fine", "Fine"], ["problem", "Problem"]].map(([value, label]) => (
                      <label key={value} className="flex min-h-11 items-center gap-2"><input type="radio" name={`item-${i}`} value={value} required defaultChecked={now && now.problems.includes(item) === (value === "problem")} className="h-5 w-5 accent-[var(--accent)]" /> {label}</label>
                    ))}
                  </span>
                </fieldset>
              ))}
            </div>
            <Labelled id="note" label="Anything wrong?"><textarea id="note" name="note" rows={3} maxLength={500} defaultValue={now?.note} className="field" /></Labelled>
            <div><SubmitButton>Save the check</SubmitButton></div>
          </ActionForm>
        </Box>
        <Box title="Your last checks" className="self-start">
          <ul>{mine.slice(0, 14).map((c) => <li key={c.date} className="border-t border-line py-3">{niceDate(c.date)}<span className="block text-sm text-muted">{c.van}, {c.mileage.toLocaleString("en-GB")} miles. {c.problems.length ? `${c.problems.join(", ")}${c.sorted ? " (sorted)" : ""}` : "All fine"}</span></li>)}{!mine.length && <li className="text-muted">None yet.</li>}</ul>
        </Box>
      </div>
    </>
  );
}

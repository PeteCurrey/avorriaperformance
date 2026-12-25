import type { Metadata } from "next";
import { addStockAction, sortVanAction, updateStockAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { StockRow } from "@/components/dash/StockList";
import { SHELVES } from "@/data/van-shop";
import { formatGBP } from "@/data/services";
import { isLow, listStock, type StockItem, type VanCheck } from "@/lib/control/field";
import { requireStaff } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Stock and vans" };

function Fields({ id, item }: { id: string; item?: StockItem }) {
  const field = (name: string, label: string, value: string | number | undefined, rest: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Labelled id={`${id}-${name}`} label={label}><input id={`${id}-${name}`} name={name} defaultValue={value} className="field" {...rest} /></Labelled>
  );
  return (
    <>
      <div className="col-span-2">{field("name", "Part", item?.name, { required: true, maxLength: 80 })}</div>
      {field("code", "Code (optional)", item?.code, { maxLength: 40 })}
      {field("price", "Price (£)", item && (item.pence / 100).toFixed(2), { required: true, inputMode: "decimal" })}
      {field("quantity", "How many", item?.quantity ?? 1, { required: true, type: "number", min: 0 })}
      {field("lowAt", "Warn me at", item?.lowAt ?? 1, { required: true, type: "number", min: 0 })}
      <Labelled id={`${id}-shelf`} label="In the van shop?">
        <select id={`${id}-shelf`} name="shelf" defaultValue={item?.shelf ?? ""} className="field">
          <option value="">No, we only fit it</option>
          {SHELVES.map((s) => <option key={s.id} value={s.id}>Yes, {s.name.toLowerCase()}</option>)}
        </select>
      </Labelled>
      <div className="col-span-full"><Labelled id={`${id}-about`} label="A line for customers" hint="Shows on the website if it's in the van shop. For food, list the allergens."><input id={`${id}-about`} name="about" defaultValue={item?.about} maxLength={200} className="field" /></Labelled></div>
    </>
  );
}

export default async function StockPage() {
  await requireStaff("jobs_all");
  const [items, checks] = await Promise.all([listStock(), listRows<VanCheck>("vanchecks", 60).catch(() => [])]);
  const low = items.filter((i) => isLow(i.data));
  return (
    <>
      <Title sub="What's on the van, and the engineers' daily checks.">Stock and vans</Title>
      <dl className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
        {[["Parts listed", items.length], ["Running low", low.length], ["Worth, fitted", formatGBP(items.reduce((n, i) => n + i.data.pence * i.data.quantity, 0))]].map(([k, v]) => <div key={k} className="rounded-card border border-line bg-raised p-4 sm:p-5"><dt className="text-sm text-muted sm:text-base">{k}</dt><dd className="font-display mt-1 text-2xl sm:text-3xl">{v}</dd></div>)}
      </dl>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-6">
          <Box title="On the van">
            {low.length > 0 && <p className="mb-4 border-l-4 border-livery pl-3">To order: {low.map((i) => i.data.name).join(", ")}</p>}
            {items.length === 0 && <Empty>Nothing yet. Add the parts you carry, so engineers can quote them in two taps.</Empty>}
            <ul>
              {items.map((i) => (
                <StockRow key={i.id} item={i}>
                  <details>
                    <summary className="min-h-11 cursor-pointer py-2 text-sm text-muted underline underline-offset-4">Change or remove</summary>
                    <ActionForm key={i.version} action={updateStockAction.bind(null, i.id)} className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-3">
                      <Fields id={i.id} item={i.data} />
                      <div className="col-span-full flex gap-3"><SubmitButton name="do" value="save">Save</SubmitButton><SubmitButton kind="outline" name="do" value="delete">Remove from the list</SubmitButton></div>
                    </ActionForm>
                  </details>
                </StockRow>
              ))}
            </ul>
          </Box>
          <Box title="Add a part or shop item"><ActionForm action={addStockAction} reset className="grid grid-cols-2 gap-4 sm:grid-cols-3"><Fields id="new" /><div className="col-span-full"><SubmitButton>Add</SubmitButton></div></ActionForm></Box>
        </div>
        <Box title="Van checks" className="self-start">
          {checks.length === 0 && <Empty>No checks yet.</Empty>}
          <ul>
            {checks.map(({ id, data: v }) => (
              <li key={id} className="border-t border-line py-3">
                {v.van}, {niceDate(v.date)}
                <span className="block text-sm text-muted">{v.who}, {v.mileage.toLocaleString("en-GB")} miles</span>
                <span className="block">{v.problems.length ? v.problems.join(", ") : "All fine"}</span>
                {v.note && <span className="block text-sm text-muted">{v.note}</span>}
                {v.sorted ? <span className="block text-sm text-muted">Sorted by {v.sorted.who}</span> : v.problems.length > 0 && <ActionForm action={sortVanAction.bind(null, id)} className="mt-2"><SubmitButton kind="outline">Mark as sorted</SubmitButton></ActionForm>}
              </li>
            ))}
          </ul>
        </Box>
      </div>
    </>
  );
}

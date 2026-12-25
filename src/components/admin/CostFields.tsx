import { Labelled } from "@/components/admin/Labelled";

export function CostFields({ id, categories, methods, method = "Card" }: { id: string; categories: readonly string[]; methods: readonly string[]; method?: string }) {
  return (
    <>
      <div className="sm:col-span-2"><Labelled id={`${id}-what`} label="What for"><input id={`${id}-what`} name="what" required maxLength={200} className="field" /></Labelled></div>
      <Labelled id={`${id}-price`} label="Total paid (£)"><input id={`${id}-price`} name="price" required inputMode="decimal" className="field" /></Labelled>
      <Labelled id={`${id}-vat`} label="VAT in that (£, if shown)"><input id={`${id}-vat`} name="vat" inputMode="decimal" className="field" /></Labelled>
      <Labelled id={`${id}-supplier`} label="Supplier"><input id={`${id}-supplier`} name="supplier" maxLength={120} className="field" /></Labelled>
      <Labelled id={`${id}-category`} label="Type"><select id={`${id}-category`} name="category" required defaultValue="" className="field"><option value="" disabled>Pick one</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></Labelled>
      <Labelled id={`${id}-method`} label="Paid by"><select id={`${id}-method`} name="method" defaultValue={method} className="field">{methods.map((m) => <option key={m}>{m}</option>)}</select></Labelled>
    </>
  );
}

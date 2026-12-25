"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { gbp } from "@/lib/gbp";

interface EditLine { key: number; text: string; qty: string; price: string }

export function LineEditor({ lines, vat, services }: { lines: Array<{ text: string; qty: number; pence: number }>; vat: "none" | "add" | "included"; services: Array<{ name: string; pence: number }> }) {
  const [rows, setRows] = useState<EditLine[]>(() => (lines.length ? lines.map((l, key) => ({ key, text: l.text, qty: String(l.qty), price: (l.pence / 100).toFixed(2) })) : [{ key: 0, text: "", qty: "1", price: "" }]));
  const change = (key: number, part: Partial<EditLine>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...part } : x)));
  const add = (text = "", price = "") => setRows((r) => {
    const next = { key: Math.max(0, ...r.map((x) => x.key)) + 1, text, qty: "1", price };
    // Picking a service fills the empty line, rather than leaving it behind.
    const empty = text ? r.findIndex((x) => !x.text && !x.price) : -1;
    return empty < 0 ? [...r, next] : r.map((x, i) => (i === empty ? next : x));
  });
  const sum = rows.reduce((n, r) => n + (Math.round((Number(r.qty) || 0) * Math.round((Number(r.price.replace("£", "")) || 0) * 100))), 0);
  const tax = vat === "add" ? Math.round(sum * 0.2) : vat === "included" ? Math.round(sum / 6) : 0;
  return (
    <fieldset>
      <legend className="font-display mb-3 text-xl">What it's for</legend>
      <ul className="space-y-4">
        {rows.map((r, i) => (
          <li key={r.key} className="grid grid-cols-[1fr_1fr_2.75rem] items-end gap-3 border-t border-line pt-4 sm:grid-cols-[1fr_5.5rem_8rem_2.75rem]">
            <div className="col-span-3 sm:col-span-1"><label htmlFor={`text-${r.key}`} className="mono-label">Line {i + 1}</label><input id={`text-${r.key}`} name="lineText" value={r.text} maxLength={400} onChange={(e) => change(r.key, { text: e.target.value })} className="field mt-2" /></div>
            <div><label htmlFor={`qty-${r.key}`} className="mono-label">How many</label><input id={`qty-${r.key}`} name="lineQty" inputMode="decimal" value={r.qty} onChange={(e) => change(r.key, { qty: e.target.value })} className="field mt-2" /></div>
            <div><label htmlFor={`price-${r.key}`} className="mono-label">Each (£)</label><input id={`price-${r.key}`} name="linePrice" inputMode="text" value={r.price} onChange={(e) => change(r.key, { price: e.target.value })} className="field mt-2" /></div>
            <button type="button" onClick={() => setRows((x) => (x.length > 1 ? x.filter((y) => y.key !== r.key) : [{ key: r.key, text: "", qty: "1", price: "" }]))} aria-label={`Remove line ${i + 1}`} className="grid h-12 w-11 place-items-center text-muted hover:text-ink"><X className="h-5 w-5" /></button>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => add()} className="btn btn-outline"><Plus className="h-5 w-5" aria-hidden="true" /> Add a line</button>
        {services.length > 0 && <><label htmlFor="add-service" className="sr-only">Add one of our services</label><select id="add-service" value="" onChange={(e) => { const s = services[Number(e.target.value)]; if (s) add(s.name, (s.pence / 100).toFixed(2)); }} className="field w-auto max-w-full"><option value="">Add one of our services</option>{services.map((s, n) => <option key={s.name} value={n}>{s.name}, {gbp(s.pence)}</option>)}</select></>}
      </div>
      <dl className="mt-5 grid justify-end gap-1 text-right" aria-live="polite">
        {vat !== "none" && <div className="flex justify-end gap-6 text-muted"><dt>{vat === "add" ? "VAT at 20%" : "VAT included"}</dt><dd className="min-w-24">{gbp(tax)}</dd></div>}
        <div className="flex justify-end gap-6 text-xl"><dt>Total</dt><dd className="min-w-24">{gbp(vat === "add" ? sum + tax : sum)}</dd></div>
      </dl>
    </fieldset>
  );
}

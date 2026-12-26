import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { makeOrderAction, saveSupplierAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { RowLink, Tag } from "@/components/admin/office";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { isLow, listStock } from "@/lib/control/field";
import { gbp } from "@/lib/control/money";
import { orderTotal, suggestQty, type Order, type Supplier } from "@/lib/control/office";
import { requireStaff } from "@/lib/control/staff";
import { listAll } from "@/lib/control/store";

export const metadata: Metadata = { title: "Orders" };

function SupplierFields({ id, s }: { id: string; s?: Supplier }) {
  const field = (name: keyof Supplier, label: string, rest: React.InputHTMLAttributes<HTMLInputElement> = {}) => <Labelled id={`${id}-${name}`} label={label}><input id={`${id}-${name}`} name={name} defaultValue={s?.[name]} autoComplete="off" className="field" {...rest} /></Labelled>;
  return <>{field("name", "Name", { required: true })}{field("email", "Orders email", { type: "email" })}{field("phone", "Phone", { type: "tel" })}{field("account", "Your account number")}{field("website", "Website", { type: "url", placeholder: "https://" })}{field("note", "Note")}</>;
}

export default async function OrdersPage() {
  await requireStaff("money");
  const [orders, suppliers, stock] = await Promise.all([listAll<Order>("orders"), listAll<Supplier>("suppliers"), listStock()]);
  suppliers.sort((a, b) => a.data.name.localeCompare(b.data.name));
  const open = orders.filter((o) => o.data.status === "draft" || o.data.status === "ordered");
  const closed = orders.filter((o) => !open.includes(o)).sort((a, b) => b.data.number.localeCompare(a.data.number));
  const coming = new Set(open.flatMap((o) => o.data.lines.filter((l) => l.got < l.qty).map((l) => l.stockId)));
  const wanted = stock.filter((s) => isLow(s.data) && !coming.has(s.id));
  const rest = stock.filter((s) => !wanted.includes(s));
  const row = (s: (typeof stock)[number], qty: number | "") => (
    <li key={s.id} className="grid grid-cols-[1fr_1fr] items-end gap-3 border-t border-line py-3 sm:grid-cols-[1fr_6rem_8rem]">
      <span className="col-span-2 sm:col-span-1">{s.data.name}<span className="block text-sm text-muted">{s.data.quantity} left{suppliers.find((x) => x.id === s.data.supplierId) && `, last from ${suppliers.find((x) => x.id === s.data.supplierId)!.data.name}`}</span></span>
      <input type="hidden" name="orderStock" value={s.id} /><input type="hidden" name="orderName" value={s.data.name} />
      <div><label htmlFor={`q-${s.id}`} className="mono-label">Order</label><input id={`q-${s.id}`} name="orderQty" type="number" min={0} max={9999} defaultValue={qty} className="field mt-2" /></div>
      <div><label htmlFor={`p-${s.id}`} className="mono-label">Cost each (£)</label><input id={`p-${s.id}`} name="orderPrice" inputMode="decimal" defaultValue={s.data.costPence ? (s.data.costPence / 100).toFixed(2) : ""} className="field mt-2" /></div>
    </li>
  );
  return (
    <>
      <Title sub="Buy parts, book them in, and keep the stock and costs right without typing them twice.">Orders</Title>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-6">
          <Box title="On the go">{open.length ? <ul>{open.map(({ id, data: o }) => <RowLink key={id} href={`/admin/orders/${id}`} main={`${o.supplier}, ${o.number}`} sub={`${o.lines.length} ${o.lines.length === 1 ? "part" : "parts"}`} end={<><Tag tone={o.status === "ordered" ? "wait" : "quiet"}>{o.status === "ordered" ? "On its way" : "Draft"}</Tag>{gbp(orderTotal(o))}</>} />)}</ul> : <Empty>Nothing on order.</Empty>}</Box>
          <Box title="New order">
            {suppliers.length === 0 ? <Empty>Add a supplier first.</Empty> : (
              <ActionForm action={makeOrderAction}>
                <div className="mb-5 max-w-sm"><Labelled id="supplierId" label="From"><select id="supplierId" name="supplierId" required defaultValue={wanted[0]?.data.supplierId ?? ""} className="field"><option value="" disabled>Pick a supplier</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.data.name}</option>)}</select></Labelled></div>
                {wanted.length > 0 ? <><h3 className="mb-2">Running low, with a suggested amount</h3><ul>{wanted.map((s) => row(s, suggestQty(s.data)))}</ul></> : <p className="border-t border-line py-4 text-muted">Nothing's running low.</p>}
                {rest.length > 0 && <details className="border-t border-line"><summary className="min-h-11 cursor-pointer py-3 underline underline-offset-4">Everything else you stock</summary><ul>{rest.map((s) => row(s, ""))}</ul></details>}
                <h3 className="mb-2 mt-5">Something that isn't on your stock list</h3>
                {[1, 2, 3].map((n) => <div key={n} className="grid grid-cols-2 gap-3 border-t border-line py-3 sm:grid-cols-[1fr_6rem_8rem]"><input type="hidden" name="orderStock" value="" /><input name="orderName" aria-label={`Extra item ${n}`} placeholder="Item" maxLength={120} className="field col-span-2 sm:col-span-1" /><input name="orderQty" aria-label={`How many of extra item ${n}`} type="number" min={0} placeholder="Qty" className="field" /><input name="orderPrice" aria-label={`Cost of extra item ${n}`} inputMode="decimal" placeholder="Each (£)" className="field" /></div>)}
                <div className="mt-5"><SubmitButton>Make the order</SubmitButton></div>
              </ActionForm>
            )}
          </Box>
          {closed.length > 0 && <details className="rounded-card border border-line bg-raised p-5"><summary className="cursor-pointer">Past orders ({closed.length})</summary><ul className="mt-4">{closed.slice(0, 100).map(({ id, data: o }) => <RowLink key={id} href={`/admin/orders/${id}`} main={`${o.supplier}, ${o.number}`} end={<><Tag tone={o.status === "received" ? "good" : "quiet"}>{o.status === "received" ? "All in" : "Cancelled"}</Tag>{gbp(orderTotal(o))}</>} />)}</ul></details>}
        </div>
        <div className="grid content-start gap-6">
          <Box title="Suppliers">
            {suppliers.length === 0 && <Empty>None yet.</Empty>}
            <ul>{suppliers.map(({ id, data: s, version }) => (
              <li key={id} className="border-t border-line py-3">
                {s.website ? <Link href={s.website} target="_blank" rel="noreferrer" className="underline underline-offset-4">{s.name}</Link> : s.name}
                <span className="block text-sm text-muted [overflow-wrap:anywhere]">{[s.phone, s.email, s.account && `Account ${s.account}`, s.note].filter(Boolean).join(", ")}</span>
                <details><summary className="min-h-11 cursor-pointer py-2 text-sm text-muted underline underline-offset-4">Change or remove</summary><ActionForm action={saveSupplierAction.bind(null, id)} className="mt-2 grid gap-4 sm:grid-cols-2"><Fragment key={version}><SupplierFields id={id} s={s} /><div className="col-span-full flex gap-3"><SubmitButton name="do" value="save">Save</SubmitButton><SubmitButton kind="outline" name="do" value="delete">Remove</SubmitButton></div></Fragment></ActionForm></details>
              </li>
            ))}</ul>
          </Box>
          <Box title="Add a supplier"><ActionForm action={saveSupplierAction.bind(null, null)} reset className="grid gap-4 sm:grid-cols-2"><SupplierFields id="new" /><div className="col-span-full"><SubmitButton>Add</SubmitButton></div></ActionForm></Box>
        </div>
      </div>
    </>
  );
}

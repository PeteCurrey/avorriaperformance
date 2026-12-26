import type { Metadata } from "next";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { orderAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Back, Marks, Tag } from "@/components/admin/office";
import { Box, Labelled, Title } from "@/components/admin/ui";
import { gbp, getMoney, PAY_METHODS } from "@/lib/control/money";
import { orderTotal, type Order, type Supplier } from "@/lib/control/office";
import { requireStaff } from "@/lib/control/staff";
import { getRow } from "@/lib/control/store";

export const metadata: Metadata = { title: "Order" };

const LABEL = { draft: ["quiet", "Draft"], ordered: ["wait", "On its way"], received: ["good", "All in"], cancelled: ["quiet", "Cancelled"] } as const;

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("money");
  const { id } = await params;
  const row = await getRow<Order>("orders", id);
  if (!row) notFound();
  const o = row.data;
  const [supplier, money] = await Promise.all([getRow<Supplier>("suppliers", o.supplierId), getMoney()]);
  const act = orderAction.bind(null, id);
  const waiting = o.lines.filter((l) => l.got < l.qty);
  return (
    <>
      <Back href="/admin/orders">Orders</Back>
      <Title sub={`${o.supplier}. ${gbp(orderTotal(o))} before VAT.`} action={<Tag tone={LABEL[o.status][0]}>{LABEL[o.status][1]}</Tag>}>Order {o.number}</Title>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-6">
          <Box title="What's on it"><table className="w-full text-left"><thead><tr className="text-sm text-muted"><th scope="col" className="py-2 font-light">Part</th><th scope="col" className="py-2 text-right font-light">Ordered</th><th scope="col" className="py-2 text-right font-light">Arrived</th><th scope="col" className="py-2 text-right font-light">Each</th></tr></thead><tbody>{o.lines.map((l) => <tr key={l.id} className="border-t border-line"><td className="py-3 pr-3 [overflow-wrap:anywhere]">{l.name}</td><td className="text-right">{l.qty}</td><td className="text-right">{l.got}</td><td className="text-right">{l.pence ? gbp(l.pence) : "Not set"}</td></tr>)}</tbody></table></Box>
          {o.status === "ordered" && (
            <Box title="Book in a delivery">
              <ActionForm action={act} className="grid gap-4 sm:grid-cols-3"><Fragment key={row.version}>
                {waiting.map((l) => <Labelled key={l.id} id={`got-${l.id}`} label={`${l.name} (of ${l.qty - l.got})`}><input id={`got-${l.id}`} name={`got-${l.id}`} type="number" min={0} max={l.qty - l.got} defaultValue={l.qty - l.got} className="field" /></Labelled>)}
                <div className="col-span-full grid gap-4 border-t border-line pt-4 sm:grid-cols-3">
                  <Labelled id="vat" label="VAT on the bill (£)" hint={money.vat ? "You can claim this back." : "It's part of what the parts cost you."}><input id="vat" name="vat" inputMode="decimal" className="field" /></Labelled>
                  <Labelled id="carriage" label="Delivery charge (£)"><input id="carriage" name="carriage" inputMode="decimal" className="field" /></Labelled>
                  <Labelled id="method" label="Paid by"><select id="method" name="method" className="field">{PAY_METHODS.map((m) => <option key={m}>{m}</option>)}</select></Labelled>
                </div>
                <div className="col-span-full"><SubmitButton name="do" value="receive">Book it in</SubmitButton><p className="mt-3 text-sm text-muted">This adds the parts to the van's stock and records the cost.</p></div>
              </Fragment></ActionForm>
            </Box>
          )}
        </div>
        <div className="grid content-start gap-6">
          {(o.status === "draft" || o.status === "ordered") && (
            <Box title="Next step">
              <div className="grid justify-items-start gap-3">
                {o.status === "draft" && supplier?.data.email && <ActionForm action={act} confirm={`Email this order to ${o.supplier}?`}><SubmitButton name="do" value="email">Email it to {o.supplier}</SubmitButton></ActionForm>}
                {o.status === "draft" && <><ActionForm action={act}><SubmitButton kind="outline" name="do" value="ordered">I've ordered it myself</SubmitButton></ActionForm></>}
                <ActionForm action={act} confirm="Cancel this order?"><SubmitButton kind="outline" name="do" value="cancel">Cancel it</SubmitButton></ActionForm>
              </div>
            </Box>
          )}
          <Box title="History"><Marks items={o.history} /></Box>
        </div>
      </div>
    </>
  );
}

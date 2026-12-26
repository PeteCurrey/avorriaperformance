import type { Metadata } from "next";
import { saveQuoteAction } from "@/app/admin/(desk)/office-actions";
import { DocForm } from "@/components/admin/DocForm";
import { Back } from "@/components/admin/office";
import { Labelled, Title } from "@/components/admin/ui";
import { getCustomer } from "@/lib/control/customers";
import { getMoney, vatOn } from "@/lib/control/money";
import type { Lead } from "@/lib/control/office";
import { addDays, today } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";
import { getRow } from "@/lib/control/store";

export const metadata: Metadata = { title: "New quote" };

export default async function NewQuotePage({ searchParams }: { searchParams: Promise<{ lead?: string; customer?: string }> }) {
  await requireStaff("money");
  const { lead, customer } = await searchParams;
  const [money, from, known] = await Promise.all([getMoney(), lead ? getRow<Lead>("leads", lead) : null, customer ? getCustomer(customer) : null]);
  const party = from?.data.customer ?? known?.party;
  return (
    <div className="max-w-4xl">
      <Back href={from ? `/admin/sales/${lead}` : "/admin/sales"}>{from ? "Back to the sale" : "Sales"}</Back>
      <Title sub="It's saved as a draft first, so you can check it before it goes.">New quote</Title>
      <DocForm action={saveQuoteAction.bind(null, null, from ? lead! : null)} doc={{ customer: party }} vat={vatOn(money, today()) ? (party?.company ? "add" : "included") : "none"} save="Save the draft">
        <Labelled id="until" label="Good until"><input id="until" name="until" type="date" required defaultValue={addDays(today(), 30)} className="field" /></Labelled>
      </DocForm>
    </div>
  );
}

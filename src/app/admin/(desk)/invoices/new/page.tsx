import type { Metadata } from "next";
import { saveInvoiceAction } from "@/app/admin/(desk)/office-actions";
import { DocForm } from "@/components/admin/DocForm";
import { Back } from "@/components/admin/office";
import { Labelled, Title } from "@/components/admin/ui";
import { getCustomer } from "@/lib/control/customers";
import { getMoney, vatOn } from "@/lib/control/money";
import { today } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";

export const metadata: Metadata = { title: "New invoice" };

export default async function NewInvoicePage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  await requireStaff("money");
  const { customer } = await searchParams;
  const [money, known] = await Promise.all([getMoney(), customer ? getCustomer(customer) : null]);
  return (
    <div className="max-w-4xl">
      <Back href="/admin/invoices">Invoices</Back>
      <Title sub="For work that isn't on a visit. To bill finished visits, tick them on the Invoices page, so they aren't counted twice.">New invoice</Title>
      <DocForm action={saveInvoiceAction.bind(null, null)} doc={{ customer: known?.party }} vat={vatOn(money, today()) ? (known?.party.company ? "add" : "included") : "none"} save="Save the draft">
        <Labelled id="po" label="Their order number (optional)"><input id="po" name="po" maxLength={60} className="field" /></Labelled>
      </DocForm>
    </div>
  );
}

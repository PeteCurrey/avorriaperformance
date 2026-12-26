import type { Metadata } from "next";
import { addLeadAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Back, PartyFields } from "@/components/admin/office";
import { Box, Labelled, Title } from "@/components/admin/ui";
import { requireStaff } from "@/lib/control/staff";

export const metadata: Metadata = { title: "Add a sale" };

export default async function NewSalePage() {
  await requireStaff("enquiries");
  return (
    <>
      <Back href="/admin/sales">Sales</Back>
      <Title>Add a sale</Title>
      <ActionForm action={addLeadAction} className="grid max-w-3xl gap-6">
        <Box title="Who"><PartyFields /></Box>
        <Box title="What">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Labelled id="what" label="What they're after"><textarea id="what" name="what" rows={3} required maxLength={300} className="field" /></Labelled></div>
            <Labelled id="value" label="Worth a year (£, a guess is fine)"><input id="value" name="value" inputMode="decimal" className="field" /></Labelled>
            <Labelled id="source" label="Where they came from"><input id="source" name="source" maxLength={60} placeholder="Phone, referral, event" className="field" /></Labelled>
            <Labelled id="next" label="Next step"><input id="next" name="next" maxLength={200} className="field" /></Labelled>
            <Labelled id="nextDate" label="By"><input id="nextDate" name="nextDate" type="date" className="field" /></Labelled>
          </div>
        </Box>
        <div><SubmitButton>Add</SubmitButton></div>
      </ActionForm>
    </>
  );
}

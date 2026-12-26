import type { ReactNode } from "react";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { LineEditor } from "@/components/admin/LineEditor";
import { PartyFields } from "@/components/admin/office";
import { Box, Labelled } from "@/components/admin/ui";
import { getPublishedServices } from "@/data/services";
import type { Result } from "@/lib/control/form";
import type { Line, Party, VatMode } from "@/lib/control/money";

/** The same form for a quote and an invoice. */
export function DocForm({ action, doc, vat, locked, children, save }: {
  action: (previous: Result, form: FormData) => Promise<Result>;
  doc?: { customer?: Partial<Party>; title?: string; lines?: Line[]; note?: string };
  vat: VatMode;
  /** The lines come from visits, so they can't be changed here. */
  locked?: ReactNode;
  children?: ReactNode;
  save: string;
}) {
  return (
    <ActionForm action={action} className="grid gap-6">
      <Box title="Who it's for"><PartyFields party={doc?.customer} hint="A business name and address are needed on a VAT invoice." /></Box>
      <Box>
        <div className="mb-6 grid gap-4 sm:grid-cols-2"><Labelled id="title" label="Title"><input id="title" name="title" defaultValue={doc?.title} maxLength={120} placeholder="Such as: Servicing for 12 pool bikes" className="field" /></Labelled>{children}</div>
        {locked ?? <LineEditor lines={doc?.lines ?? []} vat={vat} services={getPublishedServices().filter((s) => s.pricePence).map((s) => ({ name: s.name, pence: s.pricePence! }))} />}
        <div className="mt-6"><Labelled id="note" label="Note to the customer (optional)"><textarea id="note" name="note" rows={3} maxLength={2000} defaultValue={doc?.note} className="field" /></Labelled></div>
      </Box>
      <div><SubmitButton>{save}</SubmitButton></div>
    </ActionForm>
  );
}

import type { Metadata } from "next";
import { enquiryStatusAction } from "@/app/admin/(desk)/actions";
import { enquiryToLeadAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { EnquiryReply } from "@/components/admin/EnquiryReply";
import { Box, Empty, Title } from "@/components/admin/ui";
import { requireStaff } from "@/lib/control/staff";
import { readEnquiry, type EnquiryRow } from "@/lib/control/enquiries";
import type { Lead } from "@/lib/control/office";
import { listAll } from "@/lib/control/store";
import { listIntake } from "@/lib/intake";

export const metadata: Metadata = { title: "Enquiries" };

type Row = EnquiryRow;

const when = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });

function List({ rows, known }: { rows: Row[]; known: Set<string | undefined> }) {
  return (
    <ul>
      {rows.map((row) => {
        const e = readEnquiry(row);
        return (
          <li key={row.reference} className="grid gap-4 border-t border-line py-5 lg:grid-cols-[1fr_auto]">
            <div>
              <p>{e.company ? `${e.company} (${e.name})` : e.name} <span className="text-sm text-muted">{when(row.createdAt)}, {row.reference}</span></p>
              {e.extra && <p className="text-muted">{e.extra}</p>}
              {e.body && <p className="mt-2 max-w-2xl whitespace-pre-line">{e.body}</p>}
              <p className="mt-2 flex flex-wrap gap-4"><a href={`mailto:${e.email}?subject=${encodeURIComponent(`Your message to Avorria Performance (${row.reference})`)}`} className="underline underline-offset-4">{e.email}</a>{e.phone && <a href={`tel:${e.phone}`} className="underline underline-offset-4">{e.phone}</a>}</p>
              {row.status !== "closed" && <EnquiryReply reference={row.reference} />}
            </div>
            <div className="flex flex-wrap content-start items-start gap-2 lg:max-w-xs lg:justify-end">
            <ActionForm action={enquiryToLeadAction.bind(null, row.reference)}><SubmitButton kind="outline">{known.has(row.reference) ? "Open the sale" : "Add to sales"}</SubmitButton></ActionForm>
            <ActionForm action={enquiryStatusAction.bind(null, row.reference)} className="flex flex-wrap items-start gap-2">
              {row.status === "new" && <SubmitButton kind="outline" name="status" value="contacted">Mark replied</SubmitButton>}
              {row.status !== "closed" ? <SubmitButton kind="outline" name="status" value="closed">Close</SubmitButton> : <SubmitButton kind="outline" name="status" value="new">Reopen</SubmitButton>}
            </ActionForm>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default async function EnquiriesPage() {
  await requireStaff("enquiries");
  const [enquiries, care, leads] = await Promise.all([listIntake<Row["payload"]>("enquiry"), listIntake<Row["payload"]>("care_interest"), listAll<Lead>("leads").catch(() => [])]);
  const known = new Set(leads.map((l) => l.data.enquiry));
  const groups = [["New", enquiries.filter((e) => e.status === "new")], ["Replied", enquiries.filter((e) => e.status === "contacted")]] as const;
  const closed = enquiries.filter((e) => e.status === "closed");
  return (
    <>
      <Title sub="Messages, business enquiries and the Care waiting list.">Enquiries</Title>
      <div className="grid gap-6">
        {groups.map(([title, rows]) => <Box key={title} title={`${title} (${rows.length})`}>{rows.length ? <List rows={rows} known={known} /> : <Empty>None.</Empty>}</Box>)}
        <Box title={`Care waiting list (${care.filter((c) => c.status !== "closed").length})`}>{care.length ? <List rows={care.filter((c) => c.status !== "closed")} known={known} /> : <Empty>No one has joined yet.</Empty>}</Box>
        {closed.length > 0 && <details className="rounded-card border border-line bg-raised p-5"><summary className="cursor-pointer">Closed ({closed.length})</summary><div className="mt-4"><List rows={closed} known={known} /></div></details>}
      </div>
    </>
  );
}

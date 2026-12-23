import type { Metadata } from "next";
import { enquiryStatusAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, Title } from "@/components/admin/ui";
import { requireStaff } from "@/lib/control/staff";
import { listIntake, type IntakeRow } from "@/lib/intake";

export const metadata: Metadata = { title: "Enquiries" };

interface Message { name: string; email: string; message: string }
interface Commercial { payload: { organisationName: string; contactName: string; contactEmail: string; contactPhone: string; audienceType: string; fleetSize: string; locations: string; bicycleTypes: string; requirements: string } }
interface Care { name: string; email: string; postcode: string; plan: string; bikes: number }

function tidy(row: IntakeRow<Message | Commercial | Care>) {
  const p = row.payload;
  if ("payload" in p) {
    const c = p.payload;
    return { who: `${c.organisationName} (${c.contactName})`, email: c.contactEmail, phone: c.contactPhone, body: c.requirements, extra: `How many: ${c.fleetSize}. Type: ${c.bicycleTypes}. Where: ${c.locations}` };
  }
  if ("plan" in p) return { who: p.name, email: p.email, body: "", extra: `${p.postcode}, ${p.bikes} ${Number(p.bikes) === 1 ? "bike" : "bikes"}, ${{ "avorria-plus": "Care", "avorria-performance": "Care Performance" }[p.plan] ?? "not sure which plan"}` };
  return { who: p.name, email: p.email, body: p.message, extra: "" };
}

const when = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });

function List({ rows }: { rows: IntakeRow<Message | Commercial | Care>[] }) {
  return (
    <ul>
      {rows.map((row) => {
        const e = tidy(row);
        return (
          <li key={row.reference} className="grid gap-4 border-t border-line py-5 lg:grid-cols-[1fr_auto]">
            <div>
              <p>{e.who} <span className="text-sm text-muted">{when(row.createdAt)}, {row.reference}</span></p>
              {e.extra && <p className="text-muted">{e.extra}</p>}
              {e.body && <p className="mt-2 max-w-2xl whitespace-pre-line">{e.body}</p>}
              <p className="mt-2 flex flex-wrap gap-4"><a href={`mailto:${e.email}?subject=${encodeURIComponent(`Your message to Avorria Performance (${row.reference})`)}`} className="underline underline-offset-4">Reply to {e.email}</a>{"phone" in e && e.phone && <a href={`tel:${e.phone}`} className="underline underline-offset-4">{e.phone}</a>}</p>
            </div>
            <ActionForm action={enquiryStatusAction.bind(null, row.reference)} className="flex flex-wrap items-start gap-2">
              {row.status === "new" && <SubmitButton kind="outline" name="status" value="contacted">Mark replied</SubmitButton>}
              {row.status !== "closed" ? <SubmitButton kind="outline" name="status" value="closed">Close</SubmitButton> : <SubmitButton kind="outline" name="status" value="new">Reopen</SubmitButton>}
            </ActionForm>
          </li>
        );
      })}
    </ul>
  );
}

export default async function EnquiriesPage() {
  await requireStaff("enquiries");
  const [enquiries, care] = await Promise.all([listIntake<Message | Commercial>("enquiry"), listIntake<Care>("care_interest")]);
  const groups = [["New", enquiries.filter((e) => e.status === "new")], ["Replied", enquiries.filter((e) => e.status === "contacted")]] as const;
  const closed = enquiries.filter((e) => e.status === "closed");
  return (
    <>
      <Title sub="Messages, business enquiries and the Care waiting list.">Enquiries</Title>
      <div className="grid gap-6">
        {groups.map(([title, rows]) => <Box key={title} title={`${title} (${rows.length})`}>{rows.length ? <List rows={rows} /> : <Empty>None.</Empty>}</Box>)}
        <Box title={`Care waiting list (${care.filter((c) => c.status !== "closed").length})`}>{care.length ? <List rows={care.filter((c) => c.status !== "closed")} /> : <Empty>No one has joined yet.</Empty>}</Box>
        {closed.length > 0 && <details className="rounded-card border border-line bg-raised p-5"><summary className="cursor-pointer">Closed ({closed.length})</summary><div className="mt-4"><List rows={closed} /></div></details>}
      </div>
    </>
  );
}

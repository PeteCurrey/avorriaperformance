import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { replaceTagAction } from "@/app/account/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, Title } from "@/components/admin/ui";
import { PrintButton } from "@/components/dash/PrintButton";
import { FaultLine, StateTag } from "@/components/fleet/Parts";
import { BIKE_LABEL } from "@/lib/chat/types";
import { fleetArea, spaced } from "@/lib/control/fleet";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Safety record" };

const DAY = { day: "numeric", month: "long", year: "numeric" } as const;

export default async function BikeRecordPage({ params }: { params: Promise<{ bike: string }> }) {
  const [{ fleet, client }, { bike }] = await Promise.all([fleetArea(), params]);
  const b = fleet.find((x) => x.savedId === bike);
  if (!b) notFound();
  const closed = b.faults.filter((f) => f.data.status === "closed");
  const entries = b.passport?.entries ?? [];
  return (
    <>
      <p className="mb-2 print:hidden"><Link href="/account/fleet" className="text-muted underline underline-offset-4">Fleet</Link></p>
      <Title sub={[b.label && b.name, BIKE_LABEL[b.type], client.company].filter(Boolean).join(", ")} action={<div className="flex items-center gap-4"><StateTag state={b.state} /><span className="print:hidden"><PrintButton /></span></div>}>{b.label || b.name}</Title>
      <div className="grid gap-6 xl:grid-cols-2">
        <Box title="Faults to fix">{b.active.length ? <ul className="space-y-5">{b.active.map((f) => <li key={f.id}><FaultLine fault={f} /></li>)}</ul> : <Empty>Nothing reported.</Empty>}</Box>
        <Box title="Services">
          {entries.length ? (
            <ul>{entries.map((e) => <li key={e.jobReference} className="border-t border-line py-4 first:border-0 first:pt-0"><p>{e.service}</p><p className="whitespace-pre-line text-muted">{e.workDone}</p>{e.parts.length > 0 && <p className="text-muted">Parts on that visit: {e.parts.join(", ")}</p>}<p className="text-sm text-muted">{niceDate(e.date, DAY)}, visit {e.jobReference}</p></li>)}</ul>
          ) : <Empty>We haven't serviced this one yet.</Empty>}
          {b.passportId && <Link href={`/passport/${b.passportId}`} className="mt-3 inline-block py-2 underline underline-offset-4 print:hidden">Open its Passport</Link>}
        </Box>
        <Box title="Faults closed">{closed.length ? <ul className="space-y-5">{closed.map((f) => <li key={f.id}><FaultLine fault={f} /></li>)}</ul> : <Empty>None yet.</Empty>}</Box>
        <Box title="Tag" className="self-start print:hidden">
          {b.code ? (
            <>
              <p className="text-muted">{spaced(b.code)}</p>
              <div className="mt-4 flex flex-wrap items-start gap-3">
                <Link href={`/account/fleet/tags?bike=${b.savedId}`} className="btn btn-outline">Print it</Link>
                <Link href={`/scan/${b.code}`} className="btn btn-outline">Report a fault</Link>
                <ActionForm action={replaceTagAction.bind(null, b.savedId)} confirm="Make a new tag? The old one stops working straight away."><SubmitButton kind="outline">Replace a lost tag</SubmitButton></ActionForm>
              </div>
            </>
          ) : <><p className="mb-4 text-muted">This bike has no tag yet.</p><Link href="/account/fleet/tags" className="btn btn-outline">Make one</Link></>}
        </Box>
      </div>
    </>
  );
}

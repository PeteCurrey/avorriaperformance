import type { Metadata } from "next";
import Link from "next/link";
import { Box, Empty, Title } from "@/components/admin/ui";
import { PartQuestion, VisitRow } from "@/components/dash/ClientParts";
import { clientArea } from "@/lib/control/client-area";

export const metadata: Metadata = { title: "Visits" };

export default async function VisitsPage() {
  const { client, upcoming, past, toAnswer } = await clientArea();
  return (
    <>
      <Title sub={`Every visit booked with ${client.email}. Open one to move it, cancel it or see the work.`} action={<Link href="/book" className="btn btn-primary">Book a visit</Link>}>Visits</Title>
      <div className="grid gap-6">
        {toAnswer.length > 0 && <section><h2 className="font-display mb-4 text-2xl">We need a yes or no</h2><ul className="space-y-4">{toAnswer.map(({ job, part }) => <PartQuestion key={part.id} job={job} part={part} />)}</ul></section>}
        <Box title="Coming up">{upcoming.length ? <ul>{upcoming.map((j) => <VisitRow key={j.reference} job={j} />)}</ul> : <Empty>Nothing booked.</Empty>}</Box>
        <Box title="Past visits">{past.length ? <ul>{past.map((j) => <VisitRow key={j.reference} job={j} />)}</ul> : <Empty>No past visits yet.</Empty>}</Box>
      </div>
    </>
  );
}

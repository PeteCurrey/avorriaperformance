import type { Metadata } from "next";
import Link from "next/link";
import { Title } from "@/components/admin/ui";
import { FleetBookingForm } from "@/components/fleet/FleetBookingForm";
import { FAULT_KINDS } from "@/lib/control/labels";
import { fleetArea } from "@/lib/control/fleet";
import { getAvailability } from "@/lib/control/settings";

export const metadata: Metadata = { title: "Book bikes in" };

export default async function FleetBookPage() {
  const [{ fleet, client }, availability] = await Promise.all([fleetArea(), getAvailability()]);
  const free = fleet.filter((b) => !b.next);
  return (
    <>
      <p className="mb-2"><Link href="/account/fleet" className="text-muted underline underline-offset-4">Fleet</Link></p>
      <Title sub="Pick the bikes and what each one needs. It's one visit, one place to approve parts, and one invoice.">Book bikes in</Title>
      {availability.paused ? <p className="border-l-4 border-livery pl-3">{availability.pausedMessage}</p> : !free.length ? <p className="text-muted">Every bike is already on a visit.</p> : (
        <FleetBookingForm
          bikes={free.map((b) => ({ id: b.savedId, name: b.name, label: b.label, type: b.type, state: b.state, faults: b.active.map((f) => FAULT_KINDS[f.data.kind]), dueService: b.state === "attention" && !b.active.length ? b.passport?.entries[0]?.dueService : undefined }))}
          availability={availability}
          client={{ address: client.address, postcode: client.postcode, phone: client.phone, place: client.place }}
        />
      )}
    </>
  );
}

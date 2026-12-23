import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/layout/PageHead";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { EventsClient } from "@/components/events/EventsClient";

export const metadata: Metadata = {
  title: "Clinics and events",
  description:
    "Bike set-up days and workshop evenings from Avorria Performance.",
  alternates: { canonical: "/events" },
};

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const session = await getCurrentSession();
  const db = await readEcosystemDb();

  const events = db.events
    .filter((e) => e.published)
    .map((evt) => {
      const confirmedCount = db.eventRegistrations.filter(
        (r) => r.eventId === evt.id && r.status === "confirmed",
      ).length;
      const waitlistCount = db.eventRegistrations.filter(
        (r) => r.eventId === evt.id && r.status === "waitlisted",
      ).length;
      return {
        ...evt,
        confirmedCount,
        waitlistCount,
        spotsRemaining: Math.max(0, evt.capacity - confirmedCount),
      };
    });

  return (
    <>
      <PageHead title="Clinics and events" intro="Set-up days and workshop evenings around South Yorkshire and the East Midlands." />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 sm:px-8 lg:px-12">
        {events.length ? (
          <EventsClient initialEvents={events} authenticated={Boolean(session)} />
        ) : (
          <div className="border-t border-ink pt-6">
            <p className="font-display text-2xl">No dates announced yet</p>
            <p className="mt-2 max-w-xl text-lg text-muted">Running a ride, a race or a club night? We can bring the van to you.</p>
            <Link href="/business#enquiry" className="btn btn-primary mt-6">Ask us to come along</Link>
          </div>
        )}
      </div>
    </>
  );
}

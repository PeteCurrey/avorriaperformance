import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { EventsClient } from "@/components/events/EventsClient";

export const metadata: Metadata = {
  title: "Events, Clinics & Ride-Outs",
  description:
    "AVORRIA Performance workshops, suspension calibration labs, sportive prep evenings and member-exclusive cycling events.",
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
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Events" }]} />

      <div className="max-w-3xl space-y-4 pb-12 border-b border-[#3A3E40] mb-12">
        <p className="mono-label text-[#89917A]">AVORRIA Performance Calendar</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Technical Clinics &amp; Events.
        </h1>
        <p className="text-[#A7AAA5] leading-relaxed">
          Suspension setup labs, sportive preparation evenings and mobile workshop clinics hosted
          across South Yorkshire and the East Midlands.
        </p>
      </div>

      <EventsClient initialEvents={events} authenticated={Boolean(session)} />
    </div>
  );
}

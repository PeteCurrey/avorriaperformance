import { PageHero } from "@/components/layout/PageHero";
import type { Metadata } from "next";
import { Photo, PhotoBand, WRAP } from "@/components/content/Blocks";
import type { PhotoId } from "@/data/photos";
import Link from "next/link";
import { formatGBP } from "@/data/services";
import { upcomingEvents } from "@/lib/control/content";
import { niceDate } from "@/lib/dates";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { EventsClient } from "@/components/events/EventsClient";

export const metadata: Metadata = {
  title: "Clinics and events",
  description:
    "Bike set-up days and workshop evenings from Avorria Performance.",
  alternates: { canonical: "/events" },
};

const FORMATS: Array<{ title: string; body: string; photo: PhotoId }> = [
  { title: "Suspension set-up", photo: "fork", body: "Sag and rebound set for each rider, then a lap to feel the difference. Best at a trail centre." },
  { title: "Know your bike", photo: "wheel", body: "Punctures, gears and what a worn chain looks like. For riders who want to fix the small stuff themselves." },
  { title: "Pre-ride checks", photo: "torque", body: "Brakes, bolts and tyres looked over at the start line, with quick fixes on the spot." },
];

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const dates = await upcomingEvents();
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
      <PageHero photo="vanEvent" size="half" title="Clinics and events" intro="Set-up days and workshop evenings around South Yorkshire and the East Midlands." />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 pt-14 sm:px-8 lg:px-12 lg:pt-20">
        {dates.length > 0 && (
          <ul className="mb-14 border-t border-ink">
            {dates.map(({ id, data: e }) => (
              <li key={id} className="grid gap-4 border-b border-line py-8 lg:grid-cols-[14rem_1fr_auto] lg:gap-10">
                <p className="font-display text-2xl">{niceDate(e.date)}{e.time && <span className="mt-1 block text-lg text-muted">{e.time}</span>}</p>
                <div>
                  <h2 className="font-display text-2xl">{e.title}</h2>
                  <p className="mt-1 text-muted">{e.place}. {e.price ? formatGBP(e.price) : "Free"}{e.places > 0 && `. ${e.places} places`}</p>
                  <p className="mt-3 max-w-2xl whitespace-pre-line text-lg">{e.about}</p>
                </div>
                <Link href={`/contact?about=${encodeURIComponent(`${e.title}, ${niceDate(e.date)}`)}#message`} className="btn btn-primary self-start">Ask for a place</Link>
              </li>
            ))}
          </ul>
        )}
        {events.length ? (
          <EventsClient initialEvents={events} authenticated={Boolean(session)} />
        ) : dates.length === 0 && (
          <div className="border-t border-ink pt-6">
            <p className="font-display text-2xl">No dates announced yet</p>
            <p className="mt-2 max-w-xl text-lg text-muted">Running a ride, a race or a club night? We can bring the van to you.</p>
            <Link href="/business#enquiry" className="btn btn-primary mt-6">Ask us to come along</Link>
          </div>
        )}
      </div>
      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} py-16 lg:py-20`}>
          <h2 className="font-display mb-8 text-3xl sm:text-4xl">What we can run</h2>
          <ul className="grid gap-x-8 gap-y-10 md:grid-cols-3">
            {FORMATS.map((f) => (
              <li key={f.title}>
                <Photo id={f.photo} className="aspect-[4/3]" sizes="(max-width: 768px) 100vw, 33vw" />
                <h3 className="font-display mt-5 text-xl">{f.title}</h3>
                <p className="mt-2 text-muted">{f.body}</p>
              </li>
            ))}
          </ul>
          <p className="mt-10 max-w-2xl border-l-4 border-livery pl-4 text-lg">
            For bigger days we can bring a trailer with more spares, ride fuel and bags than the van carries. <Link href="/van-shop" className="underline underline-offset-4">See the van shop</Link>
          </p>
        </div>
      </section>
      <PhotoBand id="vanPaddock" title="Got a club, a race or a car park?">
        <p>Tell us the date, the place and roughly how many riders. We'll say what we can do and what it costs.</p>
        <Link href="/business#enquiry" className="btn btn-primary mt-6">Ask us to come along</Link>
      </PhotoBand>
    </>
  );
}

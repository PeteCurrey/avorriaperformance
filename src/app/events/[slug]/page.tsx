import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, MapPin, Users, ShieldCheck } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { getConfirmedSeatsCount } from "@/lib/events/service";
import { formatGBP } from "@/data/services";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const db = await readEcosystemDb();
  const evt = db.events.find((e) => e.slug === slug && e.published);
  if (!evt) return {};
  return {
    title: evt.title,
    description: evt.description,
    alternates: { canonical: `/events/${evt.slug}` },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getCurrentSession();
  const db = await readEcosystemDb();
  const evt = db.events.find((e) => e.slug === slug && e.published);
  if (!evt) notFound();

  const confirmedCount = getConfirmedSeatsCount(db, evt.id);
  const spotsRemaining = Math.max(0, evt.capacity - confirmedCount);
  const userReg = session
    ? db.eventRegistrations.find(
        (r) => r.eventId === evt.id && r.userId === session.userId && r.status !== "cancelled",
      )
    : undefined;

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs
        items={[
          { label: "Events", href: "/events" },
          { label: evt.title },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-16 border-b border-[#3A3E40]">
        <div className="lg:col-span-6 space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="mono-label text-[#89917A]">{evt.category}</span>
            {evt.memberExclusive && (
              <span className="border border-[#89917A] px-2.5 py-0.5 mono-label text-[#89917A]">
                Members Exclusive
              </span>
            )}
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">{evt.title}</h1>
          <p className="text-[#A7AAA5] leading-relaxed">{evt.description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-b border-[#3A3E40] py-5 text-xs text-[#F4F4F0]">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#89917A]" aria-hidden="true" />
              <span>{new Date(evt.eventDate).toLocaleString("en-GB")}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#89917A]" aria-hidden="true" />
              <span>{evt.venue ?? evt.location}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#89917A]" aria-hidden="true" />
              <span>{spotsRemaining} / {evt.capacity} spots left</span>
            </div>
          </div>

          {userReg && (
            <div className="border border-[#89917A] bg-[#161819] p-5 space-y-1 text-xs">
              <p className="mono-label text-[#89917A]">Your Registration ({userReg.status})</p>
              {userReg.ticketCode && (
                <p className="font-mono text-sm text-[#F4F4F0]">
                  QR Ticket Code: {userReg.ticketCode}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-4 items-center">
            <span className="text-2xl font-light text-[#F4F4F0]">
              {evt.pricePence === 0 ? "Free Entry" : formatGBP(evt.pricePence)}
            </span>
            <Link
              href={session ? "/events" : "/login"}
              className="bg-[#89917A] px-7 py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
            >
              {session ? "Manage Registration on Calendar" : "Sign In to Register"}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 relative aspect-[16/10] border border-[#3A3E40] bg-[#161819]">
          <Image
            src={evt.imageUrl}
            alt={evt.title}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-12 text-sm">
        <div className="border border-[#3A3E40] bg-[#292C2D] p-6 space-y-2">
          <p className="mono-label text-[#89917A]">Experience &amp; Equipment</p>
          <p className="text-[#F4F4F0]">{evt.skillRequirement ?? "Open to riders"}</p>
          <p className="text-xs text-[#A7AAA5]">{evt.equipmentRequirement ?? "Standard helmet required for rides"}</p>
        </div>
        <div className="border border-[#3A3E40] bg-[#292C2D] p-6 space-y-2">
          <p className="mono-label text-[#89917A]">Accessibility &amp; Venue</p>
          <p className="text-[#F4F4F0]">{evt.location}</p>
          <p className="text-xs text-[#A7AAA5]">{evt.accessibilityNotes ?? "Contact Avorria for venue access details"}</p>
        </div>
        <div className="border border-[#3A3E40] bg-[#292C2D] p-6 space-y-2">
          <p className="mono-label text-[#89917A] flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Cancellation Policy
          </p>
          <p className="text-xs text-[#A7AAA5]">
            {evt.cancellationPolicy ?? "Standard 48-hour cancellation policy applies."}
          </p>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Calendar, MapPin, Users, ArrowRight } from "lucide-react";
import { AvorriaEvent } from "@/types/domain";
import { formatGBP } from "@/data/services";

interface EnrichedEvent extends AvorriaEvent {
  confirmedCount: number;
  waitlistCount: number;
  spotsRemaining: number;
}

export function EventsClient({
  initialEvents,
  authenticated,
}: {
  initialEvents: EnrichedEvent[];
  authenticated: boolean;
}) {
  const [events, setEvents] = useState(initialEvents);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleRegister(eventId: string, action: "register" | "cancel") {
    setStatusMsg(null);
    setErrorMsg(null);
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, action }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Unable to update registration.");
      return;
    }
    setStatusMsg(
      action === "cancel"
        ? "Event registration cancelled."
        : `Registration ${data.registration.status}${
            data.registration.ticketCode
              ? ` · QR Ticket: ${data.registration.ticketCode}`
              : ""
          }`,
    );
    const refreshed = await fetch("/api/events");
    if (refreshed.ok) {
      const json = await refreshed.json();
      setEvents(json.events);
    }
  }

  const filtered = events.filter((e) => {
    if (categoryFilter !== "all" && e.category !== categoryFilter) return false;
    if (
      locationFilter.trim() &&
      !e.location.toLowerCase().includes(locationFilter.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-8">
      {/* DISCOVERY FILTERS */}
      <div className="flex flex-col sm:flex-row gap-4 border border-[#3A3E40] bg-[#292C2D] p-5">
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-[#3A3E40] bg-[#202324] px-4 py-2.5 text-xs text-[#F4F4F0]"
        >
          <option value="all">All Event Categories</option>
          <option value="suspension-lab">Suspension Labs</option>
          <option value="workshop-clinic">Workshop Clinics</option>
          <option value="ride-out">Guided Ride-Outs</option>
          <option value="race-support">Race Support</option>
        </select>
        <input
          type="text"
          placeholder="Filter by location (e.g. Sheffield, Derbyshire)..."
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="flex-1 border border-[#3A3E40] bg-[#202324] px-4 py-2.5 text-xs text-[#F4F4F0]"
        />
      </div>

      {statusMsg && (
        <div className="border border-[#89917A] bg-[#89917A]/15 p-4 text-sm text-[#F4F4F0]">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="border border-[#89917A] bg-[#161819] p-4 text-sm text-[#F4F4F0]">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {filtered.map((evt) => (
          <div key={evt.id} className="border border-[#3A3E40] bg-[#292C2D] flex flex-col justify-between">
            <div>
              <Link href={`/events/${evt.slug}`} className="block relative aspect-[16/9] border-b border-[#3A3E40]">
                <Image
                  src={evt.imageUrl}
                  alt={evt.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </Link>
              <div className="p-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="mono-label text-[#89917A]">{evt.category}</span>
                  {evt.memberExclusive && (
                    <span className="border border-[#89917A] px-2.5 py-0.5 mono-label text-[#89917A]">
                      Members Exclusive
                    </span>
                  )}
                </div>
                <Link href={`/events/${evt.slug}`} className="block group">
                  <h2 className="text-2xl font-light text-[#F4F4F0] group-hover:text-[#89917A] transition-colors">
                    {evt.title}
                  </h2>
                </Link>
                <p className="text-sm text-[#A7AAA5] leading-relaxed">{evt.description}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#3A3E40] text-xs text-[#A7AAA5]">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-[#89917A]" aria-hidden="true" />
                    <span>{new Date(evt.eventDate).toLocaleDateString("en-GB")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-[#89917A]" aria-hidden="true" />
                    <span>{evt.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-[#89917A]" aria-hidden="true" />
                    <span>{evt.spotsRemaining} / {evt.capacity} spots</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-7 pb-7 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="font-mono text-sm text-[#F4F4F0]">
                  {evt.pricePence === 0 ? "Free Entry" : formatGBP(evt.pricePence)}
                </span>
                <Link
                  href={`/events/${evt.slug}`}
                  className="mono-label text-[#A7AAA5] hover:text-[#F4F4F0] inline-flex items-center gap-1"
                >
                  Details <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
              {authenticated ? (
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => handleRegister(evt.id, "register")}
                    className="bg-[#89917A] px-5 py-2.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                  >
                    {evt.spotsRemaining > 0 ? "Register" : "Join Waitlist"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRegister(evt.id, "cancel")}
                    className="border border-[#3A3E40] px-4 py-2.5 mono-label text-[#A7AAA5] hover:text-[#F4F4F0]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="bg-[#89917A] px-5 py-2.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
                >
                  Sign In to Register
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

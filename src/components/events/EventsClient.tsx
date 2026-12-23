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
      <div className="rounded-card flex flex-col sm:flex-row gap-4 border border-line bg-raised p-5">
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="border border-line bg-page px-4 py-2.5 text-xs text-ink"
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
          className="flex-1 border border-line bg-page px-4 py-2.5 text-xs text-ink"
        />
      </div>

      {statusMsg && (
        <div className="rounded-card border border-accent bg-accent-fill/15 p-4 text-sm text-ink">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="rounded-card border border-accent bg-panel p-4 text-sm text-ink">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {filtered.map((evt) => (
          <div key={evt.id} className="rounded-card overflow-hidden border border-line bg-raised flex flex-col justify-between">
            <div>
              <Link href={`/events/${evt.slug}`} className="block relative aspect-[16/9] border-b border-line">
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
                  <span className="mono-label text-accent">{evt.category}</span>
                  {evt.memberExclusive && (
                    <span className="rounded-card border border-accent px-2.5 py-0.5 mono-label text-accent">
                      Members Exclusive
                    </span>
                  )}
                </div>
                <Link href={`/events/${evt.slug}`} className="block group">
                  <h2 className="text-2xl font-light text-ink group-hover:text-accent transition-colors">
                    {evt.title}
                  </h2>
                </Link>
                <p className="text-sm text-muted leading-relaxed">{evt.description}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-line text-xs text-muted">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>{new Date(evt.eventDate).toLocaleDateString("en-GB")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>{evt.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>{evt.spotsRemaining} / {evt.capacity} spots</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-7 pb-7 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="font-mono text-sm text-ink">
                  {evt.pricePence === 0 ? "Free Entry" : formatGBP(evt.pricePence)}
                </span>
                <Link
                  href={`/events/${evt.slug}`}
                  className="mono-label text-muted hover:text-ink inline-flex items-center gap-1"
                >
                  Details <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
              {authenticated ? (
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => handleRegister(evt.id, "register")}
                    className="bg-accent-fill px-5 py-2.5 mono-label text-on-fill font-medium hover:bg-invert transition-colors"
                  >
                    {evt.spotsRemaining > 0 ? "Register" : "Join Waitlist"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRegister(evt.id, "cancel")}
                    className="border border-line px-4 py-2.5 mono-label text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="bg-accent-fill px-5 py-2.5 mono-label text-on-fill font-medium hover:bg-invert transition-colors"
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
